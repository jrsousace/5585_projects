const db = require('../config/db');

const optionalUuid = (val) =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val.trim())
    ? val.trim()
    : null;

const optionalNumber = (val) => {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
};

const optionalDate = (val) =>
  typeof val === 'string' && val.trim() ? val.trim() : null;

exports.getInvestments = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const query = `
      SELECT i.*, t.tipo as nome_tipo_investimento
      FROM Investimentos i
      LEFT JOIN Tipo_Investimento t
        ON i.id_tipo_investimento = t.id_tipo_investimento
       AND t.id_organizacao = i.id_organizacao
      WHERE i.id_organizacao = $1
      ORDER BY i.data_aplicacao DESC
    `;
    const { rows } = await db.query(query, [organizationId]);
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar investimentos:', error);
    res.status(500).json({ message: 'Erro ao buscar carteira de investimentos' });
  }
};

exports.createInvestment = async (req, res) => {
  try {
    const userId = req.user.userId;
    const organizationId = req.user.organizationId;
    const body = req.body || {};

    const ativo = typeof body.ativo === 'string' ? body.ativo.trim() : '';
    const dataAplicacao = optionalDate(body.data_aplicacao);
    const valorInvestido = Number(body.valor_investido);
    const rentabilidadeEsperada = optionalNumber(body.rentabilidade_esperada);
    const vencimento = optionalDate(body.vencimento);
    const idTipoInvestimento = optionalUuid(body.id_tipo_investimento);
    const idConta = optionalUuid(body.id_conta);
    const quantidadeRaw = optionalNumber(body.quantidade);
    const precoUnitarioRaw = optionalNumber(body.preco_unitario);
    const indexador = typeof body.indexador === 'string' && body.indexador.trim() ? body.indexador.trim() : null;
    const taxaContratada = optionalNumber(body.taxa_contratada);

    if (!ativo || !dataAplicacao || !Number.isFinite(valorInvestido) || valorInvestido <= 0) {
      return res.status(400).json({ message: 'Informe ativo, data de aplicação e valor investido positivo.' });
    }
    if ((body.id_tipo_investimento && !idTipoInvestimento) || (body.id_conta && !idConta)) {
      return res.status(400).json({ message: 'Tipo de investimento ou conta inválidos.' });
    }

    const quantidade = quantidadeRaw && quantidadeRaw > 0 ? quantidadeRaw : 1;
    const precoUnitario = precoUnitarioRaw && precoUnitarioRaw > 0
      ? precoUnitarioRaw
      : Number((valorInvestido / quantidade).toFixed(4));

    for (const [table, column, value] of [
      ['Tipo_Investimento', 'id_tipo_investimento', idTipoInvestimento],
      ['Conta', 'id_conta', idConta]
    ]) {
      if (value) {
        const check = await db.query(
          `SELECT 1 FROM ${table} WHERE ${column} = $1 AND id_organizacao = $2`,
          [value, organizationId]
        );
        if (check.rowCount === 0) {
          return res.status(400).json({ message: 'Um ou mais itens vinculados não pertencem a esta organização.' });
        }
      }
    }

    const insertQuery = `
      INSERT INTO Investimentos 
        (id_organizacao, ativo, data_aplicacao, valor_investido, rentabilidade_esperada, vencimento, id_tipo_investimento, usuario_insercao, id_conta, quantidade, preco_unitario, indexador, taxa_contratada)
      VALUES 
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `;
    const { rows } = await db.query(insertQuery, [
      organizationId, ativo, dataAplicacao, valorInvestido, rentabilidadeEsperada,
      vencimento, idTipoInvestimento, userId, idConta, quantidade, precoUnitario,
      indexador, taxaContratada
    ]);

    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Erro ao registrar investimento:', error);
    res.status(500).json({ message: 'Erro ao registrar investimento' });
  }
};
