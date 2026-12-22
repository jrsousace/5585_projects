require('dotenv').config();
const db = require('../config/db');
const { applyPessoalPresetToOrganization } = require('../utils/pessoalPresetTaxonomy');

async function migrateCostCenterDefault() {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    await client.query(`
      ALTER TABLE Centro_Custo
      ADD COLUMN IF NOT EXISTS is_padrao BOOLEAN NOT NULL DEFAULT FALSE
    `);

    // Remove auto-generated secondary presets ('Operação Cozinha / Empresa', 'MEI / Empresa') ONLY when unused
    await client.query(`
      DELETE FROM Centro_Custo cc
      WHERE cc.centro_custo IN ('Operação Cozinha / Empresa', 'MEI / Empresa')
        AND cc.is_padrao = FALSE
        AND NOT EXISTS (SELECT 1 FROM Grupo g WHERE g.id_cc = cc.id_cc)
        AND NOT EXISTS (SELECT 1 FROM Conta c WHERE c.id_cc = cc.id_cc)
    `);

    // Ensure every existing organization has at least 'Pessoal' if it has zero cost centers
    await client.query(`
      INSERT INTO Centro_Custo (id_organizacao, centro_custo, is_padrao, usuario_criacao)
      SELECT o.id_organizacao,
             'Pessoal',
             TRUE,
             (SELECT u.id_usuario FROM Usuarios u WHERE u.id_organizacao = o.id_organizacao ORDER BY u.timestamp_criacao ASC LIMIT 1)
      FROM Organizacoes o
      WHERE NOT EXISTS (
        SELECT 1 FROM Centro_Custo cc WHERE cc.id_organizacao = o.id_organizacao
      )
    `);

    // If an organization somehow had multiple is_padrao = TRUE rows, keep only one
    await client.query(`
      WITH ranked AS (
        SELECT id_cc,
               ROW_NUMBER() OVER (
                 PARTITION BY id_organizacao
                 ORDER BY CASE WHEN LOWER(BTRIM(centro_custo)) = 'pessoal' THEN 0 ELSE 1 END,
                          timestamp_criacao ASC,
                          id_cc ASC
               ) AS rn
        FROM Centro_Custo
        WHERE is_padrao = TRUE
      )
      UPDATE Centro_Custo cc
      SET is_padrao = FALSE
      FROM ranked r
      WHERE cc.id_cc = r.id_cc AND r.rn > 1
    `);

    // For organizations with no default cost center yet, mark 'Pessoal' (or oldest) as default
    await client.query(`
      WITH chosen AS (
        SELECT DISTINCT ON (cc.id_organizacao) cc.id_cc
        FROM Centro_Custo cc
        WHERE NOT EXISTS (
          SELECT 1 FROM Centro_Custo d
          WHERE d.id_organizacao = cc.id_organizacao AND d.is_padrao = TRUE
        )
        ORDER BY cc.id_organizacao,
                 CASE WHEN LOWER(BTRIM(cc.centro_custo)) = 'pessoal' THEN 0 ELSE 1 END,
                 cc.timestamp_criacao ASC,
                 cc.id_cc ASC
      )
      UPDATE Centro_Custo cc
      SET is_padrao = TRUE
      FROM chosen ch
      WHERE cc.id_cc = ch.id_cc
    `);

    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_centro_custo_padrao_org
      ON Centro_Custo(id_organizacao)
      WHERE is_padrao = TRUE
    `);

    const orgsRes = await client.query(`
      SELECT o.id_organizacao,
             (SELECT u.id_usuario FROM Usuarios u WHERE u.id_organizacao = o.id_organizacao ORDER BY u.timestamp_criacao ASC LIMIT 1) AS owner_id
      FROM Organizacoes o
    `);
    for (const org of orgsRes.rows) {
      await applyPessoalPresetToOrganization(client, org.id_organizacao, org.owner_id);
    }

    await client.query('COMMIT');
    console.log(`Migração Centro_Custo padrão (Pessoal) + 7 grupos / 51 categorias aplicada em ${orgsRes.rowCount} organizações.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  migrateCostCenterDefault()
    .then(() => db.end())
    .catch(async (error) => {
      console.error('Erro na migração de Centro_Custo padrão:', error.message);
      await db.end().catch(() => {});
      process.exit(1);
    });
}

module.exports = { migrateCostCenterDefault };
