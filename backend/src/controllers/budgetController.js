const db = require('../config/db');

const isUuid = (val) =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val.trim());

const optionalUuid = (val) => (isUuid(val) ? val.trim() : null);

exports.getTransactions = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const rawPeriod = typeof req.query?.period === 'string' ? req.query.period.trim() : '';
    const filterYm = /^[0-9]{4}-(0[1-9]|1[0-2])$/.test(rawPeriod) ? rawPeriod : null;
    const filterYear = /^[0-9]{4}$/.test(rawPeriod) ? rawPeriod : null;
    const filterCc = optionalUuid(req.query?.id_cc);

    const query = `
      SELECT 
        t.id_transacao, 
        t.data_vencimento, 
        t.data_pagamento,
        COALESCE(NULLIF(BTRIM(t.competencia), ''), TO_CHAR(t.data_vencimento, 'YYYY-MM')) AS competencia,
        t.valor_total, 
        t.tipo, 
        t.transacao_status,
        t.parcela_atual,
        t.total_parcelas,
        t.observacao,
        t.id_forma_pg,
        t.id_conta,
        t.id_cartao,
        t.modalidade_cartao,
        t.id_documento_importado,
        doc.emissor AS documento_emissor,
        doc.tipo_documento AS documento_tipo,
        ct.conta AS nome_conta,
        k.nome_cartao,
        k.ultimos_digitos AS cartao_ultimos_digitos,
        d.id_descricao,
        d.descricao, 
        d.id_categoria,
        c.nome_categoria as categoria,
        g.id_grupo,
        g.grupo AS nome_grupo,
        g.id_cc,
        cc.centro_custo AS nome_centro_custo,
        fp.forma_pagamento
      FROM Transacoes t
      LEFT JOIN Descricao d ON t.id_descricao = d.id_descricao AND d.id_organizacao = t.id_organizacao
      LEFT JOIN Categoria c ON d.id_categoria = c.id_categoria AND c.id_organizacao = t.id_organizacao
      LEFT JOIN Grupo g ON c.id_grupo = g.id_grupo AND g.id_organizacao = t.id_organizacao
      LEFT JOIN Centro_Custo cc ON g.id_cc = cc.id_cc AND cc.id_organizacao = t.id_organizacao
      LEFT JOIN Forma_Pagamento fp ON t.id_forma_pg = fp.id_forma_pg AND fp.id_organizacao = t.id_organizacao
      LEFT JOIN Conta ct ON t.id_conta = ct.id_conta AND ct.id_organizacao = t.id_organizacao
      LEFT JOIN Cartao k ON t.id_cartao = k.id_cartao AND k.id_organizacao = t.id_organizacao
      LEFT JOIN Documentos_Importados doc ON t.id_documento_importado = doc.id_documento AND doc.id_organizacao = t.id_organizacao
      WHERE t.id_organizacao = $1
        AND ($2::text IS NULL OR COALESCE(NULLIF(BTRIM(t.competencia), ''), TO_CHAR(t.data_vencimento, 'YYYY-MM')) = $2)
        AND ($3::text IS NULL OR SUBSTRING(COALESCE(NULLIF(BTRIM(t.competencia), ''), TO_CHAR(t.data_vencimento, 'YYYY-MM')) FROM 1 FOR 4) = $3)
        AND ($4::uuid IS NULL OR g.id_cc = $4)
      ORDER BY t.data_vencimento DESC, t.timestamp_insercao DESC
    `;
    const { rows } = await db.query(query, [organizationId, filterYm, filterYear, filterCc]);
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar transações:', error);
    res.status(500).json({ message: 'Erro ao buscar dados do orçamento' });
  }
};

async function validateAndResolveCardBinding(client, organizationId, idContaInput, idCartaoInput, modalidadeInput) {
  if (!idCartaoInput) {
    return { idConta: idContaInput, idCartao: null, modalidadeCartao: null };
  }
  const cardRes = await client.query(
    'SELECT id_cartao, id_conta, modalidade, ativo FROM Cartao WHERE id_cartao = $1 AND id_organizacao = $2',
    [idCartaoInput, organizationId]
  );
  if (cardRes.rowCount === 0) {
    const err = new Error('O cartão informado não pertence a esta organização.');
    err.statusCode = 400;
    throw err;
  }
  const card = cardRes.rows[0];
  let resolvedModality = typeof modalidadeInput === 'string' && ['debito', 'credito'].includes(modalidadeInput)
    ? modalidadeInput
    : null;

  if (card.modalidade === 'debito') {
    if (resolvedModality === 'credito') {
      const err = new Error('Este cartão opera exclusivamente na função Débito.');
      err.statusCode = 400;
      throw err;
    }
    resolvedModality = 'debito';
  } else if (card.modalidade === 'credito') {
    if (resolvedModality === 'debito') {
      const err = new Error('Este cartão opera exclusivamente na função Crédito.');
      err.statusCode = 400;
      throw err;
    }
    resolvedModality = 'credito';
  } else if (!resolvedModality) {
    const err = new Error('Para cartões múltiplos, informe se a operação foi realizada no Débito ou no Crédito.');
    err.statusCode = 400;
    throw err;
  }

  return {
    idConta: card.id_conta,
    idCartao: card.id_cartao,
    modalidadeCartao: resolvedModality
  };
}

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
    const descricao = typeof body.descricao === 'string' ? body.descricao.trim() : '';
    const idCategoria = optionalUuid(body.id_categoria);
    const idFormaPg = optionalUuid(body.id_forma_pg);
    const idContaRaw = optionalUuid(body.id_conta);
    const idCartaoRaw = optionalUuid(body.id_cartao);
    const parcelaAtual = Number.isInteger(Number(body.parcela_atual)) ? Number(body.parcela_atual) : 1;
    const totalParcelas = Number.isInteger(Number(body.total_parcelas)) ? Number(body.total_parcelas) : 1;
    const observacao = typeof body.observacao === 'string' ? body.observacao : null;

    if (!dataVencimento || !Number.isFinite(valorTotal) || !['receita', 'despesa'].includes(tipo)) {
      return res.status(400).json({ message: 'Informe vencimento, valor numérico e tipo (receita ou despesa) válidos.' });
    }
    if ((body.id_categoria && !idCategoria) ||
        (body.id_forma_pg && !idFormaPg) ||
        (body.id_conta && !idContaRaw) ||
        (body.id_cartao && !idCartaoRaw)) {
      return res.status(400).json({ message: 'Um ou mais identificadores vinculados são inválidos.' });
    }

    client = await db.connect();
    await client.query('BEGIN');
    transactionStarted = true;

    const { idConta, idCartao, modalidadeCartao } = await validateAndResolveCardBinding(
      client,
      organizationId,
      idContaRaw,
      idCartaoRaw,
      body.modalidade_cartao
    );

    // Default status: credit card purchases enter open invoice ('pendente') unless explicitly paid; debit/cash can be 'pago'
    const transacaoStatus = typeof body.transacao_status === 'string' && body.transacao_status.trim()
      ? body.transacao_status.trim()
      : (modalidadeCartao === 'credito' ? 'pendente' : 'pago');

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
        (id_organizacao, usuario_insercao, data_vencimento, data_pagamento, competencia, id_descricao, valor_total, tipo, transacao_status, id_forma_pg, id_conta, id_cartao, modalidade_cartao, parcela_atual, total_parcelas, observacao)
      VALUES 
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      RETURNING *
    `;
    const { rows } = await client.query(insertQuery, [
      organizationId, userId, dataVencimento, dataPagamento, competencia, idDescricao,
      valorTotal, tipo, transacaoStatus, idFormaPg, idConta, idCartao, modalidadeCartao,
      parcelaAtual, totalParcelas, observacao
    ]);

    await client.query('COMMIT');
    transactionStarted = false;
    res.status(201).json(rows[0]);
  } catch (error) {
    if (error.statusCode) {
      if (transactionStarted && client) {
        await client.query('ROLLBACK').catch(() => {});
        transactionStarted = false;
      }
      return res.status(error.statusCode).json({ message: error.message });
    }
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

    const nextContaInput = body.id_conta !== undefined ? optionalUuid(body.id_conta) : row.id_conta;
    const nextCartaoInput = body.id_cartao !== undefined ? optionalUuid(body.id_cartao) : row.id_cartao;
    const nextModalidadeInput = body.modalidade_cartao !== undefined ? body.modalidade_cartao : row.modalidade_cartao;

    const { idConta, idCartao, modalidadeCartao } = await validateAndResolveCardBinding(
      client,
      organizationId,
      nextContaInput,
      nextCartaoInput,
      nextModalidadeInput
    );

    if (idConta) {
      const accCheck = await client.query(
        'SELECT 1 FROM Conta WHERE id_conta = $1 AND id_organizacao = $2',
        [idConta, organizationId]
      );
      if (accCheck.rowCount === 0) {
        await client.query('ROLLBACK');
        transactionStarted = false;
        return res.status(400).json({ message: 'A conta informada não pertence a esta organização.' });
      }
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

    const nextCategoria = body.id_categoria !== undefined
      ? optionalUuid(body.id_categoria)
      : row.current_id_categoria;
    if (body.id_categoria && !nextCategoria) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return res.status(400).json({ message: 'Categoria inválida.' });
    }
    if (nextCategoria) {
      const catCheck = await client.query(
        'SELECT 1 FROM Categoria WHERE id_categoria = $1 AND id_organizacao = $2',
        [nextCategoria, organizationId]
      );
      if (catCheck.rowCount === 0) {
        await client.query('ROLLBACK');
        transactionStarted = false;
        return res.status(400).json({ message: 'A categoria informada não pertence a esta organização.' });
      }
    }

    let idDescricao = row.id_descricao;
    const nextDescText = typeof body.descricao === 'string' && body.descricao.trim()
      ? body.descricao.trim()
      : (row.current_descricao || '');

    if ((typeof body.descricao === 'string' && body.descricao.trim()) || body.id_categoria !== undefined) {
      if (idDescricao) {
        await client.query(
          `UPDATE Descricao
           SET descricao = $1,
               id_categoria = $2,
               usuario_atualizacao = $3,
               timestamp_atualizacao = CURRENT_TIMESTAMP
           WHERE id_descricao = $4 AND id_organizacao = $5`,
          [nextDescText, nextCategoria, userId, idDescricao, organizationId]
        );
      } else if (nextDescText || nextCategoria) {
        const descRes = await client.query(
          'INSERT INTO Descricao (descricao, id_categoria, usuario_criacao, id_organizacao) VALUES ($1, $2, $3, $4) RETURNING id_descricao',
          [nextDescText || 'Lançamento', nextCategoria, userId, organizationId]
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
           id_conta = $9,
           id_cartao = $10,
           modalidade_cartao = $11,
           usuario_atualizacao = $12,
           timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_transacao = $13 AND id_organizacao = $14
       RETURNING *`,
      [
        dataVencimento, dataPagamento, competencia, idDescricao,
        valorTotal, tipo, transacaoStatus, observacao,
        idConta, idCartao, modalidadeCartao,
        userId, id, organizationId
      ]
    );

    await client.query('COMMIT');
    transactionStarted = false;
    return res.json(updated.rows[0]);
  } catch (error) {
    if (error.statusCode) {
      if (transactionStarted && client) {
        await client.query('ROLLBACK').catch(() => {});
        transactionStarted = false;
      }
      return res.status(error.statusCode).json({ message: error.message });
    }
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
