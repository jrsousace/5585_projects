const db = require('../config/db');

const isUuid = (val) =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val.trim());

const optionalUuid = (val) => (isUuid(val) ? val.trim() : null);

exports.getTransactions = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const query = `
      SELECT 
        t.id_transacao, 
        t.data_vencimento, 
        t.data_pagamento,
        t.competencia,
        t.valor_total, 
        t.tipo, 
        t.transacao_status,
        t.parcela_atual,
        t.total_parcelas,
        t.observacao,
        t.id_forma_pg,
        t.id_conta,
        d.id_descricao,
        d.descricao, 
        d.id_categoria,
        c.nome_categoria as categoria,
        fp.forma_pagamento
      FROM Transacoes t
      LEFT JOIN Descricao d ON t.id_descricao = d.id_descricao AND d.id_organizacao = t.id_organizacao
      LEFT JOIN Categoria c ON d.id_categoria = c.id_categoria AND c.id_organizacao = t.id_organizacao
      LEFT JOIN Forma_Pagamento fp ON t.id_forma_pg = fp.id_forma_pg AND fp.id_organizacao = t.id_organizacao
      WHERE t.id_organizacao = $1
      ORDER BY t.data_vencimento DESC
    `;
    const { rows } = await db.query(query, [organizationId]);
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar transações:', error);
    res.status(500).json({ message: 'Erro ao buscar dados do orçamento' });
  }
};

exports.createTransaction = async (req, res) => {
  let client;
  let transactionStarted = false;
  try {
    const userId = req.user.userId;
    const organizationId = req.user.organizationId;
    const body = req.body || {};
    const dataVencimento = typeof body.data_vencimento === 'string' && body.data_vencimento.trim()
      ? body.data_vencimento.trim()
      : null;
    const dataPagamento = typeof body.data_pagamento === 'string' && body.data_pagamento.trim()
      ? body.data_pagamento.trim()
      : null;
    const competencia = typeof body.competencia === 'string' && body.competencia.trim()
      ? body.competencia.trim().slice(0, 7)
      : (dataVencimento ? dataVencimento.slice(0, 7) : null);
    const valorTotal = Number(body.valor_total);
    const tipo = typeof body.tipo === 'string' ? body.tipo.trim() : '';
    const transacaoStatus = typeof body.transacao_status === 'string' && body.transacao_status.trim()
      ? body.transacao_status.trim()
      : 'pendente';
    const descricao = typeof body.descricao === 'string' ? body.descricao.trim() : '';
    const idCategoria = optionalUuid(body.id_categoria);
    const idFormaPg = optionalUuid(body.id_forma_pg);
    const idConta = optionalUuid(body.id_conta);
    const parcelaAtual = Number.isInteger(Number(body.parcela_atual)) ? Number(body.parcela_atual) : 1;
    const totalParcelas = Number.isInteger(Number(body.total_parcelas)) ? Number(body.total_parcelas) : 1;
    const observacao = typeof body.observacao === 'string' ? body.observacao : null;

    if (!dataVencimento || !Number.isFinite(valorTotal) || !['receita', 'despesa'].includes(tipo)) {
      return res.status(400).json({ message: 'Informe vencimento, valor numérico e tipo (receita ou despesa) válidos.' });
    }
    if ((body.id_categoria && !idCategoria) || (body.id_forma_pg && !idFormaPg) || (body.id_conta && !idConta)) {
      return res.status(400).json({ message: 'Um ou mais identificadores vinculados são inválidos.' });
    }

    client = await db.connect();
    await client.query('BEGIN');
    transactionStarted = true;

    for (const [table, column, value] of [
      ['Categoria', 'id_categoria', idCategoria],
      ['Forma_Pagamento', 'id_forma_pg', idFormaPg],
      ['Conta', 'id_conta', idConta]
    ]) {
      if (value) {
        const check = await client.query(
          `SELECT 1 FROM ${table} WHERE ${column} = $1 AND id_organizacao = $2`,
          [value, organizationId]
        );
        if (check.rowCount === 0) {
          await client.query('ROLLBACK');
          transactionStarted = false;
          return res.status(400).json({ message: 'Um ou mais itens vinculados não pertencem a esta organização.' });
        }
      }
    }

    let idDescricao = null;
    if (descricao) {
      const descResult = await client.query(
        'INSERT INTO Descricao (descricao, id_categoria, usuario_criacao, id_organizacao) VALUES ($1, $2, $3, $4) RETURNING id_descricao',
        [descricao, idCategoria, userId, organizationId]
      );
      idDescricao = descResult.rows[0].id_descricao;
    }

    const insertQuery = `
      INSERT INTO Transacoes 
        (id_organizacao, usuario_insercao, data_vencimento, data_pagamento, competencia, id_descricao, valor_total, tipo, transacao_status, id_forma_pg, id_conta, parcela_atual, total_parcelas, observacao)
      VALUES 
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *
    `;
    const { rows } = await client.query(insertQuery, [
      organizationId, userId, dataVencimento, dataPagamento, competencia, idDescricao,
      valorTotal, tipo, transacaoStatus, idFormaPg, idConta, parcelaAtual, totalParcelas, observacao
    ]);

    await client.query('COMMIT');
    transactionStarted = false;
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Erro ao criar transação:', error);
    res.status(500).json({ message: 'Erro ao registrar a transação' });
  } finally {
    if (transactionStarted && client) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Erro ao desfazer criação da transação:', rollbackError);
      }
    }
    if (client) client.release();
  }
};

exports.updateTransaction = async (req, res) => {
  const { id } = req.params;
  if (!isUuid(id)) return res.status(400).json({ message: 'Identificador de transação inválido.' });

  let client;
  let transactionStarted = false;
  try {
    const userId = req.user.userId;
    const organizationId = req.user.organizationId;
    const body = req.body || {};

    client = await db.connect();
    await client.query('BEGIN');
    transactionStarted = true;

    const current = await client.query(
      `SELECT t.*, d.descricao AS current_descricao, d.id_categoria AS current_id_categoria
       FROM Transacoes t
       LEFT JOIN Descricao d ON d.id_descricao = t.id_descricao AND d.id_organizacao = t.id_organizacao
       WHERE t.id_transacao = $1 AND t.id_organizacao = $2
       FOR UPDATE OF t`,
      [id, organizationId]
    );
    if (current.rowCount === 0) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return res.status(404).json({ message: 'Transação não encontrada nesta organização.' });
    }

    const row = current.rows[0];
    const valorTotal = body.valor_total !== undefined ? Number(body.valor_total) : Number(row.valor_total);
    if (!Number.isFinite(valorTotal)) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return res.status(400).json({ message: 'Informe um valor válido.' });
    }

    const tipo = typeof body.tipo === 'string' && body.tipo.trim() ? body.tipo.trim() : row.tipo;
    if (!['receita', 'despesa'].includes(tipo)) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return res.status(400).json({ message: 'Tipo de transação inválido.' });
    }

    const transacaoStatus = typeof body.transacao_status === 'string' && body.transacao_status.trim()
      ? body.transacao_status.trim()
      : row.transacao_status;
    const dataVencimento = typeof body.data_vencimento === 'string' && body.data_vencimento.trim()
      ? body.data_vencimento.trim()
      : row.data_vencimento;
    const dataPagamento = body.data_pagamento !== undefined
      ? (typeof body.data_pagamento === 'string' && body.data_pagamento.trim() ? body.data_pagamento.trim() : null)
      : row.data_pagamento;
    const competencia = typeof body.competencia === 'string' && body.competencia.trim()
      ? body.competencia.trim().slice(0, 7)
      : row.competencia;
    const observacao = body.observacao !== undefined ? body.observacao : row.observacao;

    let idDescricao = row.id_descricao;
    if (typeof body.descricao === 'string' && body.descricao.trim()) {
      if (idDescricao) {
        await client.query(
          `UPDATE Descricao
           SET descricao = $1, usuario_atualizacao = $2, timestamp_atualizacao = CURRENT_TIMESTAMP
           WHERE id_descricao = $3 AND id_organizacao = $4`,
          [body.descricao.trim(), userId, idDescricao, organizationId]
        );
      } else {
        const descRes = await client.query(
          'INSERT INTO Descricao (descricao, usuario_criacao, id_organizacao) VALUES ($1, $2, $3) RETURNING id_descricao',
          [body.descricao.trim(), userId, organizationId]
        );
        idDescricao = descRes.rows[0].id_descricao;
      }
    }

    const updated = await client.query(
      `UPDATE Transacoes
       SET data_vencimento = $1,
           data_pagamento = $2,
           competencia = $3,
           id_descricao = $4,
           valor_total = $5,
           tipo = $6,
           transacao_status = $7,
           observacao = $8,
           usuario_atualizacao = $9,
           timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_transacao = $10 AND id_organizacao = $11
       RETURNING *`,
      [
        dataVencimento, dataPagamento, competencia, idDescricao,
        valorTotal, tipo, transacaoStatus, observacao, userId, id, organizationId
      ]
    );

    await client.query('COMMIT');
    transactionStarted = false;
    return res.json(updated.rows[0]);
  } catch (error) {
    console.error('Erro ao atualizar transação:', error);
    return res.status(500).json({ message: 'Erro ao atualizar a transação' });
  } finally {
    if (transactionStarted && client) {
      await client.query('ROLLBACK').catch(() => {});
    }
    if (client) client.release();
  }
};

exports.getFaturas = async (req, res) => {
  res.json([]);
};

exports.getAssinaturas = async (req, res) => {
  res.json([]);
};
