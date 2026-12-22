require('dotenv').config();
const db = require('../config/db');

async function migrateOcrDocuments() {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    await client.query(`
      CREATE TABLE IF NOT EXISTS Documentos_Importados (
        id_documento UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        id_organizacao UUID NOT NULL REFERENCES Organizacoes(id_organizacao),
        usuario_criacao UUID REFERENCES Usuarios(id_usuario),
        tipo_documento VARCHAR(40) NOT NULL
          CHECK (tipo_documento IN ('cartao', 'consumo', 'nota_fiscal', 'extrato', 'contracheque')),
        nome_arquivo VARCHAR(255) NOT NULL,
        hash_sha256 CHAR(64) NOT NULL,
        emissor VARCHAR(160),
        competencia VARCHAR(7),
        data_vencimento DATE,
        valor_total_declarado DECIMAL(15, 2),
        valor_total_importado DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
        qtd_itens INT NOT NULL DEFAULT 0,
        id_conta UUID REFERENCES Conta(id_conta),
        id_cartao UUID REFERENCES Cartao(id_cartao),
        modalidade_cartao VARCHAR(20) CHECK (modalidade_cartao IS NULL OR modalidade_cartao IN ('debito', 'credito')),
        status_documento VARCHAR(30) NOT NULL DEFAULT 'importado'
          CHECK (status_documento IN ('importado', 'pago', 'estornado')),
        motor_ocr VARCHAR(40) NOT NULL DEFAULT 'gemini-2.5-flash',
        timestamp_criacao TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      ALTER TABLE Transacoes
      ADD COLUMN IF NOT EXISTS id_documento_importado UUID REFERENCES Documentos_Importados(id_documento) ON DELETE SET NULL
    `);

    await client.query(`CREATE INDEX IF NOT EXISTS idx_documentos_importados_org ON Documentos_Importados(id_organizacao, timestamp_criacao DESC)`);
    await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_documento_importado_id_org ON Documentos_Importados(id_documento, id_organizacao)`);
    await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_documento_hash_ativo_org ON Documentos_Importados(id_organizacao, hash_sha256) WHERE status_documento <> 'estornado'`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_transacoes_documento_importado ON Transacoes(id_documento_importado) WHERE id_documento_importado IS NOT NULL`);

    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_documento_conta_organizacao') THEN
          ALTER TABLE Documentos_Importados ADD CONSTRAINT fk_documento_conta_organizacao
            FOREIGN KEY (id_conta, id_organizacao) REFERENCES Conta(id_conta, id_organizacao);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_documento_cartao_organizacao') THEN
          ALTER TABLE Documentos_Importados ADD CONSTRAINT fk_documento_cartao_organizacao
            FOREIGN KEY (id_cartao, id_organizacao) REFERENCES Cartao(id_cartao, id_organizacao);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_transacoes_documento_organizacao') THEN
          ALTER TABLE Transacoes ADD CONSTRAINT fk_transacoes_documento_organizacao
            FOREIGN KEY (id_documento_importado, id_organizacao) REFERENCES Documentos_Importados(id_documento, id_organizacao);
        END IF;
      END $$;
    `);

    await client.query('COMMIT');
    console.log('Migração Documentos_Importados (OCR & Lotes) aplicada com sucesso.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  migrateOcrDocuments()
    .then(() => db.end())
    .catch(async (error) => {
      console.error('Erro na migração de Documentos_Importados:', error.message);
      await db.end().catch(() => {});
      process.exit(1);
    });
}

module.exports = { migrateOcrDocuments };
