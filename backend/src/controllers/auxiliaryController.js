const db = require('../config/db');

const cleanText = (val, maxLen = 100) =>
  typeof val === 'string' && val.trim() ? val.trim().slice(0, maxLen) : '';

const cleanOptionalText = (val, maxLen = 100) =>
  typeof val === 'string' && val.trim() ? val.trim().slice(0, maxLen) : null;

const cleanOptionalUuid = (val) =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val.trim())
    ? val.trim()
    : null;

async function ensureTenantLink(table, column, idValue, organizationId) {
  if (!idValue) return true;
  const check = await db.query(
    `SELECT 1 FROM ${table} WHERE ${column} = $1 AND id_organizacao = $2`,
    [idValue, organizationId]
  );
  return check.rowCount > 0;
}

// --- CENTROS DE CUSTO ---
exports.getCentrosCusto = async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM Centro_Custo WHERE id_organizacao = $1 ORDER BY centro_custo',
      [req.user.organizationId]
    );
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar centros de custo:', error);
    res.status(500).json({ message: 'Erro ao buscar centros de custo' });
  }
};

exports.createCentroCusto = async (req, res) => {
  try {
    const nome = cleanText(req.body?.centro_custo || req.body?.nome);
    if (!nome) return res.status(400).json({ message: 'Informe o nome do centro de custo.' });
    const { rows } = await db.query(
      'INSERT INTO Centro_Custo (centro_custo, usuario_criacao, id_organizacao) VALUES ($1, $2, $3) RETURNING *',
      [nome, req.user.userId, req.user.organizationId]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Erro ao criar centro de custo:', error);
    res.status(500).json({ message: 'Erro ao criar centro de custo' });
  }
};

// --- GRUPOS ---
exports.getGrupos = async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT g.*, cc.centro_custo
       FROM Grupo g
       LEFT JOIN Centro_Custo cc ON cc.id_cc = g.id_cc AND cc.id_organizacao = g.id_organizacao
       WHERE g.id_organizacao = $1
       ORDER BY g.grupo`,
      [req.user.organizationId]
    );
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar grupos:', error);
    res.status(500).json({ message: 'Erro ao buscar grupos' });
  }
};

exports.createGrupo = async (req, res) => {
  try {
    const nome = cleanText(req.body?.grupo || req.body?.nome);
    const idCc = cleanOptionalUuid(req.body?.id_cc);
    if (!nome) return res.status(400).json({ message: 'Informe o nome do grupo.' });
    if (req.body?.id_cc && !idCc) {
      return res.status(400).json({ message: 'Centro de custo inválido.' });
    }
    if (!await ensureTenantLink('Centro_Custo', 'id_cc', idCc, req.user.organizationId)) {
      return res.status(400).json({ message: 'O centro de custo informado não pertence a esta organização.' });
    }
    const { rows } = await db.query(
      'INSERT INTO Grupo (grupo, id_cc, usuario_criacao, id_organizacao) VALUES ($1, $2, $3, $4) RETURNING *',
      [nome, idCc, req.user.userId, req.user.organizationId]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Erro ao criar grupo:', error);
    res.status(500).json({ message: 'Erro ao criar grupo' });
  }
};

// --- CATEGORIAS ---
exports.getCategorias = async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT c.*, g.grupo
       FROM Categoria c
       LEFT JOIN Grupo g ON g.id_grupo = c.id_grupo AND g.id_organizacao = c.id_organizacao
       WHERE c.id_organizacao = $1
       ORDER BY c.nome_categoria`,
      [req.user.organizationId]
    );
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar categorias:', error);
    res.status(500).json({ message: 'Erro ao buscar categorias' });
  }
};

exports.createCategoria = async (req, res) => {
  try {
    const nomeCategoria = cleanText(req.body?.nome_categoria || req.body?.nome);
    const idGrupo = cleanOptionalUuid(req.body?.id_grupo);
    if (!nomeCategoria) return res.status(400).json({ message: 'Informe o nome da categoria.' });
    if (req.body?.id_grupo && !idGrupo) {
      return res.status(400).json({ message: 'Grupo inválido.' });
    }
    if (!await ensureTenantLink('Grupo', 'id_grupo', idGrupo, req.user.organizationId)) {
      return res.status(400).json({ message: 'O grupo informado não pertence a esta organização.' });
    }
    const { rows } = await db.query(
      'INSERT INTO Categoria (nome_categoria, id_grupo, usuario_criacao, id_organizacao) VALUES ($1, $2, $3, $4) RETURNING *',
      [nomeCategoria, idGrupo, req.user.userId, req.user.organizationId]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Erro ao criar categoria:', error);
    res.status(500).json({ message: 'Erro ao criar categoria' });
  }
};

// --- FORMAS DE PAGAMENTO ---
exports.getFormasPagamento = async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM Forma_Pagamento WHERE id_organizacao = $1 ORDER BY forma_pagamento',
      [req.user.organizationId]
    );
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar formas de pagamento:', error);
    res.status(500).json({ message: 'Erro ao buscar formas de pagamento' });
  }
};

exports.createFormaPagamento = async (req, res) => {
  try {
    const nome = cleanText(req.body?.forma_pagamento || req.body?.nome);
    if (!nome) return res.status(400).json({ message: 'Informe a forma de pagamento.' });
    const { rows } = await db.query(
      'INSERT INTO Forma_Pagamento (forma_pagamento, usuario_criacao, id_organizacao) VALUES ($1, $2, $3) RETURNING *',
      [nome, req.user.userId, req.user.organizationId]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Erro ao criar forma de pagamento:', error);
    res.status(500).json({ message: 'Erro ao criar forma de pagamento' });
  }
};

// --- TIPOS DE INVESTIMENTO ---
exports.getTiposInvestimento = async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM Tipo_Investimento WHERE id_organizacao = $1 ORDER BY tipo',
      [req.user.organizationId]
    );
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar tipos de investimento:', error);
    res.status(500).json({ message: 'Erro ao buscar tipos de investimento' });
  }
};

exports.createTipoInvestimento = async (req, res) => {
  try {
    const nome = cleanText(req.body?.tipo || req.body?.nome);
    if (!nome) return res.status(400).json({ message: 'Informe o tipo de investimento.' });
    const { rows } = await db.query(
      'INSERT INTO Tipo_Investimento (tipo, usuario_criacao, id_organizacao) VALUES ($1, $2, $3) RETURNING *',
      [nome, req.user.userId, req.user.organizationId]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Erro ao criar tipo de investimento:', error);
    res.status(500).json({ message: 'Erro ao criar tipo de investimento' });
  }
};

// --- CONTAS ---
exports.getContas = async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM Conta WHERE id_organizacao = $1 ORDER BY conta',
      [req.user.organizationId]
    );
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar contas:', error);
    res.status(500).json({ message: 'Erro ao buscar contas' });
  }
};

exports.createConta = async (req, res) => {
  try {
    const conta = cleanText(req.body?.conta);
    const idCc = cleanOptionalUuid(req.body?.id_cc);
    const codigoBanco = cleanOptionalText(req.body?.codigo_banco, 20);
    const banco = cleanOptionalText(req.body?.banco, 100);
    const agencia = cleanOptionalText(req.body?.agencia, 20);
    const numConta = cleanOptionalText(req.body?.num_conta, 50);
    const digito = cleanOptionalText(req.body?.digito, 10);

    if (!conta) return res.status(400).json({ message: 'Informe o nome da conta.' });
    if (req.body?.id_cc && !idCc) {
      return res.status(400).json({ message: 'Centro de custo inválido.' });
    }
    if (!await ensureTenantLink('Centro_Custo', 'id_cc', idCc, req.user.organizationId)) {
      return res.status(400).json({ message: 'O centro de custo informado não pertence a esta organização.' });
    }

    const { rows } = await db.query(
      `INSERT INTO Conta
         (conta, id_cc, codigo_banco, banco, agencia, num_conta, digito, usuario_criacao, id_organizacao)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [conta, idCc, codigoBanco, banco, agencia, numConta, digito, req.user.userId, req.user.organizationId]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Erro ao criar conta:', error);
    res.status(500).json({ message: 'Erro ao criar conta' });
  }
};

// --- METAS ---
exports.getMetas = async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM Metas WHERE id_organizacao = $1 ORDER BY timestamp_criacao DESC',
      [req.user.organizationId]
    );
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar metas:', error);
    res.status(500).json({ message: 'Erro ao buscar metas' });
  }
};

exports.createMeta = async (req, res) => {
  try {
    const nomeMeta = cleanText(req.body?.nome_meta || req.body?.nome);
    const valorAlvo = Number(req.body?.valor_alvo ?? req.body?.alvo);
    const saldoAcumulado = Number(req.body?.saldo_acumulado ?? req.body?.atual ?? 0);
    const dataAlvo = typeof req.body?.data_alvo === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.data_alvo)
      ? req.body.data_alvo
      : null;
    if (!nomeMeta || !Number.isFinite(valorAlvo) || valorAlvo <= 0) {
      return res.status(400).json({ message: 'Informe um nome e um valor alvo positivo para a meta.' });
    }
    const { rows } = await db.query(
      `INSERT INTO Metas
         (id_organizacao, usuario_criacao, nome_meta, valor_alvo, saldo_acumulado, data_alvo, status_meta)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        req.user.organizationId,
        req.user.userId,
        nomeMeta,
        valorAlvo,
        Number.isFinite(saldoAcumulado) && saldoAcumulado >= 0 ? saldoAcumulado : 0,
        dataAlvo,
        'em_andamento'
      ]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Erro ao criar meta:', error);
    res.status(500).json({ message: 'Erro ao criar meta' });
  }
};

// --- BANCOS ---
exports.getBancos = async (req, res) => {
  try {
    const { rows } = await db.query('SELECT compe, ispb, nome_curto, nome_completo FROM Bancos ORDER BY nome_completo');
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar lista de bancos:', error);
    res.status(500).json({ message: 'Erro ao buscar lista de bancos' });
  }
};
