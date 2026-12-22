const PESSOAL_PRESET_GROUPS = [
  {
    grupo: 'Receitas (Entradas)',
    categorias: [
      'Salário / Pró-labore',
      'Renda Extra / Freelance',
      'Rendimentos de Investimentos / Dividendos',
      'Reembolsos e Restituições',
      'Outras Receitas'
    ]
  },
  {
    grupo: 'Despesas Fixas (Essenciais e Recorrentes)',
    categorias: [
      'Aluguel / Financiamento Imobiliário',
      'Condomínio',
      'Energia Elétrica',
      'Água e Saneamento',
      'Gás',
      'Internet e Telefonia Fixa',
      'Celular / Plano Móvel',
      'IPTU e Taxas Municipais',
      'Plano de Saúde / Odontológico',
      'Seguro (Vida / Residencial)',
      'Educação (Mensalidade Escolar / Faculdade / Cursos)',
      'Mensalidades e Assinaturas (Streaming, Nuvem, Academia)',
      'Diarista / Funcionários Domésticos'
    ]
  },
  {
    grupo: 'Despesas Variáveis (Consumo e Dia a Dia)',
    categorias: [
      'Supermercado / Mercearia',
      'Açougue / Feira / Hortifrúti',
      'Padaria e Lanches Rápidos',
      'Farmácia e Medicamentos',
      'Cuidados Pessoais e Higiene (Barbearia, Salão, Cosméticos)',
      'Manutenção e Reparos da Casa',
      'Utilidades Domésticas e Decoração',
      'Pets (Ração, Veterinário, Banho e Tosa)'
    ]
  },
  {
    grupo: 'Transporte e Mobilidade',
    categorias: [
      'Combustível',
      'Manutenção e Revisão de Veículo',
      'Seguro Auto',
      'IPVA / Licenciamento / Multas',
      'Estacionamento e Pedágio',
      'Transporte por Aplicativo (Uber / 99)',
      'Transporte Público / Passagens'
    ]
  },
  {
    grupo: 'Lazer e Estilo de Vida (Discricionários)',
    categorias: [
      'Restaurantes e Bares',
      'Delivery / iFood',
      'Cinema, Shows e Eventos',
      'Viagens e Passeios',
      'Vestuário, Calçados e Acessórios',
      'Eletrônicos e Gadgets',
      'Presentes e Doações',
      'Hobbies e Esportes'
    ]
  },
  {
    grupo: 'Compromissos Financeiros e Dívidas',
    categorias: [
      'Fatura de Cartão de Crédito',
      'Empréstimos e Financiamentos Pessoais',
      'Tarifas Bancárias e Anuidades',
      'Impostos (IRPF / Carnê-Leão)',
      'Juros e Multas por Atraso'
    ]
  },
  {
    grupo: 'Investimentos e Metas (Saídas para Reserva)',
    categorias: [
      'Reserva de Emergência',
      'Renda Fixa (Tesouro Direto / CDB)',
      'Renda Variável (Ações / FIIs / Cripto)',
      'Previdência Privada',
      'Caixinhas / Objetivos Específicos (Troca de carro, Viagem)'
    ]
  }
];

const LEGACY_PLACEHOLDER_CATEGORIES = [
  'Moradia',
  'Alimentação',
  'Transporte',
  'Saúde',
  'Lazer'
];

async function applyPessoalPresetToOrganization(client, organizationId, userId = null) {
  // 1. Locate or create default 'Pessoal' cost center
  let ccRes = await client.query(
    `SELECT id_cc, centro_custo, is_padrao
     FROM Centro_Custo
     WHERE id_organizacao = $1
     ORDER BY is_padrao DESC,
              CASE WHEN LOWER(BTRIM(centro_custo)) = 'pessoal' THEN 0 ELSE 1 END,
              timestamp_criacao ASC
     LIMIT 1`,
    [organizationId]
  );

  let ccId;
  if (ccRes.rows.length === 0) {
    const insertedCc = await client.query(
      `INSERT INTO Centro_Custo (centro_custo, is_padrao, usuario_criacao, id_organizacao)
       VALUES ('Pessoal', TRUE, $1, $2)
       RETURNING id_cc`,
      [userId, organizationId]
    );
    ccId = insertedCc.rows[0].id_cc;
  } else {
    ccId = ccRes.rows[0].id_cc;
    if (!ccRes.rows[0].is_padrao) {
      await client.query(
        'UPDATE Centro_Custo SET is_padrao = (id_cc = $1) WHERE id_organizacao = $2',
        [ccId, organizationId]
      );
    }
  }

  // 2. Clean up unused legacy 5-item placeholder ('Despesas Fixas' -> Moradia/Alimentação/etc.) if unreferenced
  await client.query(
    `DELETE FROM Categoria c
     WHERE c.id_organizacao = $1
       AND c.nome_categoria = ANY($2::text[])
       AND EXISTS (
         SELECT 1 FROM Grupo g
         WHERE g.id_grupo = c.id_grupo
           AND g.id_organizacao = c.id_organizacao
           AND g.grupo = 'Despesas Fixas'
       )
       AND NOT EXISTS (SELECT 1 FROM Descricao d WHERE d.id_categoria = c.id_categoria)
       AND NOT EXISTS (SELECT 1 FROM Orcamentos o WHERE o.id_categoria = c.id_categoria)`,
    [organizationId, LEGACY_PLACEHOLDER_CATEGORIES]
  );

  await client.query(
    `DELETE FROM Grupo g
     WHERE g.id_organizacao = $1
       AND g.grupo = 'Despesas Fixas'
       AND NOT EXISTS (SELECT 1 FROM Categoria c WHERE c.id_grupo = g.id_grupo)
       AND NOT EXISTS (SELECT 1 FROM Descricao d WHERE d.id_grupo = g.id_grupo)`,
    [organizationId]
  );

  // 3. Attach any orphan groups (id_cc IS NULL) to the default cost center
  await client.query(
    'UPDATE Grupo SET id_cc = $1 WHERE id_organizacao = $2 AND id_cc IS NULL',
    [ccId, organizationId]
  );

  // 4. Upsert the 7 preset groups and 51 preset categories under ccId
  const existingGroupsRes = await client.query(
    'SELECT id_grupo, grupo, id_cc FROM Grupo WHERE id_organizacao = $1',
    [organizationId]
  );
  const groupByLowerName = new Map(
    existingGroupsRes.rows.map((g) => [String(g.grupo || '').trim().toLowerCase(), g])
  );

  const existingCatsRes = await client.query(
    'SELECT id_categoria, nome_categoria, id_grupo FROM Categoria WHERE id_organizacao = $1',
    [organizationId]
  );
  const catsByGroupAndName = new Set(
    existingCatsRes.rows.map((c) => `${c.id_grupo || ''}::${String(c.nome_categoria || '').trim().toLowerCase()}`)
  );

  for (const presetGroup of PESSOAL_PRESET_GROUPS) {
    const groupKey = presetGroup.grupo.toLowerCase();
    let groupId = groupByLowerName.get(groupKey)?.id_grupo;

    if (!groupId) {
      const gIns = await client.query(
        'INSERT INTO Grupo (grupo, id_cc, usuario_criacao, id_organizacao) VALUES ($1, $2, $3, $4) RETURNING id_grupo',
        [presetGroup.grupo, ccId, userId, organizationId]
      );
      groupId = gIns.rows[0].id_grupo;
      groupByLowerName.set(groupKey, { id_grupo: groupId, grupo: presetGroup.grupo, id_cc: ccId });
    }

    for (const nomeCategoria of presetGroup.categorias) {
      const catKey = `${groupId}::${nomeCategoria.toLowerCase()}`;
      if (!catsByGroupAndName.has(catKey)) {
        await client.query(
          'INSERT INTO Categoria (nome_categoria, id_grupo, usuario_criacao, id_organizacao) VALUES ($1, $2, $3, $4)',
          [nomeCategoria, groupId, userId, organizationId]
        );
        catsByGroupAndName.add(catKey);
      }
    }
  }

  return ccId;
}

module.exports = {
  PESSOAL_PRESET_GROUPS,
  applyPessoalPresetToOrganization
};
