const db = require('../config/db');
const { PESSOAL_PRESET_GROUPS } = require('../utils/pessoalPresetTaxonomy');
const {
  CURATED_BRAZILIAN_BANKS,
  upsertCuratedBanks,
  ensureDinheiroFisicoPreset
} = require('../utils/banksCatalog');

const PRESET_GROUP_ORDER = new Map(
  PESSOAL_PRESET_GROUPS.map((g, idx) => [g.grupo.toLowerCase(), idx])
);

const VALID_ACCOUNT_TYPES = new Set(['dinheiro', 'corrente', 'poupanca', 'pagamento', 'investimento']);
const VALID_CARD_MODALITIES = new Set(['debito', 'credito', 'multiplo']);

const cleanText = (val, maxLen = 100) =>
  typeof val === 'string' && val.trim() ? val.trim().slice(0, maxLen) : '';

const cleanOptionalText = (val, maxLen = 100) =>
  typeof val === 'string' && val.trim() ? val.trim().slice(0, maxLen) : null;

const cleanOptionalUuid = (val) =>
  typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val.trim())
    ? val.trim()
    : null;

const optionalDay = (val) => {
  if (val === undefined || val === null || val === '') return null;
  const n = Number(val);
  return Number.isInteger(n) && n >= 1 && n <= 31 ? n : NaN;
};

async function ensureTenantLink(table, column, idValue, organizationId, queryable = db) {
  if (!idValue) return true;
  const check = await queryable.query(
    `SELECT 1 FROM ${table} WHERE ${column} = $1 AND id_organizacao = $2`,
    [idValue, organizationId]
  );
  return check.rowCount > 0;
}

// --- CENTROS DE CUSTO ---
exports.getCentrosCusto = async (req, res) => {
  let client;
  try {
    const organizationId = req.user.organizationId;
    const userId = req.user.userId;

    let { rows } = await db.query(
      'SELECT * FROM Centro_Custo WHERE id_organizacao = $1 ORDER BY is_padrao DESC, centro_custo ASC',
      [organizationId]
    );

    if (rows.length === 0) {
      client = await db.connect();
      await client.query('BEGIN');
      const recheck = await client.query(
        'SELECT * FROM Centro_Custo WHERE id_organizacao = $1 FOR UPDATE',
        [organizationId]
      );
      if (recheck.rowCount === 0) {
        const inserted = await client.query(
          `INSERT INTO Centro_Custo (centro_custo, is_padrao, usuario_criacao, id_organizacao)
           VALUES ('Pessoal', TRUE, $1, $2)
           RETURNING *`,
          [userId, organizationId]
        );
        rows = inserted.rows;
      } else {
        rows = recheck.rows;
      }
      await client.query('COMMIT');
    } else if (!rows.some((r) => r.is_padrao === true)) {
      const preferred = rows.find((r) => String(r.centro_custo || '').trim().toLowerCase() === 'pessoal') || rows[0];
      await db.query(
        'UPDATE Centro_Custo SET is_padrao = (id_cc = $1) WHERE id_organizacao = $2',
        [preferred.id_cc, organizationId]
      );
      const refreshed = await db.query(
        'SELECT * FROM Centro_Custo WHERE id_organizacao = $1 ORDER BY is_padrao DESC, centro_custo ASC',
        [organizationId]
      );
      rows = refreshed.rows;
    }

    res.json(rows);
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error('Erro ao buscar centros de custo:', error);
    res.status(500).json({ message: 'Erro ao buscar centros de custo' });
  } finally {
    if (client) client.release();
  }
};

exports.createCentroCusto = async (req, res) => {
  let client;
  let started = false;
  try {
    const nome = cleanText(req.body?.centro_custo || req.body?.nome);
    if (!nome) return res.status(400).json({ message: 'Informe o nome do centro de custo.' });

    const organizationId = req.user.organizationId;
    const userId = req.user.userId;
    const requestedDefault = req.body?.is_padrao === true;

    client = await db.connect();
    await client.query('BEGIN');
    started = true;

    const existing = await client.query(
      'SELECT id_cc, is_padrao FROM Centro_Custo WHERE id_organizacao = $1 FOR UPDATE',
      [organizationId]
    );
    const makeDefault = requestedDefault || !existing.rows.some((r) => r.is_padrao === true);

    if (makeDefault && existing.rowCount > 0) {
      await client.query(
        'UPDATE Centro_Custo SET is_padrao = FALSE WHERE id_organizacao = $1 AND is_padrao = TRUE',
        [organizationId]
      );
    }

    const { rows } = await client.query(
      `INSERT INTO Centro_Custo (centro_custo, is_padrao, usuario_criacao, id_organizacao)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [nome, makeDefault, userId, organizationId]
    );

    await client.query('COMMIT');
    started = false;
    res.status(201).json(rows[0]);
  } catch (error) {
    if (started && client) await client.query('ROLLBACK').catch(() => {});
    console.error('Erro ao criar centro de custo:', error);
    res.status(500).json({ message: 'Erro ao criar centro de custo' });
  } finally {
    if (client) client.release();
  }
};

exports.updateCentroCusto = async (req, res) => {
  const idCc = cleanOptionalUuid(req.params?.id);
  if (!idCc) return res.status(400).json({ message: 'Identificador de centro de custo inválido.' });

  const nome = cleanText(req.body?.centro_custo || req.body?.nome);
  if (!nome) return res.status(400).json({ message: 'Informe o nome do centro de custo.' });

  let client;
  let started = false;
  try {
    const organizationId = req.user.organizationId;
    const userId = req.user.userId;

    client = await db.connect();
    await client.query('BEGIN');
    started = true;

    const allRows = await client.query(
      'SELECT * FROM Centro_Custo WHERE id_organizacao = $1 FOR UPDATE',
      [organizationId]
    );
    const current = allRows.rows.find((r) => r.id_cc === idCc);
    if (!current) {
      await client.query('ROLLBACK');
      started = false;
      return res.status(404).json({ message: 'Centro de custo não encontrado nesta organização.' });
    }

    let nextDefault = current.is_padrao === true;
    if (req.body?.is_padrao === true) {
      nextDefault = true;
    } else if (req.body?.is_padrao === false && current.is_padrao === true) {
      await client.query('ROLLBACK');
      started = false;
      return res.status(400).json({
        message: 'A organização deve manter um Centro de Custo padrão. Defina outro centro de custo como padrão para substituí-lo.'
      });
    }

    if (nextDefault) {
      await client.query(
        'UPDATE Centro_Custo SET is_padrao = FALSE WHERE id_organizacao = $1 AND id_cc <> $2 AND is_padrao = TRUE',
        [organizationId, idCc]
      );
    }

    const { rows } = await client.query(
      `UPDATE Centro_Custo
       SET centro_custo = $1,
           is_padrao = $2,
           usuario_atualizacao = $3,
           timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_cc = $4 AND id_organizacao = $5
       RETURNING *`,
      [nome, nextDefault, userId, idCc, organizationId]
    );

    await client.query('COMMIT');
    started = false;
    return res.json(rows[0]);
  } catch (error) {
    if (started && client) await client.query('ROLLBACK').catch(() => {});
    console.error('Erro ao atualizar centro de custo:', error);
    return res.status(500).json({ message: 'Erro ao atualizar centro de custo' });
  } finally {
    if (client) client.release();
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
       ORDER BY g.timestamp_criacao ASC, g.grupo ASC`,
      [req.user.organizationId]
    );
    rows.sort((a, b) => {
      const oa = PRESET_GROUP_ORDER.get(String(a.grupo || '').trim().toLowerCase());
      const ob = PRESET_GROUP_ORDER.get(String(b.grupo || '').trim().toLowerCase());
      if (oa !== undefined && ob !== undefined) return oa - ob;
      if (oa !== undefined) return -1;
      if (ob !== undefined) return 1;
      return String(a.grupo || '').localeCompare(String(b.grupo || ''), 'pt-BR');
    });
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

exports.updateGrupo = async (req, res) => {
  const idGrupo = cleanOptionalUuid(req.params?.id);
  if (!idGrupo) return res.status(400).json({ message: 'Identificador de grupo inválido.' });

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

    const { rows, rowCount } = await db.query(
      `UPDATE Grupo
       SET grupo = $1,
           id_cc = $2,
           usuario_atualizacao = $3,
           timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_grupo = $4 AND id_organizacao = $5
       RETURNING *`,
      [nome, idCc, req.user.userId, idGrupo, req.user.organizationId]
    );
    if (rowCount === 0) return res.status(404).json({ message: 'Grupo não encontrado nesta organização.' });
    return res.json(rows[0]);
  } catch (error) {
    console.error('Erro ao atualizar grupo:', error);
    return res.status(500).json({ message: 'Erro ao atualizar grupo' });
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
       ORDER BY c.timestamp_criacao ASC, c.nome_categoria ASC`,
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

exports.updateCategoria = async (req, res) => {
  const idCategoria = cleanOptionalUuid(req.params?.id);
  if (!idCategoria) return res.status(400).json({ message: 'Identificador de categoria inválido.' });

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

    const { rows, rowCount } = await db.query(
      `UPDATE Categoria
       SET nome_categoria = $1,
           id_grupo = $2,
           usuario_atualizacao = $3,
           timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_categoria = $4 AND id_organizacao = $5
       RETURNING *`,
      [nomeCategoria, idGrupo, req.user.userId, idCategoria, req.user.organizationId]
    );
    if (rowCount === 0) return res.status(404).json({ message: 'Categoria não encontrada nesta organização.' });
    return res.json(rows[0]);
  } catch (error) {
    console.error('Erro ao atualizar categoria:', error);
    return res.status(500).json({ message: 'Erro ao atualizar categoria' });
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

exports.updateFormaPagamento = async (req, res) => {
  const idFormaPg = cleanOptionalUuid(req.params?.id);
  if (!idFormaPg) return res.status(400).json({ message: 'Identificador de forma de pagamento inválido.' });

  try {
    const nome = cleanText(req.body?.forma_pagamento || req.body?.nome);
    if (!nome) return res.status(400).json({ message: 'Informe a forma de pagamento.' });
    const { rows, rowCount } = await db.query(
      `UPDATE Forma_Pagamento
       SET forma_pagamento = $1,
           usuario_atualizacao = $2,
           timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_forma_pg = $3 AND id_organizacao = $4
       RETURNING *`,
      [nome, req.user.userId, idFormaPg, req.user.organizationId]
    );
    if (rowCount === 0) return res.status(404).json({ message: 'Forma de pagamento não encontrada nesta organização.' });
    return res.json(rows[0]);
  } catch (error) {
    console.error('Erro ao atualizar forma de pagamento:', error);
    return res.status(500).json({ message: 'Erro ao atualizar forma de pagamento' });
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

exports.updateTipoInvestimento = async (req, res) => {
  const idTipo = cleanOptionalUuid(req.params?.id);
  if (!idTipo) return res.status(400).json({ message: 'Identificador de tipo de investimento inválido.' });

  try {
    const nome = cleanText(req.body?.tipo || req.body?.nome);
    if (!nome) return res.status(400).json({ message: 'Informe o tipo de investimento.' });
    const { rows, rowCount } = await db.query(
      `UPDATE Tipo_Investimento
       SET tipo = $1,
           usuario_atualizacao = $2,
           timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_tipo_investimento = $3 AND id_organizacao = $4
       RETURNING *`,
      [nome, req.user.userId, idTipo, req.user.organizationId]
    );
    if (rowCount === 0) return res.status(404).json({ message: 'Tipo de investimento não encontrado nesta organização.' });
    return res.json(rows[0]);
  } catch (error) {
    console.error('Erro ao atualizar tipo de investimento:', error);
    return res.status(500).json({ message: 'Erro ao atualizar tipo de investimento' });
  }
};

// --- CONTAS (INDEPENDENTES DE CENTRO DE CUSTO + PRESET DINHEIRO FÍSICO) ---
async function queryContasWithLiveBalance(queryable, organizationId) {
  const { rows } = await queryable.query(
    `SELECT c.*,
            (
              COALESCE(c.saldo_inicial, 0)
              + COALESCE((
                  SELECT SUM(
                    CASE
                      WHEN t.tipo = 'receita' THEN t.valor_total
                      WHEN t.tipo = 'despesa' AND (t.modalidade_cartao IS NULL OR t.modalidade_cartao = 'debito') THEN -t.valor_total
                      ELSE 0
                    END
                  )
                  FROM Transacoes t
                  WHERE t.id_organizacao = c.id_organizacao
                    AND t.id_conta = c.id_conta
                    AND t.transacao_status = 'pago'
                ), 0)
            )::DECIMAL(15, 2) AS saldo_atual
     FROM Conta c
     WHERE c.id_organizacao = $1
     ORDER BY c.is_padrao DESC,
              CASE WHEN c.tipo_conta = 'dinheiro' THEN 0 ELSE 1 END,
              c.conta ASC`,
    [organizationId]
  );
  return rows;
}

exports.getContas = async (req, res) => {
  let client;
  try {
    const organizationId = req.user.organizationId;
    const userId = req.user.userId;
    let rows = await queryContasWithLiveBalance(db, organizationId);

    if (rows.length === 0 || !rows.some((r) => r.tipo_conta === 'dinheiro')) {
      client = await db.connect();
      await client.query('BEGIN');
      await ensureDinheiroFisicoPreset(client, organizationId, userId);
      await client.query('COMMIT');
      rows = await queryContasWithLiveBalance(db, organizationId);
    }

    res.json(rows);
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error('Erro ao buscar contas:', error);
    res.status(500).json({ message: 'Erro ao buscar contas' });
  } finally {
    if (client) client.release();
  }
};

exports.createConta = async (req, res) => {
  let client;
  let started = false;
  try {
    const organizationId = req.user.organizationId;
    const userId = req.user.userId;
    const conta = cleanText(req.body?.conta);
    const tipoConta = typeof req.body?.tipo_conta === 'string' && VALID_ACCOUNT_TYPES.has(req.body.tipo_conta)
      ? req.body.tipo_conta
      : 'corrente';
    const saldoInicialRaw = req.body?.saldo_inicial !== undefined && req.body?.saldo_inicial !== ''
      ? Number(req.body.saldo_inicial)
      : 0;
    if (!conta) return res.status(400).json({ message: 'Informe o nome da conta.' });
    if (!Number.isFinite(saldoInicialRaw)) return res.status(400).json({ message: 'Saldo inicial inválido.' });

    const isCash = tipoConta === 'dinheiro';
    const codigoBanco = isCash ? null : cleanOptionalText(req.body?.codigo_banco, 20);
    const banco = isCash ? null : cleanOptionalText(req.body?.banco, 100);
    const agencia = isCash ? null : cleanOptionalText(req.body?.agencia, 20);
    const numConta = isCash ? null : cleanOptionalText(req.body?.num_conta, 50);
    const digito = isCash ? null : cleanOptionalText(req.body?.digito, 10);

    client = await db.connect();
    await client.query('BEGIN');
    started = true;

    const existing = await client.query(
      'SELECT id_conta, is_padrao FROM Conta WHERE id_organizacao = $1 FOR UPDATE',
      [organizationId]
    );
    const makeDefault = req.body?.is_padrao === true || !existing.rows.some((r) => r.is_padrao === true);
    if (makeDefault && existing.rowCount > 0) {
      await client.query(
        'UPDATE Conta SET is_padrao = FALSE WHERE id_organizacao = $1 AND is_padrao = TRUE',
        [organizationId]
      );
    }

    const { rows } = await client.query(
      `INSERT INTO Conta
         (conta, tipo_conta, saldo_inicial, is_padrao, id_cc, codigo_banco, banco, agencia, num_conta, digito, usuario_criacao, id_organizacao)
       VALUES ($1, $2, $3, $4, NULL, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [conta, tipoConta, saldoInicialRaw, makeDefault, codigoBanco, banco, agencia, numConta, digito, userId, organizationId]
    );

    await client.query('COMMIT');
    started = false;
    res.status(201).json({ ...rows[0], saldo_atual: rows[0].saldo_inicial });
  } catch (error) {
    if (started && client) await client.query('ROLLBACK').catch(() => {});
    console.error('Erro ao criar conta:', error);
    res.status(500).json({ message: 'Erro ao criar conta' });
  } finally {
    if (client) client.release();
  }
};

exports.updateConta = async (req, res) => {
  const idConta = cleanOptionalUuid(req.params?.id);
  if (!idConta) return res.status(400).json({ message: 'Identificador de conta inválido.' });

  let client;
  let started = false;
  try {
    const organizationId = req.user.organizationId;
    const userId = req.user.userId;
    const conta = cleanText(req.body?.conta);
    if (!conta) return res.status(400).json({ message: 'Informe o nome da conta.' });

    client = await db.connect();
    await client.query('BEGIN');
    started = true;

    const allAccounts = await client.query(
      'SELECT * FROM Conta WHERE id_organizacao = $1 FOR UPDATE',
      [organizationId]
    );
    const current = allAccounts.rows.find((r) => r.id_conta === idConta);
    if (!current) {
      await client.query('ROLLBACK');
      started = false;
      return res.status(404).json({ message: 'Conta não encontrada nesta organização.' });
    }

    const tipoConta = typeof req.body?.tipo_conta === 'string' && VALID_ACCOUNT_TYPES.has(req.body.tipo_conta)
      ? req.body.tipo_conta
      : (current.tipo_conta || 'corrente');

    if (tipoConta === 'dinheiro') {
      const linkedCards = await client.query(
        'SELECT 1 FROM Cartao WHERE id_conta = $1 AND id_organizacao = $2 LIMIT 1',
        [idConta, organizationId]
      );
      if (linkedCards.rowCount > 0) {
        await client.query('ROLLBACK');
        started = false;
        return res.status(400).json({
          message: 'Esta conta possui cartões vinculados e não pode ser convertida para Dinheiro Físico.'
        });
      }
    }

    const saldoInicial = req.body?.saldo_inicial !== undefined && req.body?.saldo_inicial !== ''
      ? Number(req.body.saldo_inicial)
      : Number(current.saldo_inicial || 0);
    if (!Number.isFinite(saldoInicial)) {
      await client.query('ROLLBACK');
      started = false;
      return res.status(400).json({ message: 'Saldo inicial inválido.' });
    }

    let nextDefault = current.is_padrao === true;
    if (req.body?.is_padrao === true) {
      nextDefault = true;
    } else if (req.body?.is_padrao === false && current.is_padrao === true) {
      await client.query('ROLLBACK');
      started = false;
      return res.status(400).json({
        message: 'A organização deve manter uma conta padrão. Defina outra conta como padrão para substituí-la.'
      });
    }

    if (nextDefault) {
      await client.query(
        'UPDATE Conta SET is_padrao = FALSE WHERE id_organizacao = $1 AND id_conta <> $2 AND is_padrao = TRUE',
        [organizationId, idConta]
      );
    }

    const isCash = tipoConta === 'dinheiro';
    const codigoBanco = isCash ? null : cleanOptionalText(req.body?.codigo_banco, 20);
    const banco = isCash ? null : cleanOptionalText(req.body?.banco, 100);
    const agencia = isCash ? null : cleanOptionalText(req.body?.agencia, 20);
    const numConta = isCash ? null : cleanOptionalText(req.body?.num_conta, 50);
    const digito = isCash ? null : cleanOptionalText(req.body?.digito, 10);

    const { rows } = await client.query(
      `UPDATE Conta
       SET conta = $1,
           tipo_conta = $2,
           saldo_inicial = $3,
           is_padrao = $4,
           id_cc = NULL,
           codigo_banco = $5,
           banco = $6,
           agencia = $7,
           num_conta = $8,
           digito = $9,
           usuario_atualizacao = $10,
           timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_conta = $11 AND id_organizacao = $12
       RETURNING *`,
      [conta, tipoConta, saldoInicial, nextDefault, codigoBanco, banco, agencia, numConta, digito, userId, idConta, organizationId]
    );

    await client.query('COMMIT');
    started = false;
    return res.json(rows[0]);
  } catch (error) {
    if (started && client) await client.query('ROLLBACK').catch(() => {});
    console.error('Erro ao atualizar conta:', error);
    return res.status(500).json({ message: 'Erro ao atualizar conta' });
  } finally {
    if (client) client.release();
  }
};

// --- CARTÕES (DÉBITO, CRÉDITO OU MÚLTIPLO COM SALDOS SEPARADOS) ---
exports.getCartoes = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { rows } = await db.query(
      `SELECT k.*,
              c.conta AS nome_conta,
              c.banco AS banco_conta,
              COALESCE((
                SELECT SUM(t.valor_total)
                FROM Transacoes t
                WHERE t.id_organizacao = k.id_organizacao
                  AND t.id_cartao = k.id_cartao
                  AND t.tipo = 'despesa'
                  AND t.modalidade_cartao = 'debito'
                  AND t.transacao_status = 'pago'
              ), 0)::DECIMAL(15, 2) AS movimentado_debito,
              COALESCE((
                SELECT SUM(t.valor_total)
                FROM Transacoes t
                WHERE t.id_organizacao = k.id_organizacao
                  AND t.id_cartao = k.id_cartao
                  AND t.tipo = 'despesa'
                  AND t.modalidade_cartao = 'credito'
                  AND COALESCE(t.transacao_status, 'pendente') <> 'pago'
              ), 0)::DECIMAL(15, 2) AS fatura_credito_aberta,
              COALESCE((
                SELECT SUM(t.valor_total)
                FROM Transacoes t
                WHERE t.id_organizacao = k.id_organizacao
                  AND t.id_cartao = k.id_cartao
                  AND t.tipo = 'despesa'
                  AND t.modalidade_cartao = 'credito'
              ), 0)::DECIMAL(15, 2) AS movimentado_credito_total
       FROM Cartao k
       JOIN Conta c ON c.id_conta = k.id_conta AND c.id_organizacao = k.id_organizacao
       WHERE k.id_organizacao = $1
       ORDER BY k.ativo DESC, k.nome_cartao ASC`,
      [organizationId]
    );
    const enriched = rows.map((r) => ({
      ...r,
      limite_disponivel: Number((Number(r.limite_credito || 0) - Number(r.fatura_credito_aberta || 0)).toFixed(2))
    }));
    res.json(enriched);
  } catch (error) {
    console.error('Erro ao buscar cartões:', error);
    res.status(500).json({ message: 'Erro ao buscar cartões' });
  }
};

exports.createCartao = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const userId = req.user.userId;
    const idConta = cleanOptionalUuid(req.body?.id_conta);
    const nomeCartao = cleanText(req.body?.nome_cartao);
    const bandeira = cleanOptionalText(req.body?.bandeira, 40);
    const ultimosDigitos = typeof req.body?.ultimos_digitos === 'string' && req.body.ultimos_digitos.trim()
      ? req.body.ultimos_digitos.replace(/\D/g, '').slice(-4) || null
      : null;
    const modalidade = typeof req.body?.modalidade === 'string' && VALID_CARD_MODALITIES.has(req.body.modalidade)
      ? req.body.modalidade
      : null;
    const hasCredit = modalidade === 'credito' || modalidade === 'multiplo';
    const limiteCredito = hasCredit && req.body?.limite_credito !== undefined && req.body?.limite_credito !== ''
      ? Number(req.body.limite_credito)
      : 0;
    const diaFechamento = hasCredit ? optionalDay(req.body?.dia_fechamento) : null;
    const diaVencimento = hasCredit ? optionalDay(req.body?.dia_vencimento) : null;

    if (!idConta || !nomeCartao || !modalidade) {
      return res.status(400).json({ message: 'Informe a conta vinculada, o nome do cartão e a modalidade (débito, crédito ou múltiplo).' });
    }
    if (!Number.isFinite(limiteCredito) || limiteCredito < 0) {
      return res.status(400).json({ message: 'Informe um limite de crédito válido (>= 0).' });
    }
    if (Number.isNaN(diaFechamento) || Number.isNaN(diaVencimento)) {
      return res.status(400).json({ message: 'Os dias de fechamento e vencimento devem estar entre 1 e 31.' });
    }

    const parentAcc = await db.query(
      'SELECT id_conta, tipo_conta FROM Conta WHERE id_conta = $1 AND id_organizacao = $2',
      [idConta, organizationId]
    );
    if (parentAcc.rowCount === 0) {
      return res.status(400).json({ message: 'A conta selecionada não pertence a esta organização.' });
    }
    if (parentAcc.rows[0].tipo_conta === 'dinheiro') {
      return res.status(400).json({ message: 'Contas de Dinheiro Físico não permitem vínculo de cartões.' });
    }

    const { rows } = await db.query(
      `INSERT INTO Cartao
         (id_organizacao, id_conta, nome_cartao, bandeira, ultimos_digitos, modalidade,
          limite_credito, dia_fechamento, dia_vencimento, ativo, usuario_criacao)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, $10)
       RETURNING *`,
      [
        organizationId, idConta, nomeCartao, bandeira, ultimosDigitos, modalidade,
        limiteCredito, diaFechamento, diaVencimento, userId
      ]
    );
    res.status(201).json({
      ...rows[0],
      movimentado_debito: '0.00',
      fatura_credito_aberta: '0.00',
      movimentado_credito_total: '0.00',
      limite_disponivel: Number(limiteCredito)
    });
  } catch (error) {
    console.error('Erro ao criar cartão:', error);
    res.status(500).json({ message: 'Erro ao criar cartão' });
  }
};

exports.updateCartao = async (req, res) => {
  const idCartao = cleanOptionalUuid(req.params?.id);
  if (!idCartao) return res.status(400).json({ message: 'Identificador de cartão inválido.' });

  try {
    const organizationId = req.user.organizationId;
    const userId = req.user.userId;

    const currentRes = await db.query(
      'SELECT * FROM Cartao WHERE id_cartao = $1 AND id_organizacao = $2',
      [idCartao, organizationId]
    );
    if (currentRes.rowCount === 0) {
      return res.status(404).json({ message: 'Cartão não encontrado nesta organização.' });
    }
    const current = currentRes.rows[0];

    const idConta = req.body?.id_conta ? cleanOptionalUuid(req.body.id_conta) : current.id_conta;
    const nomeCartao = cleanText(req.body?.nome_cartao || current.nome_cartao);
    const bandeira = req.body?.bandeira !== undefined ? cleanOptionalText(req.body.bandeira, 40) : current.bandeira;
    const ultimosDigitos = req.body?.ultimos_digitos !== undefined
      ? (String(req.body.ultimos_digitos || '').replace(/\D/g, '').slice(-4) || null)
      : current.ultimos_digitos;
    const modalidade = typeof req.body?.modalidade === 'string' && VALID_CARD_MODALITIES.has(req.body.modalidade)
      ? req.body.modalidade
      : current.modalidade;
    const hasCredit = modalidade === 'credito' || modalidade === 'multiplo';
    const limiteCredito = hasCredit
      ? (req.body?.limite_credito !== undefined && req.body?.limite_credito !== '' ? Number(req.body.limite_credito) : Number(current.limite_credito || 0))
      : 0;
    const diaFechamento = hasCredit
      ? (req.body?.dia_fechamento !== undefined ? optionalDay(req.body.dia_fechamento) : current.dia_fechamento)
      : null;
    const diaVencimento = hasCredit
      ? (req.body?.dia_vencimento !== undefined ? optionalDay(req.body.dia_vencimento) : current.dia_vencimento)
      : null;
    const ativo = typeof req.body?.ativo === 'boolean' ? req.body.ativo : current.ativo;

    if (!idConta || !nomeCartao) {
      return res.status(400).json({ message: 'Informe conta e nome do cartão válidos.' });
    }
    if (!Number.isFinite(limiteCredito) || limiteCredito < 0) {
      return res.status(400).json({ message: 'Limite de crédito inválido.' });
    }
    if (Number.isNaN(diaFechamento) || Number.isNaN(diaVencimento)) {
      return res.status(400).json({ message: 'Dias de fechamento/vencimento devem estar entre 1 e 31.' });
    }

    const parentAcc = await db.query(
      'SELECT id_conta, tipo_conta FROM Conta WHERE id_conta = $1 AND id_organizacao = $2',
      [idConta, organizationId]
    );
    if (parentAcc.rowCount === 0) {
      return res.status(400).json({ message: 'A conta selecionada não pertence a esta organização.' });
    }
    if (parentAcc.rows[0].tipo_conta === 'dinheiro') {
      return res.status(400).json({ message: 'Contas de Dinheiro Físico não permitem vínculo de cartões.' });
    }

    const { rows } = await db.query(
      `UPDATE Cartao
       SET id_conta = $1,
           nome_cartao = $2,
           bandeira = $3,
           ultimos_digitos = $4,
           modalidade = $5,
           limite_credito = $6,
           dia_fechamento = $7,
           dia_vencimento = $8,
           ativo = $9,
           usuario_atualizacao = $10,
           timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_cartao = $11 AND id_organizacao = $12
       RETURNING *`,
      [
        idConta, nomeCartao, bandeira, ultimosDigitos, modalidade,
        limiteCredito, diaFechamento, diaVencimento, ativo, userId, idCartao, organizationId
      ]
    );
    return res.json(rows[0]);
  } catch (error) {
    console.error('Erro ao atualizar cartão:', error);
    return res.status(500).json({ message: 'Erro ao atualizar cartão' });
  }
};

// --- METAS ---
exports.getMetas = async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT m.*,
              c.nome_categoria AS categoria_vinculada
       FROM Metas m
       LEFT JOIN Categoria c ON c.id_categoria = m.id_categoria AND c.id_organizacao = m.id_organizacao
       WHERE m.id_organizacao = $1
       ORDER BY
         CASE WHEN m.status_meta = 'em_andamento' THEN 0 WHEN m.status_meta = 'pausada' THEN 1 ELSE 2 END ASC,
         m.data_alvo ASC NULLS LAST,
         m.timestamp_criacao DESC`,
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
    const organizationId = req.user.organizationId;
    const nomeMeta = cleanText(req.body?.nome_meta || req.body?.nome, 100);
    const valorAlvo = Number(req.body?.valor_alvo ?? req.body?.alvo);
    const saldoRaw = Number(req.body?.saldo_acumulado ?? req.body?.atual ?? 0);
    const saldoAcumulado = Number.isFinite(saldoRaw) && saldoRaw >= 0 ? Number(saldoRaw.toFixed(2)) : 0;
    const dataAlvo = typeof req.body?.data_alvo === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.data_alvo)
      ? req.body.data_alvo
      : null;
    const idCategoria = cleanOptionalUuid(req.body?.id_categoria);
    const observacao = cleanOptionalText(req.body?.observacao, 255);

    if (!nomeMeta || !Number.isFinite(valorAlvo) || valorAlvo <= 0) {
      return res.status(400).json({ message: 'Informe um nome e um valor alvo positivo para a meta.' });
    }
    if (req.body?.id_categoria && !idCategoria) {
      return res.status(400).json({ message: 'Categoria vinculada inválida.' });
    }
    if (!await ensureTenantLink('Categoria', 'id_categoria', idCategoria, organizationId)) {
      return res.status(400).json({ message: 'A categoria vinculada não pertence a esta organização.' });
    }

    const defaultStatus = saldoAcumulado >= valorAlvo ? 'concluida' : 'em_andamento';
    const statusMeta = ['em_andamento', 'concluida', 'pausada'].includes(req.body?.status_meta)
      ? req.body.status_meta
      : defaultStatus;

    const { rows } = await db.query(
      `INSERT INTO Metas
         (id_organizacao, usuario_criacao, id_categoria, nome_meta, valor_alvo, saldo_acumulado, data_alvo, status_meta, observacao)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        organizationId,
        req.user.userId,
        idCategoria,
        nomeMeta,
        Number(valorAlvo.toFixed(2)),
        saldoAcumulado,
        dataAlvo,
        statusMeta,
        observacao
      ]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Erro ao criar meta:', error);
    res.status(500).json({ message: 'Erro ao criar meta' });
  }
};

exports.updateMeta = async (req, res) => {
  const idMeta = cleanOptionalUuid(req.params?.id);
  if (!idMeta) return res.status(400).json({ message: 'Identificador de meta inválido.' });

  let client;
  let started = false;
  try {
    const organizationId = req.user.organizationId;
    const userId = req.user.userId;
    const body = req.body || {};

    client = await db.connect();
    await client.query('BEGIN');
    started = true;

    const cur = await client.query(
      'SELECT * FROM Metas WHERE id_meta = $1 AND id_organizacao = $2 FOR UPDATE',
      [idMeta, organizationId]
    );
    if (cur.rowCount === 0) {
      await client.query('ROLLBACK');
      started = false;
      return res.status(404).json({ message: 'Meta não encontrada nesta organização.' });
    }
    const row = cur.rows[0];

    const nomeMeta = body.nome_meta !== undefined || body.nome !== undefined
      ? cleanText(body.nome_meta || body.nome, 100)
      : row.nome_meta;
    const valorAlvo = body.valor_alvo !== undefined || body.alvo !== undefined
      ? Number(body.valor_alvo ?? body.alvo)
      : Number(row.valor_alvo);

    if (!nomeMeta || !Number.isFinite(valorAlvo) || valorAlvo <= 0) {
      await client.query('ROLLBACK');
      started = false;
      return res.status(400).json({ message: 'Informe um nome e valor alvo positivo válidos.' });
    }

    let nextSaldo = Number(row.saldo_acumulado || 0);
    if (body.aporte_delta !== undefined) {
      const delta = Number(body.aporte_delta);
      if (!Number.isFinite(delta) || delta === 0) {
        await client.query('ROLLBACK');
        started = false;
        return res.status(400).json({ message: 'Informe um valor numérico diferente de zero para o aporte/resgate.' });
      }
      nextSaldo = Math.max(0, Number((nextSaldo + delta).toFixed(2)));
    } else if (body.saldo_acumulado !== undefined || body.atual !== undefined) {
      const rawSaldo = Number(body.saldo_acumulado ?? body.atual);
      if (!Number.isFinite(rawSaldo) || rawSaldo < 0) {
        await client.query('ROLLBACK');
        started = false;
        return res.status(400).json({ message: 'O saldo acumulado não pode ser negativo.' });
      }
      nextSaldo = Number(rawSaldo.toFixed(2));
    }

    const nextDataAlvo = body.data_alvo !== undefined
      ? (typeof body.data_alvo === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.data_alvo) ? body.data_alvo : null)
      : row.data_alvo;

    const nextIdCategoria = body.id_categoria !== undefined
      ? cleanOptionalUuid(body.id_categoria)
      : row.id_categoria;
    if (body.id_categoria && !nextIdCategoria) {
      await client.query('ROLLBACK');
      started = false;
      return res.status(400).json({ message: 'Categoria vinculada inválida.' });
    }
    if (nextIdCategoria) {
      const catCheck = await client.query(
        'SELECT 1 FROM Categoria WHERE id_categoria = $1 AND id_organizacao = $2',
        [nextIdCategoria, organizationId]
      );
      if (catCheck.rowCount === 0) {
        await client.query('ROLLBACK');
        started = false;
        return res.status(400).json({ message: 'A categoria vinculada não pertence a esta organização.' });
      }
    }

    const nextObs = body.observacao !== undefined
      ? cleanOptionalText(body.observacao, 255)
      : row.observacao;

    let nextStatus = row.status_meta || 'em_andamento';
    if (['em_andamento', 'concluida', 'pausada'].includes(body.status_meta)) {
      nextStatus = body.status_meta;
    } else if (nextSaldo >= valorAlvo) {
      nextStatus = 'concluida';
    } else if (nextStatus === 'concluida' && nextSaldo < valorAlvo) {
      nextStatus = 'em_andamento';
    }

    const updated = await client.query(
      `UPDATE Metas
       SET nome_meta = $1,
           valor_alvo = $2,
           saldo_acumulado = $3,
           data_alvo = $4,
           id_categoria = $5,
           status_meta = $6,
           observacao = $7,
           usuario_atualizacao = $8,
           timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_meta = $9 AND id_organizacao = $10
       RETURNING *`,
      [
        nomeMeta,
        Number(valorAlvo.toFixed(2)),
        nextSaldo,
        nextDataAlvo,
        nextIdCategoria,
        nextStatus,
        nextObs,
        userId,
        idMeta,
        organizationId
      ]
    );

    await client.query('COMMIT');
    started = false;
    return res.json(updated.rows[0]);
  } catch (error) {
    if (started && client) await client.query('ROLLBACK').catch(() => {});
    console.error('Erro ao atualizar meta:', error);
    return res.status(500).json({ message: 'Erro ao atualizar meta' });
  } finally {
    if (client) client.release();
  }
};

exports.deleteMeta = async (req, res) => {
  const idMeta = cleanOptionalUuid(req.params?.id);
  if (!idMeta) return res.status(400).json({ message: 'Identificador de meta inválido.' });

  try {
    const del = await db.query(
      'DELETE FROM Metas WHERE id_meta = $1 AND id_organizacao = $2 RETURNING id_meta',
      [idMeta, req.user.organizationId]
    );
    if (del.rowCount === 0) {
      return res.status(404).json({ message: 'Meta não encontrada nesta organização.' });
    }
    return res.json({ deletedId: idMeta, message: 'Meta excluída com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir meta:', error);
    return res.status(500).json({ message: 'Erro ao excluir meta' });
  }
};

// --- BASE DE BANCOS (28 INSTITUIÇÕES COM COMPE, ISPB E SWIFT/BIC + ATUALIZÁVEL) ---
exports.getBancos = async (req, res) => {
  try {
    let { rows } = await db.query(
      `SELECT compe, ispb, nome_curto, nome_completo, swift_bic, timestamp_atualizacao
       FROM Bancos
       ORDER BY LPAD(BTRIM(compe), 3, '0') ASC, nome_completo ASC`
    );
    if (rows.length < CURATED_BRAZILIAN_BANKS.length) {
      await upsertCuratedBanks(db);
      const refreshed = await db.query(
        `SELECT compe, ispb, nome_curto, nome_completo, swift_bic, timestamp_atualizacao
         FROM Bancos
         ORDER BY LPAD(BTRIM(compe), 3, '0') ASC, nome_completo ASC`
      );
      rows = refreshed.rows;
    }
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar lista de bancos:', error);
    res.status(500).json({ message: 'Erro ao buscar lista de bancos' });
  }
};

exports.upsertBanco = async (req, res) => {
  try {
    const rawCompe = String(req.params?.compe || req.body?.compe || '').trim();
    const normalizedCompe = /^\d{1,3}$/.test(rawCompe)
      ? rawCompe.padStart(3, '0')
      : rawCompe.slice(0, 10).toUpperCase();
    const rawIspb = String(req.body?.ispb || '').replace(/\D/g, '');
    const ispb = rawIspb ? rawIspb.padStart(8, '0').slice(0, 8) : '';
    const nomeCompleto = cleanText(req.body?.nome_completo, 255);
    const nomeCurto = cleanOptionalText(req.body?.nome_curto, 100) || nomeCompleto.slice(0, 100);
    const swiftBic = cleanOptionalText(req.body?.swift_bic, 100);

    if (!normalizedCompe || !/^[A-Z0-9]{1,10}$/.test(normalizedCompe)) {
      return res.status(400).json({ message: 'Informe um código COMPE válido (ex: 001, 260, 341).' });
    }
    if (!/^\d{8}$/.test(ispb)) {
      return res.status(400).json({ message: 'Informe um código ISPB válido de 8 dígitos numéricos.' });
    }
    if (!nomeCompleto) {
      return res.status(400).json({ message: 'Informe o nome da instituição financeira.' });
    }

    const { rows } = await db.query(
      `INSERT INTO Bancos (compe, ispb, nome_curto, nome_completo, swift_bic, timestamp_atualizacao)
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
       ON CONFLICT (compe) DO UPDATE
       SET ispb = EXCLUDED.ispb,
           nome_curto = EXCLUDED.nome_curto,
           nome_completo = EXCLUDED.nome_completo,
           swift_bic = EXCLUDED.swift_bic,
           timestamp_atualizacao = CURRENT_TIMESTAMP
       RETURNING compe, ispb, nome_curto, nome_completo, swift_bic, timestamp_atualizacao`,
      [normalizedCompe, ispb, nomeCurto, nomeCompleto, swiftBic]
    );
    return res.status(req.params?.compe ? 200 : 201).json(rows[0]);
  } catch (error) {
    console.error('Erro ao salvar instituição bancária:', error);
    return res.status(500).json({ message: 'Erro ao salvar instituição bancária' });
  }
};

exports.syncBancos = async (req, res) => {
  let client;
  let started = false;
  try {
    client = await db.connect();
    await client.query('BEGIN');
    started = true;

    // Always ensure the 28 curated institutions with SWIFT/BIC are up to date
    await upsertCuratedBanks(client);

    let externalImported = 0;
    let externalSource = 'curated';

    if (process.env.SKIP_EXTERNAL_BANK_SYNC !== 'true') {
      try {
        const response = await fetch('https://brasilapi.com.br/api/banks/v1', {
          signal: AbortSignal.timeout(5000)
        });
        if (response.ok) {
          const list = await response.json();
          if (Array.isArray(list)) {
            externalSource = 'brasilapi+curated';
            for (const item of list) {
              if (item?.code == null || !item?.ispb || !item?.fullName) continue;
              const compe = String(item.code).trim().padStart(3, '0').slice(0, 10);
              const ispb = String(item.ispb).replace(/\D/g, '').padStart(8, '0').slice(0, 8);
              if (!/^\d{3,}$/.test(compe) || !/^\d{8}$/.test(ispb)) continue;
              const nomeCurto = String(item.name || item.fullName).trim().slice(0, 100);
              const nomeCompleto = String(item.fullName).trim().slice(0, 255);
              await client.query(
                `INSERT INTO Bancos (compe, ispb, nome_curto, nome_completo, timestamp_atualizacao)
                 VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
                 ON CONFLICT (compe) DO UPDATE
                 SET ispb = COALESCE(Bancos.ispb, EXCLUDED.ispb),
                     nome_curto = COALESCE(Bancos.nome_curto, EXCLUDED.nome_curto),
                     nome_completo = COALESCE(Bancos.nome_completo, EXCLUDED.nome_completo),
                     timestamp_atualizacao = CURRENT_TIMESTAMP`,
                [compe, ispb, nomeCurto, nomeCompleto]
              );
              externalImported++;
            }
          }
        }
      } catch (fetchErr) {
        console.warn('Sincronização externa BrasilAPI indisponível, mantendo catálogo oficial interno:', fetchErr.message);
      }
    }

    await client.query('COMMIT');
    started = false;

    const countRes = await db.query('SELECT COUNT(*)::int AS total FROM Bancos');
    return res.json({
      total: countRes.rows[0].total,
      source: externalSource,
      externalImported,
      message: externalImported > 0
        ? `Base atualizada com sucesso (${countRes.rows[0].total} instituições sincronizadas via BACEN/STR + catálogo SWIFT).`
        : `Catálogo oficial verificado e atualizado (${countRes.rows[0].total} instituições com COMPE, ISPB e SWIFT/BIC).`
    });
  } catch (error) {
    if (started && client) await client.query('ROLLBACK').catch(() => {});
    console.error('Erro ao sincronizar base de bancos:', error);
    return res.status(500).json({ message: 'Erro ao sincronizar base de bancos' });
  } finally {
    if (client) client.release();
  }
};
