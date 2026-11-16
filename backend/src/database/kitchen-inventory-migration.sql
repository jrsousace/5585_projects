CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS Kitchen_Produtos (
    id_produto UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    id_organizacao UUID NOT NULL REFERENCES Organizacoes(id_organizacao) ON DELETE CASCADE,
    nome VARCHAR(80) NOT NULL,
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('ingredient', 'finished')),
    unidade_estoque VARCHAR(5) NOT NULL CHECK (unidade_estoque IN ('g', 'ml', 'un', 'kg', 'l')),
    unidade_compra VARCHAR(25) NOT NULL,
    fator_conversao NUMERIC(18, 3) NOT NULL CHECK (fator_conversao > 0),
    estoque_atual NUMERIC(18, 3) NOT NULL DEFAULT 0 CHECK (estoque_atual >= 0),
    custo_compra NUMERIC(18, 4) NOT NULL DEFAULT 0 CHECK (custo_compra >= 0),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    usuario_criacao UUID NOT NULL,
    idempotency_key UUID NOT NULL,
    timestamp_criacao TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    timestamp_atualizacao TIMESTAMPTZ,
    UNIQUE (id_produto, id_organizacao),
    UNIQUE (id_organizacao, idempotency_key),
    FOREIGN KEY (usuario_criacao, id_organizacao)
        REFERENCES Usuarios(id_usuario, id_organizacao)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_kitchen_produtos_nome_org
    ON Kitchen_Produtos(id_organizacao, LOWER(nome))
    WHERE ativo = TRUE;
CREATE INDEX IF NOT EXISTS idx_kitchen_produtos_org_tipo
    ON Kitchen_Produtos(id_organizacao, tipo, nome)
    WHERE ativo = TRUE;

CREATE TABLE IF NOT EXISTS Kitchen_Fichas_Tecnicas (
    id_ficha UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    id_organizacao UUID NOT NULL REFERENCES Organizacoes(id_organizacao) ON DELETE CASCADE,
    id_produto UUID NOT NULL,
    nome VARCHAR(80) NOT NULL,
    rendimento NUMERIC(12, 0) NOT NULL CHECK (rendimento > 0),
    usuario_criacao UUID NOT NULL,
    idempotency_key UUID NOT NULL,
    timestamp_criacao TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (id_ficha, id_organizacao),
    UNIQUE (id_organizacao, id_produto),
    UNIQUE (id_organizacao, idempotency_key),
    FOREIGN KEY (id_produto, id_organizacao)
        REFERENCES Kitchen_Produtos(id_produto, id_organizacao),
    FOREIGN KEY (usuario_criacao, id_organizacao)
        REFERENCES Usuarios(id_usuario, id_organizacao)
);
CREATE INDEX IF NOT EXISTS idx_kitchen_fichas_org
    ON Kitchen_Fichas_Tecnicas(id_organizacao, nome);

CREATE TABLE IF NOT EXISTS Kitchen_Ficha_Itens (
    id_organizacao UUID NOT NULL,
    id_ficha UUID NOT NULL,
    id_produto UUID NOT NULL,
    quantidade_por_lote NUMERIC(18, 3) NOT NULL CHECK (quantidade_por_lote > 0),
    PRIMARY KEY (id_ficha, id_produto),
    FOREIGN KEY (id_ficha, id_organizacao)
        REFERENCES Kitchen_Fichas_Tecnicas(id_ficha, id_organizacao) ON DELETE CASCADE,
    FOREIGN KEY (id_produto, id_organizacao)
        REFERENCES Kitchen_Produtos(id_produto, id_organizacao)
);

CREATE TABLE IF NOT EXISTS Kitchen_Ordens_Producao (
    id_ordem UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    id_organizacao UUID NOT NULL REFERENCES Organizacoes(id_organizacao) ON DELETE CASCADE,
    id_ficha UUID NOT NULL,
    usuario_criacao UUID NOT NULL,
    lotes NUMERIC(12, 0) NOT NULL CHECK (lotes > 0),
    quantidade_produzida NUMERIC(18, 3) NOT NULL CHECK (quantidade_produzida > 0),
    ficha_snapshot JSONB NOT NULL CHECK (jsonb_typeof(ficha_snapshot) = 'array'),
    idempotency_key UUID NOT NULL,
    timestamp_criacao TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (id_organizacao, idempotency_key),
    FOREIGN KEY (id_ficha, id_organizacao)
        REFERENCES Kitchen_Fichas_Tecnicas(id_ficha, id_organizacao),
    FOREIGN KEY (usuario_criacao, id_organizacao)
        REFERENCES Usuarios(id_usuario, id_organizacao)
);
CREATE INDEX IF NOT EXISTS idx_kitchen_ordens_org_data
    ON Kitchen_Ordens_Producao(id_organizacao, timestamp_criacao DESC);

CREATE TABLE IF NOT EXISTS Kitchen_Perdas (
    id_perda UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    id_organizacao UUID NOT NULL REFERENCES Organizacoes(id_organizacao) ON DELETE CASCADE,
    id_produto UUID NOT NULL,
    usuario_criacao UUID NOT NULL,
    quantidade NUMERIC(18, 3) NOT NULL CHECK (quantidade > 0),
    motivo VARCHAR(20) NOT NULL CHECK (motivo IN ('validade', 'avaria', 'producao', 'outro')),
    custo_total NUMERIC(26, 4) NOT NULL DEFAULT 0 CHECK (custo_total >= 0),
    idempotency_key UUID NOT NULL,
    timestamp_criacao TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (id_organizacao, idempotency_key),
    FOREIGN KEY (id_produto, id_organizacao)
        REFERENCES Kitchen_Produtos(id_produto, id_organizacao),
    FOREIGN KEY (usuario_criacao, id_organizacao)
        REFERENCES Usuarios(id_usuario, id_organizacao)
);
CREATE INDEX IF NOT EXISTS idx_kitchen_perdas_org_data
    ON Kitchen_Perdas(id_organizacao, timestamp_criacao DESC);

CREATE TABLE IF NOT EXISTS Kitchen_Movimentacoes (
    id_movimento UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    id_organizacao UUID NOT NULL REFERENCES Organizacoes(id_organizacao) ON DELETE CASCADE,
    id_produto UUID NOT NULL,
    usuario_criacao UUID NOT NULL,
    tipo_movimentacao VARCHAR(24) NOT NULL CHECK (
        tipo_movimentacao IN (
            'opening', 'receipt', 'adjustment_in', 'adjustment_out',
            'production_out', 'production_in', 'loss', 'sale'
        )
    ),
    quantidade_delta NUMERIC(18, 3) NOT NULL CHECK (quantidade_delta <> 0),
    saldo_apos NUMERIC(18, 3) NOT NULL CHECK (saldo_apos >= 0),
    unidade_estoque VARCHAR(5) NOT NULL CHECK (unidade_estoque IN ('g', 'ml', 'un', 'kg', 'l')),
    quantidade_compra NUMERIC(18, 3) CHECK (quantidade_compra > 0),
    unidade_compra VARCHAR(25),
    custo_unitario NUMERIC(24, 4) NOT NULL DEFAULT 0 CHECK (custo_unitario >= 0),
    motivo VARCHAR(160) NOT NULL,
    tipo_referencia VARCHAR(20) CHECK (tipo_referencia IN ('production', 'loss', 'sale')),
    id_referencia UUID,
    idempotency_key UUID,
    timestamp_criacao TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (id_organizacao, idempotency_key),
    FOREIGN KEY (id_produto, id_organizacao)
        REFERENCES Kitchen_Produtos(id_produto, id_organizacao),
    FOREIGN KEY (usuario_criacao, id_organizacao)
        REFERENCES Usuarios(id_usuario, id_organizacao),
    CHECK (
        (tipo_movimentacao = 'receipt' AND quantidade_compra IS NOT NULL AND unidade_compra IS NOT NULL)
        OR
        (tipo_movimentacao <> 'receipt' AND quantidade_compra IS NULL AND unidade_compra IS NULL)
    ),
    CHECK (
        (tipo_referencia IS NULL AND id_referencia IS NULL)
        OR
        (tipo_referencia IS NOT NULL AND id_referencia IS NOT NULL)
    )
);
CREATE INDEX IF NOT EXISTS idx_kitchen_movimentacoes_org_data
    ON Kitchen_Movimentacoes(id_organizacao, timestamp_criacao DESC);
CREATE INDEX IF NOT EXISTS idx_kitchen_movimentacoes_produto_data
    ON Kitchen_Movimentacoes(id_organizacao, id_produto, timestamp_criacao DESC);

UPDATE Usuarios
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{kitchen}',
    jsonb_build_object(
        'read', TRUE,
        'write', access_level <> 'reader',
        'export', access_level = 'manager'
    ),
    TRUE
);

UPDATE Convites_Organizacao
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{kitchen}',
    jsonb_build_object(
        'read', TRUE,
        'write', access_level <> 'reader',
        'export', access_level = 'manager'
    ),
    TRUE
);
