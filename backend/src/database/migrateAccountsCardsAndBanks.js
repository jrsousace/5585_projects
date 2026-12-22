require('dotenv').config();
const db = require('../config/db');
const { upsertCuratedBanks, ensureDinheiroFisicoPreset } = require('../utils/banksCatalog');

async function migrateAccountsCardsAndBanks() {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    // 1. Bancos: add swift_bic column and seed/update all 28 curated institutions
    await client.query(`
      ALTER TABLE Bancos
      ADD COLUMN IF NOT EXISTS swift_bic VARCHAR(100)
    `);
    await upsertCuratedBanks(client);

    // 2. Conta: add tipo_conta, saldo_inicial, is_padrao; decouple id_cc
    await client.query(`
      ALTER TABLE Conta
      ADD COLUMN IF NOT EXISTS tipo_conta VARCHAR(30) NOT NULL DEFAULT 'corrente',
      ADD COLUMN IF NOT EXISTS saldo_inicial DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
      ADD COLUMN IF NOT EXISTS is_padrao BOOLEAN NOT NULL DEFAULT FALSE
    `);

    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_conta_tipo_conta') THEN
          ALTER TABLE Conta ADD CONSTRAINT chk_conta_tipo_conta
            CHECK (tipo_conta IN ('dinheiro', 'corrente', 'poupanca', 'pagamento', 'investimento'));
        END IF;
      END $$;
    `);

    // Domestic finance rule: Accounts do not need to be tied to a cost center
    await client.query(`UPDATE Conta SET id_cc = NULL WHERE id_cc IS NOT NULL`);

    // 3. Cartao table
    await client.query(`
      CREATE TABLE IF NOT EXISTS Cartao (
        id_cartao UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        id_organizacao UUID NOT NULL REFERENCES Organizacoes(id_organizacao),
        id_conta UUID NOT NULL REFERENCES Conta(id_conta) ON DELETE CASCADE,
        nome_cartao VARCHAR(100) NOT NULL,
        bandeira VARCHAR(40),
        ultimos_digitos VARCHAR(4),
        modalidade VARCHAR(20) NOT NULL DEFAULT 'multiplo'
          CHECK (modalidade IN ('debito', 'credito', 'multiplo')),
        limite_credito DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
        dia_fechamento INT CHECK (dia_fechamento IS NULL OR (dia_fechamento BETWEEN 1 AND 31)),
        dia_vencimento INT CHECK (dia_vencimento IS NULL OR (dia_vencimento BETWEEN 1 AND 31)),
        ativo BOOLEAN NOT NULL DEFAULT TRUE,
        timestamp_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        usuario_criacao UUID REFERENCES Usuarios(id_usuario),
        timestamp_atualizacao TIMESTAMP,
        usuario_atualizacao UUID REFERENCES Usuarios(id_usuario)
      )
    `);

    await client.query(`CREATE INDEX IF NOT EXISTS idx_cartoes_organizacao ON Cartao(id_organizacao)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_cartoes_conta ON Cartao(id_conta)`);
    await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_cartao_id_organizacao ON Cartao(id_cartao, id_organizacao)`);

    // 4. Transacoes: add id_cartao and modalidade_cartao
    await client.query(`
      ALTER TABLE Transacoes
      ADD COLUMN IF NOT EXISTS id_cartao UUID REFERENCES Cartao(id_cartao),
      ADD COLUMN IF NOT EXISTS modalidade_cartao VARCHAR(20)
    `);

    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_transacoes_modalidade_cartao') THEN
          ALTER TABLE Transacoes ADD CONSTRAINT chk_transacoes_modalidade_cartao
            CHECK (modalidade_cartao IS NULL OR modalidade_cartao IN ('debito', 'credito'));
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_cartao_conta_organizacao') THEN
          ALTER TABLE Cartao ADD CONSTRAINT fk_cartao_conta_organizacao
            FOREIGN KEY (id_conta, id_organizacao) REFERENCES Conta(id_conta, id_organizacao) ON DELETE CASCADE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_transacoes_cartao_organizacao') THEN
          ALTER TABLE Transacoes ADD CONSTRAINT fk_transacoes_cartao_organizacao
            FOREIGN KEY (id_cartao, id_organizacao) REFERENCES Cartao(id_cartao, id_organizacao);
        END IF;
      END $$;
    `);

    // 5. Ensure single default account per organization & preset 'Dinheiro Físico' (no card)
    const orgsRes = await client.query(`
      SELECT o.id_organizacao,
             (SELECT u.id_usuario FROM Usuarios u WHERE u.id_organizacao = o.id_organizacao ORDER BY u.timestamp_criacao ASC LIMIT 1) AS owner_id
      FROM Organizacoes o
    `);
    for (const org of orgsRes.rows) {
      await ensureDinheiroFisicoPreset(client, org.id_organizacao, org.owner_id);
    }

    await client.query(`
      WITH ranked AS (
        SELECT id_conta,
               ROW_NUMBER() OVER (
                 PARTITION BY id_organizacao
                 ORDER BY CASE WHEN tipo_conta = 'dinheiro' THEN 0 ELSE 1 END,
                          timestamp_criacao ASC,
                          id_conta ASC
               ) AS rn
        FROM Conta
        WHERE is_padrao = TRUE
      )
      UPDATE Conta c
      SET is_padrao = FALSE
      FROM ranked r
      WHERE c.id_conta = r.id_conta AND r.rn > 1
    `);

    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_conta_padrao_org
      ON Conta(id_organizacao)
      WHERE is_padrao = TRUE
    `);

    await client.query('COMMIT');
    console.log(`Migração Contas (Dinheiro Físico), Cartões (Débito/Crédito) e 28 Bancos SWIFT concluída em ${orgsRes.rowCount} organizações.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  migrateAccountsCardsAndBanks()
    .then(() => db.end())
    .catch(async (error) => {
      console.error('Erro na migração de Contas, Cartões e Bancos:', error.message);
      await db.end().catch(() => {});
      process.exit(1);
    });
}

module.exports = { migrateAccountsCardsAndBanks };
