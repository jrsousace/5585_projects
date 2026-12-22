require('dotenv').config();
const db = require('../config/db');

async function migratePlanningAndGoals() {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    // 1. Garante colunas e restrições da tabela Orcamentos
    await client.query(`
      CREATE TABLE IF NOT EXISTS Orcamentos (
        id_orcamento UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        id_organizacao UUID NOT NULL REFERENCES Organizacoes(id_organizacao),
        usuario_criacao UUID REFERENCES Usuarios(id_usuario) ON DELETE SET NULL,
        usuario_atualizacao UUID REFERENCES Usuarios(id_usuario) ON DELETE SET NULL,
        id_categoria UUID NOT NULL REFERENCES Categoria(id_categoria) ON DELETE CASCADE,
        natureza VARCHAR(20) NOT NULL DEFAULT 'despesa',
        valor_limite DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
        competencia VARCHAR(7),
        timestamp_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        timestamp_atualizacao TIMESTAMP
      );
    `);

    await client.query(`
      ALTER TABLE Orcamentos
        ADD COLUMN IF NOT EXISTS usuario_atualizacao UUID REFERENCES Usuarios(id_usuario) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS natureza VARCHAR(20) NOT NULL DEFAULT 'despesa';
    `);

    // Normaliza eventuais competências antigas 'MM-YYYY' -> 'YYYY-MM'
    await client.query(`
      UPDATE Orcamentos
      SET competencia = SUBSTRING(competencia FROM 4 FOR 4) || '-' || SUBSTRING(competencia FROM 1 FOR 2)
      WHERE competencia ~ '^(0[1-9]|1[0-2])-[0-9]{4}$';
    `);

    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_orcamentos_natureza') THEN
          ALTER TABLE Orcamentos ADD CONSTRAINT chk_orcamentos_natureza
            CHECK (natureza IN ('receita', 'despesa'));
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_orcamentos_valor_positivo') THEN
          ALTER TABLE Orcamentos ADD CONSTRAINT chk_orcamentos_valor_positivo
            CHECK (valor_limite >= 0);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_orcamentos_competencia_iso') THEN
          ALTER TABLE Orcamentos ADD CONSTRAINT chk_orcamentos_competencia_iso
            CHECK (competencia IS NULL OR competencia ~ '^[0-9]{4}-(0[1-9]|1[0-2])$');
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_orcamento_categoria_organizacao') THEN
          ALTER TABLE Orcamentos ADD CONSTRAINT fk_orcamento_categoria_organizacao
            FOREIGN KEY (id_categoria, id_organizacao)
            REFERENCES Categoria(id_categoria, id_organizacao) ON DELETE CASCADE;
        END IF;
      END $$;
    `);

    // Remove eventuais duplicidades antigas antes de criar os índices únicos parciais
    await client.query(`
      DELETE FROM Orcamentos a
      USING Orcamentos b
      WHERE a.id_orcamento < b.id_orcamento
        AND a.id_organizacao = b.id_organizacao
        AND a.id_categoria = b.id_categoria
        AND a.competencia IS NULL
        AND b.competencia IS NULL;
    `);
    await client.query(`
      DELETE FROM Orcamentos a
      USING Orcamentos b
      WHERE a.id_orcamento < b.id_orcamento
        AND a.id_organizacao = b.id_organizacao
        AND a.id_categoria = b.id_categoria
        AND a.competencia IS NOT NULL
        AND a.competencia = b.competencia;
    `);

    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_orcamentos_base_cat_org
        ON Orcamentos(id_organizacao, id_categoria) WHERE competencia IS NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_orcamentos_mes_cat_org
        ON Orcamentos(id_organizacao, id_categoria, competencia) WHERE competencia IS NOT NULL;
    `);

    // 2. Evolui tabela Metas com vínculo opcional de categoria, observação e status tipado
    await client.query(`
      ALTER TABLE Metas
        ADD COLUMN IF NOT EXISTS usuario_atualizacao UUID REFERENCES Usuarios(id_usuario) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS id_categoria UUID REFERENCES Categoria(id_categoria) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS observacao VARCHAR(255);
    `);

    await client.query(`
      UPDATE Metas
      SET status_meta = 'em_andamento'
      WHERE status_meta IS NULL OR status_meta NOT IN ('em_andamento', 'concluida', 'pausada');
    `);

    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_metas_status') THEN
          ALTER TABLE Metas ADD CONSTRAINT chk_metas_status
            CHECK (status_meta IN ('em_andamento', 'concluida', 'pausada'));
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_meta_categoria_organizacao') THEN
          ALTER TABLE Metas ADD CONSTRAINT fk_meta_categoria_organizacao
            FOREIGN KEY (id_categoria, id_organizacao)
            REFERENCES Categoria(id_categoria, id_organizacao) ON DELETE SET NULL;
        END IF;
      END $$;
    `);

    await client.query('COMMIT');
    console.log('Migração Orcamentos & Metas (Planejamento por Competência) aplicada com sucesso.');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Erro na migração Orcamentos & Metas:', error);
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  migratePlanningAndGoals()
    .then(() => db.end())
    .catch(async () => {
      await db.end().catch(() => {});
      process.exit(1);
    });
}

module.exports = { migratePlanningAndGoals };
