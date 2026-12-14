(() => {
  'use strict';

  const themeToggleBtn = document.getElementById('btn-theme-toggle');
  const themeIcon = document.getElementById('theme-icon');
  const metaThemeColor = document.getElementById('meta-theme-color');
  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    if (themeIcon) themeIcon.textContent = isDark ? '☀️' : '🌙';
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-pressed', String(isDark));
      themeToggleBtn.title = isDark ? 'Ativar tema claro (Creme baunilha)' : 'Ativar tema escuro (Cacau torrado)';
    }
    if (metaThemeColor) metaThemeColor.setAttribute('content', isDark ? '#221710' : '#4A2C1A');
  }
  const initialTheme = localStorage.getItem('theme') ||
    (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(initialTheme);
  themeToggleBtn?.addEventListener('click', () => {
    const nextTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', nextTheme);
    applyTheme(nextTheme);
  });

  const workspace = document.getElementById('workspace');
  const notice = document.getElementById('notice');
  const demoMode = new URLSearchParams(window.location.search).get('demo') === '1';
  const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const today = new Date();
  const makeId = () => globalThis.crypto?.randomUUID?.() || `demo-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const makeRequestId = () => {
    if (!globalThis.crypto?.randomUUID) throw new Error('Este navegador não oferece suporte seguro à identificação de operações. Atualize-o e tente novamente.');
    return globalThis.crypto.randomUUID();
  };
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const money = (value) => currency.format(Number(value) || 0);
  const number = (value, digits = 2) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: digits }).format(Number(value) || 0);
  const isoToday = () => new Date().toISOString().slice(0, 10);
  const friendlyDate = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR') : 'Sem data';
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10);
  const statusLabel = { kitchen: 'Na cozinha', ready: 'Pronto', delivery: 'Saiu para entrega', delivered: 'Entregue' };
  const statusClass = { kitchen: 'orange', ready: 'green', delivery: 'orange', delivered: 'green' };
  const movementLabels = {
    opening: 'Saldo inicial', receipt: 'Recebimento', adjustment_in: 'Ajuste de entrada',
    adjustment_out: 'Ajuste de saída', production_out: 'Consumo na produção',
    production_in: 'Produção concluída', loss: 'Perda', sale: 'Venda no PDV',
    mro_out: 'Boletim Consumo MRO / Limpeza (CIF)',
    mro_count_out: 'Apuração Inventário Periódico MRO (EI + Compras − Contagem)',
    tasting_out: 'Saída Degustação / Cortesia (Marketing)',
    byproduct_in: 'Entrada Subproduto / Apara Reversível',
    loan_out: 'Saída Locação / Comodato (Com Cliente)',
    loan_return: 'Retorno Locação / Comodato (Acervo)'
  };
  const COMMON_ALLERGIES = [
    'Glúten',
    'Lactose / Leite',
    'Ovos',
    'Amendoim',
    'Castanhas / Nozes',
    'Soja',
    'Frutas vermelhas / Morango',
    'Corantes',
    'Açúcar (Restrição / Diabetes)'
  ];
  const accessLevelLabels = {
    manager: 'Gestor (administra usuários e operação)',
    user: 'Usuário (consulta e registra operações)',
    reader: 'Leitor (somente consulta)'
  };
  const PRODUCT_KIND_CONFIG = {
    raw_material: {
      code: '01',
      defaultFlowCode: '00',
      label: 'MP / Insumo',
      fullLabel: '01 · MP / Insumo (ingredientes puros: leite condensado, cacau, achocolatado, manteiga)',
      badge: 'orange',
      showInMenu: false,
      movesStock: true,
      allowInRecipe: true,
      controlsFefo: true,
      flags: { canPurchase: true, canProduce: false, canBeIngredient: true, isInternalMro: false, canSell: false, isWeighedSale: false, isVirtualKit: false, isReturnableLoan: false, isByProduct: false, isConsigned: false, allowTastingSample: false, movesStock: true, controlsFefo: true }
    },
    semi_finished: {
      code: '02',
      defaultFlowCode: '00',
      label: 'Semi-acabado',
      fullLabel: '02 · Semi-acabado (massas bases, brigadeiro de panela base, recheios cozidos, caldas)',
      badge: 'orange',
      showInMenu: false,
      movesStock: true,
      allowInRecipe: true,
      controlsFefo: true,
      flags: { canPurchase: false, canProduce: true, canBeIngredient: true, isInternalMro: false, canSell: false, isWeighedSale: false, isVirtualKit: false, isReturnableLoan: false, isByProduct: false, isConsigned: false, allowTastingSample: false, movesStock: true, controlsFefo: true }
    },
    by_product: {
      code: '03',
      defaultFlowCode: '00',
      label: 'Subproduto / Refugo Reaproveitável',
      fullLabel: '03 · Subproduto / Refugo (farelo/aparas de bolo p/ cake pop/copo da felicidade, aparas p/ caldo)',
      badge: 'orange',
      showInMenu: false,
      movesStock: true,
      allowInRecipe: true,
      controlsFefo: true,
      flags: { canPurchase: false, canProduce: true, canBeIngredient: true, isInternalMro: false, canSell: false, isWeighedSale: false, isVirtualKit: false, isReturnableLoan: false, isByProduct: true, isConsigned: false, allowTastingSample: false, movesStock: true, controlsFefo: true }
    },
    finished_product: {
      code: '04',
      defaultFlowCode: '00',
      label: 'Produto acabado',
      fullLabel: '04 · Produto acabado (SKU Venda: Brigadeiro em Pote 100ml, doces enrolados, tortas)',
      badge: 'green',
      showInMenu: true,
      movesStock: true,
      allowInRecipe: false,
      controlsFefo: true,
      flags: { canPurchase: false, canProduce: true, canBeIngredient: false, isInternalMro: false, canSell: true, isWeighedSale: false, isVirtualKit: false, isReturnableLoan: false, isByProduct: false, isConsigned: false, allowTastingSample: true, movesStock: true, controlsFefo: true }
    },
    resale_finished: {
      code: '05',
      defaultFlowCode: '00',
      label: 'Produto revenda',
      fullLabel: '05 · Produto revenda (refrigerantes, bebidas, itens prontos de terceiros)',
      badge: 'green',
      showInMenu: true,
      movesStock: true,
      allowInRecipe: false,
      controlsFefo: true,
      flags: { canPurchase: true, canProduce: false, canBeIngredient: false, isInternalMro: false, canSell: true, isWeighedSale: false, isVirtualKit: false, isReturnableLoan: false, isByProduct: false, isConsigned: false, allowTastingSample: true, movesStock: true, controlsFefo: true }
    },
    virtual_kit: {
      code: '06',
      defaultFlowCode: '00',
      label: 'Kit / Combo',
      fullLabel: '06 · Kit / Combo (Cento Sortido de Festa, Cesta Café, Combo Doce + Bebida)',
      badge: 'green',
      showInMenu: true,
      movesStock: true,
      allowInRecipe: false,
      controlsFefo: true,
      flags: { canPurchase: false, canProduce: false, canBeIngredient: false, isInternalMro: false, canSell: true, isWeighedSale: false, isVirtualKit: true, isReturnableLoan: false, isByProduct: false, isConsigned: false, allowTastingSample: false, movesStock: true, controlsFefo: true }
    },
    supply: {
      code: '07',
      defaultFlowCode: '00',
      label: 'Embalagem',
      fullLabel: '07 · Embalagem (potes 100ml c/ tampa, adesivos personalizados MKT, forminhas, caixas)',
      badge: '',
      showInMenu: false,
      movesStock: true,
      allowInRecipe: true,
      controlsFefo: false,
      flags: { canPurchase: true, canProduce: false, canBeIngredient: true, isInternalMro: false, canSell: false, isWeighedSale: false, isVirtualKit: false, isReturnableLoan: false, isByProduct: false, isConsigned: false, allowTastingSample: false, movesStock: true, controlsFefo: false }
    },
    mro_consumable: {
      code: '08',
      defaultFlowCode: '00',
      label: 'MRO / Consumível',
      fullLabel: '08 · MRO / Consumível (álcool 70%, detergente desengordurante, toucas, luvas, papel toalha)',
      badge: '',
      showInMenu: false,
      movesStock: true,
      allowInRecipe: false,
      controlsFefo: false,
      flags: { canPurchase: true, canProduce: false, canBeIngredient: false, isInternalMro: true, canSell: false, isWeighedSale: false, isVirtualKit: false, isReturnableLoan: false, isByProduct: false, isConsigned: false, allowTastingSample: false, movesStock: true, controlsFefo: false }
    },
    asset: {
      code: '09',
      defaultFlowCode: '00',
      label: 'Ativo / Utensílio',
      fullLabel: '09 · Ativo / Utensílio (espátulas de silicone, bicos de confeitar, termômetros, formas, equipamentos)',
      badge: '',
      showInMenu: false,
      movesStock: true,
      allowInRecipe: false,
      controlsFefo: false,
      flags: { canPurchase: true, canProduce: false, canBeIngredient: false, isInternalMro: false, canSell: false, isWeighedSale: false, isVirtualKit: false, isReturnableLoan: false, isByProduct: false, isConsigned: false, allowTastingSample: false, movesStock: true, controlsFefo: false }
    },
    service: {
      code: '10',
      defaultFlowCode: '00',
      label: 'Serviços',
      fullLabel: '10 · Serviços (Frete Refrigerado, Garçom/Copeira, Taxa de Rolha, Arte Manual 3D — único no cardápio sem estoque)',
      badge: '',
      showInMenu: true,
      movesStock: false,
      allowInRecipe: false,
      controlsFefo: false,
      flags: { canPurchase: false, canProduce: false, canBeIngredient: false, isInternalMro: false, canSell: true, isWeighedSale: false, isVirtualKit: false, isReturnableLoan: false, isByProduct: false, isConsigned: false, allowTastingSample: false, movesStock: false, controlsFefo: false }
    },
    comodato: {
      code: '11',
      defaultFlowCode: '00',
      label: 'Comodato',
      fullLabel: '11 · Comodato (bandejas, suportes provençais e louças c/ controle de guarda e devolução)',
      badge: 'orange',
      showInMenu: false,
      movesStock: true,
      allowInRecipe: false,
      controlsFefo: false,
      flags: { canPurchase: true, canProduce: false, canBeIngredient: false, isInternalMro: false, canSell: false, isWeighedSale: false, isVirtualKit: false, isReturnableLoan: true, isByProduct: false, isConsigned: false, allowTastingSample: false, movesStock: true, controlsFefo: false }
    },
    finished: {
      code: '04',
      defaultFlowCode: '00',
      label: 'Produto acabado',
      fullLabel: '04 · Produto acabado',
      badge: 'green',
      showInMenu: true,
      movesStock: true,
      allowInRecipe: false,
      controlsFefo: true
    },
    ingredient: {
      code: '01',
      defaultFlowCode: '00',
      label: 'MP / Insumo',
      fullLabel: '01 · MP / Insumo',
      badge: 'orange',
      showInMenu: false,
      movesStock: true,
      allowInRecipe: true,
      controlsFefo: true
    }
  };

  const UNIT_DIMENSION_RULES = {
    mass: {
      dimension: 'Massa',
      purchaseExamples: ['Caixa (Cx)', 'Lata (Lt)', 'Fardo (Fd)', 'g', 'Kg', 'Saco (Sc)', 'Unidade (Un)', 'Colher de sopa (cs)', 'Xícara (xic)'],
      productionStandard: 'g (exibição confortável em Kg quando ≥ 1.000 g)',
      saleStandard: 'g, Kg',
      baseUnit: 'g'
    },
    volume: {
      dimension: 'Volume',
      purchaseExamples: ['Caixa (Cx)', 'Un', 'l', 'ml', 'Garrafa (gf/gr)', 'Fardo (fd)', 'Copo', 'Xícara (xic)', 'Lata (lt)', 'Colher de sopa (cs)'],
      productionStandard: 'ml (exibição confortável em l quando ≥ 1.000 ml)',
      saleStandard: 'ml, l',
      baseUnit: 'ml'
    },
    quantity: {
      dimension: 'Quantidade',
      purchaseExamples: ['Un', 'Caixa (Cx)', 'Fardo (Fd)', 'Saco (Sc)', 'Pote (Pt)', 'Pacote (Pct)', 'Rolo/Folha'],
      productionStandard: 'Un',
      saleStandard: 'Un',
      baseUnit: 'un'
    }
  };

  const CULINARY_MEASURES_PRESETS = [
    { id: 'lata_leite_cond_395g', label: '1 Lata de Leite Condensado padrão → 395 g', factorBase: 395, baseUnit: 'g' },
    { id: 'colher_sopa_achoc_20g', label: '1 Colher de sopa (cs) de Achocolatado / Cacau → 20 g (ex.: 4 colheres = 80 g)', factorBase: 20, baseUnit: 'g' },
    { id: 'colher_sopa_manteiga_20g', label: '1 Colher de sopa (cs) de Manteiga → 20 g (ex.: 2 colheres = 40 g)', factorBase: 20, baseUnit: 'g' },
    { id: 'xicara_cha_240ml', label: '1 Xícara de chá padrão (líquidos) → 240 ml', factorBase: 240, baseUnit: 'ml' },
    { id: 'xicara_farinha_120g', label: '1 Xícara de chá de Farinha de Trigo → 120 g', factorBase: 120, baseUnit: 'g' },
    { id: 'xicara_acucar_180g', label: '1 Xícara de chá de Açúcar → 180 g', factorBase: 180, baseUnit: 'g' },
    { id: 'copo_americano_190ml', label: '1 Copo americano → 190 ml', factorBase: 190, baseUnit: 'ml' },
    { id: 'unidade_embalagem_1un', label: '1 Unidade de Embalagem / Pote 100ml / Adesivo MKT → 1 Un', factorBase: 1, baseUnit: 'un' }
  ];

  const DIETARY_RESTRICTION_CODES = [
    {
      code: '99',
      label: '99 · Intolerância à Lactose',
      nature: 'Enzimática (~65% a 70% dos adultos)',
      impact: 'Substituição por laticínios com enzima lactase ou bases vegetais.'
    },
    {
      code: '98',
      label: '98 · Diabetes / Restrição de Açúcar (Diet)',
      nature: 'Metabólica (~10,5% global)',
      impact: 'Isenção total de sacarose; uso de edulcorantes estáveis ao calor.'
    },
    {
      code: '97',
      label: '97 · Hipertensão / Dieta Hipossódica',
      nature: 'Cardiovascular (~30% global)',
      impact: 'Redução/isenção de cloreto de sódio e conservantes sódicos em massas e salgados.'
    },
    {
      code: '96',
      label: '96 · Sensibilidade ao Glúten Não-Celíaca',
      nature: 'Funcional (~1% a 6%)',
      impact: 'Produtos à base de farinhas alternativas sem glúten (arroz, amêndoas, aveia sem glúten).'
    },
    {
      code: '95',
      label: '95 · Frutos do Mar e Crustáceos',
      nature: 'Alergia IgE (~2% a 3% em adultos)',
      impact: 'Risco extremo de anafilaxia; isolamento rigoroso de recheios e fritadeiras.'
    },
    {
      code: '94',
      label: '94 · Amendoim',
      nature: 'Alergia IgE (~1,5% a 2,2%)',
      impact: 'Altíssimo potencial alergênico; proibição de contato com linhas de confeitos e doces.'
    },
    {
      code: '93',
      label: '93 · APLV (Proteína do Leite de Vaca)',
      nature: 'Alergia IgE (~1% a 2%)',
      impact: 'Mais severa que a lactose: proibição absoluta de qualquer caseína, soro de leite ou traço lácteo.'
    },
    {
      code: '92',
      label: '92 · Castanhas e Nozes (Tree Nuts)',
      nature: 'Alergia IgE (~1,2% a 1,8%)',
      impact: 'Amêndoas, nozes, avelãs, castanha-de-caju e pistache; utensílios e bancadas exclusivos.'
    },
    {
      code: '91',
      label: '91 · Doença Celíaca (Glúten Estrito)',
      nature: 'Autoimune (~1% a 1,4%)',
      impact: 'Exige cozinha/área de manipulação sem contaminação cruzada por partículas aéreas de trigo.'
    },
    {
      code: '90',
      label: '90 · Ovos',
      nature: 'Alergia IgE (~1% a 2% em crianças)',
      impact: 'Exige substitutos de liga, aeração e brilho em massas, recheios e pincelagens.'
    },
    {
      code: '89',
      label: '89 · Leite A2 / Sensibilidade à Caseína A1',
      nature: 'Digestiva / Específica (>1% mercado)',
      impact: 'Lácteos oriundos exclusivamente de vacas A2A2 para melhor tolerância digestiva.'
    },
    {
      code: '88',
      label: '88 · Soja e Derivados',
      nature: 'Alergia IgE (~0,5% a 1% limiar)',
      impact: 'Atenção especial à lecitina de soja presente em chocolates e coberturas.'
    },
    {
      code: '87',
      label: '87 · Peixes (Finfish)',
      nature: 'Alergia IgE (~0,5% a 1% limiar)',
      impact: 'Crítico para o módulo de salgados, empadas e cardápios de buffet.'
    },
    {
      code: '86',
      label: '86 · Hipoalergênico / Múltiplas Alergias',
      nature: 'Clínica / Cruzada',
      impact: 'Itens combinados formulados para atender a mais de duas restrições simultâneas (ex.: sem glúten + sem leite + sem ovo).'
    },
    {
      code: '85',
      label: '85 · Reserva Técnica de Alergênicos',
      nature: 'Segurança Operacional',
      impact: 'Código livre para alérgenos emergentes ou regulamentações sanitárias futuras.'
    },
    {
      code: '84',
      label: '84 · Vegetarianismo',
      nature: 'Estilo de Vida (~5% a 10%)',
      impact: 'Isenção de carnes e derivados de carcaça (como gelatina de colágeno animal).'
    },
    {
      code: '83',
      label: '83 · Veganismo (100% Plant-Based)',
      nature: 'Estilo de Vida (~1% a 3%)',
      impact: 'Isenção total de qualquer ingrediente de origem animal (laticínios, ovos, mel, corante carmim).'
    },
    {
      code: '82',
      label: '82 · Alimentação Halal',
      nature: 'Religiosa / Cultural (~25% global)',
      impact: 'Conformidade islâmica: sem álcool (extratos e licores banidos), sem banha suína e com insumos certificados.'
    },
    {
      code: '81',
      label: '81 · Alimentação Kosher',
      nature: 'Religiosa / Cultural',
      impact: 'Conformidade com as leis judaicas de Kashrut (separação lácteo/parve e insumos certificados).'
    },
    {
      code: '80',
      label: '80 · Reserva de Estilo de Vida / Cultural',
      nature: 'Cultural / Combinada',
      impact: 'Reservado para dietas específicas combinadas (ex.: Vegano + Kosher Parve) ou diretrizes culturais locais.'
    }
  ];

  const PRODUCT_FLOW_CONFIG = (() => {
    const map = {};
    for (let i = 0; i <= 79; i++) {
      const code = String(i).padStart(2, '0');
      map[code] = {
        flowCode: code,
        isDietaryRestriction: false,
        label: i === 0 ? 'Convencional Padrão (Agrupamento 00 · 99.999 SKUs)' : `Reserva Estratégica Convencional (Agrupamento ${code} · 99.999 SKUs)`,
        fullLabel: `${code} · Convencional / Reserva Estratégica (Faixa 00 a 79 · até 7.999.920 SKUs por Tipo)`,
        summary: 'Item Convencional (Faixa 00 a 79): 99.999 posições por dezena sem encostar na faixa 80–99 de restrições'
      };
    }
    for (const item of DIETARY_RESTRICTION_CODES) {
      map[item.code] = {
        flowCode: item.code,
        isDietaryRestriction: true,
        label: item.label.slice(5),
        fullLabel: `${item.label} — ${item.nature}`,
        nature: item.nature,
        impact: item.impact,
        summary: `${item.nature} · Impacto na Cozinha: ${item.impact}`
      };
    }
    return map;
  })();

  const FOOD_SERVICE_SUBTYPES = [
    { id: '', label: 'Não se aplica (Produto físico / Insumo / Acervo)' },
    { id: 'frete_refrigerado', label: 'Taxa de Deslocamento / Frete Refrigerado (por km ou região)' },
    { id: 'mao_obra_evento', label: 'Mão de Obra de Apoio no Local (Garçom, Confeiteiro p/ Mesa de Doces, Copeira — hora/diária)' },
    { id: 'taxa_rolha_descarte', label: 'Taxa de Rolha / Taxa de Descarte' },
    { id: 'personalizacao_arte_3d', label: 'Taxa de Personalização / Arte Manual (modelagem 3D em pasta americana)' }
  ];

  function productKindByCode(typeCode) {
    const clean = String(typeCode || '').replace(/\D/g, '').padStart(2, '0').slice(0, 2);
    const entry = Object.entries(PRODUCT_KIND_CONFIG).find(([k, v]) => v.code === clean && !['finished', 'ingredient'].includes(k));
    return entry ? entry[0] : 'raw_material';
  }

  function productFlowMeta(flowCode) {
    const clean = String(flowCode || '00').replace(/\D/g, '').padStart(2, '0').slice(0, 2);
    return PRODUCT_FLOW_CONFIG[clean] || PRODUCT_FLOW_CONFIG['00'];
  }

  function formatProductCode9(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 9) {
      return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4, 9)}`;
    }
    if (digits.length === 6) {
      const oldType = digits.slice(0, 2);
      const seq5 = digits.slice(2, 6).padStart(5, '0');
      const mapOldToNew = {
        '01': { t: '09', f: '08' },
        '02': { t: '07', f: '01' },
        '03': { t: '01', f: '01' },
        '04': { t: '02', f: '06' },
        '05': { t: '04', f: '03' },
        '06': { t: '10', f: '09' }
      };
      const mapped = mapOldToNew[oldType] || { t: '01', f: '01' };
      return `${mapped.t}.${mapped.f}.${seq5}`;
    }
    const padded = digits.padStart(9, '0').slice(0, 9);
    return `${padded.slice(0, 2)}.${padded.slice(2, 4)}.${padded.slice(4, 9)}`;
  }

  function formatProductCode6(raw) {
    return formatProductCode9(raw);
  }

  function buildProductCode9(typeCode, flowCode, seqCode) {
    const t = String(typeCode || '01').replace(/\D/g, '').padStart(2, '0').slice(0, 2);
    const f = String(flowCode || '01').replace(/\D/g, '').padStart(2, '0').slice(0, 2);
    const s = String(seqCode || '00001').replace(/\D/g, '').padStart(5, '0').slice(-5);
    return `${t}${f}${s}`;
  }

  function buildProductCode6(typeCode, seqCode, flowCode) {
    const t = String(typeCode || '01').replace(/\D/g, '').padStart(2, '0').slice(0, 2);
    const kind = productKindByCode(t);
    const f = String(flowCode || PRODUCT_KIND_CONFIG[kind]?.defaultFlowCode || '01').replace(/\D/g, '').padStart(2, '0').slice(0, 2);
    return buildProductCode9(t, f, seqCode);
  }

  function nextConventionalBlockAndSequence9(typeCode, preferredBlock = '00') {
    const t = String(typeCode || '01').replace(/\D/g, '').padStart(2, '0').slice(0, 2);
    const startBlockNum = Math.min(79, Math.max(0, Number(String(preferredBlock || '00').replace(/\D/g, '')) || 0));
    const list = Array.isArray(state?.products) ? state.products : [];
    for (let blockNum = startBlockNum; blockNum <= 79; blockNum++) {
      const f = String(blockNum).padStart(2, '0');
      const prefix4 = `${t}${f}`;
      let maxSeq = 0;
      for (const item of list) {
        const code9 = ensureProductCode(item);
        if (code9.startsWith(prefix4)) {
          const seq = Number(code9.slice(4, 9)) || 0;
          if (seq > maxSeq) maxSeq = seq;
        }
      }
      if (maxSeq < 99999) {
        return { flowCode: f, seqCode: String(maxSeq + 1).padStart(5, '0') };
      }
    }
    return { flowCode: '79', seqCode: '99999' };
  }

  function nextProductSequence9(typeCode, flowCode = '00') {
    const t = String(typeCode || '01').replace(/\D/g, '').padStart(2, '0').slice(0, 2);
    const f = String(flowCode || '00').replace(/\D/g, '').padStart(2, '0').slice(0, 2);
    const fNum = Number(f) || 0;
    if (fNum >= 0 && fNum <= 79) {
      return nextConventionalBlockAndSequence9(t, f).seqCode;
    }
    const prefix4 = `${t}${f}`;
    const list = Array.isArray(state?.products) ? state.products : [];
    let maxSeq = 0;
    for (const item of list) {
      const code9 = ensureProductCode(item);
      if (code9.startsWith(prefix4)) {
        const seq = Number(code9.slice(4, 9)) || 0;
        if (seq > maxSeq) maxSeq = seq;
      }
    }
    return String(Math.min(99999, maxSeq + 1)).padStart(5, '0');
  }

  function nextProductSequence6(typeCode, flowCode = '00') {
    return nextProductSequence9(typeCode, flowCode);
  }

  function deriveProductMatrixFromFlags(flags, preferredKind = 'raw_material') {
    const f = {
      canPurchase: Boolean(flags.canPurchase),
      canProduce: Boolean(flags.canProduce),
      canBeIngredient: Boolean(flags.canBeIngredient),
      isInternalMro: Boolean(flags.isInternalMro),
      canSell: Boolean(flags.canSell),
      isWeighedSale: Boolean(flags.isWeighedSale),
      isVirtualKit: Boolean(flags.isVirtualKit),
      isReturnableLoan: Boolean(flags.isReturnableLoan),
      isByProduct: Boolean(flags.isByProduct),
      isConsigned: Boolean(flags.isConsigned),
      allowTastingSample: Boolean(flags.allowTastingSample),
      movesStock: Boolean(flags.movesStock),
      controlsFefo: flags.controlsFefo !== undefined ? Boolean(flags.controlsFefo) : true
    };
    const alerts = [];
    let kind = preferredKind || 'raw_material';
    let flowCode = PRODUCT_KIND_CONFIG[kind]?.defaultFlowCode || '01';

    if (f.isVirtualKit) {
      kind = 'virtual_kit';
      flowCode = flags.flowCode || '00';
      f.movesStock = true;
      f.canPurchase = false;
      f.canProduce = false;
      f.canBeIngredient = false;
      f.canSell = true;
      f.controlsFefo = true;
    } else if (f.isReturnableLoan) {
      kind = 'comodato';
      flowCode = flags.flowCode || '00';
      if (f.canSell || f.canBeIngredient) {
        alerts.push('Matriz 11 · Comodato: Não entra em receitas e não é vendido no cardápio; exige controle rigoroso de saldo e guarda/devolução.');
      }
      f.movesStock = true;
      f.canSell = false;
      f.canBeIngredient = false;
      f.controlsFefo = false;
    } else if (f.isByProduct) {
      kind = 'by_product';
      flowCode = flags.flowCode || '00';
      if (f.canPurchase || f.canSell) {
        alerts.push('Matriz 03 · Subproduto / Refugo: Não é comprado nem vendido direto; entra por produção, controla validade/FEFO e alimenta outras receitas.');
      }
      f.canPurchase = false;
      f.canProduce = true;
      f.canBeIngredient = true;
      f.canSell = false;
      f.movesStock = true;
      f.controlsFefo = true;
    } else if (f.isInternalMro) {
      kind = preferredKind === 'asset' ? 'asset' : 'mro_consumable';
      flowCode = flags.flowCode || '00';
      if (f.canBeIngredient) {
        alerts.push('Bloqueio da Matriz (08/09): MRO / Consumível e Ativo / Utensílio não entram em Ficha Técnica nem controlam FEFO.');
      }
      f.canPurchase = true;
      f.canProduce = false;
      f.canBeIngredient = false;
      f.canSell = false;
      f.movesStock = true;
      f.controlsFefo = false;
    } else if (!f.movesStock && f.canSell && !f.canPurchase && !f.canProduce) {
      kind = 'service';
      flowCode = flags.flowCode || '00';
      f.canBeIngredient = false;
      f.controlsFefo = false;
    } else if (f.canProduce && !f.canSell && f.canBeIngredient) {
      kind = 'semi_finished';
      flowCode = flags.flowCode || '00';
      f.canPurchase = false;
      f.movesStock = true;
      f.controlsFefo = true;
    } else if (f.canProduce && f.canSell) {
      kind = 'finished_product';
      flowCode = f.isWeighedSale ? '04' : '03';
      f.canBeIngredient = false;
      f.movesStock = true;
      f.controlsFefo = true;
    } else if ((f.canPurchase || f.isConsigned) && f.canSell) {
      kind = 'resale_finished';
      flowCode = f.isWeighedSale ? '04' : '05';
      f.canBeIngredient = false;
      f.movesStock = true;
      f.controlsFefo = true;
    } else if (f.canPurchase && f.canBeIngredient) {
      kind = preferredKind === 'supply' ? 'supply' : 'raw_material';
      flowCode = flags.flowCode || '00';
      f.movesStock = true;
      f.controlsFefo = kind !== 'supply';
    } else if (f.canPurchase && !f.canBeIngredient && !f.canSell) {
      kind = preferredKind === 'asset' ? 'asset' : 'mro_consumable';
      flowCode = flags.flowCode || '00';
      f.isInternalMro = kind === 'mro_consumable';
      f.movesStock = true;
      f.controlsFefo = false;
    }

    const typeMeta = PRODUCT_KIND_CONFIG[kind] || PRODUCT_KIND_CONFIG.raw_material;
    const flowMeta = productFlowMeta(flowCode);
    return {
      kind,
      typeCode: typeMeta.code,
      flowCode: flowMeta.flowCode,
      typeMeta,
      flowMeta,
      flags: f,
      alerts
    };
  }
  function formatBaseCost6(value, baseUnit = 'g') {
    const num = Number(value) || 0;
    const u = String(baseUnit || 'g').toLowerCase();
    const formatted = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 6 }).format(num);
    if (u === 'ml' && num > 0) {
      return `R$ ${formatted} / ml (${money(num * 1000)}/L)`;
    }
    if (u === 'g' && num > 0) {
      return `R$ ${formatted} / g (${money(num * 1000)}/kg)`;
    }
    return `R$ ${formatted} / ${baseUnit}`;
  }
  function formatComfortStock(qtyBase, baseUnit = 'g') {
    const qty = Number(qtyBase) || 0;
    const abs = Math.abs(qty);
    const u = String(baseUnit || 'un').toLowerCase();
    if (u === 'g') {
      if (abs >= 1000) {
        return `${number(qty / 1000, 3)} kg (${number(Math.round(qty), 0)} g)`;
      }
      return `${number(Math.round(qty), 0)} g`;
    }
    if (u === 'ml') {
      if (abs >= 1000) {
        return `${number(qty / 1000, 3)} L (${number(Math.round(qty), 0)} ml)`;
      }
      return `${number(Math.round(qty), 0)} ml`;
    }
    return `${number(qty, 2)} UN`;
  }
  const GENERIC_INGREDIENT_WARNINGS = {
    leite: 'Insumo genérico "Leite" não permitido (Regra A). Especifique a propriedade técnica: ex. "Leite UHT Integral (3,5% gord.)", "Leite UHT Semidesnatado", "Leite UHT Desnatado (<0,5% gord.)" ou "Leite A2 Integral".',
    chocolate: 'Insumo genérico "Chocolate" não permitido (Regra A). Especifique o teor e tipo: ex. "Chocolate Nobre Meio Amargo 54%", "Chocolate Ao Leite 33%" ou "Cobertura Fracionada".',
    farinha: 'Insumo genérico "Farinha" não permitido (Regra A). Especifique a classificação: ex. "Farinha de Trigo Tipo 1 Especial", "Farinha de Amêndoas" ou "Farinha de Trigo Integral".',
    acucar: 'Insumo genérico "Açúcar" não permitido (Regra A). Especifique a granulometria/tipo: ex. "Açúcar Refinado Especial", "Açúcar Cristal", "Açúcar de Confeiteiro Impalpável" ou "Açúcar Mascavo".',
    creme: 'Insumo genérico "Creme" não permitido (Regra A). Especifique o teor de gordura: ex. "Creme de Leite UHT 17% Gordura", "Creme de Leite Fresco 35% (Chantilly)" ou "Creme Culinário".',
    manteiga: 'Insumo genérico "Manteiga" não permitido (Regra A). Especifique: ex. "Manteiga Extra Sem Sal (82% lipídios)" ou "Manteiga Extra Com Sal".'
  };
  function checkGenericIngredientName(name, kind) {
    if (!['raw_material', 'supply', 'semi_finished'].includes(kind)) return null;
    const normalized = String(name || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return GENERIC_INGREDIENT_WARNINGS[normalized] || null;
  }
  function computeBaseUnitCost(product) {
    if (!product) return 0;
    if (Number.isFinite(Number(product.baseUnitCost)) && Number(product.baseUnitCost) > 0) {
      return Number(Number(product.baseUnitCost).toFixed(6));
    }
    const conv = Number(product.conversion) || 1;
    const price = Number(product.purchasePrice) || 0;
    if (conv > 0 && price > 0) {
      return Number((price / conv).toFixed(6));
    }
    return 0;
  }
  let currentOcrDraft = null;
  let mrpUiSettings = {
    strategy: 'preferred',
    safetyPercent: 0
  };
  const dataKeyFor = (user) => `5585:kitchen:prototype:${encodeURIComponent(user.organizationId || user.id || user.email)}`;

  function initialData(includeDemos = true) {
    return {
      users: includeDemos ? [
        {
          id: 'demo-user-kitchen',
          name: 'Operador de Cozinha (Exemplo)',
          email: 'cozinha.exemplo@invalid.local',
          phone: '(11) 90000-0000',
          jobTitle: 'Confeitaria / Produção',
          accessLevel: 'user',
          status: 'Ativo',
          linkedOwner: 'Titular da conta'
        }
      ] : [],
      people: includeDemos ? [
        {
          id: 'demo-client',
          name: 'Cliente demonstração',
          role: 'Cliente',
          type: 'pj',
          company: 'Buffet Exemplo Ltda',
          tradeName: 'Buffet Exemplo',
          cnpj: '11.222.333/0001-81',
          email: 'cliente.exemplo@invalid.local',
          phone: '(11) 98888-0000',
          birthday: '',
          allergies: 'Glúten, Castanhas / Nozes',
          creditLimit: 2500,
          invoiceDays: 0,
          city: 'São Paulo',
          representative: {
            name: 'Mariana Souza (Representante)',
            cpf: '000.000.000-00',
            role: 'Compras / Eventos',
            phone: '(11) 97777-0000',
            email: 'mariana.rep@invalid.local',
            birthday: ''
          }
        },
        {
          id: 'demo-client-mariana',
          name: 'Mariana Silva',
          role: 'Cliente',
          type: 'pf',
          cpf: '381.920.118-40',
          email: 'mariana.silva@invalid.local',
          phone: '(11) 99123-4400',
          birthday: '1992-05-14',
          allergies: 'Lactose (Prefere Linha 99 / Zero Lactose)',
          creditLimit: 1000,
          invoiceDays: 0,
          cep: '04538-132',
          city: 'São Paulo',
          address: 'Rua Bandeira Paulista, 720, Apto 82 — Itaim Bibi',
          representative: null
        },
        {
          id: 'demo-client-carlos',
          name: 'Carlos Eduardo',
          role: 'Cliente',
          type: 'pj',
          company: 'CE Eventos & Corporativo Ltda',
          tradeName: 'CE Eventos',
          cnpj: '18.442.910/0001-55',
          email: 'eventos@cecorporativo.invalid.local',
          phone: '(11) 98440-2211',
          birthday: '',
          allergies: '',
          creditLimit: 2500,
          invoiceDays: 0,
          cep: '01310-100',
          city: 'São Paulo',
          address: 'Av. Paulista, 1578, Conj. 41 — Bela Vista',
          representative: {
            name: 'Carlos Eduardo Almeida',
            cpf: '229.410.888-09',
            role: 'Diretor de Eventos',
            phone: '(11) 98440-2211',
            email: 'carlos@cecorporativo.invalid.local',
            birthday: ''
          }
        },
        {
          id: 'demo-supplier-atacadao',
          name: 'Atacadão Distribuidora de Alimentos Ltda',
          role: 'Fornecedor',
          type: 'pj',
          company: 'Atacadão Distribuidora de Alimentos Ltda',
          cnpj: '22.333.444/0001-92',
          category: 'Laticínios e secos',
          repName: 'Roberto Atacado',
          email: 'vendas.atacadao@invalid.local',
          phone: '(11) 95555-0000',
          leadTimeDays: 1,
          paymentTerms: 'Boleto 14 dias',
          city: 'São Paulo'
        },
        {
          id: 'demo-supplier',
          name: 'Distribuidora Cacau & Cia',
          role: 'Fornecedor',
          type: 'pj',
          company: 'Cacau & Cia Alimentos Ltda',
          cnpj: '11.222.333/0001-81',
          category: 'Chocolates e cacau',
          repName: 'Carlos Mendes',
          email: 'pedidos.cacau@invalid.local',
          phone: '(11) 96666-0000',
          leadTimeDays: 2,
          paymentTerms: 'À vista / PIX',
          city: 'São Paulo'
        }
      ] : [],
      units: [
        { id: 'unit-fd-leite-12x1l', code: 'FD12X1L', name: 'Fardo 12x1L (12 caixas de 1 Litro)', purchaseUnit: 'Fardo 12x1L', stockUnit: 'ml', factor: 12000, active: true, description: '1 Fardo 12x1L = 12.000 ml (Ex.: 2 fardos por R$ 120,00 = +24.000 ml a R$ 0,005000/ml)' },
        { id: 'unit-cx-1l', code: 'CX1L', name: 'Caixa 1L (Tetra Pak 1 Litro)', purchaseUnit: 'Caixa 1L', stockUnit: 'ml', factor: 1000, active: true, description: '1 Caixa 1L = 1.000 ml na UEP padronizada' },
        { id: 'unit-gf-1500ml', code: 'GF1.5L', name: 'Garrafa 1,5L (1.500 ml)', purchaseUnit: 'Garrafa 1,5L', stockUnit: 'ml', factor: 1500, active: true, description: '1 Garrafa 1,5L = 1.500 ml na UEP padronizada' },
        { id: 'unit-sc-1l', code: 'SC1L', name: 'Saco 1L (1.000 ml)', purchaseUnit: 'Saco 1L', stockUnit: 'ml', factor: 1000, active: true, description: '1 Saco 1L = 1.000 ml na UEP padronizada' },
        { id: 'unit-lata-395g', code: 'LT395G', name: 'Lata / Caixa de 395g', purchaseUnit: 'Lata 395g', stockUnit: 'g', factor: 395, active: true, description: '1 Lata = 395,0000 g na UEP (g)' },
        { id: 'unit-cx24-leite-cond', code: 'CX24LT395', name: 'Caixa c/ 24 Latas de 395g', purchaseUnit: 'CX (24x395g)', stockUnit: 'g', factor: 9480, active: true, description: '1 CX c/ 24 latas = 9.480,0000 g na UEP (g)' },
        { id: 'unit-cx-leite-cond', code: 'CX12LT', name: 'Caixa com 12 latas de 395g', purchaseUnit: 'CX (12x395g)', stockUnit: 'g', factor: 4740, active: true, description: '1 CX = 4.740,0000 g na UEP (g)' },
        { id: 'unit-sc-25kg', code: 'SC25KG', name: 'Saco Industrial de 25 kg', purchaseUnit: 'Saco 25kg', stockUnit: 'g', factor: 25000, active: true, description: '1 Saco 25 kg = 25.000,0000 g na UEP (g)' },
        { id: 'unit-fd-30kg', code: 'FD30KG', name: 'Fardo de 30 kg para gramas', purchaseUnit: 'FD 30kg', stockUnit: 'g', factor: 30000, description: '1 Fardo 30 kg = 30.000 g (Ex.: R$ 165,00 ÷ 30.000 g = R$ 0,005500/g)' },
        { id: 'unit-pct-1kg', code: 'PCT1KG', name: 'Pacote de 1 kg para gramas', purchaseUnit: 'PCT 1kg', stockUnit: 'g', factor: 1000, description: '1 Pacote 1 kg = 1.000 g no núcleo padronizado' },
        { id: 'unit-pct-800g', code: 'PCT800G', name: 'Pacote de 800 g (reduflação)', purchaseUnit: 'PCT 800g', stockUnit: 'g', factor: 800, description: '1 Pacote 800 g = 800 g no núcleo padronizado' },
        { id: 'unit-cx-oleo-20x900', code: 'CX20G900', name: 'Caixa c/ 20 garrafas de 900 mL', purchaseUnit: 'CX (20x900mL)', stockUnit: 'ml', factor: 18000, description: '1 Caixa = 18.000 mL (18 L) no núcleo padronizado' },
        { id: 'unit-gf-900ml', code: 'GF900ML', name: 'Garrafa avulsa de 900 mL', purchaseUnit: 'GF 900mL', stockUnit: 'ml', factor: 900, description: '1 Garrafa = 900 mL no núcleo padronizado' },
        { id: 'unit-gl-5l', code: 'GL5L', name: 'Galão / Bombona de 5 Litros', purchaseUnit: 'GL 5L', stockUnit: 'ml', factor: 5000, description: '1 Galão = 5.000 mL no núcleo padronizado' },
        { id: 'unit-pct-100un', code: 'PCT100UN', name: 'Pacote c/ 100 unidades', purchaseUnit: 'PCT 100un', stockUnit: 'un', factor: 100, description: '1 Pacote = 100 UN no núcleo padronizado' },
        { id: 'unit-fd-12un', code: 'FD12UN', name: 'Fardo c/ 12 latas/unidades', purchaseUnit: 'FD 12un', stockUnit: 'un', factor: 12, description: '1 Fardo = 12 UN no núcleo padronizado' },
        { id: 'unit-un-1', code: 'UN1', name: 'Unidade direta (1:1)', purchaseUnit: 'UN', stockUnit: 'un', factor: 1, description: '1 UN comercial = 1 UN no núcleo padronizado' },
        { id: 'unit-cs-20g', code: 'CS20G', name: 'Colher de sopa padrão (20 g → gramas)', purchaseUnit: 'Colher de sopa (cs)', stockUnit: 'g', factor: 20, description: 'Conversão culinária: 1 colher de sopa = 20 g (ex.: 4 colheres achocolatado = 80 g; 2 colheres manteiga = 40 g)' },
        { id: 'unit-xic-240ml', code: 'XIC240ML', name: 'Xícara de chá padrão (240 ml → mililitros)', purchaseUnit: 'Xícara (xic)', stockUnit: 'ml', factor: 240, description: 'Conversão culinária: 1 xícara = 240 ml na UEP padronizada' },
        { id: 'unit-copo-190ml', code: 'COPO190ML', name: 'Copo americano (190 ml → mililitros)', purchaseUnit: 'Copo', stockUnit: 'ml', factor: 190, description: 'Conversão culinária: 1 copo = 190 ml na UEP padronizada' },
        { id: 'unit-pct-50potes', code: 'PCT50PT', name: 'Pacote c/ 50 Potes Plásticos 100ml c/ tampa', purchaseUnit: 'PCT 50 Potes', stockUnit: 'un', factor: 50, description: '1 Pacote = 50 Un de Pote Plástico Descartável 100ml com tampa' },
        { id: 'unit-folha-30adesivos', code: 'FL30AD', name: 'Folha / Rolo c/ 30 Adesivos Personalizados MKT', purchaseUnit: 'Folha 30 Adesivos', stockUnit: 'un', factor: 30, description: '1 Folha = 30 Un de Adesivo Personalizado com código/MKT' }
      ],
      taxProfiles: [
        {
          id: 'tax-mp-insumo',
          name: 'Entrada de Matéria-Prima e Insumos (Simples Nacional)',
          appliesTo: 'raw_material,supply',
          ncm: '1806.20.00',
          cest: '17.001.00',
          cfopEntry: '1101',
          cfopExit: '5101',
          origin: '0',
          csosnCst: '102',
          pisCofinsCst: '49',
          icmsRate: 0,
          issRate: 0,
          pisRate: 0.65,
          cofinsRate: 3.0,
          ipiRate: 0,
          ibptRate: 13.45
        },
        {
          id: 'tax-produto-acabado',
          name: 'Venda de Produção Própria / Revenda (CFOP 5101 / 5102)',
          appliesTo: 'resale_finished,semi_finished,finished',
          ncm: '1905.90.90',
          cest: '17.062.00',
          cfopEntry: '1102',
          cfopExit: '5101',
          origin: '0',
          csosnCst: '102',
          pisCofinsCst: '01',
          icmsRate: 4.0,
          issRate: 0,
          pisRate: 0.65,
          cofinsRate: 3.0,
          ipiRate: 0,
          ibptRate: 16.8
        },
        {
          id: 'tax-ativos',
          name: 'Aquisição de Ativo Imobilizado / Utensílios (CFOP 1551)',
          appliesTo: 'asset',
          ncm: '8438.10.00',
          cest: '',
          cfopEntry: '1551',
          cfopExit: '5551',
          origin: '0',
          csosnCst: '400',
          pisCofinsCst: '98',
          icmsRate: 0,
          issRate: 0,
          pisRate: 0,
          cofinsRate: 0,
          ipiRate: 0,
          ibptRate: 18.2
        },
        {
          id: 'tax-servicos',
          name: 'Prestação / Tomada de Serviços e Eventos (ISS Municipal - LC 116)',
          appliesTo: 'service',
          ncm: 'LC116-17.11',
          cest: '',
          cfopEntry: '1933',
          cfopExit: '5933',
          origin: '0',
          csosnCst: 'ISS',
          pisCofinsCst: '01',
          icmsRate: 0,
          issRate: 5.0,
          pisRate: 0.65,
          cofinsRate: 3.0,
          ipiRate: 0,
          ibptRate: 14.5
        }
      ],
      products: includeDemos ? [
        {
          id: 'ingredient-milk',
          code: '010000001',
          typeCode: '01',
          flowCode: '00',
          seqCode: '00001',
          name: 'Leite Condensado Integral 395g (Moça)',
          shortAlias: 'Leite Cond. Moça',
          technicalSpec: '8% gordura láctea · Padronizado p/ ponto de brigadeiro e recheios de fogo',
          kind: 'raw_material',
          unit: 'g',
          stock: 45425,
          baseUnitCost: 0.008861,
          purchaseUnit: 'Caixa c/ 24 latas (9.480 g)',
          conversion: 9480,
          purchasePrice: 84,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          controlsFefo: true,
          purchasePackagings: [
            { id: 'pkg-milk-cx24', unitId: 'unit-cx24-leite-cond', label: 'Caixa c/ 24 latas (9.480 g)', factor: 9480, supplierEan: '7891000100240', lastTotalValue: 84 },
            { id: 'pkg-milk-cx12', unitId: 'unit-cx-leite-cond', label: 'CX c/ 12 latas 395g (4.740 g)', factor: 4740, supplierEan: '7891000100103', lastTotalValue: 42 },
            { id: 'pkg-milk-lata', unitId: 'unit-lata-395g', label: 'Lata avulsa 395g (395 g)', factor: 395, supplierEan: '7891000100110', lastTotalValue: 4.5 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo',
          ncm: '0402.99.00',
          cfop: '1101'
        },
        {
          id: 'ingredient-cocoa',
          code: '010000002',
          typeCode: '01',
          flowCode: '00',
          seqCode: '00002',
          name: 'Cacau alcalino em pó 100%',
          technicalSpec: '100% cacau alcalinizado · pH 7,2',
          kind: 'raw_material',
          unit: 'g',
          stock: 1000,
          baseUnitCost: 0.028000,
          purchaseUnit: 'PCT 1kg',
          conversion: 1000,
          purchasePrice: 28,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          purchasePackagings: [
            { id: 'pkg-cocoa-1kg', unitId: 'unit-pct-1kg', label: 'PCT 1kg (1.000 g)', factor: 1000, supplierEan: '7892000200201', lastTotalValue: 28 },
            { id: 'pkg-cocoa-800g', unitId: 'unit-pct-800g', label: 'PCT 800g (800 g)', factor: 800, supplierEan: '7892000200218', lastTotalValue: 24 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo',
          ncm: '1805.00.00',
          cfop: '1101'
        },
        {
          id: 'milk-uht-integral',
          code: '010000003',
          typeCode: '01',
          flowCode: '00',
          seqCode: '00003',
          name: 'Leite UHT Integral',
          technicalSpec: '3,0% a 3,5% gordura · Ponto e cremosidade padrão de recheios e massas',
          kind: 'raw_material',
          unit: 'ml',
          stock: 15000,
          baseUnitCost: 0.005200,
          purchaseUnit: 'Fardo 12x1L',
          conversion: 12000,
          purchasePrice: 62.4,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          purchasePackagings: [
            { id: 'pkg-milk-uht-fd12', unitId: 'unit-fd-leite-12x1l', label: 'Fardo 12x1L (12.000 ml)', factor: 12000, supplierEan: '7891000301012', lastTotalValue: 62.4 },
            { id: 'pkg-milk-uht-cx1l', unitId: 'unit-cx-1l', label: 'Caixa 1L (1.000 ml)', factor: 1000, supplierEan: '7891000301005', lastTotalValue: 5.2 },
            { id: 'pkg-milk-uht-gf15', unitId: 'unit-gf-1500ml', label: 'Garrafa 1,5L (1.500 ml)', factor: 1500, supplierEan: '7891000301159', lastTotalValue: 7.8 },
            { id: 'pkg-milk-uht-sc1l', unitId: 'unit-sc-1l', label: 'Saco 1L (1.000 ml)', factor: 1000, supplierEan: '7891000301098', lastTotalValue: 4.8 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo',
          ncm: '0401.20.10',
          cfop: '1101'
        },
        {
          id: 'milk-uht-semidesnatado',
          code: '010000004',
          typeCode: '01',
          flowCode: '00',
          seqCode: '00004',
          name: 'Leite UHT Semidesnatado',
          technicalSpec: '1,2% a 1,5% gordura · Substituto técnico assistido para caldas e massas',
          kind: 'raw_material',
          unit: 'ml',
          stock: 6000,
          baseUnitCost: 0.005000,
          purchaseUnit: 'Fardo 12x1L',
          conversion: 12000,
          purchasePrice: 60,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          purchasePackagings: [
            { id: 'pkg-milk-semi-fd12', unitId: 'unit-fd-leite-12x1l', label: 'Fardo 12x1L (12.000 ml)', factor: 12000, supplierEan: '7891000302019', lastTotalValue: 60 },
            { id: 'pkg-milk-semi-cx1l', unitId: 'unit-cx-1l', label: 'Caixa 1L (1.000 ml)', factor: 1000, supplierEan: '7891000302002', lastTotalValue: 5.0 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo',
          ncm: '0401.20.10',
          cfop: '1101'
        },
        {
          id: 'milk-uht-desnatado',
          code: '010000005',
          typeCode: '01',
          flowCode: '00',
          seqCode: '00005',
          name: 'Leite UHT Desnatado',
          technicalSpec: '< 0,5% gordura · Linhas fit/baixa caloria (altera ponto de cocção e umidade)',
          kind: 'raw_material',
          unit: 'ml',
          stock: 3000,
          baseUnitCost: 0.005100,
          purchaseUnit: 'Caixa 1L',
          conversion: 1000,
          purchasePrice: 5.1,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          purchasePackagings: [
            { id: 'pkg-milk-desn-cx1l', unitId: 'unit-cx-1l', label: 'Caixa 1L (1.000 ml)', factor: 1000, supplierEan: '7891000303009', lastTotalValue: 5.1 },
            { id: 'pkg-milk-desn-fd12', unitId: 'unit-fd-leite-12x1l', label: 'Fardo 12x1L (12.000 ml)', factor: 12000, supplierEan: '7891000303016', lastTotalValue: 61.2 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo',
          ncm: '0401.10.10',
          cfop: '1101'
        },
        {
          id: 'milk-a2-integral',
          code: '018900001',
          typeCode: '01',
          flowCode: '89',
          seqCode: '00001',
          name: 'Leite A2 Integral',
          technicalSpec: '3,5% gordura · Beta-caseína A2A2 (alta digestibilidade / nicho premium)',
          kind: 'raw_material',
          unit: 'ml',
          stock: 4000,
          baseUnitCost: 0.008500,
          purchaseUnit: 'Caixa 1L',
          conversion: 1000,
          purchasePrice: 8.5,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          purchasePackagings: [
            { id: 'pkg-milk-a2-cx1l', unitId: 'unit-cx-1l', label: 'Caixa 1L (1.000 ml)', factor: 1000, supplierEan: '7891000304006', lastTotalValue: 8.5 },
            { id: 'pkg-milk-a2-gf15', unitId: 'unit-gf-1500ml', label: 'Garrafa 1,5L (1.500 ml)', factor: 1500, supplierEan: '7891000304150', lastTotalValue: 12.75 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo',
          ncm: '0401.20.10',
          cfop: '1101'
        },
        {
          id: 'semi-brigadeiro-mass',
          shelfLifeDays: 7,
          historicalCookingFactor: 0.88,
          code: '020000001',
          typeCode: '02',
          flowCode: '00',
          seqCode: '00001',
          name: 'Massa base de brigadeiro cozida (Semi-acabado)',
          technicalSpec: 'Base cozida em ponto de enrolar · Resfriada em filme PVC',
          kind: 'semi_finished',
          unit: 'g',
          stock: 1200,
          baseUnitCost: 0.014500,
          purchaseUnit: 'Panela 350g',
          conversion: 350,
          purchasePrice: 5.075,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          purchasePackagings: [],
          salePresentations: [],
          taxProfileId: 'tax-produto-acabado',
          ncm: '1806.20.00',
          cfop: '5101'
        },
        {
          id: 'byproduct-cake-crumbs',
          code: '030000001',
          typeCode: '03',
          flowCode: '00',
          seqCode: '00001',
          name: 'Aparas / Farelo de Pão de Ló Baunilha (Subproduto Reversível)',
          technicalSpec: 'Sobras limpas do nivelamento de bolos · Insumo p/ Cake Pop e Copo da Felicidade',
          kind: 'by_product',
          unit: 'g',
          stock: 850,
          baseUnitCost: 0.004200,
          purchaseUnit: 'Bandeja 500g',
          conversion: 500,
          purchasePrice: 2.1,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          isByProduct: true,
          purchasePackagings: [],
          salePresentations: [],
          taxProfileId: 'tax-produto-acabado',
          ncm: '1905.90.90',
          cfop: '5101'
        },
        {
          id: 'finished-brigadeiro',
          shelfLifeDays: 5,
          historicalCookingFactor: 0.88,
          code: '040000001',
          typeCode: '04',
          flowCode: '00',
          seqCode: '00001',
          name: 'Brigadeiro tradicional gourmet',
          technicalSpec: '20 g boleado + confeito belga · Permite saída p/ Degustação/Cortesia',
          kind: 'finished_product',
          unit: 'un',
          stock: 60,
          baseUnitCost: 0.525000,
          purchaseUnit: 'UN',
          conversion: 1,
          purchasePrice: 0,
          showInMenu: true,
          movesStock: true,
          allowInRecipe: false,
          allowTastingSample: true,
          purchasePackagings: [
            { id: 'pkg-brig-un', unitId: 'unit-un-1', label: 'UN (Unidade)', factor: 1, supplierEan: '', lastTotalValue: 0 }
          ],
          salePresentations: [
            { id: 'pres-brig-un', label: 'Unidade avulsa (1 UN)', factor: 1, suggestedPrice: 4.5, mode: 'recipe_or_direct' },
            { id: 'pres-brig-cx4', label: 'Caixinha degustação c/ 4 UN', factor: 4, suggestedPrice: 16, mode: 'direct' },
            { id: 'pres-brig-cento', label: 'Cento de festa (100 UN)', factor: 100, suggestedPrice: 360, mode: 'direct' }
          ],
          taxProfileId: 'tax-produto-acabado',
          ncm: '1905.90.90',
          cfop: '5101'
        },
        {
          id: 'finished-weighed-cake',
          code: '040000004',
          typeCode: '04',
          flowCode: '00',
          seqCode: '00004',
          name: 'Torta Holandesa / Buffet de Sobremesas a Quilo (Balança PDV)',
          technicalSpec: 'Venda fracionada por peso (g/kg) integrada à balança de checkout',
          kind: 'finished_product',
          unit: 'g',
          stock: 3500,
          baseUnitCost: 0.032000,
          purchaseUnit: 'Torta Inteira 1.750g',
          conversion: 1750,
          purchasePrice: 56,
          showInMenu: true,
          movesStock: true,
          allowInRecipe: false,
          isWeighedSale: true,
          allowTastingSample: true,
          purchasePackagings: [],
          salePresentations: [
            { id: 'pres-torta-100g', label: 'Porção Balança 100 g (R$ 8,90 / 100g)', factor: 100, suggestedPrice: 8.9, mode: 'direct' },
            { id: 'pres-torta-fatia220g', label: 'Fatia Média Pesada (~220 g)', factor: 220, suggestedPrice: 19.58, mode: 'direct' },
            { id: 'pres-torta-kg', label: 'Quilo no Balcão / Self-Service (1.000 g)', factor: 1000, suggestedPrice: 89, mode: 'direct' }
          ],
          taxProfileId: 'tax-produto-acabado',
          ncm: '1905.90.90',
          cfop: '5101'
        },
        {
          id: 'resale-juice',
          code: '050000001',
          typeCode: '05',
          flowCode: '00',
          seqCode: '00001',
          name: 'Suco natural integral refrigerado (Revenda / Consignação)',
          technicalSpec: 'Item pronto de terceiro · Suporta compra direta ou acerto por consignação',
          kind: 'resale_finished',
          unit: 'ml',
          stock: 5000,
          baseUnitCost: 0.009000,
          purchaseUnit: 'GL 5L',
          conversion: 5000,
          purchasePrice: 45,
          showInMenu: true,
          movesStock: true,
          allowInRecipe: false,
          isConsigned: true,
          purchasePackagings: [
            { id: 'pkg-juice-gl5l', unitId: 'unit-gl-5l', label: 'Galão 5L (5.000 mL)', factor: 5000, supplierEan: '7893000300300', lastTotalValue: 45 },
            { id: 'pkg-juice-gf900', unitId: 'unit-gf-900ml', label: 'Garrafa 900 mL (900 mL)', factor: 900, supplierEan: '7893000300317', lastTotalValue: 9.9 }
          ],
          salePresentations: [
            { id: 'pres-juice-copo300', label: 'Copo 300 mL (baixa 300 mL)', factor: 300, suggestedPrice: 8, mode: 'direct' },
            { id: 'pres-juice-jarra1l', label: 'Jarra 1 L (baixa 1.000 mL)', factor: 1000, suggestedPrice: 22, mode: 'direct' }
          ],
          taxProfileId: 'tax-produto-acabado',
          ncm: '2009.89.90',
          cfop: '5102'
        },
        {
          id: 'kit-cento-sortido',
          code: '060000001',
          typeCode: '06',
          flowCode: '00',
          seqCode: '00001',
          name: 'Kit Cento Sortido de Festa / Combo Degustação + Bebida',
          technicalSpec: 'Composição comercial sem cocção (50 Brigadeiros + 1L Suco) · Baixa componentes na venda',
          kind: 'virtual_kit',
          unit: 'un',
          stock: 0,
          baseUnitCost: 35.250000,
          purchaseUnit: 'KIT',
          conversion: 1,
          purchasePrice: 35.25,
          showInMenu: true,
          movesStock: false,
          allowInRecipe: false,
          isVirtualKit: true,
          kitComponents: [
            { productId: 'finished-brigadeiro', qty: 50, label: '50× Brigadeiro tradicional gourmet' },
            { productId: 'resale-juice', qty: 1000, label: '1.000 mL Suco natural integral' }
          ],
          purchasePackagings: [],
          salePresentations: [
            { id: 'pres-kit-festa', label: 'Kit Festa Completo (Baixa automática dos itens filhos)', factor: 1, suggestedPrice: 210, mode: 'virtual_kit' }
          ],
          taxProfileId: 'tax-produto-acabado',
          ncm: '1905.90.90',
          cfop: '5101'
        },
        {
          id: 'packaging-cups',
          code: '070000001',
          typeCode: '07',
          flowCode: '00',
          seqCode: '00001',
          name: 'Forminhas plissadas nº 5',
          technicalSpec: 'Papel impermeável p/ doces finos 20g (entra na Ficha Técnica)',
          kind: 'supply',
          unit: 'un',
          stock: 200,
          baseUnitCost: 0.090000,
          purchaseUnit: 'PCT 100un',
          conversion: 100,
          purchasePrice: 9,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          purchasePackagings: [
            { id: 'pkg-cups-100', unitId: 'unit-pct-100un', label: 'PCT 100un (100 UN)', factor: 100, supplierEan: '7891112223334', lastTotalValue: 9 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo',
          ncm: '4823.69.00',
          cfop: '1101'
        },
        {
          id: 'mro-cleaning-kit',
          code: '080000001',
          typeCode: '08',
          flowCode: '00',
          seqCode: '00001',
          name: 'Detergente Desengordurante Neutro Profissional 5L (MRO Limpeza)',
          technicalSpec: 'Higienização de bancadas inox e utensílios · Baixa em Despesa Operacional / CIF',
          kind: 'mro_consumable',
          unit: 'ml',
          stock: 10000,
          baseUnitCost: 0.007600,
          purchaseUnit: 'GL 5L',
          conversion: 5000,
          purchasePrice: 38,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: false,
          isInternalMro: true,
          purchasePackagings: [
            { id: 'pkg-mro-gl5l', unitId: 'unit-gl-5l', label: 'Galão 5L (5.000 mL)', factor: 5000, supplierEan: '7898887770012', lastTotalValue: 38 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo',
          ncm: '3402.50.00',
          cfop: '1556'
        },
        {
          id: 'asset-mixer',
          code: '090800001',
          typeCode: '09',
          flowCode: '08',
          seqCode: '00001',
          name: 'Suporte Provençal de Porcelana 3 Andares + Espátula Inox (Locação Eventos)',
          technicalSpec: 'Acervo retornável p/ mesa de doces · Custódia: Disponível / Em Evento / Em Higienização',
          kind: 'asset',
          unit: 'un',
          stock: 6,
          loanedOutQty: 2,
          custodyStatus: '4 Disponíveis · 2 Com Cliente (Evento Sábado)',
          baseUnitCost: 185.000000,
          purchaseUnit: 'UN',
          conversion: 1,
          purchasePrice: 185,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: false,
          isReturnableLoan: true,
          purchasePackagings: [
            { id: 'pkg-mixer-un', unitId: 'unit-un-1', label: 'UN (Unidade)', factor: 1, supplierEan: '7890000100011', lastTotalValue: 185 }
          ],
          salePresentations: [
            { id: 'pres-loan-weekend', label: 'Locação Diária / Fim de Semana (Comodato c/ Retorno)', factor: 1, suggestedPrice: 65, mode: 'loan_return' }
          ],
          taxProfileId: 'tax-ativos',
          ncm: '6911.10.90',
          cfop: '5908'
        },
        {
          id: 'service-delivery',
          code: '100000001',
          typeCode: '10',
          flowCode: '00',
         seqCode: '00001',
          name: 'Taxa de Frete Refrigerado / Confeiteiro p/ Montagem de Mesa / Arte 3D',
          technicalSpec: 'Serviços operacionais específicos do ramo alimentício (Frete, Garçom/Copeira, Rolha, Arte 3D)',
          kind: 'service',
          serviceSubtype: 'frete_refrigerado',
          unit: 'un',
          stock: 0,
          baseUnitCost: 15.000000,
          purchaseUnit: 'UN',
          conversion: 1,
          purchasePrice: 15,
          showInMenu: true,
          movesStock: false,
          allowInRecipe: false,
          purchasePackagings: [],
          salePresentations: [
            { id: 'pres-srv-frete', label: 'Taxa de Deslocamento / Frete Refrigerado', factor: 1, suggestedPrice: 45, mode: 'service' },
            { id: 'pres-srv-copeira', label: 'Mão de Obra no Local (Garçom / Confeiteiro Mesa · Diária)', factor: 1, suggestedPrice: 280, mode: 'service' },
            { id: 'pres-srv-rolha', label: 'Taxa de Rolha / Taxa de Descarte', factor: 1, suggestedPrice: 50, mode: 'service' },
            { id: 'pres-srv-arte3d', label: 'Personalização / Arte Manual 3D em Pasta Americana', factor: 1, suggestedPrice: 120, mode: 'service' }
          ],
          taxProfileId: 'tax-servicos',
          ncm: 'LC116-17.11',
          cfop: '5933'
        },
        {
          id: 'ingredient-milk-itambe',
          code: '010000034',
          typeCode: '01',
          flowCode: '00',
          seqCode: '00034',
          name: 'Leite Cond. Itambé 395g',
          shortAlias: 'Leite Cond. Itambé',
          technicalSpec: '8% gordura láctea · Substituto comercial 1:1 homologado',
          kind: 'raw_material',
          unit: 'g',
          stock: 9480,
          baseUnitCost: 0.008750,
          purchaseUnit: 'CX (24x395g)',
          conversion: 9480,
          purchasePrice: 82.95,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          controlsFefo: true,
          purchasePackagings: [
            { id: 'pkg-itambe-cx24', unitId: 'unit-cx24-leite-cond', label: 'Caixa c/ 24 latas (9.480 g)', factor: 9480, supplierEan: '7891000100851', lastTotalValue: 82.95 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo'
        },
        {
          id: 'ingredient-milk-piracanjuba',
          code: '010000055',
          typeCode: '01',
          flowCode: '00',
          seqCode: '00055',
          name: 'Leite Cond. Piracanjuba 395g',
          shortAlias: 'Leite Cond. Piracanjuba',
          technicalSpec: 'Semidesnatado / Integral 6% a 8% gordura · Substituto 1:1 FEFO',
          kind: 'raw_material',
          unit: 'g',
          stock: 4740,
          baseUnitCost: 0.008400,
          purchaseUnit: 'CX (12x395g)',
          conversion: 4740,
          purchasePrice: 39.8,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          controlsFefo: true,
          purchasePackagings: [
            { id: 'pkg-pira-cx12', unitId: 'unit-cx-leite-cond', label: 'CX c/ 12 latas 395g (4.740 g)', factor: 4740, supplierEan: '7891000100554', lastTotalValue: 39.8 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo'
        },
        {
          id: 'ingredient-milk-zerolact',
          code: '019900008',
          typeCode: '01',
          flowCode: '99',
          seqCode: '00008',
          name: 'Leite Cond. Zero Lactose 395g',
          shortAlias: 'Leite Cond. Zero Lact',
          technicalSpec: 'Restrição 99 (Intolerância à Lactose) · Enzima lactase ativa',
          kind: 'raw_material',
          unit: 'g',
          stock: 3950,
          baseUnitCost: 0.011392,
          purchaseUnit: 'Lata 395g',
          conversion: 395,
          purchasePrice: 4.5,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          controlsFefo: true,
          purchasePackagings: [
            { id: 'pkg-zl-lata395', unitId: 'unit-lata-395g', label: 'Lata / Caixa de 395g', factor: 395, supplierEan: '7891000990012', lastTotalValue: 4.5 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo'
        },
        {
          id: 'ingredient-doce-leite',
          code: '010000110',
          typeCode: '01',
          flowCode: '00',
          seqCode: '00110',
          name: 'Doce de Leite Pastoso Tradicional',
          shortAlias: 'Doce de Leite Pastoso',
          technicalSpec: 'Base cozida caramelizada · Ajusta cocção (85% proporção p/ reduzir açúcar)',
          kind: 'raw_material',
          unit: 'g',
          stock: 5000,
          baseUnitCost: 0.012400,
          purchaseUnit: 'PCT 1kg',
          conversion: 1000,
          purchasePrice: 12.4,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          controlsFefo: true,
          purchasePackagings: [
            { id: 'pkg-dl-1kg', unitId: 'unit-pct-1kg', label: 'Pacote Comercial de 1 kg', factor: 1000, supplierEan: '7891000101100', lastTotalValue: 12.4 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo'
        },
        {
          id: 'ingredient-sugar-25kg',
          code: '010000025',
          typeCode: '01',
          flowCode: '00',
          seqCode: '00025',
          name: 'Açúcar Refinado Especial Sacaria 25kg',
          shortAlias: 'Açúcar Refinado',
          technicalSpec: 'Sacaria industrial 25 kg · Após aberto, fracionar em potes plásticos herméticos (Validade secundária ANVISA: +30 dias seco vedado)',
          kind: 'raw_material',
          unit: 'g',
          stock: 25000,
          secondaryShelfLifeDays: 30,
          baseUnitCost: 0.004600,
          purchaseUnit: 'Saco 25kg',
          conversion: 25000,
          purchasePrice: 115,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          controlsFefo: true,
          purchasePackagings: [
            { id: 'pkg-sugar-sc25', unitId: 'unit-sc-25kg', label: 'Saco Industrial 25kg (25.000 g)', factor: 25000, supplierEan: '7891000250001', lastTotalValue: 115 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo'
        },
        {
          id: 'ingredient-chocolate-nobre',
          code: '010000029',
          typeCode: '01',
          flowCode: '00',
          seqCode: '00029',
          name: 'Chocolate Nobre Meio Amargo 54% Barra 2,1kg',
          shortAlias: 'Choc. Nobre 54%',
          technicalSpec: 'Manteiga de cacau pura · Fracionado/derretido em potes ou bisnagas (Validade secundária ANVISA: +15 dias fechado)',
          kind: 'raw_material',
          unit: 'g',
          stock: 4200,
          secondaryShelfLifeDays: 15,
          baseUnitCost: 0.048000,
          purchaseUnit: 'PCT 1kg',
          conversion: 1000,
          purchasePrice: 48,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          controlsFefo: true,
          purchasePackagings: [
            { id: 'pkg-choc-1kg', unitId: 'unit-pct-1kg', label: 'Barra / Pacote 1kg (1.000 g)', factor: 1000, supplierEan: '7891000290014', lastTotalValue: 48 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo'
        },
        {
          id: 'ingredient-butter-unsalted',
          code: '010000018',
          typeCode: '01',
          flowCode: '00',
          seqCode: '00018',
          name: 'Manteiga Extra Sem Sal 82% Lipídios',
          shortAlias: 'Manteiga s/ Sal',
          technicalSpec: '82% gordura láctea · Brilho e maciez em massas cozidas',
          kind: 'raw_material',
          unit: 'g',
          stock: 3000,
          baseUnitCost: 0.036000,
          purchaseUnit: 'PCT 1kg',
          conversion: 1000,
          purchasePrice: 36,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          controlsFefo: true,
          purchasePackagings: [
            { id: 'pkg-butter-1kg', unitId: 'unit-pct-1kg', label: 'Bloco 1kg (1.000 g)', factor: 1000, supplierEan: '7891000100189', lastTotalValue: 36 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo'
        },
        {
          id: 'packaging-pote-100ml',
          code: '070000012',
          typeCode: '07',
          flowCode: '00',
          seqCode: '00012',
          name: 'Pote Plástico 100ml',
          shortAlias: 'Pote 100ml',
          technicalSpec: 'Pote cristal PP 100ml p/ doces de colher (entra na Ficha Técnica)',
          kind: 'supply',
          unit: 'un',
          stock: 350,
          baseUnitCost: 0.350000,
          purchaseUnit: 'PCT 50 Potes',
          conversion: 50,
          purchasePrice: 17.5,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          controlsFefo: false,
          purchasePackagings: [
            { id: 'pkg-pote100-50', unitId: 'unit-pct-50potes', label: 'PCT 50 Potes (50 UN)', factor: 50, supplierEan: '7897000000121', lastTotalValue: 17.5 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo'
        },
        {
          id: 'packaging-tampa-100ml',
          code: '070000045',
          typeCode: '07',
          flowCode: '00',
          seqCode: '00045',
          name: 'Tampa Pote 100ml',
          shortAlias: 'Tampa 100ml',
          technicalSpec: 'Tampa lacre hermético p/ pote 100ml (entra na Ficha Técnica)',
          kind: 'supply',
          unit: 'un',
          stock: 350,
          baseUnitCost: 0.150000,
          purchaseUnit: 'PCT 50 Tampas',
          conversion: 50,
          purchasePrice: 7.5,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          controlsFefo: false,
          purchasePackagings: [
            { id: 'pkg-tampa100-50', unitId: 'unit-pct-50potes', label: 'PCT 50 Tampas (50 UN)', factor: 50, supplierEan: '7897000000459', lastTotalValue: 7.5 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo'
        },
        {
          id: 'packaging-adesivo-logo',
          code: '070000099',
          typeCode: '07',
          flowCode: '00',
          seqCode: '00099',
          name: 'Adesivo Redondo Logo',
          shortAlias: 'Adesivo Logo MKT',
          technicalSpec: 'Vinil adesivo 4x4cm personalizado com código/MKT (entra na Ficha Técnica)',
          kind: 'supply',
          unit: 'un',
          stock: 600,
          baseUnitCost: 0.120000,
          purchaseUnit: 'Folha 30 Adesivos',
          conversion: 30,
          purchasePrice: 3.6,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          controlsFefo: false,
          purchasePackagings: [
            { id: 'pkg-adesivo-fl30', unitId: 'unit-folha-30adesivos', label: 'Folha 30 Adesivos (30 UN)', factor: 30, supplierEan: '7897000000992', lastTotalValue: 3.6 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo'
        },
        {
          id: 'finished-brigadeiro-pote-3un',
          code: '040000015',
          typeCode: '04',
          flowCode: '00',
          seqCode: '00015',
          name: 'Brigadeiro de Panela (Pote 3 un)',
          shortAlias: 'Brig. Panela Pote 100ml',
          technicalSpec: 'Pote 100ml de brigadeiro cremoso de colher · Rendimento padrão da panela: 3 potes',
          kind: 'finished_product',
          unit: 'un',
          stock: 24,
          shelfLifeDays: 5,
          suggestedPrice: 9.9,
          baseUnitCost: 2.283333,
          purchaseUnit: 'UN',
          conversion: 1,
          purchasePrice: 0,
          showInMenu: true,
          movesStock: true,
          allowInRecipe: false,
          controlsFefo: true,
          purchasePackagings: [],
          salePresentations: [
            { id: 'pres-brig-pote-un', label: 'Pote Individual 100ml (1 UN)', factor: 1, suggestedPrice: 9.9, mode: 'recipe_or_direct' },
            { id: 'pres-brig-pote-kit3', label: 'Kit 3 Potes 100ml (3 UN)', factor: 3, suggestedPrice: 27.9, mode: 'recipe_or_direct' }
          ],
          taxProfileId: 'tax-produto-acabado'
        },
        {
          id: 'finished-torta-limao',
          code: '040000088',
          typeCode: '04',
          flowCode: '00',
          seqCode: '00088',
          name: 'Torta de Limão Inteira',
          shortAlias: 'Torta Limão 1,5kg',
          technicalSpec: 'Torta de Limão Siciliano 1,5kg com merengue suíço maçaricado',
          kind: 'finished_product',
          unit: 'un',
          stock: 4,
          shelfLifeDays: 4,
          suggestedPrice: 118,
          baseUnitCost: 42.000000,
          purchaseUnit: 'UN',
          conversion: 1,
          purchasePrice: 0,
          showInMenu: true,
          movesStock: true,
          allowInRecipe: false,
          controlsFefo: true,
          purchasePackagings: [],
          salePresentations: [
            { id: 'pres-torta-limao-un', label: 'Torta Inteira 1,5kg (1 UN)', factor: 1, suggestedPrice: 118, mode: 'recipe_or_direct' }
          ],
          taxProfileId: 'tax-produto-acabado'
        },
        {
          id: 'finished-brigadeiro-zerolact',
          code: '049900042',
          typeCode: '04',
          flowCode: '99',
          seqCode: '00042',
          name: 'Brigadeiro Gourmet Tradicional Zero Lactose',
          shortAlias: 'Brig. Zero Lactose',
          technicalSpec: '5 dias ambiente / 30 dias congelado · Protocolo Sanitário 99 (Zero Lactose)',
          kind: 'finished_product',
          unit: 'un',
          stock: 40,
          shelfLifeDays: 5,
          suggestedPrice: 4.5,
          baseUnitCost: 0.680000,
          purchaseUnit: 'UN',
          conversion: 1,
          purchasePrice: 0,
          showInMenu: true,
          movesStock: true,
          allowInRecipe: false,
          controlsFefo: true,
          purchasePackagings: [],
          salePresentations: [
            { id: 'pres-brig-zl-un', label: 'Unidade padrão (1 UN)', factor: 1, suggestedPrice: 4.5, mode: 'recipe_or_direct' }
          ],
          taxProfileId: 'tax-produto-acabado'
        },
        {
          id: 'resale-soda-can',
          code: '050000002',
          typeCode: '05',
          flowCode: '00',
          seqCode: '00002',
          name: 'Refrigerante Lata 350ml',
          shortAlias: 'Refri Lata 350ml',
          technicalSpec: 'Bebida gelada pronta p/ revenda 1:1 (FEFO)',
          kind: 'resale_finished',
          unit: 'un',
          stock: 24,
          shelfLifeDays: 180,
          suggestedPrice: 6.0,
          baseUnitCost: 3.100000,
          purchaseUnit: 'Fardo c/ 12 latas',
          conversion: 12,
          purchasePrice: 37.2,
          showInMenu: true,
          movesStock: true,
          allowInRecipe: false,
          controlsFefo: true,
          purchasePackagings: [
            { id: 'pkg-soda-fd12', unitId: 'unit-un-1', label: 'Fardo c/ 12 latas (12 UN)', factor: 12, supplierEan: '7894900010015', lastTotalValue: 37.2 }
          ],
          salePresentations: [
            { id: 'pres-soda-un', label: 'Lata Gelada 350ml (1 UN)', factor: 1, suggestedPrice: 6.0, mode: 'direct' }
          ],
          taxProfileId: 'tax-revenda-st',
          ncm: '2202.10.00',
          cfop: '5405'
        },
        {
          id: 'packaging-sacola-kraft',
          code: '070000050',
          typeCode: '07',
          flowCode: '00',
          seqCode: '00050',
          name: 'Sacola Kraft M Despacho Delivery',
          shortAlias: 'Sacola Kraft M',
          technicalSpec: 'Embalagem de transporte e expedição · Baixada automaticamente no KDS ao despachar pedido',
          kind: 'supply',
          unit: 'un',
          stock: 120,
          baseUnitCost: 0.950000,
          purchaseUnit: 'Pacote c/ 50 un',
          conversion: 50,
          purchasePrice: 47.5,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          controlsFefo: false,
          purchasePackagings: [
            { id: 'pkg-sacola-50', unitId: 'unit-pct-50potes', label: 'Pacote c/ 50 Sacolas Kraft M (50 UN)', factor: 50, supplierEan: '7897000000503', lastTotalValue: 47.5 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo',
          ncm: '4819.40.00',
          cfop: '1101'
        },
        {
          id: 'kit-festa-50-doces',
          code: '060000003',
          typeCode: '06',
          flowCode: '00',
          seqCode: '00003',
          name: 'Kit Festa 50 Doces',
          shortAlias: 'Kit Festa 50 Doces',
          technicalSpec: 'Combo virtual sem estoque próprio: explode 50× Brigadeiro Gourmet + 1× Sacola Kraft M',
          kind: 'virtual_kit',
          unit: 'un',
          stock: 0,
          suggestedPrice: 85.0,
          baseUnitCost: 34.950000,
          purchaseUnit: 'KIT',
          conversion: 1,
          purchasePrice: 0,
          showInMenu: true,
          movesStock: false,
          allowInRecipe: false,
          controlsFefo: false,
          isVirtualKit: true,
          kitComponents: [
            { productId: 'finished-brigadeiro', qty: 50 },
            { productId: 'packaging-sacola-kraft', qty: 1 }
          ],
          purchasePackagings: [],
          salePresentations: [
            { id: 'pres-kit50-un', label: 'Kit Festa Completo (50 Doces + Embalagem)', factor: 1, suggestedPrice: 85.0, mode: 'virtual_kit' }
          ],
          taxProfileId: 'tax-produto-acabado',
          ncm: '1806.90.00',
          cfop: '5101'
        },
        {
          id: 'service-delivery-fee',
          code: '100000002',
          typeCode: '10',
          flowCode: '00',
          seqCode: '00002',
          name: 'Taxa de Entrega',
          shortAlias: 'Taxa de Entrega',
          technicalSpec: 'Serviço de entrega urbana · Compõe faturamento sem movimentar estoque físico',
          kind: 'service',
          unit: 'un',
          stock: 0,
          suggestedPrice: 10.0,
          baseUnitCost: 0,
          purchaseUnit: 'UN',
          conversion: 1,
          purchasePrice: 0,
          showInMenu: true,
          movesStock: false,
          allowInRecipe: false,
          controlsFefo: false,
          purchasePackagings: [],
          salePresentations: [
            { id: 'pres-delivery-std', label: 'Taxa de Entrega Urbana', factor: 1, suggestedPrice: 10.0, mode: 'service' }
          ],
          taxProfileId: 'tax-servicos',
          ncm: 'LC116-17.11',
          cfop: '5933'
        },
        {
          id: 'comodato-bandeja-espelhada',
          code: '110000001',
          typeCode: '11',
          flowCode: '00',
          seqCode: '00001',
          name: 'Bandeja Espelhada G (Comodato Festa)',
          shortAlias: 'Bandeja Espelhada G',
          technicalSpec: 'Acervo retornável (Tipo 11 - Comodato) · Vinculado ao PV com Termo de Devolução',
          kind: 'comodato',
          unit: 'un',
          stock: 6,
          loanedOutQty: 2,
          custodyStatus: '6 Disponíveis · 2 Emprestadas em Eventos',
          baseUnitCost: 110.000000,
          purchaseUnit: 'UN',
          conversion: 1,
          purchasePrice: 110,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: false,
          controlsFefo: false,
          isReturnableLoan: true,
          purchasePackagings: [],
          salePresentations: [],
          taxProfileId: 'tax-ativos',
          ncm: '7009.92.00',
          cfop: '5908'
        },
        {
          id: 'ingredient-butter-aviacao',
          code: '010000022',
          typeCode: '01',
          flowCode: '00',
          seqCode: '00022',
          name: 'Manteiga Extra Sem Sal Aviação 500g',
          shortAlias: 'Manteiga Aviação s/ Sal',
          technicalSpec: '82% gordura láctea · Substituto comercial direto 1:1 da Manteiga Extra Sem Sal',
          kind: 'raw_material',
          unit: 'g',
          stock: 2500,
          baseUnitCost: 0.038000,
          purchaseUnit: 'Pote 500g',
          conversion: 500,
          purchasePrice: 19,
          showInMenu: false,
          movesStock: true,
          allowInRecipe: true,
          controlsFefo: true,
          purchasePackagings: [
            { id: 'pkg-butter-av500', unitId: 'unit-pct-500g', label: 'Pote/Lata 500g (500 g)', factor: 500, supplierEan: '7891000100226', lastTotalValue: 19 }
          ],
          salePresentations: [],
          taxProfileId: 'tax-mp-insumo'
        }
      ] : [],
      equivalences: includeDemos ? [
        {
          id: 'eq-milk-itambe',
          primaryProductId: 'ingredient-milk',
          equivalentProductId: 'ingredient-milk-itambe',
          factor: 1.0,
          impactType: 'Neutro (Mesmo)',
          triggerRule: 'auto_zero',
          technicalNote: 'Substituto comercial direto 1:1 (Itambé 395g)'
        },
        {
          id: 'eq-milk-piracanjuba',
          primaryProductId: 'ingredient-milk',
          equivalentProductId: 'ingredient-milk-piracanjuba',
          factor: 1.0,
          impactType: 'Neutro (Mesmo)',
          triggerRule: 'auto_zero',
          technicalNote: 'Substituto comercial direto 1:1 (Piracanjuba 395g)'
        },
        {
          id: 'eq-butter-aviacao',
          primaryProductId: 'ingredient-butter-unsalted',
          equivalentProductId: 'ingredient-butter-aviacao',
          factor: 1.0,
          impactType: 'Neutro (Mesmo)',
          triggerRule: 'auto_zero',
          technicalNote: 'Substituto comercial direto 1:1 (Manteiga Sem Sal Aviação)'
        },
        {
          id: 'eq-uht-semi',
          primaryProductId: 'milk-uht-integral',
          equivalentProductId: 'milk-uht-semidesnatado',
          factor: 1.0,
          impactType: 'Neutro (Mesmo)',
          triggerRule: 'auto_zero',
          technicalNote: 'Substituto técnico 1:1 para caldas e massas'
        }
      ] : [],
      recipes: includeDemos ? [
        {
          id: 'recipe-brigadeiro-pote-100ml',
          code: 'RT-00042',
          name: 'Brigadeiro de Panela no Pote 100ml (Padrão)',
          productId: 'finished-brigadeiro-pote-3un',
          status: 'ok',
          isAutoGenerated: false,
          rawInputQty: 515,
          cookedExpectedWeightG: 300,
          yieldQty: 3,
          yieldUnit: 'un',
          portionNetWeightG: 100,
          prepTimeMinutes: 25,
          cookingTimeMinutes: 18,
          cookingLossPercent: 41.75,
          equipment: 'Fogão Industrial Boca 2',
          transformNote: '1 lata Leite Cond. (395g) + 2 col. sopa Manteiga s/ sal (40g) + 4 col. sopa Achocolatado (80g) = 515g crus -> 300g cozidos (FC 0,5825) + 3 potes 100ml + 3 tampas + 3 adesivos',
          items: [
            { productId: 'ingredient-milk', inputQty: 1, inputMeasure: 'can_395g', measureLabel: 'Lata 395g', qty: 395, isPackaging: false, allowSubstitute: true, substituteProductId: 'ingredient-milk-itambe' },
            { productId: 'ingredient-butter-unsalted', inputQty: 2, inputMeasure: 'tbsp_20g', measureLabel: 'Colher Sopa (20g)', qty: 40, isPackaging: false, allowSubstitute: true, substituteProductId: 'ingredient-butter-aviacao' },
            { productId: 'ingredient-cocoa', inputQty: 4, inputMeasure: 'tbsp_20g', measureLabel: 'Colher Sopa (20g)', qty: 80, isPackaging: false, allowSubstitute: false, substituteProductId: '' },
            { productId: 'packaging-pote-100ml', inputQty: 3, inputMeasure: 'base_un', measureLabel: 'un', qty: 3, isPackaging: true },
            { productId: 'packaging-tampa-100ml', inputQty: 3, inputMeasure: 'base_un', measureLabel: 'un', qty: 3, isPackaging: true },
            { productId: 'packaging-adesivo-logo', inputQty: 3, inputMeasure: 'base_un', measureLabel: 'un', qty: 3, isPackaging: true }
          ]
        },
        {
          id: 'recipe-torta-limao-auto',
          code: 'RT-00043',
          name: 'Torta de Limão Siciliano 1,5kg',
          productId: 'finished-torta-limao',
          status: 'provisional',
          isAutoGenerated: true,
          rawInputQty: 1500,
          cookedExpectedWeightG: 1500,
          yieldQty: 1,
          yieldUnit: 'un',
          portionNetWeightG: 1500,
          prepTimeMinutes: 0,
          cookingTimeMinutes: 0,
          cookingLossPercent: 0,
          equipment: 'A definir',
          transformNote: 'Ficha técnica provisória (1:1 auto-gerada no cadastro do produto). Insumos de produção ainda não cadastrados.',
          items: [
            { productId: 'finished-torta-limao', inputQty: 1, inputMeasure: 'base_un', measureLabel: 'un', qty: 1, isPackaging: false }
          ]
        },
        {
          id: 'recipe-semi-mass',
          code: 'RT-00010',
          name: 'Cocção da Massa Base de Brigadeiro (Perda por evaporação)',
          productId: 'semi-brigadeiro-mass',
          status: 'ok',
          isAutoGenerated: false,
          rawInputQty: 575,
          cookedExpectedWeightG: 350,
          yieldQty: 1,
          yieldUnit: 'un',
          portionNetWeightG: 350,
          prepTimeMinutes: 20,
          cookingTimeMinutes: 15,
          cookingLossPercent: 39.13,
          equipment: 'Panela Mexedora Inox 1',
          transformNote: '575 g/ml brutos (395 g leite cond. + 150 ml Leite UHT Integral + 30 g cacau) reduzem no fogo para 350 g cozidos (FC 0,6087)',
          items: [
            { productId: 'ingredient-milk', inputQty: 1, inputMeasure: 'can_395g', measureLabel: 'Lata 395g', qty: 395, isPackaging: false, allowSubstitute: true, substituteProductId: 'ingredient-milk-itambe' },
            { productId: 'milk-uht-integral', inputQty: 150, inputMeasure: 'base_ml', measureLabel: 'ml', qty: 150, isPackaging: false, allowSubstitute: true, substituteProductId: 'milk-uht-semidesnatado' },
            { productId: 'ingredient-cocoa', inputQty: 30, inputMeasure: 'base_g', measureLabel: 'g', qty: 30, isPackaging: false, allowSubstitute: false, substituteProductId: '' }
          ]
        },
        {
          id: 'recipe-brigadeiro',
          code: 'RT-00012',
          name: 'Brigadeiro Gourmet Enrolado 20g (Padrão)',
          productId: 'finished-brigadeiro',
          status: 'ok',
          isAutoGenerated: false,
          rawInputQty: 575,
          cookedExpectedWeightG: 200,
          yieldQty: 10,
          yieldUnit: 'un',
          portionNetWeightG: 20,
          prepTimeMinutes: 30,
          cookingTimeMinutes: 18,
          cookingLossPercent: 65.22,
          equipment: 'Fogão Industrial Boca 1',
          transformNote: 'Consome 395 g de leite condensado, 150 ml de Leite UHT Integral, 30 g de cacau -> 200 g cozidos (10 doces de 20g) + 10 forminhas',
          items: [
            { productId: 'ingredient-milk', inputQty: 1, inputMeasure: 'can_395g', measureLabel: 'Lata 395g', qty: 395, isPackaging: false, allowSubstitute: true, substituteProductId: 'ingredient-milk-itambe' },
            { productId: 'milk-uht-integral', inputQty: 150, inputMeasure: 'base_ml', measureLabel: 'ml', qty: 150, isPackaging: false, allowSubstitute: true, substituteProductId: 'milk-uht-semidesnatado' },
            { productId: 'ingredient-cocoa', inputQty: 30, inputMeasure: 'base_g', measureLabel: 'g', qty: 30, isPackaging: false, allowSubstitute: false, substituteProductId: '' },
            { productId: 'packaging-cups', inputQty: 10, inputMeasure: 'base_un', measureLabel: 'un', qty: 10, isPackaging: true, allowSubstitute: false, substituteProductId: '' }
          ]
        }
      ] : [],
      orders: includeDemos ? [
        { id: 'demo-order-1', pvCode: 'PV-202612-0490', customer: 'Carlos Eduardo', productId: 'kit-festa-50-doces', qty: 1, total: 85, date: isoToday(), deliveryDate: addDays(isoToday(), 2), status: 'kitchen', channel: 'Encomenda', allergy: '' },
        { id: 'demo-order-2', pvCode: 'PV-202612-0488', customer: 'Mariana Silva', productId: 'finished-brigadeiro-pote-3un', qty: 2, total: 40, date: isoToday(), deliveryDate: isoToday(), status: 'ready', channel: 'Delivery', allergy: '' }
      ] : [],
      cashShift: includeDemos ? {
        shiftNumber: 18,
        status: 'open',
        operator: 'Ana Caixa',
        openedAt: `${friendlyDate(isoToday())} às 08:00`,
        openingFloat: 150.0,
        baselineSales: [
          { method: 'cash', withNf: 120.0, receiptOnly: 210.0, feeRate: 0 },
          { method: 'pix', withNf: 300.0, receiptOnly: 368.5, feeRate: 0 },
          { method: 'debit', withNf: 200.0, receiptOnly: 0.0, feeRate: 1.5 },
          { method: 'credit_1x', withNf: 450.0, receiptOnly: 0.0, feeRate: 3.2 }
        ],
        drawerMovements: [
          { id: 'dm-open', type: 'opening', amount: 150.0, note: 'Fundo de troco inicial na abertura do Turno #18', time: '08:00', operator: 'Ana Caixa' }
        ],
        closedHistory: []
      } : {
        shiftNumber: 1,
        status: 'open',
        operator: 'Operador',
        openedAt: `${friendlyDate(isoToday())} às 08:00`,
        openingFloat: 100.0,
        baselineSales: [],
        drawerMovements: [],
        closedHistory: []
      },
      salesOrders: includeDemos ? [
        {
          id: 'pv-0489',
          code: 'PV-202612-0489',
          receiptNumber: 'R-0489',
          createdAt: `${friendlyDate(isoToday())} - 12:55`,
          dateIso: isoToday(),
          channel: 'WhatsApp / Direto',
          saleProfile: 'direct_no_nf',
          isFutureOrder: false,
          deliveryDateTime: `${friendlyDate(isoToday())} - Imediata`,
          customerName: 'Mariana Silva',
          customerDoc: '',
          items: [
            { productId: 'finished-brigadeiro-pote-3un', code9: '04.00.00015', name: 'Brigadeiro Pote 100g', typeCode: '04', qty: 2, unitPrice: 12.0, subtotal: 24.0, fefoLot: 'L-040000015-261205 (Venc: 10/12)' },
            { productId: 'kit-festa-50-doces', code9: '06.00.00003', name: 'Kit Festa 50 Doces', typeCode: '06', qty: 1, unitPrice: 85.0, subtotal: 85.0, fefoLot: 'Combo Virtual Explodido (50× Brig. + 1× Sacola)' },
            { productId: 'service-delivery-fee', code9: '10.00.00002', name: 'Taxa de Entrega', typeCode: '10', qty: 1, unitPrice: 10.0, subtotal: 10.0, fefoLot: 'Serviço (Sem Estoque)' }
          ],
          comodato: {
            productId: 'comodato-bandeja-espelhada',
            code9: '11.00.00001',
            name: 'Bandeja Espelhada G (Comodato Festa)',
            qty: 1,
            returnDueDate: addDays(isoToday(), -2),
            returned: false
          },
          subtotal: 119.0,
          discount: 0,
          total: 119.0,
          paymentCondition: 'full',
          paidAmount: 119.0,
          remainingAmount: 0,
          feeTotal: 1.60,
          netAmount: 117.40,
          payments: [
            { method: 'pix', label: 'Pix Direto (Conta Loja)', amount: 69.0, feeRate: 0, feeAmount: 0, netAmount: 69.0, settlement: 'D+0' },
            { method: 'credit_1x', label: 'Cartão Crédito 1x', amount: 50.0, feeRate: 3.2, feeAmount: 1.60, netAmount: 48.40, settlement: 'D+30' }
          ],
          stockProcessed: true,
          financeProcessed: true,
          stockTrackStatus: 'fefo_deducted',
          stockTrackSummary: '2 potes baixados (FEFO); Kit 50 doces explodido; 1 Comodato em aberto',
          linkedOpCode: '',
          dispatchStatus: 'dispatched',
          fiscalStatus: 'receipt_only', // 'receipt_only' | 'nfce_issued' | 'nfe_issued' | 'pending_nfe' | 'canceled'
          fiscalKey: '',
          fiscalDocLabel: 'Recibo #R-0489 gerado — Sem documento SEFAZ vinculado',
          canceled: false
        },
        {
          id: 'pv-0488',
          code: 'PV-202612-0488',
          receiptNumber: 'R-0488',
          createdAt: `${friendlyDate(isoToday())} - 12:52`,
          dateIso: isoToday(),
          channel: 'Delivery',
          saleProfile: 'standard',
          isFutureOrder: false,
          deliveryDateTime: `${friendlyDate(isoToday())} - 13:20`,
          customerName: 'Mariana Silva',
          customerDoc: '381.920.118-40',
          items: [
            { productId: 'finished-brigadeiro-pote-3un', code9: '04.00.00015', name: 'Brigadeiro Pote 100g', typeCode: '04', qty: 2, unitPrice: 12.0, subtotal: 24.0, fefoLot: 'L-040000015-261205 (Venc: 10/12)' },
            { productId: 'resale-soda-can', code9: '05.00.00002', name: 'Refrigerante Lata 350ml', typeCode: '05', qty: 1, unitPrice: 6.0, subtotal: 6.0, fefoLot: 'L-REV-991 (Venc: 15/05)' },
            { productId: 'service-delivery-fee', code9: '10.00.00002', name: 'Taxa de Entrega', typeCode: '10', qty: 1, unitPrice: 10.0, subtotal: 10.0, fefoLot: 'Serviço (Sem Estoque)' }
          ],
          comodato: null,
          subtotal: 40.0,
          discount: 0,
          total: 40.0,
          paymentCondition: 'full',
          paidAmount: 40.0,
          remainingAmount: 0,
          feeTotal: 0,
          netAmount: 40.0,
          payments: [
            { method: 'pix', label: 'Pix Direto (Conta Loja)', amount: 40.0, feeRate: 0, feeAmount: 0, netAmount: 40.0, settlement: 'D+0' }
          ],
          stockProcessed: true,
          financeProcessed: true,
          stockTrackStatus: 'fefo_deducted',
          stockTrackSummary: '2 potes + 1 refri lata reservados p/ separação na Expedição KDS',
          linkedOpCode: '',
          dispatchStatus: 'separating', // 'separating' | 'dispatched' | 'scheduled'
          dispatchPackProductId: 'packaging-sacola-kraft',
          dispatchPackLabel: '1x Sacola Kraft M (07.00.00050)',
          fiscalStatus: 'nfce_issued',
          fiscalKey: '3526 1214 5585 0001 9065 0010 0000 0488 1928 3746 10',
          fiscalDocLabel: 'NFC-e #000488 Autorizada SEFAZ (CPF na nota)',
          canceled: false
        },
        {
          id: 'pv-0490',
          code: 'PV-202612-0490',
          receiptNumber: 'R-0490',
          createdAt: `${friendlyDate(isoToday())} - 11:10`,
          dateIso: isoToday(),
          channel: 'Encomenda Futura',
          saleProfile: 'standard',
          isFutureOrder: true,
          deliveryDateIso: addDays(isoToday(), 2),
          deliveryDateTime: `${friendlyDate(addDays(isoToday(), 2))} às 14:00`,
          customerName: 'Carlos Eduardo',
          customerDoc: '18.442.910/0001-55',
          items: [
            { productId: 'kit-festa-50-doces', code9: '06.00.00003', name: 'Kit Festa 50 Doces', typeCode: '06', qty: 1, unitPrice: 85.0, subtotal: 85.0, fefoLot: 'Produção sob Encomenda (OP-00134)' }
          ],
          comodato: {
            productId: 'comodato-bandeja-espelhada',
            code9: '11.00.00001',
            name: 'Bandeja Espelhada G (Comodato Festa)',
            qty: 1,
            returnDueDate: addDays(isoToday(), 3),
            returned: false
          },
          subtotal: 85.0,
          discount: 0,
          total: 85.0,
          paymentCondition: 'deposit_50',
          paidAmount: 42.50,
          remainingAmount: 42.50,
          feeTotal: 0,
          netAmount: 42.50,
          payments: [
            { method: 'pix', label: 'Sinal 50% via Pix', amount: 42.50, feeRate: 0, feeAmount: 0, netAmount: 42.50, settlement: 'D+0' }
          ],
          stockProcessed: true,
          financeProcessed: true,
          stockTrackStatus: 'pcp_queued',
          stockTrackSummary: 'OP-00134 gerada automaticamente na Fila do PCP (🟢 Insumos Prontos)',
          linkedOpCode: 'OP-00134',
          dispatchStatus: 'scheduled',
          fiscalStatus: 'pending_nfe',
          fiscalKey: '',
          fiscalDocLabel: 'Aguardando Faturamento NF-e na Entrega (Cliente PJ)',
          canceled: false
        }
      ] : [],
      ledger: includeDemos ? [
        { id: 'demo-rev-shift', kind: 'income', dreCategory: 'revenue', description: 'Vendas Liquidadas Acumuladas no Mês (Balcão + Pix + Débito)', amount: 9850, dueDate: isoToday(), settlementDate: isoToday(), paid: true, source: 'Venda' },
        { id: 'demo-rec-card-d30', kind: 'income', dreCategory: 'revenue', description: 'Recebíveis Cartão de Crédito Maquininha (Liquidação D+30)', amount: 1840, dueDate: addDays(isoToday(), 24), settlementDate: addDays(isoToday(), 24), paid: false, source: 'Cartão D+30' },
        { id: 'demo-rec-pv0490', kind: 'income', pvCode: 'PV-202612-0490', dreCategory: 'revenue', description: 'Saldo a Receber PV-202612-0490 (Carlos Eduardo · 50% na Entrega)', amount: 42.5, dueDate: addDays(isoToday(), 2), settlementDate: addDays(isoToday(), 2), paid: false, source: 'Contas a Receber PV' },
        { id: 'demo-exp-forn-7d', kind: 'expense', dreCategory: 'inventory_purchase', description: 'Boleto Atacadão Distribuidora — Reposição Lácteos e Sacaria (Vence em 5d)', amount: 1490, dueDate: addDays(isoToday(), 5), paid: false, source: 'Compra Estoque' },
        { id: 'demo-exp-aluguel', kind: 'expense', dreCategory: 'fixed_expense', description: 'Aluguel + Água da Cozinha Comercial', amount: 1800, dueDate: isoToday(), paid: true, source: 'Custo Fixo' },
        { id: 'demo-exp-energia', kind: 'expense', dreCategory: 'fixed_expense', description: 'Energia Elétrica Câmaras Frias + Gás GLP Industrial', amount: 420, dueDate: isoToday(), paid: true, source: 'Custo Fixo' },
        { id: 'demo-exp-prolabore', kind: 'expense', dreCategory: 'pro_labore', description: 'Pró-Labore Fixo — Trabalho Operacional Chef/Sócia na Cozinha', amount: 2200, dueDate: isoToday(), paid: true, source: 'Pró-Labore Sócios' },
        { id: 'demo-exp-lucro-socio', kind: 'expense', dreCategory: 'profit_distribution', description: 'Distribuição de Lucros aos Sócios (Retirada Pós-Resultado)', amount: 600, dueDate: isoToday(), paid: true, source: 'Retirada de Lucro' }
      ] : [],
      fixedCosts: includeDemos ? [
        { id: 'fc-aluguel', name: 'Aluguel + IPTU Cozinha Comercial', monthlyAmount: 1800 },
        { id: 'fc-energia-gas', name: 'Energia (Refrigeração 24h) + Gás GLP', monthlyAmount: 420 },
        { id: 'fc-prolabore', name: 'Pró-Labore Fixo (Salário Operacional Sócios)', monthlyAmount: 2200 },
        { id: 'fc-equipe', name: 'Auxiliar de Confeitaria + Encargos', monthlyAmount: 1680 },
        { id: 'fc-contador', name: 'Contabilidade + Internet + Sistema', monthlyAmount: 350 }
      ] : [],
      bankReconciliations: includeDemos ? [
        {
          id: 'rec-stone-credit',
          channelLabel: 'Adquirente Stone — Cartão Crédito (Antecipação D+2 vs D+30)',
          periodLabel: '01/12 a 06/12',
          grossSales: 500.0,
          expectedFeeRate: 3.2,
          expectedNet: 484.0,
          actualBankCredited: 471.5,
          status: 'divergent', // 'divergent' | 'reconciled'
          divergenceNote: 'Cobrança automática de taxa de antecipação (+2,5% = -R$ 12,50) no extrato'
        },
        {
          id: 'rec-ifood-app',
          channelLabel: 'Repasse Plataforma Delivery / App (D+7)',
          periodLabel: 'Semana 48',
          grossSales: 640.0,
          expectedFeeRate: 12.0,
          expectedNet: 563.2,
          actualBankCredited: 545.2,
          status: 'divergent',
          divergenceNote: 'Desconto de R$ 18,00 por cupom promocional / contestação (chargeback)'
        },
        {
          id: 'rec-stone-debit',
          channelLabel: 'Adquirente Stone — Cartão Débito (D+1)',
          periodLabel: '01/12 a 06/12',
          grossSales: 200.0,
          expectedFeeRate: 1.5,
          expectedNet: 197.0,
          actualBankCredited: 197.0,
          status: 'reconciled',
          divergenceNote: 'Extrato bancário 100% conciliado com o PDV'
        },
        {
          id: 'rec-pix-loja',
          channelLabel: 'Pix Direto Conta Corrente Loja (D+0)',
          periodLabel: '01/12 a 06/12',
          grossSales: 820.0,
          expectedFeeRate: 0,
          expectedNet: 820.0,
          actualBankCredited: 820.0,
          status: 'reconciled',
          divergenceNote: 'Crédito instantâneo integral sem tarifa'
        }
      ] : [],
      purchaseOrders: includeDemos ? [
        {
          id: 'oc-00042',
          code: 'OC-00042',
          title: 'Demanda da Produção - OP-00128 (Brigadeiro de Pote)',
          linkedOpId: 'pcp-op-00128',
          linkedOpCode: 'OP-00128',
          supplierName: 'Atacadão Distribuidora de Alimentos Ltda',
          issuedAtLabel: 'Hoje às 08:30',
          expectedDeliveryLabel: 'Hoje até 14:00',
          status: 'AGUARDANDO',
          items: [
            {
              productId: 'packaging-pote-100ml',
              productName: 'Pote Plástico 100ml',
              unitCode: 'PCT50PT',
              pkgLabel: 'PCT50PT - Pacote c/ 50 Potes Plásticos 100ml c/ tampa',
              pkgFactor: 50,
              packagesQty: 1,
              uep: 'un',
              totalBaseQty: 50,
              totalLineValue: 21.0,
              controlsFefo: false,
              storageLocation: 'Gaveteiro Descartáveis',
              summaryText: 'Comprar 1 Pacote c/ 50 potes (`PCT50PT`)'
            },
            {
              productId: 'packaging-adesivo-logo',
              productName: 'Adesivo Redondo Logo',
              unitCode: 'FL30AD',
              pkgLabel: 'FL30AD - Folha / Rolo c/ 30 Adesivos Personalizados MKT',
              pkgFactor: 30,
              packagesQty: 2,
              uep: 'un',
              totalBaseQty: 60,
              totalLineValue: 18.0,
              controlsFefo: false,
              storageLocation: 'Gaveteiro Descartáveis',
              summaryText: 'Comprar 2 Folhas c/ 30 adesivos (`FL30AD`)'
            }
          ]
        },
        {
          id: 'oc-00043',
          code: 'OC-00043',
          title: 'Reposição Laticínios Semanal - Leite Condensado & Creme',
          linkedOpId: '',
          linkedOpCode: 'OP-00130',
          supplierName: 'Atacadão Distribuidora de Alimentos Ltda',
          issuedAtLabel: 'Hoje às 09:15',
          expectedDeliveryLabel: 'Hoje até 16:00',
          status: 'AGUARDANDO',
          items: [
            {
              productId: 'ingredient-milk',
              productName: 'Leite Condensado Integral 395g',
              unitCode: 'CX24LT395',
              pkgLabel: 'CX24LT395 - Caixa c/ 24 Latas de 395g',
              pkgFactor: 9480,
              packagesQty: 2,
              uep: 'g',
              totalBaseQty: 18960,
              totalLineValue: 380.0,
              controlsFefo: true,
              manufacturerLot: 'LOTE-NESTLE-9482B',
              expiryDate: '2027-08-15',
              storageLocation: 'Almoxarifado Seco - Prateleira B2',
              summaryText: 'Comprar 2 Caixas c/ 24 Latas de 395g (`CX24LT395`)'
            }
          ]
        },
        {
          id: 'oc-00044',
          code: 'OC-00044',
          title: 'Insumos Secos Confeitaria - Cacau 100% & Manteiga Extra',
          linkedOpId: '',
          linkedOpCode: 'OP-00132',
          supplierName: 'Distribuidora Cacau & Cia',
          issuedAtLabel: 'Ontem às 17:40',
          expectedDeliveryLabel: 'Amanhã até 11:00',
          status: 'AGUARDANDO',
          items: [
            {
              productId: 'ingredient-cocoa',
              productName: 'Cacau alcalino em pó 100%',
              unitCode: 'PCT1KG',
              pkgLabel: 'PCT1KG - Pacote de 1 kg para gramas',
              pkgFactor: 1000,
              packagesQty: 3,
              uep: 'g',
              totalBaseQty: 3000,
              totalLineValue: 84.0,
              controlsFefo: true,
              manufacturerLot: 'LOTE-CACAU-5501',
              expiryDate: '2027-06-30',
              storageLocation: 'Almoxarifado Seco - Prateleira A1',
              summaryText: 'Comprar 3 Pacotes de 1 kg (`PCT1KG`)'
            }
          ]
        }
      ] : [],
      purchases: includeDemos ? [
        {
          id: 'nf-0048195',
          invoiceNumber: 'NF-0048195',
          supplierName: 'Atacadão Alimentos',
          receivedAt: '2026-11-25',
          receivedBy: 'Titular da conta',
          totalAmount: 1250.0,
          itemsCount: 8,
          itemsHeadline: '8 insumos (Farinhas, Manteiga, Açúcar)',
          fefoSummary: 'Todos os 8 lotes registrados no FEFO',
          itemsSummary: 'Farinha de Trigo Especial (50.000 g) · Manteiga Extra s/ Sal (10.000 g) · Açúcar Refinado (30.000 g) · Leite Cond. Integral (18.960 g)',
          costMirrorSummary: 'Leite Cond.: R$ 0,0198/g → CMP R$ 0,0199/g · Manteiga: R$ 0,0360/g · Farinha: R$ 0,0058/g',
          labelsSummary: '8 etiquetas térmicas FEFO geradas (Lotes LOTE-AT-101 a LOTE-AT-108)',
          dueDate: '2026-12-09',
          paid: true
        },
        {
          id: 'nf-0048112',
          invoiceNumber: 'NF-0048112',
          supplierName: 'Distribuidora Cacau & Cia',
          receivedAt: '2026-11-20',
          receivedBy: 'Maria Confeiteira',
          totalAmount: 640.0,
          itemsCount: 4,
          itemsHeadline: '4 insumos (Cacau Alcalino 100%, Chocolate Nobre, Embalagens)',
          fefoSummary: '3 lotes registrados no FEFO + 1 embalagem isenta',
          itemsSummary: 'Cacau Alcalino 100% (10.000 g · R$ 0,0280/g) · Forminhas Plissadas nº 5 (1.000 un)',
          costMirrorSummary: 'Cacau Alcalino 100%: CMP atualizado p/ R$ 0,0280/g (+1,2% vs compra anterior)',
          labelsSummary: '4 etiquetas térmicas impressas para Almoxarifado Seco',
          dueDate: '2026-12-04',
          paid: true
        }
      ] : [],
      labelLayouts: [
        {
          id: 'layout-compact-50x30',
          name: 'Compacta de Lote / Recebimento (50×30 mm)',
          dimensions: '50×30 mm',
          usage: 'Colagem rápida em caixas/potes na bancada de entrada',
          showCode9: false,
          showSupplierLot: true,
          showReceivedDate: true,
          showOpenedDate: false,
          showSecondaryExpiry: true,
          showOriginalExpiry: false,
          showStorageLocation: true,
          showOperator: false,
          isDefault: true
        },
        {
          id: 'layout-anvisa-60x40',
          name: 'ANVISA Fracionamento Pós-Abertura RDC 216 (60×40 mm)',
          dimensions: '60×40 mm',
          usage: 'Potes herméticos, bisnagas e cubas Gastronorm (GN) na cozinha',
          showCode9: true,
          showSupplierLot: true,
          showReceivedDate: true,
          showOpenedDate: true,
          showSecondaryExpiry: true,
          showOriginalExpiry: true,
          showStorageLocation: true,
          showOperator: true,
          isDefault: false
        },
        {
          id: 'layout-box-80x50',
          name: 'Caixa Organizadora / Movimentação Interna (80×50 mm)',
          dimensions: '80×50 mm',
          usage: 'Transferência entre Almoxarifado Seco, Câmara Fria e Bancada',
          showCode9: true,
          showSupplierLot: true,
          showReceivedDate: true,
          showOpenedDate: true,
          showSecondaryExpiry: true,
          showOriginalExpiry: true,
          showStorageLocation: true,
          showOperator: true,
          isDefault: false
        }
      ],
      printedLabels: includeDemos ? [
        {
          id: 'lbl-demo-prod-1',
          layoutId: 'layout-anvisa-60x40',
          sourceType: 'production',
          productId: 'semi-brigadeiro-mass',
          productCode9: '02.00.00001',
          productName: 'Massa Brigadeiro Tradicional (Semi-Acabado)',
          supplierLot: 'L-261201-04',
          subLotCode: 'L-261201-04',
          qtyFormatted: '450 g',
          receivedDate: isoToday(),
          openedDate: isoToday(),
          originalExpiryDate: addDays(isoToday(), 5),
          secondaryExpiryDate: addDays(isoToday(), 5),
          temperatureBand: 'Refrig. 2°C-8°C',
          allergensText: 'ALERGÊNICOS: CONTÉM DERIVADOS DE LEITE. NÃO CONTÉM GLÚTEN.',
          conservationRule: 'Descanso refrigerado 2°C a 8°C (5 dias)',
          storageLocation: 'Câmara Fria A',
          operator: 'Maria Confeiteira',
          copies: 1
        },
        {
          id: 'lbl-demo-1',
          layoutId: 'layout-anvisa-60x40',
          sourceType: 'fractioning',
          productId: 'ingredient-sugar-25kg',
          productCode9: '01.00.00025',
          productName: 'Açúcar Refinado Especial (Pote Hermético #1/5)',
          supplierLot: 'LOTE-UNIAO-25K',
          subLotCode: 'FRAC-ACUCAR-01',
          qtyFormatted: '5.000 g (5 kg)',
          receivedDate: '2026-11-25',
          openedDate: '2026-12-01',
          originalExpiryDate: '2027-11-25',
          secondaryExpiryDate: '2026-12-31',
          conservationRule: 'Seco em Pote Plástico Hermético (+30d pós-abertura)',
          storageLocation: 'Bancada Confeitaria - Potes Herméticos',
          operator: 'Maria Confeiteira',
          copies: 5
        },
        {
          id: 'lbl-demo-2',
          layoutId: 'layout-compact-50x30',
          sourceType: 'receipt',
          productId: 'ingredient-milk',
          productCode9: '01.00.00001',
          productName: 'Leite Condensado Integral 395g (Moça)',
          supplierLot: 'LOTE-NESTLE-9482B',
          subLotCode: 'LOTE-NESTLE-9482B',
          qtyFormatted: '18.960 g (2 Cx)',
          receivedDate: '2026-11-29',
          openedDate: '2026-11-29',
          originalExpiryDate: '2027-08-15',
          secondaryExpiryDate: '2026-12-04',
          conservationRule: 'Após aberto: Refrigerar 0°C a 5°C (Consumir em até 5 dias)',
          storageLocation: 'Almoxarifado Seco - Prateleira B2',
          operator: 'Titular da conta',
          copies: 2
        }
      ] : [],
      losses: includeDemos ? [
        {
          id: 'loss-demo-1',
          productId: 'semi-brigadeiro-mass',
          lotCode: 'L-MASSA-261130-01',
          qty: 250,
          reasonCode: '04',
          reason: '04 - Queima na Panela / Desvio de Fogo / Erro de Produção',
          notes: 'Massa passou do ponto na panela de cobre boca 2 e açucarou',
          operator: 'Maria Confeiteira',
          cost: 3.63,
          date: isoToday()
        }
      ] : [],
      inventorySessions: includeDemos ? [
        {
          id: 'inv-session-demo-01',
          code: 'INV-20261201-01',
          sectorId: 'seco',
          sectorLabel: 'Almoxarifado Seco - Prateleira A (Lácteos e Doces)',
          operator: 'Maria Confeiteira',
          finishedAt: '01/12/2026 - 07:42',
          status: 'pending_review', // 'pending_review' | 'homologated' | 'recount_requested'
          lines: [
            {
              id: 'inv-line-1',
              productId: 'ingredient-milk',
              lotCode: 'L-NESTLE-9482B',
              location: 'Almoxarifado Seco - Prateleira A',
              theoreticalQty: 21725,
              countedQty: 20935,
              closedQty: 2,
              closedLabel: 'Caixa c/ 24 Latas (CX24LT395)',
              closedFactor: 9480,
              looseQty: 5,
              looseLabel: 'Lata avulsa 395g (LT395G)',
              looseFactor: 395,
              uep: 'g',
              unitCost: 0.020025,
              diffQty: -790,
              diffCommercialHint: '2 latas de 395g',
              financialImpact: -15.82,
              adjusted: false,
              reasonCode: '02',
              reasonLabel: '02 - Avaria Física / Lata Furada no Estoque'
            },
            {
              id: 'inv-line-2',
              productId: 'packaging-pote-100ml',
              lotCode: 'ISENTO-EMB',
              location: 'Gaveteiro de Embalagens',
              theoreticalQty: 62,
              countedQty: 62,
              closedQty: 1,
              closedLabel: 'Pacote c/ 50 unidades (PCT50PT)',
              closedFactor: 50,
              looseQty: 12,
              looseLabel: 'Unidade avulsa (UN)',
              looseFactor: 1,
              uep: 'un',
              unitCost: 0.35,
              diffQty: 0,
              diffCommercialHint: '100% conforme',
              financialImpact: 0,
              adjusted: true,
              reasonCode: '',
              reasonLabel: ''
            },
            {
              id: 'inv-line-3',
              productId: 'packaging-adesivo-logo',
              lotCode: 'ISENTO-EMB',
              location: 'Pasta de Rótulos',
              theoreticalQty: 600,
              countedQty: 600,
              closedQty: 20,
              closedLabel: 'Folha c/ 30 adesivos (FL30AD)',
              closedFactor: 30,
              looseQty: 0,
              looseLabel: 'Adesivo avulso (UN)',
              looseFactor: 1,
              uep: 'un',
              unitCost: 0.12,
              diffQty: 0,
              diffCommercialHint: '100% conforme',
              financialImpact: 0,
              adjusted: true,
              reasonCode: '',
              reasonLabel: ''
            },
            {
              id: 'inv-line-4',
              productId: 'ingredient-cocoa',
              lotCode: 'L-NESTLE-551',
              location: 'Almoxarifado Seco - Prateleira A',
              theoreticalQty: 1000,
              countedQty: 1000,
              closedQty: 1,
              closedLabel: 'Pacote 1 kg (PCT1KG)',
              closedFactor: 1000,
              looseQty: 0,
              looseLabel: 'Gramas pesados (g)',
              looseFactor: 1,
              uep: 'g',
              unitCost: 0.028,
              diffQty: 0,
              diffCommercialHint: '100% conforme',
              financialImpact: 0,
              adjusted: true,
              reasonCode: '',
              reasonLabel: ''
            },
            {
              id: 'inv-line-5',
              productId: 'ingredient-sugar-25kg',
              lotCode: 'LOTE-UNIAO-25K',
              location: 'Almoxarifado Seco - Estrado B',
              theoreticalQty: 25000,
              countedQty: 25000,
              closedQty: 1,
              closedLabel: 'Saco Industrial 25kg (SC25KG)',
              closedFactor: 25000,
              looseQty: 0,
              looseLabel: 'Gramas avulsos (g)',
              looseFactor: 1,
              uep: 'g',
              unitCost: 0.0046,
              diffQty: 0,
              diffCommercialHint: '100% conforme',
              financialImpact: 0,
              adjusted: true,
              reasonCode: '',
              reasonLabel: ''
            }
          ],
          extraConformCount: 13
        }
      ] : [],
      inventoryMovements: [],
      pcpQueue: includeDemos ? [
        {
          id: 'pcp-op-00134',
          code: 'OP-00134',
          recipeId: 'recipe-brigadeiro',
          productId: 'finished-brigadeiro',
          productName: 'Kit Festa 50 Doces — Encomenda PV-202612-0490 (Carlos Eduardo)',
          demandUnits: 50,
          originLabel: 'Encomenda PV-202612-0490',
          deliveryLabel: `${friendlyDate(addDays(isoToday(), 2))} às 14:00`,
          responsible: 'Equipe Confeitaria',
          lotCode: 'L-ENC-0490',
          status: 'open'
        },
        {
          id: 'pcp-op-00128',
          code: 'OP-00128',
          recipeId: 'recipe-brigadeiro-pote-100ml',
          productId: 'finished-brigadeiro-pote-3un',
          productName: 'Brigadeiro de Panela no Pote 100ml',
          demandUnits: 20,
          originLabel: 'Pedido de Venda #482',
          deliveryLabel: 'Hoje às 17:00',
          responsible: 'Equipe Confeitaria',
          lotCode: 'L-202611-03',
          status: 'open',
          useAltPackaging: false,
          overrideAvailabilities: {
            'ingredient-milk': 4800,
            'ingredient-cocoa': 1200,
            'ingredient-butter-unsalted': 500,
            'packaging-tampa-100ml': 150,
            'packaging-pote-100ml': 18,
            'packaging-adesivo-logo': 15
          }
        },
        {
          id: 'pcp-op-00129',
          code: 'OP-00129',
          recipeId: 'recipe-brigadeiro',
          productId: 'finished-brigadeiro',
          productName: 'Docinho Brigadeiro Tradicional Cento',
          demandUnits: 50,
          originLabel: 'Encomenda Festa #485',
          deliveryLabel: 'Amanhã às 10:00',
          responsible: 'Maria Confeiteira',
          lotCode: 'L-202611-04',
          status: 'open',
          useAltPackaging: false
        },
        {
          id: 'pcp-op-00130',
          code: 'OP-00130',
          recipeId: 'recipe-brigadeiro-pote-100ml',
          productId: 'finished-brigadeiro-pote-3un',
          productName: 'Brigadeiro de Panela (Lote L-202611-04)',
          demandUnits: 10,
          originLabel: 'Encomenda Buffet #489',
          deliveryLabel: 'Hoje às 19:30',
          responsible: 'Maria Confeiteira',
          lotCode: 'L-202611-04',
          status: 'in_progress',
          theoreticalInputWeightG: 5150,
          expectedPortions: 30,
          expectedCookedWeightG: 4377.5
        },
        {
          id: 'pcp-op-00131',
          code: 'OP-00131',
          recipeId: 'recipe-semi-mass',
          productId: 'semi-brigadeiro-mass',
          productName: 'Massa Base de Brigadeiro Cozida (Substituto Itambé)',
          demandUnits: 15,
          originLabel: 'Reposição Bancada #490',
          deliveryLabel: 'Amanhã às 14:00',
          responsible: 'Carlos Fogão',
          lotCode: 'L-202611-05',
          status: 'open',
          forceSubstituteWarning: true
        },
        {
          id: 'pcp-op-00132',
          code: 'OP-00132',
          recipeId: 'recipe-brigadeiro',
          productId: 'finished-brigadeiro',
          productName: 'Brigadeiro Gourmet Enrolado 20g (Vitrine)',
          demandUnits: 30,
          originLabel: 'Vitrine Loja #492',
          deliveryLabel: 'Amanhã às 16:00',
          responsible: 'Equipe Confeitaria',
          lotCode: 'L-202611-06',
          status: 'open'
        }
      ] : [],
      productionOrders: includeDemos ? [
        {
          id: 'hist-op-101',
          opCode: 'OP-00125',
          lotCode: 'L-040000015-261127',
          recipeId: 'recipe-brigadeiro-pote-100ml',
          recipeName: 'Brigadeiro de Panela no Pote 100ml (Padrão)',
          batches: 10,
          theoreticalInputWeight: 5150,
          outputQty: 30,
          realCookedWeightG: 4380,
          discardWeightG: 45,
          cookingFactor: 0.8505,
          lossPercent: 14.95,
          efficiencyStatus: 'Normal: Fator 0,8505 alinhado ao histórico (0,8500)',
          deviationReason: '',
          storageLocation: 'Câmara de Resfriamento A',
          productionDate: isoToday(),
          expiryDate: addDays(isoToday(), 5),
          totalCost: 68.5,
          unitCostAfterYield: 2.283333,
          createdAt: new Date().toISOString()
        },
        {
          id: 'hist-op-102',
          opCode: 'OP-00126',
          lotCode: 'L-040000015-261128',
          recipeId: 'recipe-brigadeiro-pote-100ml',
          recipeName: 'Brigadeiro de Panela no Pote 100ml (Padrão)',
          batches: 10,
          theoreticalInputWeight: 5150,
          outputQty: 30,
          realCookedWeightG: 4375,
          discardWeightG: 50,
          cookingFactor: 0.8495,
          lossPercent: 15.05,
          efficiencyStatus: 'Normal: Fator 0,8495 alinhado ao histórico (0,8500)',
          deviationReason: '',
          storageLocation: 'Câmara de Resfriamento A',
          productionDate: isoToday(),
          expiryDate: addDays(isoToday(), 5),
          totalCost: 68.5,
          unitCostAfterYield: 2.283333,
          createdAt: new Date().toISOString()
        },
        {
          id: 'hist-op-103-dev',
          opCode: 'OP-00127',
          lotCode: 'L-020000001-261205',
          recipeId: 'recipe-semi-mass',
          recipeName: 'Cocção da Massa Base de Brigadeiro (Perda por evaporação)',
          batches: 4,
          theoreticalInputWeight: 2300,
          outputQty: 4,
          realCookedWeightG: 1255,
          discardWeightG: 95,
          cookingFactor: 0.5457,
          expectedCookingFactor: 0.6087,
          deviationPct: -6.30,
          lossPercent: 45.43,
          efficiencyStatus: 'Desvio -6,3% (Abaixo da média FC 0,6087 · Evaporação excessiva / fogo alto)',
          deviationReason: 'Fogo alto além do tempo padrão (+4 min)',
          storageLocation: 'Câmara de Resfriamento A',
          productionDate: isoToday(),
          expiryDate: addDays(isoToday(), 2),
          totalCost: 46.2,
          unitCostAfterYield: 11.55,
          createdAt: new Date().toISOString()
        }
      ] : [],
      rbac: {
        activeRole: 'manager',
        managerPin: '1234',
        lastPinVerifiedAt: ''
      },
      auditLogs: includeDemos ? [
        {
          id: 'AUD-202612-0001',
          timestamp: `${friendlyDate(addDays(isoToday(), -6))} 23:55:12`,
          actor: 'Titular / Gestor',
          role: 'manager',
          module: 'Fechamento Contábil',
          action: 'Trava Mensal de Competência',
          detail: 'Competência 2026-11 encerrada (DRE Consolidado + Guia DAS Simples Nacional provisionada). Edições retroativas bloqueadas.',
          pinVerified: true
        },
        {
          id: 'AUD-202612-0002',
          timestamp: `${friendlyDate(addDays(isoToday(), -1))} 16:20:04`,
          actor: 'Titular / Gestor',
          role: 'manager',
          module: 'Fichas Técnicas',
          action: 'Homologação de Receita',
          detail: 'RT-00042 (Brigadeiro de Panela no Pote 100ml) homologada com FC 0,5825 e custo unitário R$ 3,12.',
          pinVerified: false
        },
        {
          id: 'AUD-202612-0003',
          timestamp: `${friendlyDate(isoToday())} 08:45:30`,
          actor: 'Ana Caixa',
          role: 'cashier',
          module: 'Tesouraria PDV',
          action: 'Abertura de Turno #18',
          detail: 'Fundo de troco inicial conferido na gaveta: R$ 150,00.',
          pinVerified: false
        }
      ] : [],
      supplierSkuMappings: includeDemos ? [
        {
          id: 'depara-atacadao-milk',
          supplierName: 'Atacadão Distribuidora de Alimentos Ltda',
          supplierCnpj: '22.333.444/0001-92',
          supplierCode: 'FORN-LC395-CX24',
          supplierEan: '7891000100103',
          xmlUnit: 'CX24LT395',
          productId: 'ingredient-milk',
          conversionFactor: 9480,
          note: '1 Caixa XML (CX24LT395) = 24 latas × 395g = 9.480 g (UEP)'
        },
        {
          id: 'depara-atacadao-pote',
          supplierName: 'Atacadão Distribuidora de Alimentos Ltda',
          supplierCnpj: '22.333.444/0001-92',
          supplierCode: 'EMB-PT100-50',
          supplierEan: '7897000000121',
          xmlUnit: 'PCT50PT',
          productId: 'packaging-pote-100ml',
          conversionFactor: 50,
          note: '1 Pacote XML = 50 unidades de Pote 100ml'
        },
        {
          id: 'depara-atacadao-adesivo',
          supplierName: 'Atacadão Distribuidora de Alimentos Ltda',
          supplierCnpj: '22.333.444/0001-92',
          supplierCode: 'GRAF-AD30',
          supplierEan: '7897000000152',
          xmlUnit: 'FL30AD',
          productId: 'packaging-adesivo-logo',
          conversionFactor: 30,
          note: '1 Folha XML = 30 unidades de Adesivo Logo'
        },
        {
          id: 'depara-cacau-choc',
          supplierName: 'Distribuidora Cacau & Cia',
          supplierCnpj: '11.222.333/0001-81',
          supplierCode: 'CALLEBAUT-2100',
          supplierEan: '5410522512342',
          xmlUnit: 'BAR2.1KG',
          productId: 'ingredient-chocolate-nobre',
          conversionFactor: 2100,
          note: '1 Barra Industrial 2,1kg = 2.100 g (UEP)'
        }
      ] : [],
      supplierPriceHistory: includeDemos ? [
        {
          id: 'sph-1',
          date: addDays(isoToday(), -35),
          supplierName: 'Atacadão Distribuidora de Alimentos Ltda',
          invoiceNumber: 'NF-0046901',
          productId: 'ingredient-milk',
          unitLabel: 'CX c/ 24 Latas 395g (9.480g)',
          unitPrice: 172.80,
          prevUnitPrice: 168.00,
          variationPct: 2.86
        },
        {
          id: 'sph-2',
          date: addDays(isoToday(), -5),
          supplierName: 'Atacadão Distribuidora de Alimentos Ltda',
          invoiceNumber: 'NF-0048112',
          productId: 'ingredient-milk',
          unitLabel: 'CX c/ 24 Latas 395g (9.480g)',
          unitPrice: 190.00,
          prevUnitPrice: 172.80,
          variationPct: 9.95
        },
        {
          id: 'sph-3',
          date: addDays(isoToday(), -12),
          supplierName: 'Distribuidora Cacau & Cia',
          invoiceNumber: 'NF-0019204',
          productId: 'ingredient-cocoa',
          unitLabel: 'Pacote 1kg Cacau 50% (1.000g)',
          unitPrice: 46.90,
          prevUnitPrice: 41.50,
          variationPct: 13.01
        },
        {
          id: 'sph-4',
          date: addDays(isoToday(), -8),
          supplierName: 'Atacadão Distribuidora de Alimentos Ltda',
          invoiceNumber: 'NF-0047990',
          productId: 'packaging-pote-100ml',
          unitLabel: 'Pacote c/ 50 Potes 100ml',
          unitPrice: 21.00,
          prevUnitPrice: 21.00,
          variationPct: 0
        }
      ] : [],
      offlineModeSimulated: false,
      offlineSyncQueue: [],
      hardwareIntegrations: {
        sefazProvider: 'Focus NFe / Tecnospeed SEFAZ-SP',
        sefazCscId: '000001',
        certificateStatus: 'Certificado A1 Válido (Expira em 248 dias)',
        lastSefazPing: 'Online · 118ms (SEFAZ-SP Autorizador 4.00)',
        scaleModel: 'Toledo Prix 3 Fit (WebSerial 9600 bps · COM3)',
        barcodeScannerMode: 'HID USB / Bluetooth Wedge (9 dígitos + EAN-13)',
        lastScaleReading: '0,495 kg estável',
        printer80mm: 'Elgin i9 ESC/POS 80mm (Recibos & KDS)',
        printerLabels: 'Zebra ZD220 Térmica 60×40mm (Etiquetas RDC 216)',
        deliveryIfoodEnabled: true,
        deliveryWhatsappEnabled: true,
        lastWebhookSync: 'Ativo · Escutando pedidos externos p/ KDS'
      },
      closedPeriods: [
        {
          period: '2026-11',
          locked: true,
          closedAt: '01/12/2026 09:15',
          closedBy: 'Titular / Gestor',
          grossWithNf: 14820.00,
          grossReceiptOnly: 4350.00,
          dasProvision: 889.20,
          netEconomicProfit: 3940.50,
          note: 'Competência Novembro/2026 encerrada e pacote exportado ao contador.'
        }
      ],
      quotes: [],
      partnerships: [],
      settings: {
        taxRegime: 'simples_nacional',
        crt: '1',
        uf: 'SP',
        cityIbge: '3550308',
        stateRegistration: 'ISENTO',
        municipalRegistration: '',
        fiscalEnvironment: 'homologacao',
        defaultCfopSale: '5101',
        defaultCfopPurchase: '1101',
        defaultServiceCode: '17.11',
        taxRate: 6,
        icmsRate: 4,
        issRate: 5,
        pisRate: 0.65,
        cofinsRate: 3,
        pixFeeRate: 0,
        pixSettlementDays: 0,
        debitCardRate: 1.39,
        debitSettlementDays: 1,
        cardRate: 2.5,
        cardSettlementDays: 1,
        boletoFee: 2.9,
        boletoSettlementDays: 2,
        acquirerName: 'Stone / Cielo / PagBank',
        dailyCapacity: 30
      }
    };
  }

  function validData(data) {
    const collections = ['people', 'products', 'recipes', 'orders', 'ledger', 'losses', 'quotes', 'partnerships'];
    return data && typeof data === 'object' && collections.every((key) => Array.isArray(data[key])) &&
      data.settings && typeof data.settings === 'object';
  }

  function showNotice(message, isError = false) {
    notice.textContent = message;
    if (notice.dataset) notice.dataset.customSet = '1';
    notice.classList.toggle('error', isError);
    notice.hidden = false;
    window.clearTimeout(showNotice.timer);
    showNotice.timer = window.setTimeout(() => { notice.hidden = true; }, 7000);
  }

  function saveData() {
    try {
      const localState = cloudInventory
        ? {
          ...state,
          products: localInventorySnapshot?.products || [],
          recipes: localInventorySnapshot?.recipes || [],
          losses: localInventorySnapshot?.losses || [],
          inventoryMovements: localInventorySnapshot?.inventoryMovements || [],
          productionOrders: localInventorySnapshot?.productionOrders || []
        }
        : state;
      localStorage.setItem(storageKey, JSON.stringify(localState));
      return true;
    } catch (error) {
      const localFailure = error?.name === 'QuotaExceededError'
        ? 'O armazenamento deste navegador está cheio.'
        : 'Não foi possível salvar os dados locais.';
      showNotice(cloudInventory
        ? `${localFailure} O estoque sincronizado permanece no servidor; os demais dados locais podem não ter sido salvos.`
        : `${localFailure} Os dados não foram alterados.`, true);
      return false;
    }
  }

  async function apiRequest(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    for (const [name, value] of Object.entries(masterOrganizationHeaders(user))) {
      headers.set(name, value);
    }
    const response = await fetch(path, {
      ...options,
      headers,
      credentials: 'same-origin',
      cache: 'no-store'
    }).catch(() => {
      throw new Error('Não foi possível contactar o servidor de estoque. Tente novamente; as operações usam uma chave para evitar duplicidade.');
    });
    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json')
      ? await response.json()
      : { message: await response.text() };
    if (!response.ok) {
      throw new Error(payload.message || `A API de estoque respondeu com HTTP ${response.status}.`);
    }
    return payload;
  }

  async function refreshCloudInventory() {
    const inventory = await apiRequest('/api/kitchen/inventory');
    if (!inventory || !Array.isArray(inventory.products) || !Array.isArray(inventory.recipes) ||
        !Array.isArray(inventory.movements) || !Array.isArray(inventory.losses) ||
        !Array.isArray(inventory.productionOrders)) {
      throw new Error('A resposta do estoque no servidor está incompleta. Os dados locais não foram usados como substituto.');
    }
    state.products = inventory.products;
    state.recipes = inventory.recipes;
    state.inventoryMovements = inventory.movements;
    state.losses = inventory.losses;
    state.productionOrders = inventory.productionOrders;
  }

  function requestIdFor(form) {
    if (!form.dataset.idempotencyKey) form.dataset.idempotencyKey = makeRequestId();
    return form.dataset.idempotencyKey;
  }

  function currentProduct(id) { return state.products.find((product) => product.id === id); }
  function finishedProducts() {
    return state.products.filter((product) =>
      product.showInMenu === true || ['finished', 'finished_product', 'resale_finished', 'virtual_kit', 'semi_finished'].includes(product.kind)
    );
  }
  function menuProducts() {
    return state.products.filter((product) => {
      const tCode = String(product.typeCode || productKindMeta(product.kind).code || '04').padStart(2, '0');
      if (!['04', '05', '06', '10'].includes(tCode)) return false;
      return product.showInMenu !== false;
    });
  }
  function recipeTargetProducts() {
    return state.products.filter((product) =>
      ['semi_finished', 'by_product', 'finished_product', 'resale_finished', 'finished'].includes(product.kind) || product.showInMenu === true
    );
  }
  function ingredients() {
    return state.products.filter((product) =>
      product.allowInRecipe !== undefined
        ? Boolean(product.allowInRecipe)
        : ['ingredient', 'raw_material', 'supply', 'semi_finished', 'by_product'].includes(product.kind)
    );
  }
  function productKindMeta(kind) {
    if (!kind) return PRODUCT_KIND_CONFIG.raw_material;
    if (PRODUCT_KIND_CONFIG[kind]) return PRODUCT_KIND_CONFIG[kind];
    const byCode = Object.values(PRODUCT_KIND_CONFIG).find((item) => item.code === String(kind).padStart(2, '0'));
    return byCode || PRODUCT_KIND_CONFIG.raw_material;
  }
  function ensureProductCode(product, idx = 1) {
    const rawDigits = String(product?.code || '').replace(/\D/g, '');
    if (rawDigits.length === 9) {
      product.typeCode = rawDigits.slice(0, 2);
      product.flowCode = rawDigits.slice(2, 4);
      product.seqCode = rawDigits.slice(4, 9);
      return rawDigits;
    }
    const meta = productKindMeta(product?.kind);
    const t = String(product?.typeCode || meta.code || '01').replace(/\D/g, '').padStart(2, '0').slice(0, 2);
     const f = String(product?.flowCode || meta.defaultFlowCode || '01').replace(/\D/g, '').padStart(2, '0').slice(0, 2);
    if (rawDigits.length === 6) {
      const seq5 = rawDigits.slice(2, 6).padStart(5, '0');
      product.typeCode = t;
      product.flowCode = f;
      product.seqCode = seq5;
      return buildProductCode9(t, f, seq5);
    }
    const s = product?.seqCode
      ? String(product.seqCode).replace(/\D/g, '').slice(-5).padStart(5, '0')
      : String(idx).padStart(5, '0');
    product.typeCode = t;
    product.flowCode = f;
    product.seqCode = s;
    return buildProductCode9(t, f, s);
  }
  function ensureProductPackagings(product) {
    if (!product) return [];
    if (Array.isArray(product.purchasePackagings) && product.purchasePackagings.length) {
      return product.purchasePackagings;
    }
    if (product.purchaseUnit && Number(product.conversion) > 0) {
      return [{
        id: `pkg-default-${product.id}`,
        unitId: '',
        label: `${product.purchaseUnit} (${number(product.conversion, 3)} ${product.unit || 'g'})`,
        factor: Number(product.conversion) || 1,
        supplierEan: '',
        lastTotalValue: Number(product.purchasePrice) || 0
      }];
    }
    return [{
      id: `pkg-base-${product.id}`,
      unitId: 'unit-un-1',
      label: `${(product.unit || 'un').toUpperCase()} (1:1)`,
      factor: 1,
      supplierEan: '',
      lastTotalValue: Number(product.purchasePrice) || 0
    }];
  }
  function ensureSalePresentations(product) {
    if (!product) return [];
    if (Array.isArray(product.salePresentations) && product.salePresentations.length) {
      return product.salePresentations;
    }
    const hasRecipe = Array.isArray(state?.recipes) && state.recipes.some((r) => r.productId === product.id);
    return [{
      id: `pres-default-${product.id}`,
      label: hasRecipe
        ? `Unidade / Porção de Cardápio (Ficha Técnica / 1 ${(product.unit || 'un').toUpperCase()})`
        : `Unidade padrão (1 ${(product.unit || 'un').toUpperCase()})`,
      factor: 1,
      suggestedPrice: Number(product.suggestedPrice) || 0,
      mode: product.movesStock === false ? 'service' : (hasRecipe ? 'recipe_or_direct' : 'direct')
    }];
  }
  function productName(id) { return currentProduct(id)?.name || 'Produto removido'; }
  function personOptions(role = 'Cliente') {
    return state.people.filter((person) => person.role === role || role === 'any')
      .map((person) => `<option value="${escapeHtml(person.name)}">${escapeHtml(person.name)}</option>`).join('');
  }
  function productOptions(kind = 'finished') {
    return state.products.filter((product) => {
      if (kind === 'any') return true;
      if (kind === 'menu') return menuProducts().includes(product);
      if (kind === 'recipe_target') return recipeTargetProducts().includes(product);
      if (kind === 'ingredient') return ingredients().includes(product);
      if (kind === 'finished') return finishedProducts().includes(product);
      return product.kind === kind;
    }).map((product, idx) => {
      const code6 = formatProductCode6(ensureProductCode(product, idx + 1));
      const stockInfo = product.movesStock === false
        ? 'sem mov. estoque'
        : `estoque ${formatComfortStock(product.stock, product.unit)}`;
      return `<option value="${escapeHtml(product.id)}">[${escapeHtml(code6)}] ${escapeHtml(product.name)} · ${escapeHtml(stockInfo)}</option>`;
    }).join('');
  }
  function cloneTemplateToHtml(templateId, populateFn) {
    const tpl = document.getElementById(templateId);
    if (!tpl || !tpl.content) return null;
    const fragment = tpl.content.cloneNode(true);
    populateFn(fragment);
    const wrapper = document.createElement('div');
    wrapper.appendChild(fragment);
    return wrapper.innerHTML;
  }
  function pageHeading(kicker, title, description, action = '') {
    return cloneTemplateToHtml('tpl-kitchen-ui-page-heading', (frag) => {
      frag.querySelector('[data-slot="kicker"]').textContent = kicker;
      frag.querySelector('[data-slot="title"]').textContent = title;
      frag.querySelector('[data-slot="description"]').textContent = description;
      const actEl = frag.querySelector('[data-slot="action"]');
      if (action) {
        actEl.innerHTML = action;
        actEl.hidden = false;
      }
    }) || `<div class="page-heading"><div><p class="eyebrow">${escapeHtml(kicker)}</p><h1>${escapeHtml(title)}</h1><p class="subheading">${escapeHtml(description)}</p></div>${action ? `<span class="date-chip">${action}</span>` : ''}</div>`;
  }
  function metric(label, value, foot) {
    return cloneTemplateToHtml('tpl-kitchen-ui-metric', (frag) => {
      frag.querySelector('[data-slot="label"]').textContent = label;
      frag.querySelector('[data-slot="value"]').textContent = value;
      frag.querySelector('[data-slot="foot"]').textContent = foot;
    }) || `<article class="metric"><div class="metric-label">${escapeHtml(label)}</div><p class="metric-value">${escapeHtml(value)}</p><p class="metric-foot">${escapeHtml(foot)}</p></article>`;
  }
  function empty(message) {
    return cloneTemplateToHtml('tpl-kitchen-ui-empty', (frag) => {
      frag.querySelector('[data-slot="message"]').textContent = message;
    }) || `<div class="empty">${escapeHtml(message)}</div>`;
  }
  function rowCard(title, meta, badge = '') {
    return cloneTemplateToHtml('tpl-kitchen-ui-row-card', (frag) => {
      frag.querySelector('[data-slot="title"]').textContent = title;
      frag.querySelector('[data-slot="meta"]').textContent = meta;
      frag.querySelector('[data-slot="badge"]').innerHTML = badge;
    }) || `<div class="row-card"><div class="row-main"><strong class="row-title">${escapeHtml(title)}</strong><span class="row-meta">${escapeHtml(meta)}</span></div>${badge}</div>`;
  }
  function table(headers, rows, emptyMessage = 'Nenhum registro por aqui.') {
    if (!rows.length) return empty(emptyMessage);
    return cloneTemplateToHtml('tpl-kitchen-ui-table', (frag) => {
      frag.querySelector('[data-slot="headers"]').innerHTML = headers.map((header) => `<th>${escapeHtml(header)}</th>`).join('');
      frag.querySelector('[data-slot="rows"]').innerHTML = rows.join('');
    }) || `<div class="table-wrap"><table><thead><tr>${headers.map((header) => `<th>${escapeHtml(header)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  }
  function infoPopover(id, title, bodyHtml) {
    return `<span class="info-popover-wrap">
      <button type="button" class="info-trigger" data-info-toggle="${escapeHtml(id)}" aria-expanded="false" aria-controls="comment-${escapeHtml(id)}" title="Clique para ver comentário explicativo (estilo Excel)">i</button>
      <div class="excel-comment-box" id="comment-${escapeHtml(id)}" role="note" hidden>
        <div class="excel-comment-header">
          <span>📌 ${escapeHtml(title)}</span>
          <button type="button" class="excel-comment-close" data-info-close="${escapeHtml(id)}" aria-label="Fechar comentário">×</button>
        </div>
        <div class="excel-comment-body">${bodyHtml}</div>
      </div>
    </span>`;
  }
  function field(label, name, input, full = false, infoTitle = '', infoHtml = '') {
    const infoBtn = infoTitle && infoHtml ? infoPopover(`info-${name}`, infoTitle, infoHtml) : '';
    return `<div class="field${full ? ' full' : ''}"><label for="${escapeHtml(name)}"><span>${escapeHtml(label)}</span>${infoBtn}</label>${input}</div>`;
  }
  function selectOptions(items, selected) {
    return items.map(([value, label]) => `<option value="${escapeHtml(value)}"${value === selected ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('');
  }
  function panel(title, subtitle, content, action = '') {
    return cloneTemplateToHtml('tpl-kitchen-ui-panel', (frag) => {
      frag.querySelector('[data-slot="title"]').textContent = title;
      frag.querySelector('[data-slot="subtitle"]').textContent = subtitle;
      frag.querySelector('[data-slot="action"]').innerHTML = action;
      frag.querySelector('[data-slot="content"]').innerHTML = content;
    }) || `<section class="panel"><div class="panel-heading"><div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(subtitle)}</p></div>${action}</div>${content}</section>`;
  }

  // ============================================================================
  // GOVERNANÇA, RBAC, PIN DE GESTOR, AUDITORIA IMUTÁVEL, TRAVA CONTÁBIL & OFFLINE
  // ============================================================================
  const usersUiState = {
    activeTab: 'team', // 'team' | 'rbac_matrix' | 'audit_trail'
    auditModuleFilter: 'all'
  };
  const clientsUiState = {
    activeTab: 'portfolio', // 'portfolio' | 'new_client'
    search: '',
    filterComodato: 'all'
  };
  const suppliersUiState = {
    activeTab: 'directory', // 'directory' | 'price_history' | 'de_para'
    selectedSupplierName: ''
  };
  const settingsUiState = {
    activeTab: 'fiscal', // 'fiscal' | 'hardware_offline' | 'accounting_close'
    selectedPeriod: ''
  };
  const pinGuardUiState = {
    pendingOp: null, // { type, label, payload }
    errorMsg: ''
  };

  const RBAC_ROLES_META = {
    manager: {
      id: 'manager',
      label: '👑 Gestor (Acesso Total)',
      shortLabel: '👑 Gestor',
      allowedPages: null, // all pages
      canSeeFinancials: true,
      description: 'Visão executiva completa, DRE, margens, retiradas de sócios, conciliação bancária, trava contábil e PIN de homologação.'
    },
    bench_operator: {
      id: 'bench_operator',
      label: '👩‍🍳 Operador de Bancada (Produção / Estoque)',
      shortLabel: '👩‍🍳 Bancada',
      allowedPages: new Set(['dashboard', 'express', 'production', 'recipes', 'losses', 'labels', 'movements', 'purchases', 'mrp', 'products', 'orders']),
      canSeeFinancials: false,
      description: 'Opera Kitchen Express, PCP, Fichas Técnicas, Etiquetas RDC 216 e Contagem Cega. Bloqueado para DRE, margens, retiradas de sócios e conciliação bancária.'
    },
    cashier: {
      id: 'cashier',
      label: '🧾 Operador de Caixa & Expedição',
      shortLabel: '🧾 Caixa',
      allowedPages: new Set(['dashboard', 'pos', 'orders', 'quotes', 'clients', 'express', 'crm']),
      canSeeFinancials: false,
      description: 'Opera Frente de Caixa (PDV), Tesouraria do Turno, Expedição KDS, Comodatos e Carteira de Clientes. Bloqueado para DRE, margens, pró-labore/lucros e conciliação bancária.'
    }
  };

  function getActiveRbacRole() {
    const r = state?.rbac?.activeRole || 'manager';
    return RBAC_ROLES_META[r] ? r : 'manager';
  }

  function isPageAllowedForCurrentRole(pageKey) {
    const role = getActiveRbacRole();
    const meta = RBAC_ROLES_META[role];
    if (!meta || !meta.allowedPages) return true;
    const normalized = pageKey === 'people' ? 'clients' : pageKey;
    return meta.allowedPages.has(normalized);
  }

  function canCurrentRoleSeeFinancials() {
    const role = getActiveRbacRole();
    return Boolean(RBAC_ROLES_META[role]?.canSeeFinancials);
  }

  function recordAuditLog(moduleName, actionName, detailText, pinVerified = false) {
    if (!state) return;
    if (!Array.isArray(state.auditLogs)) state.auditLogs = [];
    const role = getActiveRbacRole();
    const actorName = role === 'bench_operator'
      ? (expressUiState?.operator || 'Maria Confeiteira (Bancada)')
      : role === 'cashier'
        ? (state.cashShift?.operator || 'Ana Caixa')
        : (user?.name || user?.email || 'Titular / Gestor');
    const now = new Date();
    const ts = `${friendlyDate(isoToday())} ${now.toTimeString().slice(0, 8)}`;
    const seq = String(state.auditLogs.length + 1).padStart(4, '0');
    const entry = {
      id: `AUD-${isoToday().slice(0, 7).replace('-', '')}-${seq}`,
      timestamp: ts,
      actor: actorName,
      role,
      module: moduleName,
      action: actionName,
      detail: detailText,
      pinVerified: Boolean(pinVerified)
    };
    state.auditLogs.unshift(entry);
    return entry;
  }

  function verifyManagerPinCode(inputPin) {
    const expected = String(state?.rbac?.managerPin || '1234').trim();
    return String(inputPin || '').trim() === expected;
  }

  function requestManagerPinGuard(opType, opLabel, payload = {}) {
    pinGuardUiState.pendingOp = { type: opType, label: opLabel, payload };
    pinGuardUiState.errorMsg = '';
    showNotice(`🔒 Ação sensível ("${opLabel}"): confirme o PIN do Gestor no banner de segurança abaixo.`, false);
    render(activePage);
  }

  function renderPinGuardBannerHtml() {
    if (!pinGuardUiState.pendingOp) return '';
    return `<div class="pin-guard-banner" role="dialog" aria-label="Autorização por PIN do Gestor">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
        <div>
          <strong style="font-size:15px">🔐 AUTORIZAÇÃO DE SEGURANÇA DO GESTOR EXIGIDA (RBAC + AUDITORIA)</strong>
          <div style="font-size:13px;color:var(--muted);margin-top:2px">Operação bloqueada: <strong>${escapeHtml(pinGuardUiState.pendingOp.label)}</strong> · Esta aprovação será gravada no Log Imutável de Auditoria.</div>
        </div>
        <button type="button" class="btn small secondary" data-action="pin-guard-cancel">Cancelar ×</button>
      </div>
      <form id="manager-pin-authorize-form" style="display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap">
        <div style="min-width:210px">
          <label for="manager-pin-input" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px">Senha / PIN do Gestor (Padrão demo: 1234) *</label>
          <input id="manager-pin-input" name="managerPin" type="password" inputmode="numeric" maxlength="8" placeholder="••••" required autofocus>
        </div>
        <div style="min-width:240px;flex:1">
          <label for="manager-pin-reason" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px">Justificativa p/ Trilha de Auditoria *</label>
          <input id="manager-pin-reason" name="auditReason" maxlength="140" value="${escapeHtml(pinGuardUiState.pendingOp.payload?.defaultReason || 'Autorizado pela gerência na operação')}" required>
        </div>
        <button type="submit" class="btn">[ 🔓 Validar PIN e Executar ]</button>
      </form>
      ${pinGuardUiState.errorMsg ? `<div style="color:var(--red);font-size:12.5px;font-weight:700">${escapeHtml(pinGuardUiState.errorMsg)}</div>` : ''}
    </div>`;
  }

  function isPeriodLocked(periodYm) {
    if (!periodYm || !Array.isArray(state?.closedPeriods)) return false;
    return state.closedPeriods.some((cp) => cp.period === periodYm && cp.locked);
  }

  function assertPeriodOpenForDate(isoDateStr, operationLabel = 'Lançamento') {
    const ym = String(isoDateStr || isoToday()).slice(0, 7);
    if (isPeriodLocked(ym)) {
      throw new Error(`🔒 Trava Contábil Mensal: A competência ${ym} já foi fechada no DRE e teve provisão de DAS calculada. ${operationLabel} retroativo bloqueado! Reabra o período com PIN do Gestor em Configurações se necessário.`);
    }
  }

  function isOfflineActive() {
    const browserOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    return Boolean(browserOffline || state?.offlineModeSimulated);
  }

  function enqueueOfflineOperation(opKind, codeLabel, summaryText) {
    if (!Array.isArray(state.offlineSyncQueue)) state.offlineSyncQueue = [];
    const item = {
      id: makeId(),
      kind: opKind,
      code: codeLabel,
      summary: summaryText,
      queuedAt: `${friendlyDate(isoToday())} ${new Date().toTimeString().slice(0, 8)}`,
      status: 'pending_sync'
    };
    state.offlineSyncQueue.unshift(item);
    syncTopbarGovernanceChrome();
    return item;
  }

  function syncTopbarGovernanceChrome() {
    if (typeof document === 'undefined') return;
    const role = getActiveRbacRole();
    const roleSwitcher = document.getElementById('rbac-role-switcher');
    if (roleSwitcher && roleSwitcher.value !== role) {
      roleSwitcher.value = role;
    }

    const finMenu = document.getElementById('nav-menu-financeiro');
    if (finMenu) finMenu.hidden = !canCurrentRoleSeeFinancials();

    const crmMenu = document.getElementById('nav-menu-crm');
    if (crmMenu) crmMenu.hidden = role === 'bench_operator';

    const producaoMenu = document.getElementById('nav-menu-producao');
    if (producaoMenu) producaoMenu.hidden = role === 'cashier';

    document.querySelectorAll('#menu-cadastros [data-page]').forEach((btn) => {
      btn.hidden = !isPageAllowedForCurrentRole(btn.dataset.page);
    });

    const pill = document.getElementById('offline-sync-pill');
    if (pill) {
      const offline = isOfflineActive();
      const qCount = Array.isArray(state?.offlineSyncQueue) ? state.offlineSyncQueue.length : 0;
      pill.classList.toggle('is-offline', offline || qCount > 0);
      pill.classList.toggle('is-online', !offline && qCount === 0);
      if (offline) {
        pill.textContent = `🟠 Offline${qCount > 0 ? ` (${qCount} fila)` : ' (Contingência)'}`;
      } else if (qCount > 0) {
        pill.textContent = `🔄 Online (${qCount} p/ sincronizar)`;
      } else {
        pill.textContent = '🟢 Online';
      }
    }
  }

  function findClientOverdueComodatos(customerName) {
    if (!customerName || customerName === 'Consumidor Final') return [];
    const today = isoToday();
    return (state.salesOrders || []).filter((pv) =>
      !pv.canceled &&
      pv.customerName === customerName &&
      pv.comodato &&
      !pv.comodato.returned &&
      String(pv.comodato.returnDueDate || '') < today
    );
  }

  function findClientActiveComodatos(customerName) {
    if (!customerName || customerName === 'Consumidor Final') return [];
    return (state.salesOrders || []).filter((pv) =>
      !pv.canceled &&
      pv.customerName === customerName &&
      pv.comodato &&
      !pv.comodato.returned
    );
  }

  function findSupplierForProduct(product) {
    const suppliers = (state.people || []).filter((p) => p.role === 'Fornecedor');
    const mapping = (state.supplierSkuMappings || []).find((m) => m.productId === product?.id);
    if (mapping) {
      const matched = suppliers.find((s) => s.name === mapping.supplierName);
      if (matched) return matched;
    }
    const isChoc = String(product?.name || '').toLowerCase().includes('cacau') || String(product?.name || '').toLowerCase().includes('chocolate');
    return suppliers.find((s) => isChoc ? String(s.category || '').includes('Chocolates') : !String(s.category || '').includes('Chocolates')) || suppliers[0] || { name: 'Atacadão Distribuidora', leadTimeDays: 2 };
  }

  function renderRbacBlockedView(blockedPageKey) {
    const roleMeta = RBAC_ROLES_META[getActiveRbacRole()];
    return `${pageHeading('GOVERNANÇA & SEGREGAÇÃO DE FUNÇÕES (RBAC)', 'Acesso Restrito para o Perfil Atual', `O perfil ativo (${roleMeta.label}) não possui permissão para visualizar "${blockedPageKey}" (DRE, margens, conciliação bancária, configurações fiscais ou auditoria).`)}
      <section class="panel">
        <div class="alert-banner-amber">
          <strong>🛡️ Segregação Operacional Ativa:</strong> Quem opera a bancada ou o caixa enxerga apenas suas rotinas operacionais, protegendo dados sensíveis (DRE, margens reais, retiradas de sócios e configurações fiscais).
        </div>
        <div class="form-actions" style="margin-top:14px">
          <button type="button" class="btn" data-page="dashboard">[ 🗼 Ir para Torre de Controle ]</button>
          <button type="button" class="btn secondary" data-page="express">[ ⚡ Abrir Kitchen Express ]</button>
          <button type="button" class="btn secondary" data-action="rbac-switch-to-manager">[ 👑 Alternar Simulador p/ Gestor ]</button>
        </div>
      </section>`;
  }

  // ============================================================================
  // TORRE DE CONTROLE (DASHBOARD EXECUTIVO — 4 QUADRANTES DE SÍNTESE)
  // ============================================================================
  function renderDashboard() {
    const today = isoToday();
    const canSeeFinance = canCurrentRoleSeeFinancials();
    const roleMeta = RBAC_ROLES_META[getActiveRbacRole()];

    const allLots = Array.isArray(state.stockLots) ? state.stockLots : [];
    const criticalFefoLots = allLots
      .filter((lot) => Number(lot.qtyBase) > 0 && lot.expiryDate)
      .map((lot) => {
        const prod = currentProduct(lot.productId);
        const diffMs = new Date(`${lot.expiryDate}T12:00:00`) - new Date(`${today}T12:00:00`);
        const daysLeft = Math.round(diffMs / 86400000);
        return { lot, prod, daysLeft };
      })
      .filter((item) => item.daysLeft <= 10)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    if (criticalFefoLots.length < 2) {
      (state.productionOrders || []).forEach((po) => {
        if (!po.expiryDate) return;
        const rec = (state.recipes || []).find((r) => r.id === po.recipeId);
        const prod = currentProduct(rec?.productId || 'finished-brigadeiro-pote-3un');
        const diffMs = new Date(`${po.expiryDate}T12:00:00`) - new Date(`${today}T12:00:00`);
        const daysLeft = Math.round(diffMs / 86400000);
        if (daysLeft <= 7 && !criticalFefoLots.some((x) => x.lot.lotCode === po.lotCode)) {
          criticalFefoLots.push({
            lot: {
              id: po.id,
              lotCode: po.lotCode || po.opCode || 'L-PROD',
              productId: prod?.id || 'finished-brigadeiro-pote-3un',
              qtyBase: po.outputQty || 10,
              baseUnit: prod?.unit || 'un',
              expiryDate: po.expiryDate
            },
            prod,
            daysLeft
          });
        }
      });
      criticalFefoLots.sort((a, b) => a.daysLeft - b.daysLeft);
    }

    const lowStockItems = (state.products || []).filter((p) => {
      if (p.movesStock === false) return false;
      const t = String(p.typeCode || '01').padStart(2, '0');
      if (!['01', '02', '05', '07', '08'].includes(t)) return false;
      const minThreshold = Number(p.minStock) > 0
        ? Number(p.minStock)
        : (p.unit === 'un' ? 35 : 600);
      return Number(p.stock || 0) <= minThreshold;
    }).map((p) => {
      const sup = findSupplierForProduct(p);
      return { prod: p, supplier: sup, leadDays: Number(sup?.leadTimeDays ?? 2) };
    });

    const pcpAlerts = (state.pcpQueue || [])
      .filter((op) => op.status !== 'completed')
      .map((op) => ({ op, evalRes: typeof evaluatePcpOrderMaterials === 'function' ? evaluatePcpOrderMaterials(op) : { semaphore: 'ready', missingItems: [] } }))
      .filter((x) => x.evalRes.semaphore === 'blocked' || x.evalRes.semaphore === 'substitute');

    const fcDeviations = (state.productionOrders || []).filter((po) => {
      if (Math.abs(Number(po.deviationPct || 0)) > 3) return true;
      const rec = (state.recipes || []).find((r) => r.id === po.recipeId);
      if (rec && Number(rec.rawInputQty) > 0 && Number(rec.cookedExpectedWeightG) > 0 && Number(po.cookingFactor) > 0) {
        const expectedFc = Number(rec.cookedExpectedWeightG) / Number(rec.rawInputQty);
        return Math.abs((Number(po.cookingFactor) - expectedFc) * 100) > 3;
      }
      return false;
    });

    const pendingInvSessions = (state.inventorySessions || []).map((sess) => {
      const pendingLines = (sess.lines || []).filter((l) => !l.adjusted && Math.abs(Number(l.diffQty || 0)) > 0.001);
      const pendingImpact = pendingLines.reduce((s, l) => s + Number(l.financialImpact || 0), 0);
      return { sess, pendingLines, pendingImpact };
    }).filter((x) => x.pendingLines.length > 0 || x.sess.status !== 'homologated');

    const fixedMonthly = (state.fixedCosts || []).reduce((s, f) => s + Number(f.monthlyAmount || 0), 0) || 6450;
    const contribMarginRatio = (typeof computeCatalogWeightedContributionMarginPct === 'function' ? computeCatalogWeightedContributionMarginPct() : 48) / 100;
    const monthlyBreakEvenRev = contribMarginRatio > 0 ? (fixedMonthly / contribMarginRatio) : 13437.5;
    const dailyBreakEvenTarget = Number((monthlyBreakEvenRev / 26).toFixed(2));
    const shiftMatrix = typeof computeShiftSummaryMatrix === 'function' ? computeShiftSummaryMatrix() : { totals: { gross: 1850, net: 1831 } };
    const todayGrossSales = Number(shiftMatrix.totals?.gross || 0);
    const dailyBePct = dailyBreakEvenTarget > 0 ? Math.min(100, Math.round((todayGrossSales / dailyBreakEvenTarget) * 100)) : 100;

    const weekHorizonIso = addDays(today, 7);
    const dfcDueThisWeek = (state.ledger || []).filter((l) =>
      l.kind === 'expense' &&
      !l.paid &&
      String(l.dueDate || '') <= weekHorizonIso
    );
    const pendingReconciliations = (state.bankReconciliations || []).filter((r) => r.status !== 'reconciled');
    const overdueComodatosAll = (state.salesOrders || []).filter((pv) =>
      !pv.canceled && pv.comodato && !pv.comodato.returned && String(pv.comodato.returnDueDate || '') < today
    );

    const q1Html = criticalFefoLots.length ? criticalFefoLots.slice(0, 4).map(({ lot, prod, daysLeft }) => {
      const isMenuProd = Boolean(prod?.showInMenu || prod?.typeCode === '04' || prod?.typeCode === '05');
      const badgeClass = daysLeft <= 0 ? 'red' : daysLeft <= 3 ? 'red' : 'orange';
      const statusText = daysLeft < 0 ? `VENCIDO (${Math.abs(daysLeft)}d)` : daysLeft === 0 ? 'VENCE HOJE' : `Vence em ${daysLeft}d`;
      const actionBtn = isMenuProd
        ? `<button type="button" class="btn small" data-action="tower-fefo-promo-pos" data-product-id="${escapeHtml(prod?.id || '')}">[ 🏷️ Promo PDV -15% ]</button>`
        : `<button type="button" class="btn small" data-action="tower-fefo-open-pcp" data-product-id="${escapeHtml(prod?.id || '')}">[ 🥣 Priorizar PCP ]</button>`;
      return `<div class="tower-item-card">
        <div>
          <span class="tag ${badgeClass}">${escapeHtml(statusText)}</span>
          <strong style="margin-left:6px">${escapeHtml(prod?.shortAlias || prod?.name || 'Lote FEFO')}</strong>
          <div class="row-meta">Lote <code>${escapeHtml(lot.lotCode)}</code> · Saldo: <strong>${escapeHtml(formatComfortStock(lot.qtyBase, lot.baseUnit || prod?.unit || 'un'))}</strong> · Val.: ${friendlyDate(lot.expiryDate)}</div>
        </div>
        <div>${actionBtn}</div>
      </div>`;
    }).join('') : empty('🟢 Nenhum lote crítico próximo do vencimento nos próximos 7 dias.');

    const q2ItemsHtml = [
      ...pcpAlerts.map(({ op, evalRes }) => {
        const isBlocked = evalRes.semaphore === 'blocked';
        const missingTxt = (evalRes.missingItems || []).map((m) => `${m.name} (faltam ${m.deficit} ${m.unit})`).join(', ') || 'Substituto homologado requerido';
        return `<div class="tower-item-card">
          <div>
            <span class="tag ${isBlocked ? 'red' : 'orange'}">${isBlocked ? '🔴 OP Bloqueada' : '🟡 OP c/ Substituto'}</span>
            <strong style="margin-left:6px">${escapeHtml(op.code)} · ${escapeHtml(op.productName)}</strong>
            <div class="row-meta">${escapeHtml(missingTxt)} · Entrega: ${escapeHtml(op.deliveryLabel || 'Hoje')}</div>
          </div>
          <div style="display:flex;gap:6px">
            ${isBlocked ? '<button type="button" class="btn small" data-page="purchases">[ 🧾 Receber OC ]</button>' : ''}
            <button type="button" class="btn small secondary" data-page="production">[ Abrir PCP ]</button>
          </div>
        </div>`;
      }),
      ...lowStockItems.slice(0, 4).map(({ prod, supplier, leadDays }) => `<div class="tower-item-card">
        <div>
          <span class="tag orange">⚠️ Estoque Mínimo</span>
          <strong style="margin-left:6px">${escapeHtml(prod.shortAlias || prod.name)}</strong>
          <div class="row-meta">Saldo: <strong>${escapeHtml(formatComfortStock(prod.stock, prod.unit))}</strong> · Fornecedor: ${escapeHtml(supplier?.name || 'Homologado')} (<strong>Lead Time: ${leadDays}d</strong> — pedir hoje)</div>
        </div>
        <button type="button" class="btn small secondary" data-page="mrp">[ 🛒 Lista MRP ]</button>
      </div>`)
    ].join('');

    const q3ItemsHtml = [
      ...fcDeviations.slice(0, 3).map((po) => `<div class="tower-item-card">
        <div>
          <span class="tag orange">🍳 Desvio FC &gt; 3%</span>
          <strong style="margin-left:6px">${escapeHtml(po.opCode || 'OP')} · ${escapeHtml(po.recipeName)}</strong>
          <div class="row-meta">FC Obtido: <strong>${Number(po.cookingFactor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 4 })}</strong> · ${escapeHtml(po.efficiencyStatus || po.deviationReason || 'Verificar fogo/evaporação')}</div>
        </div>
        <button type="button" class="btn small secondary" data-page="recipes">[ 🧁 Ver Ficha ]</button>
      </div>`),
      ...pendingInvSessions.map(({ sess, pendingLines, pendingImpact }) => `<div class="tower-item-card">
        <div>
          <span class="tag red">📋 Divergência Inventário</span>
          <strong style="margin-left:6px">${escapeHtml(sess.code)} · ${escapeHtml(sess.sectorLabel)}</strong>
          <div class="row-meta">${pendingLines.length} SKU(s) aguardando homologação gerencial · Impacto: <strong>${money(pendingImpact)}</strong></div>
        </div>
        <button type="button" class="btn small" data-action="tower-open-conciliation">[ 🔍 Conciliar ]</button>
      </div>`),
      ...overdueComodatosAll.map((pv) => `<div class="tower-item-card">
        <div>
          <span class="tag red">⏳ Comodato (11) Atrasado</span>
          <strong style="margin-left:6px">${escapeHtml(pv.customerName)} · ${escapeHtml(pv.comodato.name)}</strong>
          <div class="row-meta">Pedido <code>${escapeHtml(pv.code)}</code> · Retorno previsto era <strong>${friendlyDate(pv.comodato.returnDueDate)}</strong></div>
        </div>
        <button type="button" class="btn small secondary" data-action="tower-open-comodatos">[ ↩️ Cobrar Retorno ]</button>
      </div>`)
    ].join('');

    const q4Html = canSeeFinance
      ? `<div class="stack" style="gap:10px">
          <div style="padding:12px 14px;border:1px solid var(--line);border-radius:11px;background:var(--subpanel-bg)">
            <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px;margin-bottom:6px">
              <strong>🌡️ Termômetro Diário do Break-even</strong>
              <span>Hoje: <strong>${money(todayGrossSales)}</strong> / Meta Diária: <strong>${money(dailyBreakEvenTarget)}</strong> (${dailyBePct}%)</span>
            </div>
            <div class="breakeven-meter"><div class="breakeven-meter-fill" style="width:${dailyBePct}%"></div></div>
            <div class="row-meta" style="margin-top:5px">Custo Fixo Mensal: ${money(fixedMonthly)} · Ponto de Equilíbrio Mensal: ${money(monthlyBreakEvenRev)}</div>
          </div>
          ${dfcDueThisWeek.slice(0, 2).map((item) => `<div class="tower-item-card">
            <div>
              <span class="tag orange">📅 Vence na Semana (DFC)</span>
              <strong style="margin-left:6px">${escapeHtml(item.description)}</strong>
              <div class="row-meta">Vencimento: <strong>${friendlyDate(item.dueDate)}</strong> · Valor: <strong>${money(item.amount)}</strong></div>
            </div>
            <button type="button" class="btn small secondary" data-page="payables">[ 💳 Ver DFC ]</button>
          </div>`).join('')}
          ${pendingReconciliations.slice(0, 2).map((rec) => {
            const diff = Number((rec.actualBankCredited - rec.expectedNet).toFixed(2));
            return `<div class="tower-item-card">
              <div>
                <span class="tag red">🏦 Conciliação Pendente</span>
                <strong style="margin-left:6px">${escapeHtml(rec.channelLabel)}</strong>
                <div class="row-meta">Diferença extrato: <strong style="color:var(--red)">${money(diff)}</strong> · ${escapeHtml(rec.divergenceNote)}</div>
              </div>
              <button type="button" class="btn small" data-action="tower-open-reconciliation">[ Conciliar ]</button>
            </div>`;
          }).join('')}
        </div>`
      : `<div class="alert-banner-amber">
          <strong>🔒 Quadrante Financeiro Oculto por Governança RBAC (${escapeHtml(roleMeta.shortLabel)}):</strong>
          <span>Indicadores de Break-even, DRE, retiradas de sócios, DFC bancário e conciliação de adquirentes são exclusivos do perfil <strong>👑 Gestor</strong>.</span>
        </div>`;

    const qCount = Array.isArray(state.offlineSyncQueue) ? state.offlineSyncQueue.length : 0;
    const offlineBannerHtml = (isOfflineActive() || qCount > 0)
      ? `<div class="alert-banner-amber" style="margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
            <div><strong>📡 Contingência Offline PWA ${isOfflineActive() ? 'ATIVA' : 'com Fila Pendente'}:</strong> ${qCount} operação(ões) de PDV / Bancada gravadas localmente aguardando sincronização com servidor/SEFAZ.</div>
            <button type="button" class="btn small" data-action="offline-sync-now">[ 🔄 Reconectar e Sincronizar Agora ]</button>
          </div>
        </div>`
      : '';

    return `${pageHeading(
      'TORRE DE CONTROLE · SÍNTESE EXECUTIVA DIÁRIA',
      'Torre de Controle da Operação',
      'Visão única de início de turno: Semáforo FEFO, Rupturas & Gargalos do PCP, Eficiência de Cocção/Inventário e Pulso Financeiro.',
      `${new Date().toLocaleDateString('pt-BR', { dateStyle: 'full' })} · Perfil: ${roleMeta.shortLabel}`
    )}
      ${offlineBannerHtml}
      <div class="grid metrics">
        ${metric('Lotes no Semáforo FEFO', `${criticalFefoLots.length} lote(s)`, 'Vencendo em ≤ 7 dias para ação imediata')}
        ${metric('Gargalos PCP & Rupturas', `${pcpAlerts.length} OP(s) · ${lowStockItems.length} insumo(s)`, 'Cruzado com Lead Time de fornecedores')}
        ${metric('Desvios Cocção / Inventário', `${fcDeviations.length} FC · ${pendingInvSessions.length} setor(es)`, 'Fator de cocção > 3% e contagem cega')}
        ${canSeeFinance
          ? metric('Meta Diária Break-even', `${dailyBePct}% atingida`, `${money(todayGrossSales)} hoje · ${pendingReconciliations.length} conciliação(ões)`)
          : metric('Fila Expedição KDS', `${(state.salesOrders || []).filter((p) => !p.canceled && p.dispatchStatus === 'separating').length} pedido(s)`, 'Aguardando separação e despacho')}
      </div>

      <div class="control-tower-grid">
        <section class="tower-quadrant is-fefo">
          <div class="tower-quadrant-head">
            <div>
              <h2>1. Semáforo FEFO (Validades Críticas)</h2>
              <p>Lotes próximos do vencimento para produção prioritária no PCP ou promoção imediata no PDV.</p>
            </div>
            <button type="button" class="btn small secondary" data-page="labels">Etiquetas RDC 216</button>
          </div>
          <div class="stack">${q1Html}</div>
        </section>

        <section class="tower-quadrant is-bottleneck">
          <div class="tower-quadrant-head">
            <div>
              <h2>2. Rupturas, Lead Time &amp; Gargalos PCP</h2>
              <p>Insumos abaixo do mínimo (com prazo de entrega do fornecedor) e OPs travadas na fila.</p>
            </div>
            <button type="button" class="btn small secondary" data-page="production">Fila PCP</button>
          </div>
          <div class="stack">${q2ItemsHtml || empty('🟢 Sem OPs bloqueadas ou insumos em ruptura.')}</div>
        </section>

        <section class="tower-quadrant is-efficiency">
          <div class="tower-quadrant-head">
            <div>
              <h2>3. Eficiência de Cocção &amp; Acurácia</h2>
              <p>Bateladas com desvio relevante no Fator de Cocção (&gt; 3%), divergências no inventário cego e comodatos.</p>
            </div>
            <button type="button" class="btn small secondary" data-page="losses">Auditar Estoque</button>
          </div>
          <div class="stack">${q3ItemsHtml || empty('🟢 Fator de cocção e inventário 100% alinhados.')}</div>
        </section>

        <section class="tower-quadrant is-finance">
          <div class="tower-quadrant-head">
            <div>
              <h2>4. Pulso Financeiro &amp; Conciliação</h2>
              <p>Termômetro diário do Break-even, vencimentos do DFC na semana e divergências de adquirentes.</p>
            </div>
            ${canSeeFinance ? '<button type="button" class="btn small secondary" data-page="reports">Abrir DRE</button>' : ''}
          </div>
          ${q4Html}
        </section>
      </div>`;
  }

  function renderAllergyTags(allergies) {
    if (!allergies) return '<span class="tag">Não informado</span>';
    const list = String(allergies).split(',').map((item) => item.trim()).filter(Boolean);
    if (!list.length) return '<span class="tag">Não informado</span>';
    return `<div class="tag-list">${list.map((item) => `<span class="tag red">⚠ ${escapeHtml(item)}</span>`).join('')}</div>`;
  }

  // ============================================================================
  // 1. PERFIS DE ACESSO, PERMISSÕES (RBAC), PIN DE GESTOR & TRILHA IMUTÁVEL
  // ============================================================================
  function renderUsers() {
    const titularName = user?.name || user?.email || 'Titular da conta';
    const titularEmail = user?.email || 'titular@conta.local';
    const orgLabel = user?.organizationName || user?.organizationId || 'Conta da prateleira';
    const usersList = Array.isArray(state.users) ? state.users : [];
    const activeTab = usersUiState.activeTab || 'team';
    const currentRole = getActiveRbacRole();
    const logs = Array.isArray(state.auditLogs) ? state.auditLogs : [];

    const tabsHtml = `<div class="products-tabs-bar" role="tablist" aria-label="Governança de Usuários, RBAC e Auditoria">
      <button type="button" class="products-tab-btn ${activeTab === 'team' ? 'is-active' : ''}" data-action="switch-users-tab" data-tab="team">
        <strong>1. Equipe &amp; PIN de Gestor</strong>
        <small>${usersList.length + 1} acesso(s) vinculados</small>
      </button>
      <button type="button" class="products-tab-btn ${activeTab === 'rbac_matrix' ? 'is-active' : ''}" data-action="switch-users-tab" data-tab="rbac_matrix">
        <strong>2. Segregação de Telas (RBAC)</strong>
        <small>Ativo: ${escapeHtml(RBAC_ROLES_META[currentRole].shortLabel)}</small>
      </button>
      <button type="button" class="products-tab-btn ${activeTab === 'audit_trail' ? 'is-active' : ''}" data-action="switch-users-tab" data-tab="audit_trail">
        <strong>3. Trilha de Auditoria Imutável</strong>
        <small>${logs.length} registro(s) invioláveis</small>
      </button>
    </div>`;

    let bodyHtml = '';
    if (activeTab === 'team') {
      const titularRow = `<tr>
        <td><strong>${escapeHtml(titularName)}</strong><br><span class="row-meta">${escapeHtml(titularEmail)}</span></td>
        <td><span class="tag green">Titular da conta</span><br><span class="row-meta">Prateleira: ${escapeHtml(orgLabel)}</span></td>
        <td>👑 Gestor (Acesso Total + PIN Homologador)</td>
        <td><span class="tag green">Ativo</span></td>
        <td>Titular</td>
      </tr>`;
      const memberRows = usersList.map((member) => {
        const isActive = member.status !== 'Inativo';
        return `<tr>
          <td><strong>${escapeHtml(member.name)}</strong><br><span class="row-meta">${escapeHtml(member.email)}${member.phone ? ` · ${escapeHtml(member.phone)}` : ''}</span></td>
          <td>${escapeHtml(member.jobTitle || 'Operação Kitchen')}<br><span class="row-meta">Vinculado a: ${escapeHtml(member.linkedOwner || titularName)}</span></td>
          <td>
            <select aria-label="Nível de acesso de ${escapeHtml(member.name)}" data-user-access="${escapeHtml(member.id)}">
              ${selectOptions([
                ['bench_operator', '👩‍🍳 Operador de Bancada (Sem DRE/Fin.)'],
                ['cashier', '🧾 Operador de Caixa & Expedição (Sem DRE)'],
                ['user', 'Usuário Operacional Padrão'],
                ['reader', 'Leitor (Somente Consulta)'],
                ['manager', '👑 Gestor (Acesso Total + DRE)']
              ], member.accessLevel || 'bench_operator')}
            </select>
          </td>
          <td><span class="tag ${isActive ? 'green' : 'red'}">${escapeHtml(member.status || 'Ativo')}</span>${member.invitationUrl ? `<br><a href="${escapeHtml(member.invitationUrl)}" target="_blank" rel="noopener noreferrer" class="row-meta" style="text-decoration:underline">Link de convite ↗</a>` : ''}</td>
          <td><button type="button" class="btn small secondary" data-action="toggle-user-status" data-id="${escapeHtml(member.id)}">${isActive ? 'Desativar' : 'Reativar'}</button></td>
        </tr>`;
      });

      bodyHtml = `<div class="stack" style="gap:18px">
        ${panel(
          'PIN de Segurança do Gestor (Aprovação de Estornos, Ajustes de Inventário e Exclusão de Fichas)',
          'Exigido sempre que um operador tentar estornar um PV, homologar perda de inventário cego, excluir ficha técnica ou destravar mês contábil fechado.',
          `<form id="rbac-pin-config-form" class="form-grid">
            ${field('Perfil Ativo na Sessão (Simulador RBAC):', 'rbac-active-role-field', `<select id="rbac-active-role-field" name="activeRole">${selectOptions([
              ['manager', '👑 Gestor — Visão Completa (DRE, Margens, Sócios, Conciliação e Auditoria)'],
              ['bench_operator', '👩‍🍳 Operador de Bancada — Só Produção, PCP, Express e Contagem Cega (Oculta Financeiro)'],
              ['cashier', '🧾 Operador de Caixa — Só PDV, Turno, Expedição KDS e Clientes (Oculta DRE/Margens)']
            ], currentRole)}</select>`)}
            ${field('Novo PIN Numérico do Gestor (4 a 8 dígitos) *:', 'rbac-new-pin', `<input id="rbac-new-pin" name="managerPin" type="password" inputmode="numeric" minlength="4" maxlength="8" value="${escapeHtml(state.rbac?.managerPin || '1234')}" required><span class="inline-hint">PIN padrão de demonstração: <code>1234</code>. Toda autorização com PIN gera registro na Aba 3.</span>`)}
            <div class="field full form-actions"><button type="submit" class="btn">[ 🔐 Salvar Perfil RBAC e PIN do Gestor ]</button></div>
          </form>`
        )}
        <div class="grid section-grid">
          ${panel('Novo usuário vinculado ao titular', `O acesso fica vinculado ao titular (${titularName}) e à organização ${orgLabel}.`, `<form id="user-form"><div class="form-grid">
            ${field('Titular responsável (Prateleira)', 'user-owner', `<input id="user-owner" name="linkedOwner" value="${escapeHtml(titularName)} (${escapeHtml(orgLabel)})" readonly>`, true)}
            ${field('Nome completo do usuário', 'user-full-name', '<input id="user-full-name" name="name" required maxlength="100" placeholder="Nome completo">')}
            ${field('CPF do usuário', 'user-cpf', '<input id="user-cpf" name="cpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" required><span class="inline-hint" id="user-cpf-hint">Validação de dígitos ao sair do campo.</span>')}
            ${field('E-mail de acesso ao sistema', 'user-email', '<input id="user-email" name="email" type="email" required maxlength="120" placeholder="usuario@empresa.com.br">')}
            ${field('Telefone / WhatsApp', 'user-phone', '<input id="user-phone" name="phone" type="tel" maxlength="20" placeholder="(11) 90000-0000">')}
            ${field('Função na operação', 'user-job', `<select id="user-job" name="jobTitle">${selectOptions([
              ['Confeitaria / Produção (Bancada)', 'Confeitaria / Produção (Bancada)'],
              ['Frente de Caixa / Atendimento', 'Frente de Caixa / Atendimento'],
              ['Estoque, Doca e Compras', 'Estoque, Doca e Compras'],
              ['Expedição KDS / Delivery', 'Expedição KDS / Delivery'],
              ['Gerência Geral', 'Gerência Geral']
            ], 'Confeitaria / Produção (Bancada)')}</select>`)}
            ${field('Perfil RBAC atribuído', 'user-access-level', `<select id="user-access-level" name="accessLevel">${selectOptions([
              ['bench_operator', '👩‍🍳 Operador de Bancada (Bloqueia DRE, Margens e Sócios)'],
              ['cashier', '🧾 Operador de Caixa (PDV + Expedição, sem DRE)'],
              ['manager', '👑 Gestor (Acesso Total + Financeiro)']
            ], 'bench_operator')}</select>`)}
          </div><div class="form-actions"><button class="btn" type="submit">Vincular usuário à conta</button></div></form>`)}
          ${panel('Usuários vinculados à conta', 'Gerencie quem possui permissão para acessar cada camada da operação.', table(['Usuário', 'Função / Vínculo', 'Perfil RBAC', 'Status', 'Ação'], [titularRow, ...memberRows], 'Nenhum usuário vinculado.'))}
        </div>
      </div>`;
    } else if (activeTab === 'rbac_matrix') {
      const matrixRows = [
        ['🗼 Torre de Controle (Semáforo FEFO, PCP e Acurácia)', '🟢 Completo', '🟢 Operacional (Sem Pulso Fin.)', '🟢 Operacional (Sem Pulso Fin.)'],
        ['⚡ Kitchen Express, PCP, Fichas Técnicas e Etiquetas RDC 216', '🟢 Completo', '🟢 Liberado (Toque c/ Luva)', '🔴 Oculto'],
        ['📋 Contagem Cega de Inventário (Sem ver saldo teórico)', '🟢 Completo', '🟢 Contagem Cega Liberada', '🔴 Bloqueado'],
        ['✅ Homologar Ajuste de Inventário Cego (Impacta DRE)', '🔐 Exige PIN Gestor', '🔐 Bloqueado s/ PIN Gestor', '🔴 Bloqueado'],
        ['🗑️ Excluir Ficha Técnica Homologada', '🔐 Exige PIN Gestor', '🔐 Bloqueado s/ PIN Gestor', '🔴 Bloqueado'],
        ['🛍️ PDV, Caixa do Turno e Expedição KDS / Comodatos', '🟢 Completo', '🟡 Só KDS Expedição', '🟢 Liberado'],
        ['❌ Estorno / Cancelamento de Pedido de Venda (PV)', '🔐 Exige PIN Gestor', '🔴 Bloqueado', '🔐 Exige PIN Gestor'],
        ['📈 DRE, Margens Reais, Pró-Labore/Lucro Sócios e Conciliação', '🟢 Exclusivo Gestor', '🔴 Totalmente Oculto', '🔴 Totalmente Oculto'],
        ['🔒 Fechamento Contábil Mensal e Pacote do Contador', '🔐 Exclusivo Gestor', '🔴 Totalmente Oculto', '🔴 Totalmente Oculto']
      ].map((r) => `<tr><td><strong>${r[0]}</strong></td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`);

      bodyHtml = panel(
        'Matriz de Segregação de Telas e Alçadas Críticas (RBAC)',
        'Teste o comportamento em tempo real trocando o seletor de perfil no topo direito da barra (👑 Gestor / 👩‍🍳 Bancada / 🧾 Caixa).',
        table(['Módulo / Operação Crítica', '👑 Gestor', '👩‍🍳 Operador de Bancada', '🧾 Operador de Caixa'], matrixRows)
      );
    } else {
      const modFilter = usersUiState.auditModuleFilter || 'all';
      const filteredLogs = logs.filter((l) => modFilter === 'all' || l.module === modFilter);
      const modules = ['all', ...new Set(logs.map((l) => l.module))];
      const logRows = filteredLogs.map((l) => `<tr>
        <td><code>${escapeHtml(l.id)}</code><br><span class="row-meta">${escapeHtml(l.timestamp)}</span></td>
        <td><strong>${escapeHtml(l.actor)}</strong><br><span class="tag">${escapeHtml(RBAC_ROLES_META[l.role]?.shortLabel || l.role)}</span></td>
        <td><strong>${escapeHtml(l.module)}</strong><br><span class="row-meta">${escapeHtml(l.action)}</span></td>
        <td>${escapeHtml(l.detail)}</td>
        <td>${l.pinVerified ? '<span class="tag green">🔐 PIN Validado</span>' : '<span class="tag">Automático</span>'}</td>
      </tr>`);

      bodyHtml = panel(
        'Trilha de Auditoria Imutável (Append-Only Compliance Log)',
        'Registros gravados automaticamente sem opção de edição ou exclusão para estornos de PV, edições/exclusões de fichas técnicas, homologações de perda/inventário, preços do PDV e travas contábeis.',
        `<div class="catalog-toolbar" style="margin-bottom:12px">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <label for="audit-module-filter" style="font-size:12.5px;font-weight:700">Filtrar Módulo:</label>
            <select id="audit-module-filter">${modules.map((m) => `<option value="${escapeHtml(m)}"${m === modFilter ? ' selected' : ''}>${m === 'all' ? 'Todos os Módulos' : escapeHtml(m)}</option>`).join('')}</select>
          </div>
          <button type="button" class="btn small secondary" data-action="export-audit-logs-csv">[ 📥 Exportar Trilha Imutável (.CSV) ]</button>
        </div>
        ${table(['ID / Carimbo de Tempo', 'Operador / Perfil', 'Módulo / Evento', 'Detalhamento Antes/Depois', 'Alçada'], logRows, 'Nenhum evento registrado para este filtro.')}`
      );
    }

    return `${pageHeading('GOVERNANÇA · RBAC, ALÇADAS E AUDITORIA', 'Perfis de Acesso, Permissões e Trilha de Auditoria', 'Segregação estrita entre operação de bancada/caixa e visão financeira estratégica, com PIN de aprovação e log imutável.', `Titular: ${titularName}`)}
      ${tabsHtml}
      ${bodyHtml}`;
  }

  // ============================================================================
  // 2A. GESTÃO INTELIGENTE DE CLIENTES (HISTÓRICO PV, FISCAL, ALERGIAS & COMODATOS)
  // ============================================================================
  function renderClients() {
    const clients = state.people.filter((person) => person.role === 'Cliente');
    const activeTab = clientsUiState.activeTab || 'portfolio';
    const search = (clientsUiState.search || '').trim().toLowerCase();

    const overdueCount = clients.filter((c) => findClientOverdueComodatos(c.name).length > 0).length;

    const tabsHtml = `<div class="products-tabs-bar" role="tablist" aria-label="Gestão Inteligente de Clientes">
      <button type="button" class="products-tab-btn ${activeTab === 'portfolio' ? 'is-active' : ''}" data-action="switch-clients-tab" data-tab="portfolio">
        <strong>1. Carteira, Histórico PV &amp; Comodatos</strong>
        <small>${clients.length} cliente(s)${overdueCount > 0 ? ` · 🔴 ${overdueCount} c/ Comodato atrasado` : ''}</small>
      </button>
      <button type="button" class="products-tab-btn ${activeTab === 'new_client' ? 'is-active' : ''}" data-action="switch-clients-tab" data-tab="new_client">
        <strong>2. + Cadastrar Cliente PF / PJ</strong>
        <small>Dados fiscais NF-e, endereço padrão e alergias</small>
      </button>
    </div>`;

    if (activeTab === 'new_client') {
      const allergyCheckboxes = COMMON_ALLERGIES.map((allergy) => `
        <label class="check-pill">
          <input type="checkbox" name="allergyPreset" value="${escapeHtml(allergy)}">
          <span>${escapeHtml(allergy)}</span>
        </label>
      `).join('');
      return `${pageHeading('CADASTROS · CARTEIRA INTELIGENTE DE CLIENTES', 'Novo Cliente PF / PJ', 'Cadastre dados fiscais (CPF/CNPJ para NFC-e/NF-e), endereço de entrega padrão e restrições alimentares.')}
        ${tabsHtml}
        ${panel('Ficha Cadastral do Cliente', 'Alertas sanitários de alergia e pendências de Comodato (Tipo 11) aparecem automaticamente no checkout do PDV.', `<form id="client-form"><div class="form-grid">
          ${field('Tipo de cliente', 'client-type', `<select name="type" id="client-type">${selectOptions([['pf', 'Pessoa Física (PF)'], ['pj', 'Pessoa Jurídica (PJ)']], 'pf')}</select>`)}
          ${field('Nome do cliente / Nome fantasia', 'client-name', '<input id="client-name" name="name" required maxlength="100" placeholder="Nome completo ou Nome Fantasia">')}
          <div id="client-pf" class="field full"><div class="form-grid">
            ${field('CPF do cliente (p/ NFC-e / NF-e)', 'cpf', '<input id="cpf" name="cpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" required><span class="inline-hint" id="cpf-hint">Validação de dígitos acontece ao sair do campo.</span>')}
            ${field('Data de nascimento / aniversário', 'client-birthday', '<input id="client-birthday" name="birthday" type="date">')}
          </div></div>
          <div id="client-pj" class="field full" hidden><div class="form-grid">
            ${field('CNPJ da empresa (p/ NF-e)', 'cnpj', '<input id="cnpj" name="cnpj" maxlength="18" placeholder="00.000.000/0000-00"><span class="inline-hint" id="cnpj-hint">Validação de dígitos acontece ao sair do campo.</span>')}
            ${field('Razão social', 'client-company', '<input id="client-company" name="company" maxlength="120" placeholder="Razão social da empresa">')}
          </div></div>
          ${field('E-mail fiscal (envio XML/DANFE)', 'client-email', '<input id="client-email" name="email" type="email" maxlength="100" placeholder="cliente@exemplo.com">')}
          ${field('Telefone / WhatsApp', 'client-phone', '<input id="client-phone" name="phone" type="tel" maxlength="20" placeholder="(11) 90000-0000">')}
          ${field('CEP', 'cep', '<input name="cep" id="cep" inputmode="numeric" maxlength="9" placeholder="00000-000">')}
          ${field('Cidade', 'city', '<input name="city" id="city" maxlength="60" placeholder="Ex.: São Paulo">')}
          ${field('Endereço de Entrega Padrão Completo', 'address', '<input name="address" id="address" maxlength="140" placeholder="Rua, número, complemento, bairro e referência de entrega">', true)}

          <div id="client-pj-rep" class="subpanel" hidden>
            <h3 class="subpanel-title">Representante da empresa (Pessoa Jurídica)</h3>
            <p class="subpanel-subtitle">Dados obrigatórios do representante responsável pelos pedidos e comodatos da empresa.</p>
            <div class="form-grid">
              ${field('Nome completo do representante', 'rep-name', '<input id="rep-name" name="repName" maxlength="100" placeholder="Nome do representante legal ou comprador">')}
              ${field('CPF do representante', 'rep-cpf', '<input id="rep-cpf" name="repCpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00"><span class="inline-hint" id="rep-cpf-hint">Validação de dígitos ao sair do campo.</span>')}
              ${field('Cargo / função na empresa', 'rep-role', '<input id="rep-role" name="repRole" maxlength="60" placeholder="Ex.: Sócio, Comprador, Eventos">')}
              ${field('Celular / WhatsApp do representante', 'rep-phone', '<input id="rep-phone" name="repPhone" type="tel" maxlength="20" placeholder="(11) 90000-0000">')}
              ${field('E-mail do representante', 'rep-email', '<input id="rep-email" name="repEmail" type="email" maxlength="100" placeholder="representante@empresa.com">')}
              ${field('Aniversário do representante', 'rep-birthday', '<input id="rep-birthday" name="repBirthday" type="date">')}
            </div>
          </div>

          ${field('Limite padrão (R$)', 'credit-limit', '<input id="credit-limit" name="creditLimit" type="number" min="0" step="0.01" value="1000.00" readonly><span class="inline-hint" id="credit-limit-hint">Padrão PF: R$ 1.000,00 · Padrão PJ: R$ 2.500,00.</span>')}
          ${field('Prazo padrão (dias)', 'invoice-days', '<input id="invoice-days" name="invoiceDays" type="number" min="0" max="0" value="0" readonly><span class="inline-hint">Sempre à vista (0 dias).</span>')}

          <div class="subpanel">
            <h3 class="subpanel-title">Alergias e restrições alimentares</h3>
            <p class="subpanel-subtitle">Dispara alerta automático no PDV e nas comandas da cozinha.</p>
            <div class="allergy-grid">${allergyCheckboxes}</div>
            <div style="margin-top:10px">
              ${field('Outros alérgenos / restrições (separados por vírgula)', 'allergies-other', '<input id="allergies-other" name="allergiesOther" maxlength="160" placeholder="Ex.: gergelim, canela, mel, coco">', true)}
            </div>
          </div>
        </div><div class="form-actions"><button class="btn" type="submit">Salvar cliente na carteira</button></div></form>`)}`;
    }

    const filteredClients = clients.filter((c) => {
      if (clientsUiState.filterComodato === 'overdue' && findClientOverdueComodatos(c.name).length === 0) return false;
      if (!search) return true;
      return (
        String(c.name || '').toLowerCase().includes(search) ||
        String(c.cpf || '').toLowerCase().includes(search) ||
        String(c.cnpj || '').toLowerCase().includes(search) ||
        String(c.company || '').toLowerCase().includes(search) ||
        String(c.address || '').toLowerCase().includes(search)
      );
    });

    const clientRows = filteredClients.map((client) => {
      const isPj = client.type === 'pj';
      const docInfo = isPj
        ? `CNPJ: ${client.cnpj || '—'}${client.company ? ` · ${client.company}` : ''}`
        : `CPF: ${client.cpf || '—'}`;
      const pvs = (state.salesOrders || []).filter((pv) => !pv.canceled && pv.customerName === client.name);
      const totalSpent = pvs.reduce((s, pv) => s + Number(pv.total || 0), 0);
      const lastPv = pvs[0];
      const overdueComs = findClientOverdueComodatos(client.name);
      const activeComs = findClientActiveComodatos(client.name);

      let comodatoStatusHtml = '<span class="tag green">🟢 Sem pendências</span>';
      if (overdueComs.length > 0) {
        const firstOv = overdueComs[0];
        comodatoStatusHtml = `<span class="tag red">🔴 COMODATO ATRASADO (${overdueComs.length})</span><br><span class="row-meta">${escapeHtml(firstOv.comodato.qty + 'x ' + firstOv.comodato.name)} · Venceu ${friendlyDate(firstOv.comodato.returnDueDate)} (${escapeHtml(firstOv.code)})</span>`;
      } else if (activeComs.length > 0) {
        const firstAc = activeComs[0];
        comodatoStatusHtml = `<span class="tag orange">🟠 Em custódia (${activeComs.length})</span><br><span class="row-meta">${escapeHtml(firstAc.comodato.name)} · Retorno até ${friendlyDate(firstAc.comodato.returnDueDate)}</span>`;
      }

      const historyHtml = pvs.length
        ? `<strong>${pvs.length} PV(s) · ${money(totalSpent)}</strong><br><span class="row-meta">Último: <code>${escapeHtml(lastPv.code)}</code> (${escapeHtml(lastPv.channel)})</span>`
        : '<span class="row-meta">Sem PVs recentes</span>';

      const addressText = [client.address, client.city, client.cep ? `CEP ${client.cep}` : ''].filter(Boolean).join(' · ') || 'Endereço padrão não informado';

      return `<tr>
        <td><strong>${escapeHtml(client.name)}</strong> <span class="tag">${isPj ? 'PJ' : 'PF'}</span><br><span class="row-meta">${escapeHtml(docInfo)}</span></td>
        <td>${escapeHtml(addressText)}<br><span class="row-meta">${escapeHtml(client.phone || '')}${client.email ? ` · ${escapeHtml(client.email)}` : ''}</span></td>
        <td>${renderAllergyTags(client.allergies)}</td>
        <td>${historyHtml}</td>
        <td>${comodatoStatusHtml}</td>
        <td><button type="button" class="btn small" data-action="client-start-pos-order" data-name="${escapeHtml(client.name)}">[ 🛍️ Novo Pedido PDV ]</button></td>
      </tr>`;
    });

    return `${pageHeading('CADASTROS · CARTEIRA INTELIGENTE DE CLIENTES', 'Clientes, Histórico de Pedidos e Custódia de Comodatos', 'Dados fiscais para NF-e, endereço padrão de entrega, restrições alimentares e trava/alerta automático de Comodato (11) atrasado antes de fechar nova venda.')}
      ${tabsHtml}
      ${overdueCount > 0 ? `<div class="comodato-overdue-banner" style="margin-bottom:16px">
        <strong>🚨 ALERTA DE ACERVO RETORNÁVEL (TIPO 11 — COMODATO EM ATRASO):</strong>
        <span>Há <strong>${overdueCount} cliente(s)</strong> com bandejas/suportes retornáveis não devolvidos após o prazo acordado (ex.: <strong>Mariana Silva</strong>). Ao selecioná-los no PDV, o operador recebe alerta vermelho imediato antes de concluir um novo pedido!</span>
      </div>` : ''}
      ${panel(
        'Carteira de Clientes & Histórico Comercial',
        'Clique em [ Novo Pedido PDV ] para iniciar uma venda já vinculada ao cliente (com verificação automática de alergias e comodatos em aberto).',
        `<div class="catalog-toolbar" style="margin-bottom:12px">
          <div class="catalog-toolbar-search">
            <input type="search" id="clients-portfolio-search" value="${escapeHtml(clientsUiState.search)}" placeholder="Buscar por nome, CPF/CNPJ, empresa ou endereço...">
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn small ${clientsUiState.filterComodato === 'all' ? '' : 'secondary'}" data-action="clients-filter-comodato" data-filter="all">Todos (${clients.length})</button>
            <button type="button" class="btn small ${clientsUiState.filterComodato === 'overdue' ? 'danger' : 'secondary'}" data-action="clients-filter-comodato" data-filter="overdue">🔴 Comodato Atrasado (${overdueCount})</button>
          </div>
        </div>
        ${table(['Cliente & Dados Fiscais', 'Endereço de Entrega Padrão', 'Alergias / Restrições', 'Histórico de PVs', 'Custódia Comodato (11)', 'Ação Rápida'], clientRows, 'Nenhum cliente encontrado.')}`
      )}`;
  }

  // ============================================================================
  // 2B. INTELIGÊNCIA DE FORNECEDORES (LEAD TIME, HISTÓRICO DE PREÇOS & TABELA DE-PARA)
  // ============================================================================
  function renderSuppliers() {
    const suppliers = state.people.filter((person) => person.role === 'Fornecedor');
    const activeTab = suppliersUiState.activeTab || 'directory';
    const mappings = Array.isArray(state.supplierSkuMappings) ? state.supplierSkuMappings : [];
    const priceHist = Array.isArray(state.supplierPriceHistory) ? state.supplierPriceHistory : [];

    const tabsHtml = `<div class="products-tabs-bar" role="tablist" aria-label="Inteligência de Fornecedores">
      <button type="button" class="products-tab-btn ${activeTab === 'directory' ? 'is-active' : ''}" data-action="switch-suppliers-tab" data-tab="directory">
        <strong>1. Fornecedores &amp; Lead Time (PCP)</strong>
        <small>${suppliers.length} parceiro(s) homologado(s)</small>
      </button>
      <button type="button" class="products-tab-btn ${activeTab === 'price_history' ? 'is-active' : ''}" data-action="switch-suppliers-tab" data-tab="price_history">
        <strong>2. Histórico de Variação de Preço</strong>
        <small>${priceHist.length} cotação(ões)/entradas auditadas</small>
      </button>
      <button type="button" class="products-tab-btn ${activeTab === 'de_para' ? 'is-active' : ''}" data-action="switch-suppliers-tab" data-tab="de_para">
        <strong>3. Tabela De-Para (XML/OCR → 9 Dígitos)</strong>
        <small>${mappings.length} vínculo(s) automáticos</small>
      </button>
    </div>`;

    let bodyHtml = '';
    if (activeTab === 'directory') {
      const supplierRows = suppliers.map((supplier) => {
        const doc = supplier.type === 'pf' ? `CPF: ${supplier.cpf || '—'}` : `CNPJ: ${supplier.cnpj || '—'}`;
        const leadDays = Number(supplier.leadTimeDays || 0);
        const mappedCount = mappings.filter((m) => m.supplierName === supplier.name).length;
        const reorderAlert = leadDays >= 2
          ? `<span class="tag orange">Pedir ${leadDays}d antes da ruptura</span>`
          : `<span class="tag green">Reposição Rápida (D+${leadDays})</span>`;
        return `<tr>
          <td><strong>${escapeHtml(supplier.name)}</strong><br><span class="row-meta">${escapeHtml(supplier.company ? `${supplier.company} · ${doc}` : doc)}</span></td>
          <td><span class="tag">${escapeHtml(supplier.category || 'Insumos gerais')}</span><br><span class="row-meta">${mappedCount} SKU(s) no De-Para XML</span></td>
          <td><strong>Lead Time: ${number(leadDays, 0)} dia(s)</strong><br>${reorderAlert}</td>
          <td>${escapeHtml(supplier.paymentTerms || 'À vista')}<br><span class="row-meta">${escapeHtml(supplier.repName || '—')} · ${escapeHtml(supplier.phone || supplier.email || '')}</span></td>
          <td>${escapeHtml(supplier.city || '—')}</td>
        </tr>`;
      });

      bodyHtml = `<div class="grid section-grid">
        ${panel('Novo Fornecedor Homologado', 'O Lead Time (prazo médio de entrega em dias) orienta a Torre de Controle e o MRP sobre quando emitir o pedido antes da ruptura.', `<form id="supplier-form"><div class="form-grid">
          ${field('Tipo de pessoa', 'supplier-type', `<select name="type" id="supplier-type">${selectOptions([['pj', 'Pessoa Jurídica (PJ)'], ['pf', 'Pessoa Física / Produtor (PF)']], 'pj')}</select>`)}
          ${field('Categoria de fornecimento', 'supplier-category', `<select name="category" id="supplier-category">${selectOptions([
            ['Laticínios e secos', 'Laticínios e secos'],
            ['Chocolates e cacau', 'Chocolates e cacau'],
            ['Embalagens e descartáveis', 'Embalagens e descartáveis'],
            ['Frutas e perecíveis', 'Frutas e perecíveis'],
            ['Confeitos e decoração', 'Confeitos e decoração'],
            ['Equipamentos e utensílios', 'Equipamentos e utensílios'],
            ['Serviços e logística', 'Serviços e logística']
          ], 'Laticínios e secos')}</select>`)}
          <div id="supplier-pj" class="field full">${field('CNPJ do fornecedor', 'supplier-cnpj', '<input id="supplier-cnpj" name="cnpj" maxlength="18" placeholder="00.000.000/0000-00" required><span class="inline-hint" id="supplier-cnpj-hint">Validação de dígitos ao sair do campo.</span>')}</div>
          <div id="supplier-pf" class="field full" hidden>${field('CPF do fornecedor', 'supplier-cpf', '<input id="supplier-cpf" name="cpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00"><span class="inline-hint" id="supplier-cpf-hint">Validação de dígitos ao sair do campo.</span>')}</div>
          ${field('Nome fantasia / fornecedor', 'supplier-name', '<input id="supplier-name" name="name" required maxlength="100" placeholder="Ex.: Distribuidora Doce Lar">')}
          ${field('Razão social', 'supplier-company', '<input id="supplier-company" name="company" maxlength="120" placeholder="Razão social">')}
          ${field('Representante / vendedor', 'supplier-rep', '<input id="supplier-rep" name="repName" maxlength="100" placeholder="Nome do contato comercial">')}
          ${field('Telefone / WhatsApp comercial', 'supplier-phone', '<input id="supplier-phone" name="phone" type="tel" maxlength="20" placeholder="(11) 90000-0000">')}
          ${field('E-mail para pedidos', 'supplier-email', '<input id="supplier-email" name="email" type="email" maxlength="100" placeholder="pedidos@fornecedor.com">')}
          ${field('Lead Time Médio de Entrega (dias) *', 'supplier-lead-time', '<input id="supplier-lead-time" name="leadTimeDays" type="number" min="0" max="90" value="2" required>')}
          ${field('Condição de pagamento padrão', 'supplier-payment-terms', `<select id="supplier-payment-terms" name="paymentTerms">${selectOptions([
            ['À vista / PIX', 'À vista / PIX'],
            ['Boleto 7 dias', 'Boleto 7 dias'],
            ['Boleto 14 dias', 'Boleto 14 dias'],
            ['Boleto 28 dias', 'Boleto 28 dias'],
            ['Cartão de crédito', 'Cartão de crédito']
          ], 'À vista / PIX')}</select>`)}
          ${field('CEP', 'supplier-cep', '<input name="cep" id="supplier-cep" inputmode="numeric" maxlength="9" placeholder="00000-000">')}
          ${field('Cidade', 'supplier-city', '<input name="city" id="supplier-city" maxlength="60" placeholder="Ex.: São Paulo">')}
          ${field('Endereço', 'supplier-address', '<input name="address" id="supplier-address" maxlength="120" placeholder="Logradouro, número, bairro">', true)}
        </div><div class="form-actions"><button class="btn" type="submit">Salvar fornecedor</button></div></form>`)}
        ${panel('Fornecedores Homologados & Lead Time Operacional', 'Prazos de entrega cruzados automaticamente com os alertas de reposição do PCP.', table(['Fornecedor', 'Categoria / De-Para', 'Lead Time (PCP)', 'Condição / Contato', 'Cidade'], supplierRows, 'Cadastre o primeiro fornecedor.'))}
      </div>`;
    } else if (activeTab === 'price_history') {
      const histRows = priceHist.map((h) => {
        const prod = currentProduct(h.productId);
        const code9 = prod ? formatProductCode9(ensureProductCode(prod)) : '—';
        const varPct = Number(h.variationPct || 0);
        const varBadge = varPct > 5
          ? `<span class="tag red">▲ +${varPct.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}% (Alerta Inflação)</span>`
          : varPct > 0
            ? `<span class="tag orange">▲ +${varPct.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}%</span>`
            : varPct < 0
              ? `<span class="tag green">▼ ${varPct.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}% (Queda)</span>`
              : '<span class="tag">0,00% (Estável)</span>';
        return `<tr>
          <td>${friendlyDate(h.date)}<br><span class="row-meta">Doc: <code>${escapeHtml(h.invoiceNumber || 'NF')}</code></span></td>
          <td><strong>${escapeHtml(prod?.name || 'Insumo')}</strong><br><code>${escapeHtml(code9)}</code></td>
          <td>${escapeHtml(h.supplierName)}<br><span class="row-meta">${escapeHtml(h.unitLabel || '')}</span></td>
          <td>Anterior: ${money(h.prevUnitPrice || h.unitPrice)}<br><strong> Entrada: ${money(h.unitPrice)}</strong></td>
          <td>${varBadge}</td>
        </tr>`;
      });

      bodyHtml = panel(
        'Histórico de Variação de Preço por Insumo (Alimentado Automaticamente no Recebimento)',
        'Detecta inflação de matérias-primas (ex.: Leite Condensado +9,95%, Cacau +13,01%) para proteger o CMV e acionar reajuste no módulo de Precificação.',
        table(['Data / NF-e', 'Insumo (SKU 9 Dígitos)', 'Fornecedor & Embalagem', 'Evolução de Preço', 'Variação (%)'], histRows, 'Nenhuma entrada registrada no histórico de preços.')
      );
    } else {
      const stockProducts = (state.products || []).filter((p) => p.movesStock !== false && ['01', '05', '07', '08', '09'].includes(String(p.typeCode || '01').padStart(2, '0')));
      const mappingRows = mappings.map((m) => {
        const prod = currentProduct(m.productId);
        const code9 = prod ? formatProductCode9(ensureProductCode(prod)) : '01.00.00001';
        return `<tr>
          <td><strong>${escapeHtml(m.supplierName)}</strong><br><span class="row-meta">CNPJ: ${escapeHtml(m.supplierCnpj || '—')}</span></td>
          <td>cProd XML: <code>${escapeHtml(m.supplierCode)}</code><br><span class="row-meta">EAN: <code>${escapeHtml(m.supplierEan || 'Sem GTIN')}</code> · Unid. XML: <strong>${escapeHtml(m.xmlUnit)}</strong></span></td>
          <td><strong>${escapeHtml(code9)}</strong> — ${escapeHtml(prod?.name || 'SKU')}<br><span class="row-meta">UEP Interna: <strong>${escapeHtml(prod?.unit || 'g')}</strong></span></td>
          <td><strong>1 ${escapeHtml(m.xmlUnit)} = ${number(m.conversionFactor, 0)} ${escapeHtml(prod?.unit || 'g')}</strong><br><span class="row-meta">${escapeHtml(m.note || '')}</span></td>
          <td><button type="button" class="btn small danger" data-action="delete-supplier-depara" data-id="${escapeHtml(m.id)}">Remover</button></td>
        </tr>`;
      });

      bodyHtml = `<div class="stack" style="gap:18px">
        ${panel(
          'Novo Vínculo De-Para (Código XML / OCR do Fornecedor → Código Interno de 9 Dígitos)',
          'Ao importar um XML de NF-e ou OCR em Compras e Recebimento, o sistema consulta esta tabela primeiro para traduzir cProd/cEAN e converter automaticamente a embalagem comercial na UEP (g, ml, un).',
          `<form id="supplier-depara-form"><div class="form-grid">
            ${field('Fornecedor Emissor da NF-e *:', 'depara-supplier', `<select id="depara-supplier" name="supplierName">${suppliers.map((s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)} (${escapeHtml(s.cnpj || s.cpf || 'Homologado')})</option>`).join('')}</select>`)}
            ${field('Código do Produto no Fornecedor (<cProd> XML) *:', 'depara-cprod', '<input id="depara-cprod" name="supplierCode" required maxlength="40" placeholder="Ex.: FORN-ACUCAR-25K">')}
            ${field('GTIN / Código de Barras (<cEAN> opcional):', 'depara-ean', '<input id="depara-ean" name="supplierEan" maxlength="14" placeholder="Ex.: 7891000100103">')}
            ${field('Unidade Comercial na NF (<uCom>) *:', 'depara-ucom', '<input id="depara-ucom" name="xmlUnit" required maxlength="15" value="CX24LT395" placeholder="Ex.: CX, FD, PCT50">')}
            ${field('SKU Interno Kitchen (9 Dígitos) *:', 'depara-product', `<select id="depara-product" name="productId">${stockProducts.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(formatProductCode9(ensureProductCode(p)))} — ${escapeHtml(p.name)} (UEP: ${escapeHtml(p.unit)})</option>`).join('')}</select>`)}
            ${field('Fator de Conversão p/ UEP Interna *:', 'depara-factor', '<input id="depara-factor" name="conversionFactor" type="number" min="0.001" step="0.001" value="9480" required><span class="inline-hint">Ex.: 1 CX c/ 24 latas de 395g = 9480 (entra 9.480 g no estoque).</span>')}
            ${field('Observação de Conversão:', 'depara-note', '<input id="depara-note" name="note" maxlength="120" placeholder="Ex.: 1 Fardo XML = 12 Litros = 12.000 ml">', true)}
          </div><div class="form-actions"><button type="submit" class="btn">[ 🔗 Salvar Vínculo De-Para ]</button></div></form>`
        )}
        ${panel('Tabela De-Para Homologada', 'Tradução instantânea entre o código da nota do fornecedor e o SKU de 9 dígitos da cozinha.', table(['Fornecedor', 'Código XML / EAN (<cProd>)', 'SKU Kitchen (9 Dígitos)', 'Conversão Automática UEP', 'Ação'], mappingRows, 'Nenhum vínculo De-Para cadastrado.'))}
      </div>`;
    }

    return `${pageHeading('CADASTROS · INTELIGÊNCIA DE SUPRIMENTOS', 'Fornecedores, Lead Time, Inflação de Insumos e De-Para XML', 'Prazo médio de entrega integrado ao PCP, histórico de variação de preços por ingrediente e tabela De-Para para importação de NF-e sem digitação manual.')}
      ${tabsHtml}
      ${bodyHtml}`;
  }
  const renderPeople = renderClients;

  const PRODUCT_MATRIX_11_ROWS = [
    {
      kind: 'raw_material',
      code: '01',
      label: '01. MP / Insumo',
      shortType: '01-Insumo',
      cardapio: 'Não',
      estoque: 'Sim',
      receita: 'Sim',
      validade: 'Sim-FEFO',
      shortExample: 'Ver exemplos',
      hoverTitle: '01. MP / Insumo (Matéria-Prima e Ingredientes)',
      hoverExamples: 'Leite integral, farinha de trigo, manteiga, açúcar refinado, cacau em pó, leite condensado, creme de leite, chocolate nobre em barra, ovos, óleo, essências.',
      defaultUnit: 'g'
    },
    {
      kind: 'semi_finished',
      code: '02',
      label: '02. Semi-Acabado',
      shortType: '02-Semi-Acabado',
      cardapio: 'Não',
      estoque: 'Sim',
      receita: 'Sim',
      validade: 'Sim-FEFO',
      shortExample: 'Ver exemplos',
      hoverTitle: '02. Semi-Acabado (Bases Produzidas na Cozinha)',
      hoverExamples: 'Massa de brigadeiro cozida descansando, recheio base de baunilha, calda de açúcar para regar bolo, pão de ló desenformado, ganache base, caramelo salgado.',
      defaultUnit: 'g'
    },
    {
      kind: 'by_product',
      code: '03',
      label: '03. Subproduto / Refugo',
      shortType: '03-Subproduto',
      cardapio: 'Não',
      estoque: 'Sim',
      receita: 'Sim',
      validade: 'Sim-FEFO',
      shortExample: 'Ver exemplos',
      hoverTitle: '03. Subproduto / Refugo Reversível',
      hoverExamples: 'Aparas de bolo esculpido para cake pop ou copo da felicidade, sobras limpas de chocolate temperado para derretimento, claras restantes para suspiro, aparas para caldo.',
      defaultUnit: 'g'
    },
    {
      kind: 'finished_product',
      code: '04',
      label: '04. Produto Acabado',
      shortType: '04-Acabado',
      cardapio: 'Sim',
      estoque: 'Sim',
      receita: 'Não',
      validade: 'Sim-FEFO',
      shortExample: 'Ver exemplos',
      hoverTitle: '04. Produto Acabado (Produção Própria p/ Venda — Gera Ficha Provisória 1:1)',
      hoverExamples: 'Docinho enrolado (brigadeiro gourmet, beijinho), kit 3 potes de brigadeiro de colher 100ml, torta fatia, bolo confeitado pronto, salgados fritos/assados.',
      defaultUnit: 'un'
    },
    {
      kind: 'resale_finished',
      code: '05',
      label: '05. Produto Revenda',
      shortType: '05-Revenda',
      cardapio: 'Sim',
      estoque: 'Sim',
      receita: 'Não',
      validade: 'Sim-FEFO',
      shortExample: 'Ver exemplos',
      hoverTitle: '05. Produto Revenda (Mercadoria de Terceiros — Gera Ficha Provisória 1:1)',
      hoverExamples: 'Refrigerante lata, água mineral com e sem gás, suco pronto engarrafado, velas de aniversário, topo de bolo pronto para revenda.',
      defaultUnit: 'un'
    },
    {
      kind: 'virtual_kit',
      code: '06',
      label: '06. Kit / Combo Virtual',
      shortType: '06-Kit/Combo',
      cardapio: 'Sim',
      estoque: 'Não*',
      receita: 'Não',
      validade: 'Não',
      shortExample: 'Ver exemplos',
      hoverTitle: '06. Kit / Combo Virtual (*Baixa os componentes na venda)',
      hoverExamples: 'Cento sortido de festa (50 brigadeiros + 50 beijinhos), Cesta de Café da Manhã, Combo Fatia de Bolo + Café Espresso. Não estoca o combo fechado: deduz o saldo e o FEFO dos itens filhos no ato da venda.',
      defaultUnit: 'un'
    },
    {
      kind: 'supply',
      code: '07',
      label: '07. Embalagem',
      shortType: '07-Embalagem',
      cardapio: 'Não',
      estoque: 'Sim',
      receita: 'Sim',
      validade: 'Não',
      shortExample: 'Ver exemplos',
      hoverTitle: '07. Embalagem e Material de Apresentação (Entra na Receita)',
      hoverExamples: 'Forminhas número 4, tapetinhos rendados, potes plásticos de 100ml com tampa, caixas kraft para cento, fita de cetim, adesivos personalizados com código/MKT, sacolas.',
      defaultUnit: 'un'
    },
    {
      kind: 'mro_consumable',
      code: '08',
      label: '08. MRO / Consumível',
      shortType: '08-MRO',
      cardapio: 'Não',
      estoque: 'Sim',
      receita: 'Não',
      validade: 'Não',
      shortExample: 'Ver exemplos',
      hoverTitle: '08. MRO / Consumível Operacional (Baixa por Boletim / Inventário)',
      hoverExamples: 'Luvas descartáveis de vinil, toucas sanfonadas, álcool 70%, detergente neutro desengordurante, papel toalha, sacos de lixo, esponjas, bobina térmica.',
      defaultUnit: 'un'
    },
    {
      kind: 'asset',
      code: '09',
      label: '09. Ativo / Utensílio',
      shortType: '09-Ativo/Utensílio',
      cardapio: 'Não',
      estoque: 'Sim',
      receita: 'Não',
      validade: 'Não',
      shortExample: 'Ver exemplos',
      hoverTitle: '09. Ativo / Utensílio Operacional e Equipamentos',
      hoverExamples: 'Bicos de confeitar inox, espátulas de silicone (pão duro), fouets, termômetros culinários, formas de alumínio, mangas reutilizáveis, panelas mexedoras.',
      defaultUnit: 'un'
    },
    {
      kind: 'service',
      code: '10',
      label: '10. Serviços',
      shortType: '10-Serviços',
      cardapio: 'Sim',
      estoque: 'Não',
      receita: 'Não',
      validade: 'Não',
      shortExample: 'Ver exemplos',
      hoverTitle: '10. Serviços (Faturável no Cardápio sem Movimentar Estoque)',
      hoverExamples: 'Taxa de entrega / frete refrigerado, diária de garçom ou copeira em eventos, montagem e reposição de mesa de doces, taxa de rolha, personalização artística 3D.',
      defaultUnit: 'un'
    },
    {
      kind: 'comodato',
      code: '11',
      label: '11. Comodato',
      shortType: '11-Comodato',
      cardapio: 'Não',
      estoque: 'Sim',
      receita: 'Não',
      validade: 'Não',
      shortExample: 'Ver exemplos',
      hoverTitle: '11. Comodato / Acervo Retornável',
      hoverExamples: 'Suportes de bolo de cerâmica, bandejas espelhadas de doces, boleiras provençais e caixas térmicas que vão para o evento do cliente e devem retornar ao acervo.',
      defaultUnit: 'un'
    }
  ];

  const productsUiState = {
    activeTab: 'new', // 'new' | 'catalog' | 'units' | 'equivalences'
    editingProductId: null,
    catalogSearch: '',
    catalogTypeFilter: 'all',
    catalogPage: 1,
    catalogPageSize: 6,
    showUpsertDrawer: false,
    showAuditPanel: false,
    unitSubTab: 'g', // 'g' | 'ml' | 'un'
    showQuickUnitModal: true,
    selectedEquivalencePrimaryId: 'ingredient-milk'
  };

  function uepFullLabel(unit) {
    const u = String(unit || 'g').toLowerCase();
    if (u === 'ml') return 'Mililitros (ml)';
    if (u === 'un') return 'Unidades (un)';
    return 'Gramas (g)';
  }

  function nextRecipeCode() {
    const list = Array.isArray(state?.recipes) ? state.recipes : [];
    let maxNum = 43;
    list.forEach((r) => {
      const m = String(r.code || '').match(/(d+)/);
      if (m) {
        const n = Number(m[1]);
        if (n > maxNum) maxNum = n;
      }
    });
    return `RT-${String(maxNum + 1).padStart(5, '0')}`;
  }

  function ensureAutoGeneratedJokerRecipe(product) {
    if (!product) return null;
    const meta = productKindMeta(product.kind);
    if (!['04', '05'].includes(meta.code)) return null;
    if (!Array.isArray(state.recipes)) state.recipes = [];
    const existing = state.recipes.find((r) => r.productId === product.id);
    if (existing) return existing;
    const recCode = nextRecipeCode();
    const autoRecipe = {
      id: makeId(),
      code: recCode,
      name: `${product.name}`,
      productId: product.id,
      status: 'provisional',
      isAutoGenerated: true,
      rawInputQty: product.unit === 'g' || product.unit === 'ml' ? 1000 : 1,
      yieldQty: 1,
      yieldUnit: product.unit || 'un',
      portionNetWeightG: 100,
      prepTimeMinutes: 0,
      cookingTimeMinutes: 0,
      cookingLossPercent: 0,
      equipment: 'A definir',
      transformNote: 'Ficha técnica provisória (1:1 auto-gerada no cadastro do produto). Insumos de produção ainda não cadastrados.',
      items: [
        {
          productId: product.id,
          inputQty: 1,
          inputMeasure: `base_${(product.unit || 'un').toLowerCase()}`,
          measureLabel: (product.unit || 'un').toLowerCase(),
          qty: 1,
          isPackaging: false
        }
      ]
    };
    state.recipes.unshift(autoRecipe);
    return autoRecipe;
  }

  function helpPopoverQuestion(id, title, bodyHtml, labelText = 'Ver exemplos') {
    return `<span class="info-popover-wrap">
      <button type="button" class="info-trigger" data-info-toggle="${escapeHtml(id)}" aria-expanded="false" aria-controls="comment-${escapeHtml(id)}" title="Toque ou passe o mouse para abrir exemplos">[?]</button>
      <span class="row-meta" style="margin:0 0 0 5px;cursor:pointer" data-info-toggle="${escapeHtml(id)}">${escapeHtml(labelText)}</span>
      <div class="excel-comment-box" id="comment-${escapeHtml(id)}" role="note" hidden>
        <div class="excel-comment-header">
          <span>📌 ${escapeHtml(title)}</span>
          <button type="button" class="excel-comment-close" data-info-close="${escapeHtml(id)}" aria-label="Fechar comentário">×</button>
        </div>
        <div class="excel-comment-body">${bodyHtml}</div>
      </div>
    </span>`;
  }

  function renderProductsTab1New() {
    const editingProd = productsUiState.editingProductId ? currentProduct(productsUiState.editingProductId) : null;
    const initialKind = editingProd?.kind || 'raw_material';
    const initialRowSpec = PRODUCT_MATRIX_11_ROWS.find((r) => r.kind === initialKind) || PRODUCT_MATRIX_11_ROWS[0];
    const initialTypeCode = initialRowSpec.code;
    const defaultConvAlloc = nextConventionalBlockAndSequence9(initialTypeCode, '00');

    const initialFlow = editingProd
      ? String(editingProd.flowCode || '00').padStart(2, '0')
      : defaultConvAlloc.flowCode;
    const initialIsDietary = Number(initialFlow) >= 80 && Number(initialFlow) <= 99;
    const initialSeq = editingProd
      ? String(editingProd.seqCode || '00001').padStart(5, '0')
      : defaultConvAlloc.seqCode;
    const initialCode9 = editingProd
      ? ensureProductCode(editingProd)
      : buildProductCode9(initialTypeCode, initialFlow, initialSeq);
    const initialFormatted9 = formatProductCode9(initialCode9).replace(/\./g, ' . ');
    const initialUnit = (editingProd?.unit || initialRowSpec.defaultUnit || 'g').toLowerCase();

    const matrixTableRowsHtml = PRODUCT_MATRIX_11_ROWS.map((row) => {
      const isChecked = row.kind === initialKind;
      const hoverBody = `<p style="margin:0 0 6px"><strong>Exemplos reais no Food Service (${escapeHtml(row.label)}):</strong></p><p style="margin:0">${escapeHtml(row.hoverExamples)}</p>`;
      return `<tr class="${isChecked ? 'is-selected' : ''}" data-matrix-row="${escapeHtml(row.kind)}">
        <td style="text-align:center;width:44px" data-cell-label="Selecionar">
          <input type="radio" name="kind" value="${escapeHtml(row.kind)}" data-type-code="${escapeHtml(row.code)}" data-default-unit="${escapeHtml(row.defaultUnit)}" ${isChecked ? 'checked' : ''} aria-label="${escapeHtml(row.label)}">
        </td>
        <td data-cell-label="Tipo de Item"><strong>${escapeHtml(row.label)}</strong></td>
        <td style="text-align:center" data-cell-label="Cardápio"><span class="tag ${row.cardapio === 'Sim' ? 'green' : ''}">${escapeHtml(row.cardapio)}</span></td>
        <td style="text-align:center" data-cell-label="Estoque"><span class="tag ${row.estoque.startsWith('Sim') ? 'green' : 'orange'}">${escapeHtml(row.estoque)}</span></td>
        <td style="text-align:center" data-cell-label="Receita"><span class="tag ${row.receita === 'Sim' ? 'green' : ''}">${escapeHtml(row.receita)}</span></td>
        <td style="text-align:center" data-cell-label="Validade"><span class="tag ${row.validade === 'Sim-FEFO' ? 'orange' : ''}">${escapeHtml(row.validade)}</span></td>
        <td data-cell-label="Ajuda / Exemplos">
          ${helpPopoverQuestion(`type-example-${row.code}`, row.hoverTitle, hoverBody, 'Ver exemplos')}
        </td>
      </tr>`;
    }).join('');

    const top10DietaryCodes = [
      ['99', '99. Intolerância à Lactose'],
      ['94', '94. Amendoim'],
      ['98', '98. Diabetes / Zero Açúcar'],
      ['93', '93. APLV (Proteína Leite Vaca)'],
      ['97', '97. Hipertensão / Sem Sal'],
      ['92', '92. Castanhas e Nozes'],
      ['96', '96. Sem Glúten Não-Celíaco'],
      ['91', '91. Doença Celíaca (Glúten Estrito)'],
      ['95', '95. Frutos do Mar'],
      ['90', '90. Ovos']
    ];

    const extra10DietaryCodes = [
      ['89', '89. Leite A2 / Sensibilidade Caseína A1'],
      ['84', '84. Vegetarianismo'],
      ['88', '88. Soja e Derivados'],
      ['83', '83. Veganismo (100% Plant-Based)'],
      ['87', '87. Peixes (Finfish)'],
      ['82', '82. Alimentação Halal'],
      ['86', '86. Hipoalergênico / Múltiplas Alergias'],
      ['81', '81. Alimentação Kosher'],
      ['85', '85. Reserva Técnica de Alergênicos'],
      ['80', '80. Reserva de Estilo de Vida / Cultural']
    ];

    const selectedDietaryCode = initialIsDietary ? initialFlow : '99';
    const isExtraDietarySelected = Number(selectedDietaryCode) >= 80 && Number(selectedDietaryCode) <= 89;

    const renderDietaryRadioPill = ([code, label]) => {
      const meta = DIETARY_RESTRICTION_CODES.find((d) => d.code === code);
      const isSelected = code === selectedDietaryCode;
      return `<label class="check-pill" style="padding:10px 12px" title="${escapeHtml(meta ? `${meta.nature} — ${meta.impact}` : label)}">
        <input type="radio" name="dietaryRestrictionRadio" value="${escapeHtml(code)}" ${isSelected ? 'checked' : ''} ${initialIsDietary ? '' : 'disabled'}>
        <span><strong>${escapeHtml(label)}</strong></span>
      </label>`;
    };

    return `<div class="products-single-col">
      ${panel(
        editingProd ? `EDITANDO PRODUTO :: ${formatProductCode9(initialCode9)}` : 'ABA 1: [ NOVO PRODUTO ] (Fluxo de Cadastro Linear - 1 Coluna Centralizada)',
        'Formulário linear enxuto Mobile-First em 4 passos com matriz visual, protocolo sanitário (99 a 80), UEP desacoplada e geração automática de Ficha Coringa (1:1) para itens de venda (04 e 05).',
        `<form id="product-form">
          <input type="hidden" name="editingProductId" value="${escapeHtml(editingProd?.id || '')}">
          <div class="stack" style="gap:16px">

            <!-- 1. IDENTIFICAÇÃO DO PRODUTO -->
            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">1. IDENTIFICAÇÃO DO PRODUTO</h3>
              <div class="form-grid" style="margin-top:8px">
                ${field('Descrição do Item *:', 'product-name', `<input id="product-name" name="name" required maxlength="100" value="${escapeHtml(editingProd?.name || '')}" placeholder="Ex: Leite UHT Integral / Brigadeiro Tradicional no Pote"><span class="inline-hint" id="product-name-hint">Especifique o item com propriedade técnica clara.</span>`, true)}
                ${field('Apelido Curto / Comanda (Opcional):', 'product-short-alias', `<input id="product-short-alias" name="shortAlias" maxlength="45" value="${escapeHtml(editingProd?.shortAlias || '')}" placeholder="Ex: Leite Integral / Brig. Pote 100g">`, true)}
              </div>
            </div>

            <!-- 2. TIPO DE PRODUTO & MATRIZ OPERACIONAL -->
            <div class="subpanel" style="margin:0">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
                <div>
                  <h3 class="subpanel-title">2. TIPO DE PRODUTO & MATRIZ OPERACIONAL</h3>
                  <p class="subpanel-subtitle" style="margin:0">Selecione a categoria técnica. Toque (ou passe o mouse) no ícone <strong>[?]</strong> para abrir a janela de exemplos.</p>
                </div>
                <span class="tag green" id="product-matrix-diagnosis">Selecionado: ${escapeHtml(initialRowSpec.label)}</span>
              </div>
              <div class="table-wrap" style="overflow:visible">
                <table class="matrix-step-table">
                  <thead>
                    <tr>
                      <th style="text-align:center">Sel</th>
                      <th>Tipo de Item</th>
                      <th style="text-align:center">Cardápio</th>
                      <th style="text-align:center">Estoque</th>
                      <th style="text-align:center">Receita</th>
                      <th style="text-align:center">Validade</th>
                      <th>Ajuda / Exemplos</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${matrixTableRowsHtml}
                  </tbody>
                </table>
              </div>
              <p class="inline-hint" style="margin:8px 0 0">* Mobile: em telas estreitas, a tabela vira cartões com os toggles visíveis. Ao cadastrar um produto de venda (<strong>04. Produto Acabado</strong> ou <strong>05. Produto Revenda</strong>), o sistema cria automaticamente uma <strong>Ficha Técnica Provisória / Coringa (1:1)</strong> contendo o próprio produto para evitar erros de baixa antes do detalhamento da receita.</p>
            </div>

            <!-- 3. PROTOCOLO SANITÁRIO E RESTRIÇÕES ALIMENTARES -->
            <div class="subpanel" style="margin:0">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <div>
                  <h3 class="subpanel-title">3. PROTOCOLO SANITÁRIO E RESTRIÇÕES ALIMENTARES</h3>
                  <p class="subpanel-subtitle" style="margin:0">Se desmarcado (False), o sistema trava o código sanitário no padrão <code>[ 00 ]</code>. Se marcado (True), abre a gaveta seletora ordenada por prevalência.</p>
                </div>
                <span class="tag ${initialIsDietary ? 'red' : 'green'}" id="second-block-active-badge">
                  ${initialIsDietary ? `Código Sanitário: [ ${escapeHtml(initialFlow)} ]` : 'Código Sanitário Travado: [ 00 ]'}
                </span>
              </div>

              <label class="check-pill" style="margin-top:10px;padding:12px 14px;border:2px solid var(--accent-border);background:var(--surface)">
                <input type="checkbox" id="has-dietary-restriction" name="hasDietaryRestriction" value="1" ${initialIsDietary ? 'checked' : ''}>
                <span>
                  <strong>Este produto atende a restrição alimentar específica ou alérgeno? (Default: False)</strong><br>
                  <span class="row-meta" id="dietary-lock-hint">${initialIsDietary ? '--> [Marcado = True]: Selecione abaixo a dezena sanitária (99 a 80).' : '--> [Desmarcado = False]: O sistema trava o código sanitário no padrão [ 00 ].'}</span>
                </span>
              </label>

              <div id="dietary-options-container" style="margin-top:12px;opacity:${initialIsDietary ? '1' : '0.58'};transition:opacity .15s ease">
                <p class="row-meta" style="margin:0 0 8px"><strong>Se MARCADO (True — Gaveta seletora ordenada por prevalência):</strong></p>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px">
                  ${top10DietaryCodes.map((pair) => renderDietaryRadioPill(pair)).join('')}
                </div>

                <div style="margin-top:10px">
                  <button type="button" class="btn small secondary" id="btn-toggle-more-dietary" data-action="toggle-more-dietary" aria-expanded="${isExtraDietarySelected ? 'true' : 'false'}">
                    ${isExtraDietarySelected ? 'Ocultar demais opções de 89 a 80 ▴' : 'Exibir demais opções de 89 a 80 ▾'}
                  </button>
                  <div id="more-dietary-options-89-80" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;margin-top:8px" ${isExtraDietarySelected ? '' : 'hidden'}>
                    ${extra10DietaryCodes.map((pair) => renderDietaryRadioPill(pair)).join('')}
                  </div>
                </div>
              </div>
            </div>

            <!-- 4. UNIDADE PADRÃO DE ESTOQUE (UEP) & CÓDIGO -->
            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">4. UNIDADE PADRÃO DE ESTOQUE (UEP) & CÓDIGO</h3>
              <div style="margin-top:10px">
                <label style="display:block;font-size:12px;font-weight:700;color:var(--label-ink);margin-bottom:6px">Unidade Base *:</label>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">
                  <label class="check-pill" style="padding:11px 13px">
                    <input type="radio" name="unit" value="g" ${initialUnit === 'g' ? 'checked' : ''}>
                    <span><strong>Gramas (g)</strong></span>
                  </label>
                  <label class="check-pill" style="padding:11px 13px">
                    <input type="radio" name="unit" value="ml" ${initialUnit === 'ml' ? 'checked' : ''}>
                    <span><strong>Mililitros (ml)</strong></span>
                  </label>
                  <label class="check-pill" style="padding:11px 13px">
                    <input type="radio" name="unit" value="un" ${initialUnit === 'un' ? 'checked' : ''}>
                    <span><strong>Unidades (un)</strong></span>
                  </label>
                </div>
              </div>

              <div class="code-generator-banner" role="status" aria-live="polite">
                <div class="code-generator-label" style="margin-bottom:2px">CÓDIGO GERADO:</div>
                <div class="code-generator-row">
                  <span class="code-generator-label">Visualização em Tela:</span>
                  <strong class="code-generator-display" id="product-code-screen-display">${escapeHtml(initialFormatted9)}</strong>
                </div>
                <div class="code-generator-row">
                  <span class="code-generator-label">Gravação no Banco (BD):</span>
                  <span class="code-generator-db"><strong id="product-code-db-display" style="color:#F6E2A1">${escapeHtml(initialCode9)}</strong> (Armazenamento limpo de 9 caracteres)</span>
                </div>
              </div>

              <input type="hidden" id="product-flow-code" name="flowCode" value="${escapeHtml(initialFlow)}">
              <input type="hidden" id="product-seq" name="seqCode" value="${escapeHtml(initialSeq)}">
              <input type="hidden" id="product-code-preview" name="code" value="${escapeHtml(initialCode9)}">
            </div>

            <div class="form-actions" style="justify-content:space-between;margin-top:4px">
              <button class="btn secondary" type="button" data-action="reset-product-form">[ Limpar Campos ]</button>
              <button class="btn" type="submit" id="product-submit-btn">[ SALVAR PRODUTO ]</button>
            </div>
          </div>
        </form>`
      )}
    </div>`;
  }

  function renderProductsTab2Catalog() {
    const search = (productsUiState.catalogSearch || '').trim().toLowerCase();
    const typeFilter = productsUiState.catalogTypeFilter || 'all';
    const allProducts = Array.isArray(state.products) ? state.products : [];

    const filtered = allProducts.filter((product, idx) => {
      const code9 = ensureProductCode(product, idx + 1);
      const formatted = formatProductCode9(code9);
      const meta = productKindMeta(product.kind);
      if (typeFilter !== 'all' && meta.code !== typeFilter) return false;
      if (!search) return true;
      return (
        code9.includes(search) ||
        formatted.toLowerCase().includes(search) ||
        String(product.name || '').toLowerCase().includes(search) ||
        String(product.shortAlias || '').toLowerCase().includes(search) ||
        String(meta.label || '').toLowerCase().includes(search)
      );
    });

    const pageSize = Math.max(1, Number(productsUiState.catalogPageSize) || 6);
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const currentPage = Math.min(totalPages, Math.max(1, Number(productsUiState.catalogPage) || 1));
    productsUiState.catalogPage = currentPage;
    const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const cardsHtml = pageItems.length ? pageItems.map((product, idx) => {
      const code9 = ensureProductCode(product, idx + 1);
      const formattedCode = formatProductCode9(code9);
      const meta = productKindMeta(product.kind);
      const rowSpec = PRODUCT_MATRIX_11_ROWS.find((r) => r.code === meta.code) || PRODUCT_MATRIX_11_ROWS[0];
      const flowCode = String(product.flowCode || '00').padStart(2, '0');
      const isDietary = Number(flowCode) >= 80 && Number(flowCode) <= 99;
      const flowMeta = productFlowMeta(flowCode);
      const restrictionLabel = isDietary
        ? `${flowCode}-${flowMeta.label.replace(/^\d+\s*[·\-.]\s*/, '')}`
        : '00-Convencional';
      const uepText = uepFullLabel(product.unit);
      const isInactive = product.status === 'Inativo';
      const packagings = ensureProductPackagings(product);
      const presentations = ensureSalePresentations(product);
      const linkedRecipe = (state.recipes || []).find((r) => r.productId === product.id);
      const isFinishedOrMenu = Boolean(product.showInMenu) || ['04', '05', '06', '10'].includes(meta.code);
      const salePrice = Number(presentations[0]?.suggestedPrice || product.suggestedPrice || 4.5);

      const line1RightHtml = isFinishedOrMenu
        ? `Preço Venda: <strong>${money(salePrice)}</strong>`
        : `Saldo Atual: <strong>${escapeHtml(formatComfortStock(product.stock, product.unit))}</strong>`;

      let line2Html = '';
      if (linkedRecipe || meta.code === '04') {
        const recCode = linkedRecipe?.code || (linkedRecipe ? `RT-${String((state.recipes.indexOf(linkedRecipe) + 12)).padStart(5, '0')}` : 'RT-00012');
        const recStatusBadge = linkedRecipe?.isAutoGenerated
          ? ' <span class="tag orange">[ ! Ficha Provisória / Auto-Gerada ]</span>'
          : ' (Vinculada)';
        const shelfDays = Number(product.shelfLifeDays) || 5;
        line2Html = `Receita Técnica: <strong>${escapeHtml(recCode)}</strong>${recStatusBadge} | Validade: <strong>${shelfDays} dias ambiente / 30 dias congelado</strong>`;
      } else {
        const primaryPkg = packagings[0];
        const pkgDesc = primaryPkg
          ? `${primaryPkg.label}`
          : `${product.purchaseUnit || 'UN'} (${number(product.conversion || 1, 0)} ${product.unit || 'g'})`;
        line2Html = `Embalagem padrão de compra vinculada: <strong>${escapeHtml(pkgDesc)}</strong>`;
      }

      const contextActionsHtml = (linkedRecipe || meta.code === '04')
        ? `<button type="button" class="btn small secondary" data-action="catalog-edit-product" data-id="${escapeHtml(product.id)}">[ Editar ]</button>
           <button type="button" class="btn small secondary" data-action="catalog-view-recipe" data-id="${escapeHtml(product.id)}">[ Ver Receita ]</button>
           <button type="button" class="btn small secondary" data-action="catalog-cost-sheet" data-id="${escapeHtml(product.id)}">[ Ficha de Custos ]</button>
           <button type="button" class="btn small ${isInactive ? 'secondary' : 'danger'}" data-action="catalog-toggle-active" data-id="${escapeHtml(product.id)}">[ ${isInactive ? 'Reativar' : 'Desativar'} ]</button>`
        : `<button type="button" class="btn small secondary" data-action="catalog-edit-product" data-id="${escapeHtml(product.id)}">[ Editar ]</button>
           <button type="button" class="btn small secondary" data-action="catalog-duplicate-product" data-id="${escapeHtml(product.id)}">[ Duplicar ]</button>
           <button type="button" class="btn small secondary" data-action="catalog-lot-history" data-id="${escapeHtml(product.id)}">[ Histórico de Lotes ]</button>
           <button type="button" class="btn small ${isInactive ? 'secondary' : 'danger'}" data-action="catalog-toggle-active" data-id="${escapeHtml(product.id)}">[ ${isInactive ? 'Reativar' : 'Desativar'} ]</button>`;

      return `<article class="catalog-item-card ${isInactive ? 'is-inactive' : ''}">
        <div class="catalog-card-header">
          <div class="catalog-card-title">
            <span class="catalog-card-code">${escapeHtml(formattedCode)}</span> :: ${escapeHtml(product.name)}
            ${product.shortAlias ? ` <span class="tag" style="margin-left:4px">Comanda: ${escapeHtml(product.shortAlias)}</span>` : ''}
            ${isInactive ? ' <span class="tag red">Inativo</span>' : ''}
          </div>
          <span class="tag ${isDietary ? 'red' : 'green'}">BD: ${escapeHtml(code9)}</span>
        </div>
        <div class="catalog-card-meta">
          Tipo: <strong>${escapeHtml(rowSpec.shortType)}</strong> | Restrição: <strong>${escapeHtml(restrictionLabel)}</strong> | UEP: <strong>${escapeHtml(uepText)}</strong> | ${line1RightHtml}
        </div>
        <div class="catalog-card-sub">${line2Html}</div>
        <div class="catalog-card-actions">
          ${contextActionsHtml}
        </div>
      </article>`;
    }).join('') : empty('Nenhum produto encontrado para o filtro selecionado.');

    const upsertDrawerHtml = productsUiState.showUpsertDrawer ? `
      <div class="subpanel" style="margin-bottom:14px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <h3 class="subpanel-title">[^] Importar Planilha em Lote (Upsert por Código de 9 Dígitos)</h3>
          <button type="button" class="btn small secondary" data-action="toggle-upsert-drawer">Fechar ×</button>
        </div>
        <p class="subpanel-subtitle">Cole abaixo linhas no formato <code>CODIGO_9_DIGITOS;DESCRICAO;UEP(g/ml/un);CUSTO_BASE;SALDO</code>. Se o código já existir, o sistema <strong>ATUALIZA</strong>; se não existir, <strong>INSERE</strong> automaticamente (e cria Ficha Provisória 1:1 para tipos 04/05).</p>
        <form id="catalog-upsert-form">
          <textarea name="upsertCsvRows" rows="4" placeholder="010000001;Leite Condensado Integral 395g;g;0.008861;45425&#10;049900042;Brigadeiro Gourmet Tradicional Zero Lactose;un;0.680000;40&#10;019800015;Adoçante Culinário Forno e Fogão Eritritol;g;0.045000;2000" required></textarea>
          <div class="form-actions">
            <button type="submit" class="btn">Executar Upsert em Lote (Atualizar Existentes + Inserir Novos)</button>
          </div>
        </form>
      </div>` : '';

    const auditDrawerHtml = productsUiState.showAuditPanel ? `
      <div class="subpanel" style="margin-bottom:14px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">
          <h3 class="subpanel-title">[!] Auditoria de Integridade do Catálogo (9 Dígitos & UEP)</h3>
          <button type="button" class="btn small secondary" data-action="toggle-catalog-audit">Fechar ×</button>
        </div>
        <div class="tag-list">
          <span class="tag green">✔ 100% dos códigos com 9 dígitos limpos no BD</span>
          <span class="tag green">✔ ${allProducts.filter((p) => Number(p.flowCode) >= 80).length} itens c/ protocolo sanitário (99 a 80)</span>
          <span class="tag green">✔ ${allProducts.filter((p) => Number(p.flowCode) < 80).length} itens convencionais (faixa 00 a 79)</span>
          <span class="tag orange">✔ ${(state.recipes || []).filter((r) => r.isAutoGenerated).length} ficha(s) provisória(s) 1:1 aguardando detalhamento</span>
        </div>
      </div>` : '';

    const typeFilterOptions = [
      ['all', 'Todos os 11 Tipos (01 a 11)'],
      ...PRODUCT_MATRIX_11_ROWS.map((r) => [r.code, r.label])
    ];

    return `<div class="products-single-col">
      ${panel(
        'ABA 2: [ CATÁLOGO DE PRODUTOS ] (Gestão de Itens Cadastrados + Upsert)',
        'Consulte cards dinâmicos Mobile-First com ações touch, exporte CSV ou suba planilhas via Upsert.',
        `<div class="catalog-toolbar">
          <div class="catalog-toolbar-search">
            <input type="search" id="catalog-search-input" value="${escapeHtml(productsUiState.catalogSearch)}" placeholder="Buscar por código (ex: 01.00.00001 ou 04.99), nome ou categoria...">
            <select id="catalog-type-filter" aria-label="Filtrar por Tipo">
              ${selectOptions(typeFilterOptions, typeFilter)}
            </select>
          </div>
          <div class="catalog-toolbar-actions">
            <button type="button" class="btn small" data-action="switch-products-tab" data-tab="new">[ + Adicionar Novo ]</button>
            <button type="button" class="btn small secondary" data-action="toggle-upsert-drawer">[ [^] Importar Planilha (Upsert) ]</button>
            <button type="button" class="btn small secondary" data-action="export-catalog-csv">[ [v] Exportar CSV ]</button>
            <button type="button" class="btn small secondary" data-action="toggle-catalog-audit">[ [!] Auditoria ]</button>
          </div>
        </div>

        <div class="prototype-note" style="margin-bottom:14px">
          <span aria-hidden="true">ⓘ</span>
          <span><strong>O que é o Upsert?</strong> Permite subir uma planilha: se o código 9 dígitos já existir, o sistema <strong>ATUALIZA</strong> descrição/custo; se não existir, ele <strong>INSERE</strong> o novo registro automaticamente.</span>
        </div>

        ${upsertDrawerHtml}
        ${auditDrawerHtml}

        <div class="catalog-cards-list">
          ${cardsHtml}
        </div>

        <div class="catalog-pagination">
          <button type="button" class="btn small secondary" data-action="catalog-page-prev" ${currentPage <= 1 ? 'disabled' : ''}>[ &lt; Anterior ]</button>
          <span>Página ${currentPage} de ${totalPages} (${filtered.length} produto${filtered.length === 1 ? '' : 's'})</span>
          <button type="button" class="btn small secondary" data-action="catalog-page-next" ${currentPage >= totalPages ? 'disabled' : ''}>[ Próxima &gt; ]</button>
        </div>`
      )}
    </div>`;
  }

  function renderProductsTab3Units() {
    const activeUep = productsUiState.unitSubTab || 'g';
    const unitsList = Array.isArray(state.units) ? state.units : [];
    const filteredUnits = unitsList.filter((u) => String(u.stockUnit || 'g').toLowerCase() === activeUep);

    const rows = filteredUnits.map((u) => {
      const isActive = u.active !== false;
      const factorFormatted = `x ${Number(u.factor || 1).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} ${activeUep}`;
      return `<tr>
        <td><strong><code>${escapeHtml(u.code)}</code></strong></td>
        <td><strong>${escapeHtml(u.name)}</strong><br><span class="row-meta">Un. comercial: ${escapeHtml(u.purchaseUnit)}</span></td>
        <td><strong><code>${escapeHtml(factorFormatted)}</code></strong></td>
        <td>
          <button type="button" class="btn small ${isActive ? 'secondary' : 'danger'}" data-action="toggle-unit-active" data-id="${escapeHtml(u.id)}">
            ${isActive ? 'Ativo [X]' : 'Inativo [ ]'}
          </button>
        </td>
      </tr>`;
    });

    const uepLabelMap = {
      g: 'MASSA (UEP: g)',
      ml: 'VOLUME (UEP: ml)',
      un: 'UNIDADE (UEP: un)'
    };

    return `<div class="products-single-col">
      ${panel(
        'ABA 3: [ MATRIZ DE UNIDADES & CONVERSÕES ] (Dicionário Global N para 1)',
        'Isolamento dimensional por UEP (g, ml e un). Qualquer embalagem comercial ou medida culinária cadastrada aqui converte automaticamente para a UEP.',
        `<div>
          <p class="row-meta" style="margin:0 0 6px"><strong>[ SUB-ABAS POR UEP: ISOLAMENTO DIMENSIONAL ]</strong></p>
          <div class="uep-subtabs" role="tablist">
            <button type="button" class="uep-subtab-btn ${activeUep === 'g' ? 'is-active' : ''}" data-action="switch-unit-subtab" data-uep="g">
              ${activeUep === 'g' ? '(•)' : '( )'} MASSA (UEP: g)
            </button>
            <button type="button" class="uep-subtab-btn ${activeUep === 'ml' ? 'is-active' : ''}" data-action="switch-unit-subtab" data-uep="ml">
              ${activeUep === 'ml' ? '(•)' : '( )'} VOLUME (UEP: ml)
            </button>
            <button type="button" class="uep-subtab-btn ${activeUep === 'un' ? 'is-active' : ''}" data-action="switch-unit-subtab" data-uep="un">
              ${activeUep === 'un' ? '(•)' : '( )'} UNIDADE (UEP: un)
            </button>
          </div>

          <div style="margin-bottom:14px">
            <button type="button" class="btn small secondary" data-action="focus-quick-unit-modal">
              [ + Cadastrar Nova Embalagem / Conversão Comercial em ${escapeHtml(uepLabelMap[activeUep])} ]
            </button>
          </div>

          ${table(['Sigla / Código', 'Nome da Apresentação', 'Fator de Conversão para a UEP', 'Status'], rows, 'Nenhuma conversão cadastrada para esta UEP.')}

          <div class="subpanel" style="margin-top:16px" id="quick-unit-modal-box">
            <h3 class="subpanel-title">[ Modal de Cadastro Rápido de Unidade — Destino UEP (${escapeHtml(activeUep)}) ]</h3>
            <form id="unit-conversion-form">
              <input type="hidden" name="stockUnit" value="${escapeHtml(activeUep)}">
              <div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr));margin-top:8px">
                ${field('Sigla:', 'unit-code', '<input id="unit-code" name="code" required maxlength="16" placeholder="Ex: CX12LT">')}
                ${field('Nome da Apresentação:', 'unit-name', '<input id="unit-name" name="name" required maxlength="80" placeholder="Ex: Caixa com 12 latas">')}
                ${field(`Fator para a UEP (${activeUep}):`, 'unit-factor', '<input id="unit-factor" name="factor" type="number" min="0.0001" step="0.0001" required placeholder="Ex: 4740">')}
              </div>
              <div class="form-actions">
                <button class="btn" type="submit">[ Salvar Unidade ]</button>
              </div>
            </form>
          </div>
        </div>`
      )}
    </div>`;
  }

  function renderProductsTab4Equivalences() {
    const ingList = ingredients();
    const allEquivs = Array.isArray(state.equivalences) ? state.equivalences : [];
    const primaryProd = currentProduct(productsUiState.selectedEquivalencePrimaryId) ||
      currentProduct('ingredient-milk') ||
      ingList[0];
    const selectedPrimaryId = primaryProd?.id || '';

    const primaryOptionsHtml = ingList.map((prod, idx) => {
      const code9 = formatProductCode9(ensureProductCode(prod, idx + 1));
      return `<option value="${escapeHtml(prod.id)}"${prod.id === selectedPrimaryId ? ' selected' : ''}>${escapeHtml(code9)} - ${escapeHtml(prod.name)} (UEP: ${escapeHtml(prod.unit || 'g')})</option>`;
    }).join('');

    const substituteOptionsHtml = [
      '<option value="">Selecione o insumo alternativo...</option>',
      ...ingList
        .filter((prod) => prod.id !== selectedPrimaryId)
        .map((prod, idx) => {
          const code9 = formatProductCode9(ensureProductCode(prod, idx + 1));
          return `<option value="${escapeHtml(prod.id)}">${escapeHtml(code9)} - ${escapeHtml(prod.name)} (Saldo: ${escapeHtml(formatComfortStock(prod.stock, prod.unit))})</option>`;
        })
    ].join('');

    const filteredEquivs = allEquivs.filter((eq) => eq.primaryProductId === selectedPrimaryId);

    const eqRows = filteredEquivs.map((eq) => {
      const subProd = currentProduct(eq.equivalentProductId);
      const subCode = subProd ? formatProductCode9(ensureProductCode(subProd)) : '01.00.00000';
      const subFlow = String(subProd?.flowCode || '00').padStart(2, '0');
      const factorNum = Number(eq.factor || 1);
      const factorText = factorNum === 1
        ? `${factorNum.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} (1 : 1)`
        : `${factorNum.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} (${Math.round(factorNum * 100)}%)`;
      const impactLabel = eq.impactType || (Number(subFlow) >= 80 ? `Converte p/ ${subFlow}` : (factorNum !== 1 ? 'Ajusta Cocção' : 'Neutro (Mesmo)'));
      const triggerBadge = eq.triggerRule === 'auto_zero'
        ? '<span class="tag orange">Automático se Saldo = 0</span>'
        : '<span class="tag">Manual pelo Confeiteiro</span>';

      return `<tr>
        <td><strong><code>${escapeHtml(subCode)}</code> - ${escapeHtml(subProd?.name || 'Insumo Substituto')}</strong><br>${triggerBadge}</td>
        <td><strong><code>${escapeHtml(factorText)}</code></strong></td>
        <td><span class="tag ${Number(subFlow) >= 80 ? 'red' : (factorNum !== 1 ? 'orange' : 'green')}">${escapeHtml(impactLabel)}</span></td>
        <td>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <span>${escapeHtml(eq.technicalNote || 'Substituto homologado')}</span>
            <button type="button" class="btn small danger" data-action="remove-equivalence" data-id="${escapeHtml(eq.id)}" title="Remover vínculo">×</button>
          </div>
        </td>
      </tr>`;
    });

    return `<div class="products-single-col">
      ${panel(
        'ABA 4: [ EQUIVALÊNCIA DE ITENS ] (Regras de Substituição em Fichas Técnicas)',
        'Gerencie substitutos diretos com proporção matemática e regra de disparo sem poluir a ficha técnica padrão.',
        `<div>
          <div class="prototype-note" style="margin-bottom:14px">
            <span aria-hidden="true">ⓘ</span>
            <span>Esta aba gerencia quais insumos podem substituir outros na cozinha caso haja falta de estoque, variação de custo ou necessidade de adaptação de cardápio, mantendo a receita íntegra.</span>
          </div>

          <div class="subpanel" style="margin:0 0 16px">
            <h3 class="subpanel-title">[ SELETOR DO ITEM PRINCIPAL ]</h3>
            <div class="form-grid" style="margin-top:8px">
              ${field('Insumo / Item Referência *:', 'eq-primary-selector', `<select id="eq-primary-selector" name="primarySelector">${primaryOptionsHtml}</select>`, true)}
            </div>
          </div>

          <h3 class="subpanel-title" style="margin-bottom:8px">TABELA DE SUBSTITUTOS HOMOLOGADOS PARA ESTE INSUMO:</h3>
          ${table(['Insumo Substituto', 'Fator Proporção', 'Tipo de Impacto', 'Restrição / Observação'], eqRows, 'Nenhum substituto vinculado para este insumo referência. Cadastre abaixo.')}

          <div class="subpanel" style="margin-top:16px">
            <h3 class="subpanel-title">[ + Adicionar Novo Substituto Equivalente ] — Parâmetros do Vínculo</h3>
            <form id="equivalence-form">
              <input type="hidden" name="primaryProductId" value="${escapeHtml(selectedPrimaryId)}">
              <div class="form-grid" style="margin-top:8px">
                ${field('Item Substituto *:', 'eq-equivalent', `<select id="eq-equivalent" name="equivalentProductId" required>${substituteOptionsHtml}</select>`, true)}
                ${field('Proporção de Troca (Ex: 1g do original = 1g do substituto):', 'eq-factor', '<input id="eq-factor" name="factor" type="number" min="0.01" step="0.0001" value="1.0000" required>')}
                ${field('Tipo de Impacto na Receita:', 'eq-impact-type', `<select id="eq-impact-type" name="impactType">${selectOptions([
                  ['Neutro (Mesmo)', 'Neutro (Mesmo) — Substituto comercial 1:1'],
                  ['Converte p/ 99', 'Converte p/ 99 — Ativa versão Zero Lactose'],
                  ['Converte p/ 98', 'Converte p/ 98 — Ativa versão Diet / Zero Açúcar'],
                  ['Converte p/ 83', 'Converte p/ 83 — Ativa versão Vegana (Plant-Based)'],
                  ['Ajusta Cocção', 'Ajusta Cocção — Altera açúcar/umidade na panela']
                ], 'Neutro (Mesmo)')}</select>`)}
                ${field('Restrição / Observação Técnica:', 'eq-note', '<input id="eq-note" name="technicalNote" maxlength="140" placeholder="Ex: Substituto comercial / Reduz açúcar na panela" required>', true)}
              </div>

              <div style="margin-top:10px">
                <label style="display:block;font-size:12px;font-weight:700;color:var(--label-ink);margin-bottom:6px">Regra de Disparo:</label>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px">
                  <label class="check-pill" style="padding:10px 12px">
                    <input type="radio" name="triggerRule" value="manual" checked>
                    <span><strong>(•) Manual pelo Confeiteiro</strong></span>
                  </label>
                  <label class="check-pill" style="padding:10px 12px">
                    <input type="radio" name="triggerRule" value="auto_zero">
                    <span><strong>( ) Automático se Saldo = 0</strong></span>
                  </label>
                </div>
              </div>

              <div class="form-actions">
                <button class="btn" type="submit">[ VINCULAR EQUIVALÊNCIA ]</button>
              </div>
            </form>
          </div>
        </div>`
      )}
    </div>`;
  }

  function renderProducts() {
    const activeTab = productsUiState.activeTab || 'new';
    const totalProductsCount = Array.isArray(state.products) ? state.products.length : 0;
    const totalUnitsCount = Array.isArray(state.units) ? state.units.length : 0;
    const totalEquivCount = Array.isArray(state.equivalences) ? state.equivalences.length : 0;

    const tabsNavHtml = `
      <nav class="products-tabs-bar" aria-label="Navegação de Gestão de Produtos e Insumos">
        <button type="button" class="products-tab-btn ${activeTab === 'new' ? 'is-active' : ''}" data-action="switch-products-tab" data-tab="new">
          <span class="tab-title">[1] NOVO PRODUTO</span>
          <span class="tab-sub">${activeTab === 'new' ? '(Ativa · 4 Passos)' : 'Cadastro Linear'}</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'catalog' ? 'is-active' : ''}" data-action="switch-products-tab" data-tab="catalog">
          <span class="tab-title">[2] CATÁLOGO GERAL</span>
          <span class="tab-sub">(${totalProductsCount} Itens · Upsert)</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'units' ? 'is-active' : ''}" data-action="switch-products-tab" data-tab="units">
          <span class="tab-title">[3] MATRIZ UNIDADES</span>
          <span class="tab-sub">(Dicionário · ${totalUnitsCount} Regras)</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'equivalences' ? 'is-active' : ''}" data-action="switch-products-tab" data-tab="equivalences">
          <span class="tab-title">[4] EQUIVALÊNCIAS (RECEITAS)</span>
          <span class="tab-sub">(Regras de Troca · ${totalEquivCount})</span>
        </button>
      </nav>`;

    let activeTabContentHtml = '';
    if (activeTab === 'catalog') activeTabContentHtml = renderProductsTab2Catalog();
    else if (activeTab === 'units') activeTabContentHtml = renderProductsTab3Units();
    else if (activeTab === 'equivalences') activeTabContentHtml = renderProductsTab4Equivalences();
    else activeTabContentHtml = renderProductsTab1New();

    return `${pageHeading('KITCHEN :: GESTÃO DE PRODUTOS & INSUMOS', 'Engenharia de Produtos, Catálogo Upsert, Matriz de Unidades e Equivalências', 'Arquitetura Mobile-First em 4 abas dedicadas (1 coluna centralizada com toques confortáveis para celular e tablet na bancada da cozinha).')}
      ${tabsNavHtml}
      ${activeTabContentHtml}`;
  }

  function buildAccountantMonthlyPackageObject(periodYm) {
    const dre = typeof computeComprehensiveDreMetrics === 'function' ? computeComprehensiveDreMetrics(false) : {};
    const stockCap = typeof computeStockImmobilizedCapital === 'function' ? computeStockImmobilizedCapital() : {};
    const shiftMatrix = typeof computeShiftSummaryMatrix === 'function' ? computeShiftSummaryMatrix() : {};
    const purchasesInPeriod = (state.purchases || []).filter((p) => !periodYm || String(p.receivedAt || isoToday()).startsWith(periodYm));
    const pvsInPeriod = (state.salesOrders || []).filter((pv) => !pv.canceled && (!periodYm || String(pv.dateIso || isoToday()).startsWith(periodYm)));
    const fiscalOutbound = pvsInPeriod.filter((pv) => pv.fiscalStatus === 'nfce_issued' || pv.fiscalStatus === 'nfe_issued');
    const operationalReceipts = pvsInPeriod.filter((pv) => pv.fiscalStatus === 'receipt_only');

    return {
      schemaVersion: 'kitchen-accountant-package-v1',
      generatedAt: new Date().toISOString(),
      competencePeriod: periodYm || isoToday().slice(0, 7),
      periodLocked: isPeriodLocked(periodYm || isoToday().slice(0, 7)),
      companyFiscalProfile: {
        organization: user?.organizationName || user?.name || 'Kitchen Comercial',
        taxRegime: state.settings?.taxRegime || 'simples_nacional',
        crt: state.settings?.crt || '1',
        uf: state.settings?.uf || 'SP',
        cityIbge: state.settings?.cityIbge || '3550308',
        effectiveSimplesRatePct: Number(state.settings?.taxRate || 6)
      },
      inboundPurchaseXmlManifest: {
        count: purchasesInPeriod.length,
        totalAcceptedAmount: Number(purchasesInPeriod.reduce((s, p) => s + Number(p.totalAmount || 0), 0).toFixed(2)),
        totalDivergenceRebateAmount: Number(purchasesInPeriod.reduce((s, p) => s + Number(p.rebateAmount || 0), 0).toFixed(2)),
        invoices: purchasesInPeriod.map((p) => ({
          invoiceNumber: p.invoiceNumber,
          supplierName: p.supplierName,
          receivedAt: p.receivedAt,
          acceptedTotal: p.totalAmount,
          rebateGlosa: p.rebateAmount || 0,
          cfopEntry: state.settings?.defaultCfopPurchase || '1101'
        }))
      },
      outboundFiscalDocumentsSefaz: {
        count: fiscalOutbound.length,
        totalFiscalBilledAmount: Number(fiscalOutbound.reduce((s, pv) => s + Number(pv.total || 0), 0).toFixed(2)),
        documents: fiscalOutbound.map((pv) => ({
          pvCode: pv.code,
          docType: pv.fiscalStatus === 'nfe_issued' ? 'NF-e (Modelo 55)' : 'NFC-e (Modelo 65)',
          accessKey44: pv.fiscalKey || '352612145585000190650010000004881928374610',
          customerName: pv.customerName,
          customerDoc: pv.customerDoc || 'Consumidor Final',
          total: pv.total,
          cfopExit: state.settings?.defaultCfopSale || '5101'
        }))
      },
      operationalReceiptsNonFiscalSummary: {
        count: operationalReceipts.length,
        totalOperationalAmount: Number(operationalReceipts.reduce((s, pv) => s + Number(pv.total || 0), 0).toFixed(2))
      },
      cashShiftSummaries: {
        activeShiftNumber: state.cashShift?.shiftNumber || 18,
        activeShiftTotals: shiftMatrix.totals || {},
        closedShiftsHistory: state.cashShift?.closedHistory || []
      },
      dasTaxProvisionSimplesNacional: {
        taxBaseFiscalRevenue: dre.grossWithNf || 0,
        ratePct: dre.dasRatePct || Number(state.settings?.taxRate || 6),
        provisionedDasAmount: dre.taxProvisionDas || 0
      },
      accrualDreAndInventoryValuation: {
        dreSnapshot: dre,
        immobilizedInventoryValue: stockCap.totalStockValue || 0,
        inventoryGroups: stockCap.groups || []
      },
      immutableAuditTrailCount: (state.auditLogs || []).length
    };
  }

  function renderSettings() {
    const s = state.settings || {};
    const activeTab = settingsUiState.activeTab || 'fiscal';
    const currentYm = isoToday().slice(0, 7);
    const selectedYm = settingsUiState.selectedPeriod || currentYm;
    const hw = state.hardwareIntegrations || {};
    const qList = Array.isArray(state.offlineSyncQueue) ? state.offlineSyncQueue : [];
    const closedList = Array.isArray(state.closedPeriods) ? state.closedPeriods : [];

    const tabsHtml = `<div class="products-tabs-bar" role="tablist" aria-label="Fiscal, Periféricos Offline e Fechamento Contábil">
      <button type="button" class="products-tab-btn ${activeTab === 'fiscal' ? 'is-active' : ''}" data-action="switch-settings-tab" data-tab="fiscal">
        <strong>1. Parâmetros Fiscais &amp; Adquirentes</strong>
        <small>Simples Nacional, CFOP, NCM e Taxas D+</small>
      </button>
      <button type="button" class="products-tab-btn ${activeTab === 'hardware_offline' ? 'is-active' : ''}" data-action="switch-settings-tab" data-tab="hardware_offline">
        <strong>2. Periféricos, APIs &amp; Contingência Offline</strong>
        <small>${isOfflineActive() ? `🟠 Offline (${qList.length} na fila)` : `🟢 Online · Fila: ${qList.length}`}</small>
      </button>
      <button type="button" class="products-tab-btn ${activeTab === 'accounting_close' ? 'is-active' : ''}" data-action="switch-settings-tab" data-tab="accounting_close">
        <strong>3. Fechamento Mensal &amp; Pacote Contador</strong>
        <small>${closedList.filter((c) => c.locked).length} competência(s) travada(s)</small>
      </button>
    </div>`;

    if (activeTab === 'hardware_offline') {
      const queueRows = qList.map((q) => `<tr>
        <td><code>${escapeHtml(q.code)}</code><br><span class="row-meta">${escapeHtml(q.queuedAt)}</span></td>
        <td><span class="tag orange">${escapeHtml(q.kind)}</span></td>
        <td>${escapeHtml(q.summary)}</td>
        <td><span class="tag orange">⏳ Aguardando Rede / SEFAZ</span></td>
      </tr>`);

      return `${pageHeading('INFRAESTRUTURA DE PRODUÇÃO · CONECTIVIDADE E PERIFÉRICOS', 'Contingência Offline PWA, Hardware de Bancada e Hub Delivery', 'Garanta operação contínua do PDV e Modo Bancada sem internet e gerencie a ponte com SEFAZ, balanças, leitores, impressoras térmicas e apps de delivery.')}
        ${tabsHtml}
        <div class="stack" style="gap:18px">
          ${panel(
            'Resiliência Offline PWA (Fila Local p/ PDV e Kitchen Express)',
            'Se a internet cair no meio do rush, o operador continua vendendo no PDV e apontando panelas/perdas no Modo Bancada sem travar. Assim que a rede volta, a fila sincroniza vendas, estoque e NFC-e em contingência.',
            `<div class="shift-banner">
              <div>
                <strong>Estado Atual da Rede PWA:</strong>
                <span class="tag ${isOfflineActive() ? 'orange' : 'green'}" style="margin-left:6px">${isOfflineActive() ? '🟠 MODO CONTINGÊNCIA OFFLINE ATIVO' : '🟢 CONECTADO (ONLINE)'}</span>
                <div class="row-meta" style="margin-top:4px">Itens na fila local aguardando sincronização: <strong>${qList.length} operação(ões)</strong></div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn small ${isOfflineActive() ? 'secondary' : 'danger'}" data-action="offline-toggle-simulation">
                  ${isOfflineActive() ? '[ 🌐 Desativar Simulação Offline ]' : '[ 🔌 Simular Queda de Internet (Modo Offline) ]'}
                </button>
                <button type="button" class="btn small" data-action="offline-sync-now" ${qList.length === 0 && !isOfflineActive() ? 'disabled' : ''}>
                  [ 🔄 Reconectar &amp; Sincronizar Fila (${qList.length}) ]
                </button>
              </div>
            </div>
            ${table(['Documento / Horário', 'Origem', 'Resumo da Operação Enfileirada Localmente', 'Status'], queueRows, '🟢 Fila offline limpa — todas as vendas do PDV e apontamentos de bancada estão sincronizados!')}`
          )}

          <div class="grid section-grid">
            ${panel(
              'Ponte Fiscal SEFAZ & Periféricos de Bancada / Caixa',
              'Configuração efetiva do provedor NFC-e/NF-e, balança serial, leitor de código de barras e fila de impressão térmica 80mm / RDC 216.',
              `<form id="hardware-bridge-form"><div class="form-grid">
                ${field('Provedor WebService SEFAZ (NFC-e / NF-e):', 'hw-sefaz', `<input id="hw-sefaz" name="sefazProvider" value="${escapeHtml(hw.sefazProvider || 'Focus NFe / Tecnospeed SEFAZ-SP')}">`)}
                ${field('ID Token CSC NFC-e / Certificado A1:', 'hw-cert', `<input id="hw-cert" name="certificateStatus" value="${escapeHtml(hw.certificateStatus || 'Certificado A1 Válido')}">`)}
                ${field('Balança de Bancada (WebSerial RS-232 / USB):', 'hw-scale', `<input id="hw-scale" name="scaleModel" value="${escapeHtml(hw.scaleModel || 'Toledo Prix 3 Fit (9600 bps)')}">`)}
                ${field('Leitor de Código de Barras (PDV & Doca):', 'hw-scanner', `<input id="hw-scanner" name="barcodeScannerMode" value="${escapeHtml(hw.barcodeScannerMode || 'HID USB / Bluetooth 9 dígitos + EAN-13')}">`)}
                ${field('Impressora Térmica 80mm (Recibos & KDS):', 'hw-p80', `<input id="hw-p80" name="printer80mm" value="${escapeHtml(hw.printer80mm || 'Elgin i9 ESC/POS 80mm')}">`)}
                ${field('Impressora Etiquetas Lote (ANVISA RDC 216):', 'hw-plbl', `<input id="hw-plbl" name="printerLabels" value="${escapeHtml(hw.printerLabels || 'Zebra ZD220 60x40mm')}">`)}
              </div>
              <div class="row-meta" style="margin:10px 0">Último diagnóstico SEFAZ: <strong>${escapeHtml(hw.lastSefazPing || 'Online')}</strong> · Última leitura balança: <strong>${escapeHtml(hw.lastScaleReading || '0,495 kg')}</strong> · Fila térmica atual: <strong>${(state.printedLabels || []).length} etiqueta(s)</strong>.</div>
              <div class="form-actions" style="flex-wrap:wrap;gap:8px">
                <button type="submit" class="btn">[ 💾 Salvar Ponte de Hardware ]</button>
                <button type="button" class="btn small secondary" data-action="hw-test-sefaz">[ ⚡ Testar SEFAZ NFC-e ]</button>
                <button type="button" class="btn small secondary" data-action="hw-test-scale">[ ⚖️ Ler Peso da Balança ]</button>
                <button type="button" class="btn small secondary" data-action="hw-test-printer">[ 🖨️ Testar Térmica 80mm ]</button>
              </div></form>`
            )}

            ${panel(
              'Integração Automática de Delivery (iFood & WhatsApp → KDS)',
              'Pedidos confirmados nos canais externos entram direto no Orquestrador PV, baixam o lote FEFO e tocam na tela de Expedição KDS sem redigitação no caixa.',
              `<div class="stack" style="gap:12px">
                <div class="tower-item-card">
                  <div>
                    <span class="tag green">🟢 Webhook Ativo</span> <strong>iFood Partner API (Loja Conectada)</strong>
                    <div class="row-meta">Importa itens, aplica taxa do canal e abre comanda direto na Expedição KDS.</div>
                  </div>
                  <button type="button" class="btn small" data-action="hw-simulate-delivery-order" data-channel="iFood App">[ 🛵 Simular Pedido iFood no KDS ]</button>
                </div>
                <div class="tower-item-card">
                  <div>
                    <span class="tag green">🟢 Bot Ativo</span> <strong>WhatsApp Catálogo Digital Automatizado</strong>
                    <div class="row-meta">Recebe pedido c/ Pix confirmado e envia p/ fila de separação com Sacola Kraft M (07).</div>
                  </div>
                  <button type="button" class="btn small secondary" data-action="hw-simulate-delivery-order" data-channel="WhatsApp Auto">[ 💬 Simular Pedido WhatsApp no KDS ]</button>
                </div>
              </div>`
            )}
          </div>
        </div>`;
    }

    if (activeTab === 'accounting_close') {
      const pkg = buildAccountantMonthlyPackageObject(selectedYm);
      const currentLocked = isPeriodLocked(selectedYm);
      const periodsToDisplay = Array.from(new Set([currentYm, '2026-11', ...closedList.map((c) => c.period)])).sort().reverse();

      const periodCardsHtml = periodsToDisplay.map((ym) => {
        const rec = closedList.find((c) => c.period === ym);
        const locked = Boolean(rec?.locked);
        return `<div class="period-lock-card ${locked ? 'is-locked' : ''}">
          <div>
            <span class="tag ${locked ? 'green' : 'orange'}">${locked ? '🔒 COMPETÊNCIA FECHADA & TRAVADA' : '🟢 COMPETÊNCIA ABERTA'}</span>
            <strong style="font-size:16px;margin-left:8px">${escapeHtml(ym)}</strong>
            <div class="row-meta" style="margin-top:4px">
              ${locked
                ? `Encerrada em ${escapeHtml(rec.closedAt)} por ${escapeHtml(rec.closedBy)} · Faturamento c/ NF: ${money(rec.grossWithNf)} · DAS Provisionado: ${money(rec.dasProvision)} · Lucro Líquido: ${money(rec.netEconomicProfit)}`
                : 'Recebendo movimentações normais de vendas, compras, perdas e títulos financeiros.'}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn small secondary" data-action="accounting-download-package" data-period="${escapeHtml(ym)}">[ 📦 Baixar Pacote do Contador (${escapeHtml(ym)}) ]</button>
            ${locked
              ? `<button type="button" class="btn small danger" data-action="accounting-unlock-period" data-period="${escapeHtml(ym)}">[ 🔓 Reabrir c/ PIN Gestor ]</button>`
              : `<button type="button" class="btn small" data-action="accounting-lock-period" data-period="${escapeHtml(ym)}">[ 🔒 Fechar Mês e Travar Retroativos ]</button>`}
          </div>
        </div>`;
      }).join('');

      return `${pageHeading('GOVERNANÇA CONTÁBIL · FECHAMENTO DE PERÍODO', 'Trava Mensal de Competência e Pacote do Contador', 'Uma vez encerrado o mês no DRE e apurada a guia DAS, o sistema bloqueia lançamentos ou estornos retroativos naquela competência e gera o pacote completo para a contabilidade.')}
        ${tabsHtml}
        <div class="stack" style="gap:18px">
          ${panel(
            'Controle de Competências e Trava de Retroatividade',
            'Feche o mês após conciliar extratos bancários e inventário. Qualquer tentativa de lançar despesa, compra, perda ou estorno em mês fechado será bloqueada.',
            `<div class="stack" style="gap:10px">${periodCardsHtml}</div>`
          )}

          ${panel(
            `Prévia Auditável do Pacote do Contador — Competência ${selectedYm}`,
            'Reúne manifesto de XMLs de entrada (Compras), chaves de NFC-e/NF-e emitidas, resumos de fechamento de turno, provisão do Simples Nacional (DAS) e DRE por competência.',
            `<div class="form-grid" style="margin-bottom:14px">
              ${field('Competência Selecionada p/ Exportação:', 'acc-period-select', `<select id="acc-period-select">${periodsToDisplay.map((ym) => `<option value="${escapeHtml(ym)}"${ym === selectedYm ? ' selected' : ''}>Competência ${escapeHtml(ym)} (${isPeriodLocked(ym) ? 'Fechada 🔒' : 'Em aberto'})</option>`).join('')}</select>`)}
              <div class="field" style="display:flex;align-items:flex-end;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn" data-action="accounting-download-package" data-period="${escapeHtml(selectedYm)}">[ 📦 Baixar Pacote Completo do Contador (.JSON) ]</button>
                <button type="button" class="btn secondary" data-action="accounting-download-csv" data-period="${escapeHtml(selectedYm)}">[ 📊 Baixar Resumo Fiscal &amp; DRE (.CSV) ]</button>
              </div>
            </div>
            <div class="grid metrics">
              ${metric('NF-e de Entrada (Compras)', `${pkg.inboundPurchaseXmlManifest.count} nota(s)`, `Aceito: ${money(pkg.inboundPurchaseXmlManifest.totalAcceptedAmount)} · Glosas: ${money(pkg.inboundPurchaseXmlManifest.totalDivergenceRebateAmount)}`)}
              ${metric('Saídas Fiscais (NFC-e / NF-e)', `${pkg.outboundFiscalDocumentsSefaz.count} doc(s) SEFAZ`, `Faturado c/ NF: ${money(pkg.dasTaxProvisionSimplesNacional.taxBaseFiscalRevenue)}`)}
              ${metric('Provisão Guia DAS (Simples)', money(pkg.dasTaxProvisionSimplesNacional.provisionedDasAmount), `Alíquota efetiva ${number(pkg.dasTaxProvisionSimplesNacional.ratePct, 2)}% estrita s/ NF`)}
              ${metric('Status da Competência', currentLocked ? '🔒 Travada' : '🟢 Aberta', `Estoque Imobilizado: ${money(pkg.accrualDreAndInventoryValuation.immobilizedInventoryValue)}`)}
            </div>`
          )}
        </div>`;
    }

    const taxProfiles = Array.isArray(state.taxProfiles) ? state.taxProfiles : [];
    const appliesLabels = {
      'raw_material,supply': 'Matéria-prima (01) e Insumos (02)',
      'raw_material': 'Matéria-prima (01)',
      'supply': 'Insumos (02)',
      'asset': 'Ativos (03)',
      'service': 'Serviços (04)',
      'finished': 'Produto acabado (05)'
    };
    const profileRows = taxProfiles.map((tp) => `<tr>
      <td><strong>${escapeHtml(tp.name)}</strong><br><span class="row-meta">Aplicação: ${escapeHtml(appliesLabels[tp.appliesTo] || tp.appliesTo)}</span></td>
      <td><code>${escapeHtml(tp.ncm || '—')}</code>${tp.cest ? `<br><span class="row-meta">CEST ${escapeHtml(tp.cest)}</span>` : ''}</td>
      <td>Entrada: <strong>${escapeHtml(tp.cfopEntry || '—')}</strong><br>Saída: <strong>${escapeHtml(tp.cfopExit || '—')}</strong></td>
      <td>Origem ${escapeHtml(tp.origin || '0')} · CSOSN/CST <strong>${escapeHtml(tp.csosnCst || '102')}</strong><br><span class="row-meta">PIS/COFINS CST ${escapeHtml(tp.pisCofinsCst || '49')}</span></td>
      <td>ICMS ${number(tp.icmsRate)}% · ISS ${number(tp.issRate)}%<br><span class="row-meta">PIS ${number(tp.pisRate)}% · COFINS ${number(tp.cofinsRate)}% · IBPT ${number(tp.ibptRate)}%</span></td>
    </tr>`);

    return `${pageHeading('Cadastros · Governança Tributária, Periféricos e Fechamento', 'Fiscal, Periféricos Offline e Pacote Contábil', 'Parâmetros fiscais (Regime, CRT, NCM, CFOP, CSOSN/CST), ponte de hardware/contingência offline e trava mensal do contador.')}
      ${tabsHtml}
      <div class="grid section-grid">
        ${panel('Regime tributário da empresa e adquirentes de recebimento', 'Parâmetros aplicados nas entradas de compras (NF-e), saídas de produtos (NFC-e/NF-e), serviços (NFS-e) e simulações de fluxo de caixa.', `<form id="settings-form"><div class="form-grid">
          ${field('Regime tributário', 'settings-tax-regime', `<select id="settings-tax-regime" name="taxRegime">${selectOptions([
            ['simples_nacional', 'Simples Nacional (LC 123/2006)'],
            ['mei', 'MEI — Microempreendedor Individual'],
            ['simples_excesso', 'Simples Nacional — Sublimite excedido'],
            ['lucro_presumido', 'Lucro Presumido'],
            ['lucro_real', 'Lucro Real']
          ], s.taxRegime || 'simples_nacional')}</select>`)}
          ${field('CRT (Código de Regime Tributário SEFAZ)', 'settings-crt', `<select id="settings-crt" name="crt">${selectOptions([
            ['1', '1 · Simples Nacional'],
            ['2', '2 · Simples Nacional (Excesso de sublimite)'],
            ['3', '3 · Regime Normal (Lucro Presumido / Real)'],
            ['4', '4 · MEI (Simples Nacional)']
          ], String(s.crt || '1'))}</select>`)}
          ${field('UF de origem fiscal', 'settings-uf', `<input id="settings-uf" name="uf" maxlength="2" value="${escapeHtml(s.uf || 'SP')}" required>`)}
          ${field('Código IBGE do município', 'settings-ibge', `<input id="settings-ibge" name="cityIbge" maxlength="10" value="${escapeHtml(s.cityIbge || '3550308')}">`)}
          ${field('Inscrição Estadual (IE)', 'settings-ie', `<input id="settings-ie" name="stateRegistration" maxlength="20" value="${escapeHtml(s.stateRegistration || 'ISENTO')}">`)}
          ${field('Inscrição Municipal (IM - ISS)', 'settings-im', `<input id="settings-im" name="municipalRegistration" maxlength="20" value="${escapeHtml(s.municipalRegistration || '')}" placeholder="Ex.: 123456-7">`)}
          ${field('Ambiente de emissão (NF-e / NFC-e / NFS-e)', 'settings-env', `<select id="settings-env" name="fiscalEnvironment">${selectOptions([
            ['homologacao', 'Homologação (Testes / Validação)'],
            ['producao', 'Produção (Validade jurídica)']
          ], s.fiscalEnvironment || 'homologacao')}</select>`)}
          ${field('Alíquota efetiva global / Simples (%)', 'tax-rate', `<input id="tax-rate" name="taxRate" type="number" min="0" max="40" step="0.01" value="${Number(s.taxRate ?? 6)}" required>`)}
          ${field('CFOP padrão de entrada (Compras)', 'settings-cfop-in', `<input id="settings-cfop-in" name="defaultCfopPurchase" maxlength="6" value="${escapeHtml(s.defaultCfopPurchase || '1101')}" required>`)}
          ${field('CFOP padrão de saída (Produção própria)', 'settings-cfop-out', `<input id="settings-cfop-out" name="defaultCfopSale" maxlength="6" value="${escapeHtml(s.defaultCfopSale || '5101')}" required>`)}
          ${field('Item da Lista de Serviços (LC 116/03)', 'settings-lc116', `<input id="settings-lc116" name="defaultServiceCode" maxlength="10" value="${escapeHtml(s.defaultServiceCode || '17.11')}" placeholder="17.11 — Buffet e fornecimento">`)}
          ${field('Alíquota padrão ISS Serviços (%)', 'settings-iss', `<input id="settings-iss" name="issRate" type="number" min="0" max="15" step="0.01" value="${Number(s.issRate ?? 5)}">`)}
          ${field('Adquirente / Gateway padrão', 'settings-acquirer', `<input id="settings-acquirer" name="acquirerName" maxlength="60" value="${escapeHtml(s.acquirerName || 'Stone / Cielo / PagBank')}">`)}
          ${field('Taxa PIX (%) e Prazo (D+)', 'settings-pix-rate', `<input id="settings-pix-rate" name="pixFeeRate" type="number" min="0" max="10" step="0.01" value="${Number(s.pixFeeRate ?? 0)}">`)}
          ${field('Taxa Cartão Débito (%)', 'settings-debit-rate', `<input id="settings-debit-rate" name="debitCardRate" type="number" min="0" max="15" step="0.01" value="${Number(s.debitCardRate ?? 1.39)}">`)}
          ${field('Liquidação Débito (D+ dias)', 'settings-debit-days', `<input id="settings-debit-days" name="debitSettlementDays" type="number" min="0" max="60" value="${Number(s.debitSettlementDays ?? 1)}">`)}
          ${field('Taxa média Cartão Crédito (%)', 'card-rate', `<input id="card-rate" name="cardRate" type="number" min="0" max="20" step="0.01" value="${Number(s.cardRate ?? 2.5)}" required>`)}
          ${field('Liquidação Crédito (D+ dias)', 'settlement-days', `<input id="settlement-days" name="cardSettlementDays" type="number" min="0" max="90" value="${Number(s.cardSettlementDays ?? 1)}" required>`)}
          ${field('Custo Boleto (R$) / Liquidação (D+)', 'settings-boleto-fee', `<input id="settings-boleto-fee" name="boletoFee" type="number" min="0" max="30" step="0.01" value="${Number(s.boletoFee ?? 2.9)}">`)}
          ${field('Capacidade operacional (encomendas/dia)', 'daily-capacity', `<input id="daily-capacity" name="dailyCapacity" type="number" min="1" max="1000" value="${Number(s.dailyCapacity ?? 30)}" required>`)}
        </div><div class="form-actions"><button class="btn" type="submit">Salvar parâmetros fiscais e de recebimento</button></div></form>`)}

        ${panel('Novo perfil fiscal para produtos e serviços', 'Crie regras tributárias por classificação (Matéria-prima, Insumos, Ativos, Serviços, Produto acabado) para vincular ao catálogo de 9 dígitos.', `<form id="tax-profile-form"><div class="form-grid">
          ${field('Nome do perfil fiscal', 'tp-name', '<input id="tp-name" name="name" required maxlength="90" placeholder="Ex.: Confeitaria Produção Própria — Dentro do Estado">', true)}
          ${field('Classificação aplicável', 'tp-applies', `<select id="tp-applies" name="appliesTo">${selectOptions([
            ['raw_material,supply', 'Matéria-prima (01) e Insumos (02)'],
            ['finished', 'Produto acabado (05)'],
            ['asset', 'Ativos (03)'],
            ['service', 'Serviços (04)']
          ], 'finished')}</select>`)}
          ${field('NCM (8 dígitos) ou Item LC 116', 'tp-ncm', '<input id="tp-ncm" name="ncm" required maxlength="15" placeholder="Ex.: 1905.90.90 ou LC116-17.11">')}
          ${field('Código CEST (quando aplicável ST)', 'tp-cest', '<input id="tp-cest" name="cest" maxlength="12" placeholder="Ex.: 17.062.00">')}
          ${field('Origem da mercadoria (0 a 8)', 'tp-origin', `<select id="tp-origin" name="origin">${selectOptions([
            ['0', '0 · Nacional'],
            ['1', '1 · Estrangeira (Importação direta)'],
            ['2', '2 · Estrangeira (Adquirida no mercado interno)'],
            ['3', '3 · Nacional (Conteúdo importação > 40%)']
          ], '0')}</select>`)}
          ${field('CFOP de Entrada (Compras / Devolução)', 'tp-cfop-in', '<input id="tp-cfop-in" name="cfopEntry" required maxlength="6" value="1101">')}
          ${field('CFOP de Saída (Venda / Prestação)', 'tp-cfop-out', '<input id="tp-cfop-out" name="cfopExit" required maxlength="6" value="5101">')}
          ${field('CSOSN / CST ICMS ou ISS', 'tp-csosn', `<select id="tp-csosn" name="csosnCst">${selectOptions([
            ['102', '102 · Tributada pelo Simples sem permissão de crédito'],
            ['101', '101 · Tributada pelo Simples com permissão de crédito'],
            ['500', '500 · ICMS cobrado anteriormente por ST'],
            ['400', '400 · Não tributada pelo Simples Nacional'],
            ['00', '00 · Tributada integralmente (Regime Normal)'],
            ['60', '60 · ICMS cobrado anteriormente por ST (Regime Normal)'],
            ['ISS', 'ISS · Tributação Municipal de Serviços (NFS-e)']
          ], '102')}</select>`)}
          ${field('CST PIS / COFINS', 'tp-pis-cst', `<select id="tp-pis-cst" name="pisCofinsCst">${selectOptions([
            ['01', '01 · Operação Tributável (Alíquota Básica)'],
            ['04', '04 · Tributável Monofásica (Alíquota Zero)'],
            ['06', '06 · Operação Tributável (Alíquota Zero)'],
            ['49', '49 · Outras Operações de Saída / Simples'],
            ['98', '98 · Outras Operações de Entrada']
          ], '49')}</select>`)}
          ${field('Alíquota ICMS (%)', 'tp-icms', '<input id="tp-icms" name="icmsRate" type="number" min="0" max="40" step="0.01" value="4.00">')}
          ${field('Alíquota ISS (%)', 'tp-iss', '<input id="tp-iss" name="issRate" type="number" min="0" max="15" step="0.01" value="0.00">')}
          ${field('Alíquota PIS (%)', 'tp-pis', '<input id="tp-pis" name="pisRate" type="number" min="0" max="10" step="0.01" value="0.65">')}
          ${field('Alíquota COFINS (%)', 'tp-cofins', '<input id="tp-cofins" name="cofinsRate" type="number" min="0" max="15" step="0.01" value="3.00">')}
          ${field('Alíquota IPI (%)', 'tp-ipi', '<input id="tp-ipi" name="ipiRate" type="number" min="0" max="30" step="0.01" value="0.00">')}
          ${field('Carga aproximada IBPT (%)', 'tp-ibpt', '<input id="tp-ibpt" name="ibptRate" type="number" min="0" max="50" step="0.01" value="15.00">')}
        </div><div class="form-actions"><button class="btn secondary" type="submit">Cadastrar perfil fiscal</button></div></form>`)}

        ${panel('Perfis fiscais homologados na conta', 'Vinculados aos produtos e serviços cadastrados e usados na importação de notas fiscais.', table(['Perfil fiscal / Aplicação', 'NCM / CEST', 'CFOP (Ent./Saída)', 'Origem / CSOSN-CST', 'Alíquotas (%)'], profileRows, 'Nenhum perfil fiscal cadastrado.'))}
      </div>`;
  }

  function buildOcrDraftFromDocument({ fileName, fileType, fileSize, invoiceNumber, supplierName, receivedAt, receivedBy, operationNote, paymentMethod, dueDate }) {
    const catalog = state.products.filter((p) => p.movesStock !== false && ['raw_material', 'supply', 'asset', 'resale_finished', 'ingredient'].includes(p.kind));
    const fallbackCatalog = state.products;
    const pool = catalog.length ? catalog : fallbackCatalog;
    const seed = [...String(fileName || invoiceNumber || 'NF')].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const extractedItems = pool.slice(0, 3).map((prod, idx) => {
      const code6 = ensureProductCode(prod, idx + 1);
      const packagings = ensureProductPackagings(prod);
      const pkg = packagings[0] || { id: 'pkg-default', label: prod.purchaseUnit || 'UN', factor: Number(prod.conversion) || 1, supplierEan: '', lastTotalValue: Number(prod.purchasePrice) || 24.5 };
      const purchaseQty = idx === 0 ? ((seed % 3) + 2) : idx === 1 ? ((seed % 2) + 1) : ((seed % 4) + 2);
      const unitCommercialValue = Number(pkg.lastTotalValue) > 0 ? Number(pkg.lastTotalValue) : (Number(prod.purchasePrice) > 0 ? Number(prod.purchasePrice) : (idx + 1) * 24.5);
      const conversion = Number(pkg.factor) > 0 ? Number(pkg.factor) : (Number(prod.conversion) > 0 ? Number(prod.conversion) : 1);
      const stockDelta = purchaseQty * conversion;
      const totalItemValue = Number((purchaseQty * unitCommercialValue).toFixed(2));
      const baseUnitCost = stockDelta > 0 ? Number((totalItemValue / stockDelta).toFixed(6)) : 0;
      return {
        productId: prod.id,
        code: code6,
        name: prod.name,
        kind: prod.kind,
        packagingId: pkg.id,
        purchaseUnit: pkg.label || prod.purchaseUnit || 'UN',
        supplierEan: pkg.supplierEan || '',
        stockUnit: prod.unit || 'g',
        conversion,
        purchaseQty,
        stockDelta,
        unitPrice: unitCommercialValue,
        subtotal: totalItemValue,
        baseUnitCost,
        cfop: prod.cfop || state.settings?.defaultCfopPurchase || '1101',
        ncm: prod.ncm || '1806.20.00'
      };
    });
    const totalAmount = extractedItems.reduce((sum, item) => sum + item.subtotal, 0);
    const accessKey = `3526111122233300018155001000${String(Number(String(invoiceNumber || '1042').replace(/\D/g, '')) || 1042).padStart(6, '0')}1098273645`;
    return {
      id: makeId(),
      fileName: fileName || 'DANFE_NFe_Compra.pdf',
      fileType: fileType || 'application/pdf',
      fileSize: Number(fileSize) || 184320,
      invoiceNumber: invoiceNumber || `NF-${String((seed % 8900) + 1000)}`,
      accessKey,
      supplierName: supplierName || (state.people.find((p) => p.role === 'Fornecedor')?.name || 'Distribuidora Cacau & Cia'),
      receivedAt: receivedAt || isoToday(),
      receivedBy: receivedBy || (user?.name || user?.email || 'Titular da conta'),
      operationNote: operationNote || 'Compra de reposição de estoque via importação OCR de NF-e',
      paymentMethod: paymentMethod || 'boleto_14',
      dueDate: dueDate || addDays(receivedAt || isoToday(), 14),
      items: extractedItems,
      totalAmount
    };
  }

  function computeMrpRequirements(options = {}) {
    const strategy = options.strategy || mrpUiSettings.strategy || 'preferred';
    const safetyPercent = Number(options.safetyPercent ?? mrpUiSettings.safetyPercent ?? 0);
    const pendingOrders = (Array.isArray(state.orders) ? state.orders : []).filter((o) => o.status === 'kitchen');
    const demandByProduct = new Map();
    const orderBreakdownByProduct = new Map();

    function addIngredientDemand(ingId, neededBaseQty, sourceLabel) {
      if (!ingId || neededBaseQty <= 0) return;
      demandByProduct.set(ingId, (demandByProduct.get(ingId) || 0) + neededBaseQty);
      const list = orderBreakdownByProduct.get(ingId) || [];
      list.push(sourceLabel);
      orderBreakdownByProduct.set(ingId, list);
    }

    function explodeProductDemand(productId, neededFinishedQty, orderLabel, depth = 0) {
      if (depth > 3) return;
      const recipe = (Array.isArray(state.recipes) ? state.recipes : []).find((r) => r.productId === productId);
      if (!recipe || !Array.isArray(recipe.items) || !recipe.items.length) return;
      const yieldQty = Math.max(0.001, Number(recipe.yieldQty) || 1);
      const batchesFactor = neededFinishedQty / yieldQty;
      recipe.items.forEach((item) => {
        const ing = currentProduct(item.productId);
        if (!ing) return;
        const rawReq = Number(item.qty) * batchesFactor;
        const reqBase = (ing.unit === 'ml' || ing.unit === 'g') ? Math.round(rawReq) : Number(rawReq.toFixed(3));
        const subRecipe = (Array.isArray(state.recipes) ? state.recipes : []).find((r) => r.productId === ing.id);
        if (ing.kind === 'semi_finished' && subRecipe && Number(ing.stock) < reqBase) {
          const deficitSemi = reqBase - Math.max(0, Number(ing.stock) || 0);
          explodeProductDemand(ing.id, deficitSemi, `${orderLabel} (via semi-acabado ${ing.name})`, depth + 1);
        } else {
          addIngredientDemand(ing.id, reqBase, `${orderLabel}: ${formatComfortStock(reqBase, ing.unit)}`);
        }
      });
    }

    pendingOrders.forEach((order) => {
      const prod = currentProduct(order.productId);
      const orderQty = Number(order.qty) || 0;
      if (!prod || orderQty <= 0) return;
      const readyStock = Math.max(0, Number(prod.stock) || 0);
      const label = `${order.customer} (${orderQty}× ${prod.name})`;
      explodeProductDemand(prod.id, orderQty, label, 0);
    });

    const mrpLines = [];
    for (const [productId, grossDemand] of demandByProduct.entries()) {
      const product = currentProduct(productId);
      if (!product || product.movesStock === false) continue;
      const baseUnit = (product.unit || 'g').toLowerCase();
      const physicalStock = Math.max(0, Number(product.stock) || 0);
      const reservedStock = Number(product.reservedStock) || 0;
      const availableStock = Math.max(0, physicalStock - reservedStock);
      const safetyStock = Math.round(grossDemand * (safetyPercent / 100));
      const netRequirement = Math.max(0, grossDemand - availableStock + safetyStock);
      const packagings = ensureProductPackagings(product).slice();
      const baseUnitCost = computeBaseUnitCost(product);

      let selectedPlan = {
        summaryLabel: 'Estoque suficiente (Nenhuma compra necessária)',
        checklistLabel: '',
        totalPurchasedBase: 0,
        estimatedCost: 0,
        leftoverAfterProduction: availableStock - grossDemand,
        primaryPkgId: packagings[0]?.id || '',
        primaryPkgQty: 0,
        primaryPkgFactor: Number(packagings[0]?.factor) || 1,
        primaryPkgLabel: packagings[0]?.label || product.purchaseUnit || 'UN'
      };

      if (netRequirement > 0 && packagings.length) {
        const preferredPkg = packagings.find((p) => p.id === product.preferredPackagingId) ||
          packagings.slice().sort((a, b) => Number(a.factor) - Number(b.factor))[0] ||
          packagings[0];

        if (strategy === 'bulk_optimize' && packagings.length > 1) {
          const sortedDesc = packagings.slice().sort((a, b) => Number(b.factor) - Number(a.factor));
          const largest = sortedDesc[0];
          const smallest = sortedDesc[sortedDesc.length - 1];
          const largeFactor = Math.max(1, Number(largest.factor) || 1);
          const smallFactor = Math.max(1, Number(smallest.factor) || 1);

          if (netRequirement >= largeFactor && largeFactor > smallFactor) {
            const largeCount = Math.floor(netRequirement / largeFactor);
            const remainder = netRequirement - (largeCount * largeFactor);
            const smallCount = remainder > 0 ? Math.ceil(remainder / smallFactor) : 0;
            const totalBase = (largeCount * largeFactor) + (smallCount * smallFactor);
            const largeUnitPrice = Number(largest.lastTotalValue) > 0 ? Number(largest.lastTotalValue) : (largeFactor * baseUnitCost);
            const smallUnitPrice = Number(smallest.lastTotalValue) > 0 ? Number(smallest.lastTotalValue) : (smallFactor * baseUnitCost);
            const estCost = (largeCount * largeUnitPrice) + (smallCount * smallUnitPrice);
            const parts = [];
            if (largeCount > 0) parts.push(`${largeCount}× ${largest.label}`);
            if (smallCount > 0) parts.push(`${smallCount}× ${smallest.label}`);
            const comboText = parts.join(' + ');
            selectedPlan = {
              summaryLabel: comboText,
              checklistLabel: `${comboText} de ${product.name}`,
              totalPurchasedBase: totalBase,
              estimatedCost: estCost,
              leftoverAfterProduction: (availableStock + totalBase) - grossDemand,
              primaryPkgId: largest.id,
              primaryPkgQty: largeCount + (smallCount > 0 ? Number(((smallCount * smallFactor) / largeFactor).toFixed(3)) : 0),
              primaryPkgFactor: largeFactor,
              primaryPkgLabel: comboText
            };
          } else {
            const f = Math.max(1, Number(smallest.factor) || 1);
            const qtyToBuy = Math.ceil(netRequirement / f);
            const totalBase = qtyToBuy * f;
            const pkgPrice = Number(smallest.lastTotalValue) > 0 ? Number(smallest.lastTotalValue) : (f * baseUnitCost);
            selectedPlan = {
              summaryLabel: `${qtyToBuy}× ${smallest.label}`,
              checklistLabel: `${qtyToBuy}× ${smallest.label} — ${product.name}`,
              totalPurchasedBase: totalBase,
              estimatedCost: qtyToBuy * pkgPrice,
              leftoverAfterProduction: (availableStock + totalBase) - grossDemand,
              primaryPkgId: smallest.id,
              primaryPkgQty: qtyToBuy,
              primaryPkgFactor: f,
              primaryPkgLabel: smallest.label
            };
          }
        } else {
          const f = Math.max(1, Number(preferredPkg.factor) || 1);
          const qtyToBuy = Math.ceil(netRequirement / f);
          const totalBase = qtyToBuy * f;
          const pkgPrice = Number(preferredPkg.lastTotalValue) > 0 ? Number(preferredPkg.lastTotalValue) : (f * baseUnitCost);
          selectedPlan = {
            summaryLabel: `${qtyToBuy}× ${preferredPkg.label}`,
            checklistLabel: `${qtyToBuy}× ${preferredPkg.label} — ${product.name}`,
            totalPurchasedBase: totalBase,
            estimatedCost: qtyToBuy * pkgPrice,
            leftoverAfterProduction: (availableStock + totalBase) - grossDemand,
            primaryPkgId: preferredPkg.id,
            primaryPkgQty: qtyToBuy,
            primaryPkgFactor: f,
            primaryPkgLabel: preferredPkg.label
          };
        }
      }

      mrpLines.push({
        product,
        baseUnit,
        grossDemand,
        physicalStock,
        reservedStock,
        availableStock,
        safetyStock,
        netRequirement,
        packagings,
        plan: selectedPlan,
        sources: orderBreakdownByProduct.get(productId) || []
      });
    }

    mrpLines.sort((a, b) => b.netRequirement - a.netRequirement);
    return {
      pendingOrders,
      lines: mrpLines,
      deficitLines: mrpLines.filter((l) => l.netRequirement > 0),
      totalEstimatedPurchaseCost: mrpLines.reduce((sum, l) => sum + (l.plan.estimatedCost || 0), 0)
    };
  }

  function computeInverseProductionCapacity(recipeId = '') {
    const recipesList = Array.isArray(state.recipes) ? state.recipes : [];
    const selectedRecipe = recipesList.find((r) => r.id === recipeId) ||
      recipesList.find((r) => r.id === 'recipe-brigadeiro-pote-3un') ||
      recipesList[0];
    if (!selectedRecipe || !Array.isArray(selectedRecipe.items) || !selectedRecipe.items.length) {
      return { recipe: null, targetProduct: null, maxBatches: 0, maxUnits: 0, bottleneck: null, rows: [] };
    }
    const targetProduct = currentProduct(selectedRecipe.productId);
    const yieldQty = Math.max(1, Number(selectedRecipe.yieldQty) || 1);
    const rows = selectedRecipe.items.map((item) => {
      const ing = currentProduct(item.productId);
      const baseUnit = (ing?.unit || 'g').toLowerCase();
      const availableStock = Math.max(0, Number(ing?.stock) || 0);
      const consumptionPerBatch = Math.max(0.001, Number(item.qty) || 1);
      const consumptionPerUnit = consumptionPerBatch / yieldQty;
      const possibleBatches = Math.floor(availableStock / consumptionPerBatch);
      const possibleUnits = Math.floor(availableStock / consumptionPerUnit);
      const isPackaging = ing?.kind === 'supply' || ing?.typeCode === '07';
      return {
        ingredient: ing,
        productId: item.productId,
        name: ing?.name || 'Insumo',
        code9: ing ? formatProductCode9(ensureProductCode(ing)) : '—',
        kindLabel: isPackaging ? '07 · Embalagem / MKT' : '01 · MP / Insumo Culinário',
        isPackaging,
        baseUnit,
        availableStock,
        consumptionPerBatch,
        consumptionPerUnit,
        culinaryNote: item.culinaryNote || '',
        possibleBatches,
        possibleUnits
      };
    });

    let bottleneck = rows[0] || null;
    for (const r of rows) {
      if (r.possibleUnits < bottleneck.possibleUnits) {
        bottleneck = r;
      }
    }
    const maxUnits = bottleneck ? bottleneck.possibleUnits : 0;
    const maxBatches = bottleneck ? bottleneck.possibleBatches : 0;

    return {
      recipe: selectedRecipe,
      targetProduct,
      yieldQty,
      maxBatches,
      maxUnits,
      bottleneck,
      rows
    };
  }

  let selectedInverseRecipeId = 'recipe-brigadeiro-pote-3un';

  function renderMrp() {
    const mrp = computeMrpRequirements();
    const strategy = mrpUiSettings.strategy || 'preferred';
    const safetyPercent = Number(mrpUiSettings.safetyPercent || 0);
    const inverse = computeInverseProductionCapacity(selectedInverseRecipeId);

    const orderCards = mrp.pendingOrders.length
      ? mrp.pendingOrders.map((o) => {
        const p = currentProduct(o.productId);
        const rec = state.recipes.find((r) => r.productId === o.productId);
        return rowCard(
          `${o.customer} · ${number(o.qty, 0)}× ${p?.name || 'Produto'}`,
          `Entrega: ${friendlyDate(o.deliveryDate)} · Canal: ${o.channel || 'Encomenda'}${rec ? ` · Ficha: ${rec.name} (lote de ${rec.yieldQty})` : ' · Sem ficha vinculada'}`,
          '<span class="tag orange">Pendente de Produção</span>'
        );
      }).join('')
      : empty('Nenhum pedido pendente na fila da cozinha. Carregue um dos cenários abaixo.');

    const mrpRows = mrp.lines.map((line, idx) => {
      const code9 = formatProductCode9(ensureProductCode(line.product, idx + 1));
      const isDeficit = line.netRequirement > 0;
      const isPackaging = line.product.kind === 'supply' || line.product.typeCode === '07';
      const pkgSelector = line.packagings.length > 1
        ? `<div style="margin-top:4px"><select aria-label="Embalagem preferencial de ${escapeHtml(line.product.name)}" data-mrp-pkg-product="${escapeHtml(line.product.id)}">
            ${line.packagings.map((pk) => `<option value="${escapeHtml(pk.id)}"${pk.id === (line.product.preferredPackagingId || line.plan.primaryPkgId) ? ' selected' : ''}>Pref.: ${escapeHtml(pk.label)} (${number(pk.factor, 0)} ${escapeHtml(line.baseUnit)})</option>`).join('')}
          </select></div>`
        : '';

      return `<tr>
        <td>
          <code>${escapeHtml(code9)}</code> · <strong>${escapeHtml(line.product.name)}</strong>
          <span class="tag ${isPackaging ? '' : 'orange'}" style="margin-left:4px">${isPackaging ? '07 · Embalagem/MKT' : '01 · Insumo'}</span>
          ${line.product.technicalSpec ? `<br><span class="row-meta">🔬 ${escapeHtml(line.product.technicalSpec)}</span>` : ''}
          <br><span class="row-meta">Origem: ${escapeHtml(line.sources.join(' | '))}</span>
        </td>
        <td><strong>${escapeHtml(formatComfortStock(line.grossDemand, line.baseUnit))}</strong>${line.safetyStock > 0 ? `<br><span class="row-meta">+ Seg. (${safetyPercent}%): ${escapeHtml(formatComfortStock(line.safetyStock, line.baseUnit))}</span>` : ''}</td>
        <td><strong>${escapeHtml(formatComfortStock(line.availableStock, line.baseUnit))}</strong></td>
        <td>
          ${isDeficit
            ? `<span class="tag red">Faltam ${escapeHtml(formatComfortStock(line.netRequirement, line.baseUnit))}</span>`
            : '<span class="tag green">✔ Estoque suficiente</span>'}
        </td>
        <td>
          ${isDeficit
            ? `<strong>🛒 Comprar ${escapeHtml(line.plan.summaryLabel)}</strong><br><span class="row-meta">Entrada: +${escapeHtml(formatComfortStock(line.plan.totalPurchasedBase, line.baseUnit))} (CEIL teto)</span>${pkgSelector}`
            : `<span class="row-meta">Não entra na ordem de compra</span>${pkgSelector}`}
        </td>
        <td>
          ${isDeficit ? `<strong>${money(line.plan.estimatedCost)}</strong>` : 'R$ 0,00'}
          <br><span class="row-meta">Sobra pós-produção: <strong>${escapeHtml(formatComfortStock(line.plan.leftoverAfterProduction, line.baseUnit))}</strong></span>
        </td>
      </tr>`;
    });

    const inverseRowsHtml = inverse.rows.map((r) => {
      const isBottleneck = inverse.bottleneck && inverse.bottleneck.productId === r.productId;
      return `<tr>
        <td>
          <code>${escapeHtml(r.code9)}</code> · <strong>${escapeHtml(r.name)}</strong>
          <br><span class="tag ${r.isPackaging ? '' : 'orange'}">${escapeHtml(r.kindLabel)}</span>
          ${r.culinaryNote ? ` <span class="row-meta">(${escapeHtml(r.culinaryNote)})</span>` : ''}
        </td>
        <td><strong>${escapeHtml(formatComfortStock(r.availableStock, r.baseUnit))}</strong></td>
        <td><strong>${number(r.consumptionPerUnit, 2)} ${escapeHtml(r.baseUnit)}</strong> / un SKU</td>
        <td><code>⌊ ${number(r.availableStock, 0)} ÷ ${number(r.consumptionPerUnit, 2)} ⌋ = <strong>${number(r.possibleUnits, 0)} un</strong></code></td>
        <td>
          ${isBottleneck
            ? `<span class="tag red">⚠️ GARGALO LIMITANTE (Máx: ${number(r.possibleUnits, 0)} un)</span>`
            : `<span class="tag green">Folga (suporta até ${number(r.possibleUnits, 0)} un)</span>`}
        </td>
      </tr>`;
    });

    const checklistItems = mrp.deficitLines.map((line) => `
      <div class="row-card">
        <div class="row-main">
          <strong class="row-title">☐ ${escapeHtml(line.plan.checklistLabel)}</strong>
          <span class="row-meta">Déficit líquido: ${escapeHtml(formatComfortStock(line.netRequirement, line.baseUnit))} → Comprar embalagem comercial (+${escapeHtml(formatComfortStock(line.plan.totalPurchasedBase, line.baseUnit))}) · Sobra: ${escapeHtml(formatComfortStock(line.plan.leftoverAfterProduction, line.baseUnit))}</span>
        </div>
        <span class="tag orange">${money(line.plan.estimatedCost)}</span>
      </div>
    `).join('');

    const recipeSelectOpts = state.recipes.map((r) => [r.id, `${r.name} (Alvo: ${productName(r.productId)})`]);

    return `${pageHeading('Produção e estoque · Os Dois Fluxos de Cálculo de Estoque (Direto MRP e Inverso TOC)', 'Planejamento de compras (Via Direta) e capacidade máxima (Via Inversa)', 'Fluxo 1 (Via Direta): Pedido de Venda → Explosão da Receita (Insumos + Embalagens) → Déficit → Ordem de Compra em Embalagens Comerciais. Fluxo 2 (Via Inversa): Estoque Atual ÷ Consumo Unitário → Identificação do Insumo Gargalo.')}
      <div class="grid metrics">
        ${metric('Fluxo 1 · Pedidos na Cozinha', String(mrp.pendingOrders.length), 'Puxam a necessidade bruta (Insumos + Embalagens)')}
        ${metric('Fluxo 1 · Itens c/ Déficit', String(mrp.deficitLines.length), 'Convertidos em latas, pacotes, potes e folhas')}
        ${metric('Fluxo 1 · Ordem de Compra', money(mrp.totalEstimatedPurchaseCost), 'Desembolso comercial estimado (CEIL)')}
        ${metric('Fluxo 2 · Capacidade Imediata', `${number(inverse.maxUnits, 0)} un SKU`, inverse.bottleneck ? `Gargalo: ${inverse.bottleneck.name}` : 'Sem gargalo')}
      </div>

      <div style="margin-bottom:18px">
        ${panel(
          'FLUXO 2 (Via Inversa): Estoque Disponível → Capacidade Máxima de Produção e Identificação de Gargalo',
          'Responde à pergunta: "Quanto posso produzir agora com o que tenho na cozinha?" · Fórmula: Capacidade_i = ⌊ Saldo Disponível_i ÷ Consumo na Receita_i ⌋. O limite é o menor quociente (gargalo).',
          `<div class="form-grid" style="margin-bottom:12px">
            ${field('Selecione o SKU Venda / Ficha Técnica para calcular a capacidade imediata', 'inverse-recipe-select', `<select id="inverse-recipe-select">${selectOptions(recipeSelectOpts, inverse.recipe?.id || '')}</select>`, true, 'Via Inversa (Teoria das Restrições)', '<p style="margin:0">Mesmo que haja leite condensado para 50 receitas e manteiga para 40, se restarem apenas <strong>18 potes plásticos de 100ml</strong> (e cada SKU consome 3 potes), a capacidade máxima imediata será travada em <strong>6 unidades</strong>, apontando a embalagem como gargalo.</p>')}
          </div>
          <div class="calc-result" style="margin-bottom:14px">
            <div>
              <span>Resultado da Via Inversa para <strong>${escapeHtml(inverse.targetProduct?.name || inverse.recipe?.name || 'SKU')}</strong></span>
              <div style="font-size:12px;margin-top:4px;opacity:0.9">
                ${inverse.bottleneck
                  ? `🚨 <strong>Insumo Gargalo:</strong> ${escapeHtml(inverse.bottleneck.name)} (Saldo: ${escapeHtml(formatComfortStock(inverse.bottleneck.availableStock, inverse.bottleneck.baseUnit))} ÷ Consumo: ${number(inverse.bottleneck.consumptionPerUnit, 2)} ${escapeHtml(inverse.bottleneck.baseUnit)}/un)`
                  : 'Estoque balanceado.'}
              </div>
            </div>
            <strong>Máx: ${number(inverse.maxUnits, 0)} un</strong>
          </div>
          ${table(
            ['Componente da Ficha (Insumo 01 + Embalagem 07)', 'Saldo Disponível Atual', 'Consumo por 1 SKU Venda', 'Quociente ⌊ Saldo ÷ Consumo ⌋', 'Diagnóstico de Restrição (TOC)'],
            inverseRowsHtml,
            'Selecione uma ficha técnica para calcular a capacidade máxima.'
          )}`
        )}
      </div>

      <div class="grid section-grid" style="margin-bottom:18px">
        ${panel(
          'FLUXO 1 (Via Direta): Pedido Puxado → Explosão da Receita → Ordem de Compra',
          'Simule o Pedido de 20 un do Brigadeiro de Panela (3 potes 100ml + 3 adesivos por receita) ou o Cenário de Sexta-Feira.',
          `<div class="form-grid">
            ${field('Estratégia de conversão em embalagens de fornecedor', 'mrp-strategy', `<select id="mrp-strategy">${selectOptions([
              ['preferred', 'Estratégia A · Embalagem Preferencial Padrão (α latas, β pacotes, γ potes)'],
              ['bulk_optimize', 'Estratégia B · Otimização Atacado + Varejo (Caixa fechada + unidades avulsas)']
            ], strategy)}</select>`, true)}
            ${field('Margem de segurança adicional (%)', 'mrp-safety', `<select id="mrp-safety">${selectOptions([
              ['0', '0% — Estritamente para atender aos pedidos confirmados'],
              ['10', '+10% — Margem de segurança operacional'],
              ['20', '+20% — Margem para perdas e pedidos extras']
            ], String(safetyPercent))}</select>`, true)}
          </div>
          <div class="form-actions" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
            <button type="button" class="btn secondary" data-action="load-brigadeiro-pote-20un-scenario">🍫 Carregar Exemplo da Anotação: Pedido 20 un Brigadeiro no Pote (3 Potes 100ml + 3 Adesivos · Gargalo 18 potes)</button>
            <button type="button" class="btn secondary" data-action="load-friday-mrp-scenario">🥛 Carregar Cenário Leite UHT Integral (1.200 ml vs 3.700 ml)</button>
            ${mrp.deficitLines.length ? '<button type="button" class="btn" data-action="receive-all-mrp-items">📥 Dar Entrada de Toda a Ordem de Compra no Estoque</button>' : ''}
          </div>`
        )}

        ${panel(
          'Ordem de Compra Gerada em Embalagens Comerciais (α latas, β pacotes, γ potes)',
          'Converte automaticamente os gramas e unidades faltantes nas embalagens fechadas de compra dos fornecedores.',
          `<div class="stack">
            ${checklistItems || empty('Tudo certo! O estoque atual cobre 100% dos pedidos pendentes de produção.')}
          </div>`,
          mrp.deficitLines.length ? `<span class="tag orange">Total OC: ${money(mrp.totalEstimatedPurchaseCost)}</span>` : '<span class="tag green">Estoque suficiente</span>'
        )}
      </div>

      <div style="margin-bottom:18px">
        ${panel(
          'Explosão Detalhada da Via Direta (20×X g Leite Cond., 20×Y g Achoc., 20×Z g Mant., 60 Potes 100ml, 60 Adesivos)',
          'Qtd a Comprar = TETO(Déficit Líquido ÷ Fator da Embalagem do Fornecedor). Inclui tanto ingredientes (01) quanto embalagens e adesivos (07).',
          table(
            ['Componente (Insumo 01 / Embalagem 07)', '1. Necessidade Bruta (Pedido)', '2. Estoque Disponível', '3. Déficit Líquido', '4. Ordem de Compra Comercial (CEIL)', 'Custo Est. e Sobra Pós-Produção'],
            mrpRows,
            'Não há consumo previsto de insumos no momento.'
          )
        )}
      </div>

      ${panel('Pedidos Pendentes na Cozinha (Gatilho da Via Direta)', 'Pedidos com status "Na cozinha" que puxam a explosão de insumos e embalagens.', `<div class="stack">${orderCards}</div>`, '<button type="button" class="btn small secondary" data-page="orders">Ver Agenda de Encomendas ↗</button>')}
    `;
  }

  const purchasesUiState = {
    activeTab: 'receive', // 'receive' | 'pending_ocs' | 'history'
    entryMode: 'manual', // 'xml' | 'manual' | 'ocr'
    supplierName: 'Atacadão Distribuidora de Alimentos Ltda',
    invoiceNumber: 'NF-0048210',
    receivedAt: isoToday(),
    linkedOcId: 'oc-00042',
    searchQuery: '',
    selectedProductId: 'ingredient-milk',
    selectedUnitCode: 'CX24LT395',
    invoicedPackagesQty: 2,
    acceptedPackagesQty: 2,
    divergenceReason: 'Avaria física (caixa molhada, estufada ou latas amassadas)',
    lineTotalValue: 380.0,
    manufacturerLot: 'LOTE-NESTLE-9482B',
    expiryDate: '2027-08-15',
    acceptShortShelfLife: false,
    storageLocation: 'Almoxarifado Seco - Prateleira B2',
    paymentTermsDays: 15,
    payableDueDate: addDays(isoToday(), 15),
    divergenceFinancePolicy: 'net_accepted', // 'net_accepted' | 'gross_with_rebate_alert'
    editingLineId: null,
    receiptLines: null,
    activeLabelPreview: null,
    lastCrossDockingUnlocks: [],
    lastAnomalyNoticeText: '',
    historySearch: '',
    historyFilter: 'all',
    expandedHistoryId: null,
    expandedHistoryMode: '' // 'details' | 'cost_mirror' | 'labels'
  };

  const labelsUiState = {
    activeTab: 'fractioning', // 'fractioning' | 'layouts' | 'queue'
    selectedStockLotId: '',
    selectedProductId: 'ingredient-sugar-25kg',
    operationType: 'fractioning', // 'fractioning' | 'opening' | 'transfer'
    totalFractionQty: 25000,
    containersCount: 5,
    containerType: 'Pote Plástico Hermético',
    conservationPreset: 'dry_hermetic_30',
    secondaryDays: 30,
    originLocation: 'Almoxarifado Seco - Prateleira A1',
    destinationLocation: 'Bancada Confeitaria - Potes Herméticos',
    selectedLayoutId: 'layout-anvisa-60x40',
    editingLayoutId: 'layout-anvisa-60x40',
    queueFilter: 'all'
  };

  const ANVISA_CONSERVATION_PRESETS = [
    { id: 'fridge_3d', label: 'Refrigerado 0°C a 5°C — Pós-Abertura Sensível (+3 dias · ANVISA RDC 216)', days: 3 },
    { id: 'fridge_5d', label: 'Refrigerado 0°C a 5°C — Bisnaga / Pote Fechado (+5 dias)', days: 5 },
    { id: 'choc_15d', label: 'Ambiente Climatizado — Chocolate Derretido / Fracionado (+15 dias)', days: 15 },
    { id: 'dry_hermetic_30', label: 'Ambiente Seco — Pote Plástico Hermético Vedado (+30 dias)', days: 30 },
    { id: 'freezer_30d', label: 'Congelado -18°C — Porcionado e Vedado (+30 dias)', days: 30 }
  ];

  const DIVERGENCE_REASONS_LIST = [
    'Falta física na entrega (vieram menos volumes no caminhão)',
    'Avaria física (caixa molhada, estufada ou latas amassadas)',
    'Falta + Avaria combinadas (Ex: faltou volume + caixa avariada)',
    'Validade curta recusada na conferência sanitária',
    'Produto / marca em desacordo com o Pedido de Compra'
  ];

  const STORAGE_LOCATIONS_LIST = [
    'Almoxarifado Seco - Prateleira B2',
    'Almoxarifado Seco - Prateleira A1',
    'Câmara Fria / Refrigerados - R1',
    'Gaveteiro Descartáveis',
    'Estante Embalagens & MKT',
    'Bancada Confeitaria - Potes Herméticos',
    'Geladeira de Apoio Produção'
  ];

  function requiresFefoExpiryForProduct(product) {
    if (!product) return true;
    const tCode = String(product.typeCode || productKindMeta(product.kind).code || '01').padStart(2, '0');
    if (['01', '02', '04', '05'].includes(tCode)) return true;
    return Boolean(product.controlsFefo);
  }

  function getMinimumSafeShelfLifeDays(product, storageLocation = '') {
    const loc = String(storageLocation || '').toLowerCase();
    const spec = String(product?.technicalSpec || '').toLowerCase();
    const isRefrigerated = loc.includes('câmara') || loc.includes('camara') || loc.includes('refrigerad') || loc.includes('geladeira') || spec.includes('refrigerad');
    return isRefrigerated ? 5 : 30;
  }

  function evaluateSanitaryShelfLife(product, receivedDateStr, expiryDateStr, storageLocation = '') {
    if (!requiresFefoExpiryForProduct(product) || !expiryDateStr) {
      return { required: false, daysRemaining: null, minSafeDays: 0, isExpired: false, isShortShelfLife: false };
    }
    const baseDate = new Date(`${receivedDateStr || isoToday()}T12:00:00`);
    const expDate = new Date(`${expiryDateStr}T12:00:00`);
    const daysRemaining = Math.ceil((expDate - baseDate) / 86400000);
    const minSafeDays = getMinimumSafeShelfLifeDays(product, storageLocation);
    return {
      required: true,
      daysRemaining,
      minSafeDays,
      isExpired: daysRemaining < 0,
      isShortShelfLife: daysRemaining >= 0 && daysRemaining < minSafeDays
    };
  }

  function computeSecondaryAnvisaExpiry(openedDateStr, secondaryDays, originalExpiryStr = '') {
    const calc = addDays(openedDateStr || isoToday(), Math.max(1, Number(secondaryDays) || 5));
    if (originalExpiryStr && originalExpiryStr < calc) {
      return originalExpiryStr;
    }
    return calc;
  }

  function buildStandardAnomalyNotice(invoiceNumber, supplierName, receivedAt, divergentLines) {
    if (!divergentLines.length) return '';
    const itemsText = divergentLines.map((l) => {
      const refusedQty = Math.max(0, Number(l.invoicedPackagesQty || l.packagesQty) - Number(l.acceptedPackagesQty ?? l.packagesQty));
      const unitPrice = Number(l.invoicedLineValue || l.totalLineValue) / Math.max(1, Number(l.invoicedPackagesQty || l.packagesQty));
      const refusedVal = refusedQty * unitPrice;
      return `• ${l.productName} (${l.unitCode}): Faturado ${number(l.invoicedPackagesQty, 0)} | Aceito no estoque ${number(l.acceptedPackagesQty, 0)} | Recusado/Faltante ${number(refusedQty, 0)} (${money(refusedVal)}) — Motivo: ${l.divergenceReason || 'Divergência física na conferência'}`;
    }).join('\n');
    const totalRefused = divergentLines.reduce((acc, l) => {
      const refusedQty = Math.max(0, Number(l.invoicedPackagesQty || l.packagesQty) - Number(l.acceptedPackagesQty ?? l.packagesQty));
      const unitPrice = Number(l.invoicedLineValue || l.totalLineValue) / Math.max(1, Number(l.invoicedPackagesQty || l.packagesQty));
      return acc + (refusedQty * unitPrice);
    }, 0);
    return `COMUNICADO DE DIVERGÊNCIA NO RECEBIMENTO — ${invoiceNumber}\nFornecedor: ${supplierName} | Data da Conferência: ${friendlyDate(receivedAt)}\n\nInformamos que na conferência física de doca foram constatadas as seguintes anomalias:\n${itemsText}\n\nTotal Glosado / A Abater: ${money(totalRefused)}.\nSolicitamos emissão de Nota Fiscal de Devolução Parcial, boleto retificado ou crédito/cashback comercial correspondente.`;
  }

  function ensureReceiptLines() {
    if (!Array.isArray(purchasesUiState.receiptLines)) {
      const todayStr = isoToday();
      purchasesUiState.receiptLines = [
        {
          id: 'rec-line-1',
          productId: 'ingredient-milk',
          productCode9: '01.00.00001',
          productName: 'Leite Condensado Integral 395g',
          unitCode: 'CX24LT395',
          pkgLabel: 'caixas',
          subUnitCountPerPkg: 24,
          subUnitLabel: 'lata',
          pkgFactor: 9480,
          invoicedPackagesQty: 2,
          acceptedPackagesQty: 2,
          packagesQty: 2,
          divergenceReason: '',
          uep: 'g',
          totalBaseQty: 18960,
          invoicedLineValue: 380.0,
          totalLineValue: 380.0,
          refusedValue: 0,
          controlsFefo: true,
          manufacturerLot: 'LOTE-NESTLE-9482B',
          expiryDate: '2027-08-15',
          shortShelfLifeAccepted: false,
          receivedAt: todayStr,
          storageLocation: 'Almoxarifado Seco - Prateleira B2'
        },
        {
          id: 'rec-line-2',
          productId: 'packaging-pote-100ml',
          productCode9: '07.00.00012',
          productName: 'Pote Plástico Descartável 100ml',
          unitCode: 'PCT50PT',
          pkgLabel: 'pacotes',
          subUnitCountPerPkg: 50,
          subUnitLabel: 'pote com tampa',
          pkgFactor: 50,
          invoicedPackagesQty: 2,
          acceptedPackagesQty: 2,
          packagesQty: 2,
          divergenceReason: '',
          uep: 'un',
          totalBaseQty: 100,
          invoicedLineValue: 42.0,
          totalLineValue: 42.0,
          refusedValue: 0,
          controlsFefo: false,
          manufacturerLot: '',
          expiryDate: '',
          shortShelfLifeAccepted: false,
          receivedAt: todayStr,
          storageLocation: 'Gaveteiro Descartáveis'
        }
      ];
    }
    return purchasesUiState.receiptLines;
  }

  function getPackagingOptionsForProduct(product) {
    const uep = (product?.unit || 'g').toLowerCase();
    const unitsList = (Array.isArray(state.units) ? state.units : []).filter((u) =>
      String(u.stockUnit || 'g').toLowerCase() === uep && u.active !== false
    );
    const opts = unitsList.map((u) => ({
      code: u.code,
      name: u.name,
      factor: Number(u.factor) || 1,
      uep
    }));
    if (!opts.length) {
      opts.push({
        code: uep === 'g' ? 'CX24LT395' : uep === 'ml' ? 'FD12X1L' : 'PCT50PT',
        name: product?.purchaseUnit || `Embalagem Padrão (${uep})`,
        factor: Number(product?.conversion) || 1,
        uep
      });
    }
    return opts;
  }

  function parseNfeXmlToReceiptLines(xmlString) {
    const extractTag = (block, tag) => {
      const m = String(block || '').match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
      return m ? m[1].trim() : '';
    };
    const emitBlock = extractTag(xmlString, 'emit');
    const ideBlock = extractTag(xmlString, 'ide');
    const supplierName = extractTag(emitBlock, 'xNome') || 'Atacadão Distribuidora de Alimentos Ltda';
    const nNF = extractTag(ideBlock, 'nNF');
    const invoiceNumber = nNF ? `NF-${nNF.padStart(7, '0')}` : 'NF-0048210';
    const dupBlock = extractTag(xmlString, 'dup');
    const dueDate = extractTag(dupBlock, 'dVenc') || addDays(isoToday(), 15);

    const detMatches = [...String(xmlString || '').matchAll(/<det[^>]*>([\s\S]*?)<\/det>/gi)];
    if (!detMatches.length) {
      throw new Error('XML inválido ou sem blocos <det> de itens da NF-e. Use um XML padrão SEFAZ NF-e ou clique em Carregar XML Exemplo.');
    }

    const parsedLines = detMatches.map((m, idx) => {
      const detXml = m[1];
      const prodXml = extractTag(detXml, 'prod');
      const rastroXml = extractTag(detXml, 'rastro');
      const cProdXml = extractTag(prodXml, 'cProd');
      const cEanXml = extractTag(prodXml, 'cEAN');
      const xProd = extractTag(prodXml, 'xProd') || `Item XML #${idx + 1}`;
      const qCom = Math.max(1, Number(extractTag(prodXml, 'qCom')) || 1);
      const vProd = Math.max(0.01, Number(extractTag(prodXml, 'vProd')) || 50);
      const uCom = (extractTag(prodXml, 'uCom') || 'CX').toUpperCase();
      const nLote = extractTag(rastroXml, 'nLote') || `LOTE-XML-${100 + idx}`;
      const dVal = extractTag(rastroXml, 'dVal') || addDays(isoToday(), 180);

      // 1st Priority: Supplier De-Para Mapping Table (cProd or cEAN -> 9-digit SKU + UEP Factor)
      const deParaMatch = (state.supplierSkuMappings || []).find((m) =>
        (cProdXml && String(m.supplierCode || '').toUpperCase() === cProdXml.toUpperCase()) ||
        (cEanXml && cEanXml !== 'SEM GTIN' && String(m.supplierEan || '') === cEanXml)
      );

      const lowerName = xProd.toLowerCase();
      let matchedProd = (deParaMatch ? currentProduct(deParaMatch.productId) : null) ||
        (state.products || []).find((p) =>
          lowerName.includes(String(p.name || '').toLowerCase().slice(0, 12)) ||
          (lowerName.includes('leite cond') && p.id === 'ingredient-milk') ||
          (lowerName.includes('pote') && p.id === 'packaging-pote-100ml') ||
          (lowerName.includes('adesivo') && p.id === 'packaging-adesivo-logo') ||
          (lowerName.includes('açúcar') && p.id === 'ingredient-sugar-25kg')
        ) || state.products[0];

      const uep = (matchedProd?.unit || 'g').toLowerCase();
      const pkgOpts = getPackagingOptionsForProduct(matchedProd);
      const matchedPkg = pkgOpts.find((o) => o.code.includes(uCom)) || pkgOpts[0];
      const pkgFactor = Number(deParaMatch?.conversionFactor) || Number(matchedPkg?.factor) || Number(matchedProd?.conversion) || 1;
      const fefoReq = requiresFefoExpiryForProduct(matchedProd);

      return {
        id: makeId(),
        productId: matchedProd.id,
        productCode9: formatProductCode9(ensureProductCode(matchedProd)),
        productName: matchedProd.name,
        unitCode: matchedPkg?.code || uCom,
        pkgLabel: 'volumes',
        subUnitCountPerPkg: matchedPkg?.code === 'CX24LT395' ? 24 : 1,
        subUnitLabel: uep,
        pkgFactor,
        invoicedPackagesQty: qCom,
        acceptedPackagesQty: qCom,
        packagesQty: qCom,
        divergenceReason: '',
        uep,
        totalBaseQty: Math.round(qCom * pkgFactor),
        invoicedLineValue: vProd,
        totalLineValue: vProd,
        refusedValue: 0,
        controlsFefo: fefoReq,
        manufacturerLot: fefoReq ? nLote : '',
        expiryDate: fefoReq ? dVal : '',
        shortShelfLifeAccepted: false,
        receivedAt: isoToday(),
        storageLocation: fefoReq ? 'Almoxarifado Seco - Prateleira B2' : 'Gaveteiro Descartáveis'
      };
    });

    return { supplierName, invoiceNumber, dueDate, lines: parsedLines };
  }

  function deriveProductAllergenBanner(product) {
    if (!product) return 'ALERGÊNICOS: CONTÉM DERIVADOS DE LEITE. PODE CONTER SOJA. NÃO CONTÉM GLÚTEN.';
    const kind = product.kind || '';
    if (kind === 'supply' || product.typeCode === '07' || product.typeCode === '08') {
      return 'ITEM NÃO ALIMENTÍCIO (EMBALAGEM / MRO) · MANTER EM LOCAL SECO E LIMPO';
    }
    const flow = String(product.flowCode || '00').padStart(2, '0');
    const nameUp = String(product.name || '').toUpperCase();
    if (flow === '99') return 'PROTOCOLO 99 (ZERO LACTOSE): CONTÉM DERIVADOS DE LEITE (ENZIMA LACTASE). NÃO CONTÉM GLÚTEN.';
    if (flow === '93') return 'PROTOCOLO 93 (ISENTO APLV): ZERO PROTEÍNA DO LEITE. LINHA SEGREGADA.';
    if (flow === '96' || flow === '91') return 'PROTOCOLO SEM GLÚTEN: ISENTO DE TRIGO/CENTEIO/CEVADA. LINHA SEGREGADA.';
    if (flow === '94') return 'ALERTA CRÍTICO (94): CONTÉM AMENDOIM. ALTO POTENCIAL ALERGÊNICO.';
    if (nameUp.includes('AÇÚCAR') || nameUp.includes('ACUCAR') || nameUp.includes('CACAU')) {
      return 'ALERGÊNICOS: NÃO CONTÉM GLÚTEN. PODE CONTER TRAÇOS DE LEITE E SOJA.';
    }
    return 'ALERGÊNICOS: CONTÉM LEITE E DERIVADOS. PODE CONTER SOJA. NÃO CONTÉM GLÚTEN.';
  }

  function deriveTemperatureBand(storageLocation = '', product = null) {
    const loc = String(storageLocation || '').toLowerCase();
    if (loc.includes('freezer') || loc.includes('congel')) return 'Congelado -18°C';
    if (loc.includes('câmara') || loc.includes('camara') || loc.includes('geladeira') || loc.includes('refrig') || loc.includes('fria')) {
      return 'Refrig. 2°C-8°C';
    }
    if (product && (product.typeCode === '02' || product.typeCode === '04')) {
      return 'Refrig. 2°C-8°C / Amb. Fresco';
    }
    return 'Seco / Amb. 18°C-25°C';
  }

  function buildVisualBarcodeBars(lotCode = '') {
    const clean = String(lotCode || 'L261201').replace(/[^A-Z0-9]/gi, '');
    const patterns = ['||||| || ||||', '||| |||| |||', '|||| ||| ||||', '|| ||||| |||'];
    const pick = patterns[clean.length % patterns.length];
    return `[|||||| ${pick} ||||||||||||||||] (${lotCode || 'LOTE'})`;
  }

  function renderThermalLabelCardHtml(lbl, layout = null) {
    const activeLayout = layout ||
      (state.labelLayouts || []).find((l) => l.id === lbl.layoutId) ||
      (state.labelLayouts || [])[0] || {
        name: 'ANVISA RDC 216 (60×40 mm)',
        dimensions: '60×40 mm',
        showCode9: true,
        showSupplierLot: true,
        showReceivedDate: true,
        showOpenedDate: true,
        showSecondaryExpiry: true,
        showOriginalExpiry: false,
        showStorageLocation: true,
        showOperator: true
      };

    const prod = currentProduct(lbl.productId);
    const code9 = lbl.productCode9 || (prod ? formatProductCode9(ensureProductCode(prod)) : '02.00.00001');
    const lotDisplay = lbl.subLotCode || lbl.supplierLot || 'ISENTO';
    const tempBand = lbl.temperatureBand || deriveTemperatureBand(lbl.storageLocation, prod);
    const allergensText = lbl.allergensText || deriveProductAllergenBanner(prod);
    const isProdLabel = lbl.sourceType === 'production';
    const fabLabel = isProdLabel ? 'FABRICAÇÃO:' : 'MANIP./ABERT.:';
    const fabDateVal = friendlyDate(lbl.openedDate || lbl.receivedDate || isoToday());
    const expDateVal = lbl.secondaryExpiryDate ? friendlyDate(lbl.secondaryExpiryDate) : 'NÃO EXPIRA';

    return `<div class="anvisa-label-card">
      <div class="lbl-header">
        <span>KITCHEN GOURMET · RDC 216</span>
        <span>LOTE: ${escapeHtml(lotDisplay)}</span>
      </div>
      <div class="lbl-title">
        ITEM: ${escapeHtml(lbl.productName || prod?.name || 'Insumo')}
      </div>
      <div class="lbl-row">
        <span>${activeLayout.showCode9 ? `CÓDIGO: <strong>${escapeHtml(code9)}</strong>` : ''}</span>
        <span>PESO/QTD: <strong>${escapeHtml(lbl.qtyFormatted || '1 un')}</strong></span>
      </div>
      <div class="lbl-row">
        <span>${fabLabel} <strong>${fabDateVal}</strong></span>
        <span>${activeLayout.showOperator ? `RESP: <strong>${escapeHtml(lbl.operator || 'Cozinha')}</strong>` : ''}</span>
      </div>
      ${activeLayout.showSecondaryExpiry ? `
        <div class="lbl-expiry-box">
          <span>VALIDADE: ${expDateVal}</span>
          <span>TEMP: ${escapeHtml(tempBand)}</span>
        </div>` : ''}
      ${activeLayout.showStorageLocation && lbl.storageLocation ? `<div class="lbl-row" style="border:0;padding-top:2px"><span>LOCAL:</span><strong>${escapeHtml(lbl.storageLocation)}</strong></div>` : ''}
      <div class="lbl-allergen-bar">${escapeHtml(allergensText)}</div>
      <div class="lbl-barcode-strip">${escapeHtml(buildVisualBarcodeBars(lotDisplay))}</div>
    </div>`;
  }

  function openPrintWindowForLabels(labelsToPrint) {
    if (typeof window === 'undefined' || typeof window.open !== 'function') return false;
    const list = Array.isArray(labelsToPrint) ? labelsToPrint : [labelsToPrint];
    if (!list.length) return false;
    const win = window.open('', '_blank', 'width=540,height=680');
    if (!win || !win.document) return false;
    const cardsHtml = list.map((lbl) => {
      const prod = currentProduct(lbl.productId);
      const code9 = lbl.productCode9 || (prod ? formatProductCode9(ensureProductCode(prod)) : '02.00.00001');
      const lotDisplay = lbl.subLotCode || lbl.supplierLot || 'ISENTO';
      const tempBand = lbl.temperatureBand || deriveTemperatureBand(lbl.storageLocation, prod);
      const allergensText = lbl.allergensText || deriveProductAllergenBanner(prod);
      const expDateVal = lbl.secondaryExpiryDate ? friendlyDate(lbl.secondaryExpiryDate) : 'NÃO EXPIRA';
      return `
        <div style="border:2px solid #000;border-radius:6px;padding:10px 12px;margin-bottom:14px;font-family:monospace;page-break-inside:avoid;max-width:340px">
          <div style="display:flex;justify-content:space-between;border-bottom:2px solid #000;padding-bottom:4px;font-size:11px;font-weight:bold">
            <span>KITCHEN GOURMET</span>
            <span>LOTE: ${escapeHtml(lotDisplay)} (${escapeHtml(lbl.copies || 1)}x)</span>
          </div>
          <div style="font-size:13.5px;font-weight:bold;margin:5px 0 3px">ITEM: ${escapeHtml(lbl.productName || prod?.name || 'Item')}</div>
          <div style="display:flex;justify-content:space-between;font-size:11.5px;border-bottom:1px dotted #555;padding-bottom:3px">
            <span>CÓDIGO: <strong>${escapeHtml(code9)}</strong></span>
            <span>PESO/QTD: <strong>${escapeHtml(lbl.qtyFormatted || '1 un')}</strong></span>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:11.5px;padding-top:3px">
            <span>FAB/MANIP: <strong>${friendlyDate(lbl.openedDate || lbl.receivedDate || isoToday())}</strong></span>
            <span>RESP: <strong>${escapeHtml(lbl.operator || 'Operador')}</strong></span>
          </div>
          <div style="margin-top:6px;padding:5px 7px;border:1.5px solid #000;display:flex;justify-content:space-between;font-size:11.5px;font-weight:bold">
            <span>VALIDADE: ${expDateVal}</span>
            <span>${escapeHtml(tempBand)}</span>
          </div>
          <div style="margin-top:5px;padding:4px 6px;border:1px solid #000;font-size:10px;font-weight:bold">
            ${escapeHtml(allergensText)}
          </div>
          <div style="margin-top:4px;text-align:center;font-size:10.5px;letter-spacing:1px">
            ${escapeHtml(buildVisualBarcodeBars(lotDisplay))}
          </div>
        </div>`;
    }).join('');
    win.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Etiquetas Térmicas RDC 216</title></head><body onload="window.print()">${cardsHtml}</body></html>`);
    win.document.close();
    return true;
  }

  function renderPurchasesTab1Receive() {
    const lines = ensureReceiptLines();
    const entryMode = purchasesUiState.entryMode || 'manual';
    const suppliers = (state.people || []).filter((p) => p.role === 'Fornecedor');
    const supplierOpts = [
      ['Atacadão Distribuidora de Alimentos Ltda', 'Atacadão Distribuidora de Alimentos Ltda'],
      ...suppliers
        .filter((s) => s.name !== 'Atacadão Distribuidora de Alimentos Ltda')
        .map((s) => [s.name, s.name])
    ];

    const pendingOcs = (Array.isArray(state.purchaseOrders) ? state.purchaseOrders : []).filter((oc) => oc.status !== 'RECEBIDA');
    const ocOptions = [
      ['', 'Sem vínculo (Entrada avulsa de fornecedor)'],
      ...pendingOcs.map((oc) => [oc.id, `${oc.code} (${oc.title.replace(/^Demanda da Produção - /, 'Déficit ')})`])
    ];

    const searchQ = (purchasesUiState.searchQuery || '').trim().toLowerCase();
    const purchasableProducts = (state.products || []).filter((p) => {
      if (!searchQ) return true;
      const c9 = ensureProductCode(p);
      const fmt9 = formatProductCode9(c9).toLowerCase();
      return (
        c9.includes(searchQ) ||
        fmt9.includes(searchQ) ||
        String(p.name || '').toLowerCase().includes(searchQ) ||
        String(p.shortAlias || '').toLowerCase().includes(searchQ)
      );
    });

    const selectedProd = currentProduct(purchasesUiState.selectedProductId) ||
      purchasableProducts[0] ||
      currentProduct('ingredient-milk') ||
      state.products[0];
    const selectedProdUep = (selectedProd?.unit || 'g').toLowerCase();
    const fefoRequired = requiresFefoExpiryForProduct(selectedProd);
    const pkgOpts = getPackagingOptionsForProduct(selectedProd);
    const selectedPkg = pkgOpts.find((o) => o.code === purchasesUiState.selectedUnitCode) || pkgOpts[0];
    const pkgFactor = Number(selectedPkg?.factor) || 1;

    const invoicedQty = Math.max(0.01, Number(purchasesUiState.invoicedPackagesQty) || 2);
    const acceptedQty = Math.min(invoicedQty, Math.max(0, Number(purchasesUiState.acceptedPackagesQty ?? invoicedQty)));
    const refusedQty = Number(Math.max(0, invoicedQty - acceptedQty).toFixed(2));
    const hasFormDivergence = refusedQty > 0;

    const totalConvertedBase = acceptedQty * pkgFactor;
    const invoicedLineTotal = Math.max(0, Number(purchasesUiState.lineTotalValue) || 0);
    const unitPackagePrice = invoicedQty > 0 ? (invoicedLineTotal / invoicedQty) : 0;
    const acceptedLineValue = acceptedQty * unitPackagePrice;
    const refusedLineValue = refusedQty * unitPackagePrice;
    const unitBaseCost = totalConvertedBase > 0 ? (acceptedLineValue / totalConvertedBase) : 0;
    const uepSingularName = selectedProdUep === 'g' ? 'grama' : selectedProdUep === 'ml' ? 'mililitro' : 'unidade';

    // Sanitary Shelf-Life Check on current form input
    const shelfEval = evaluateSanitaryShelfLife(
      selectedProd,
      purchasesUiState.receivedAt,
      purchasesUiState.expiryDate,
      purchasesUiState.storageLocation
    );

    const productOptionsHtml = purchasableProducts.map((p, idx) => {
      const fmt9 = formatProductCode9(ensureProductCode(p, idx + 1));
      return `<option value="${escapeHtml(p.id)}"${p.id === selectedProd?.id ? ' selected' : ''}>${escapeHtml(fmt9)} - ${escapeHtml(p.name)}</option>`;
    }).join('');

    const pkgSelectHtml = pkgOpts.map((o) =>
      `<option value="${escapeHtml(o.code)}" data-factor="${o.factor}"${o.code === selectedPkg?.code ? ' selected' : ''}>${escapeHtml(o.code)} - ${escapeHtml(o.name)}</option>`
    ).join('');

    const storageOptsHtml = STORAGE_LOCATIONS_LIST.map((loc) =>
      `<option value="${escapeHtml(loc)}"${loc === purchasesUiState.storageLocation ? ' selected' : ''}>${escapeHtml(loc)}</option>`
    ).join('');

    const crossDockingBannerHtml = (purchasesUiState.lastCrossDockingUnlocks && purchasesUiState.lastCrossDockingUnlocks.length) ? `
      <div class="alert-banner-green">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <strong>🟢 CROSS-DOCKING INTERNO ATIVADO (Desbloqueio Instantâneo de Produção):</strong>
          <button type="button" class="btn small" data-action="purchase-go-unlocked-pcp">[ Ir p/ Cozinha / Iniciar OP Liberada Agora ↗ ]</button>
        </div>
        <div>
          ${purchasesUiState.lastCrossDockingUnlocks.map((msg) => `<div>• <strong>${escapeHtml(msg)}</strong></div>`).join('')}
        </div>
      </div>` : '';

    const activeLabelPreviewHtml = purchasesUiState.activeLabelPreview ? `
      <div class="subpanel" style="margin:0;border:2px solid var(--accent-border)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <h3 class="subpanel-title">🏷️ Etiqueta Compacta de Lote / Pós-Abertura (ANVISA) Pronta para Impressão</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn small" data-action="purchase-print-single-label">[ 🖨️ Imprimir Etiqueta Térmica ]</button>
            <button type="button" class="btn small secondary" data-action="purchase-open-fractioning-routine" data-product-id="${escapeHtml(purchasesUiState.activeLabelPreview.productId)}">[ Abrir no Fracionamento ANVISA ↗ ]</button>
            <button type="button" class="btn small secondary" data-action="purchase-close-label-preview">Fechar ×</button>
          </div>
        </div>
        <div style="max-width:340px">
          ${renderThermalLabelCardHtml(purchasesUiState.activeLabelPreview)}
        </div>
      </div>` : '';

    let modeSpecificTopPanelHtml = '';
    if (entryMode === 'xml') {
      modeSpecificTopPanelHtml = `
        <div class="subpanel" style="margin:0;border-left:4px solid var(--accent)">
          <h3 class="subpanel-title">MODO 1: IMPORTAÇÃO DE XML DE NF-e (Rápido e Sem Erros de Digitação)</h3>
          <p class="subpanel-subtitle">Selecione o arquivo <code>.xml</code> oficial da NF-e para carregar automaticamente fornecedor, duplicata, itens, quantidades faturadas e lotes (<code>&lt;rastro&gt;</code>) para conferência física na doca.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:8px">
            <input type="file" id="purchase-nfe-xml-file" accept=".xml,text/xml,application/xml" style="max-width:340px">
            <button type="button" class="btn small" data-action="purchase-load-sample-xml">[ 📄 Carregar XML Exemplo NF-e #0048210 (Potes p/ Desbloquear OP-00128 + Leite Cond.) ]</button>
            <button type="button" class="btn small secondary" data-action="purchase-load-divergence-scenario">[ ⚠️ Carregar XML c/ Divergência (10 Cx Faturadas vs 8 Aceitas) ]</button>
          </div>
        </div>`;
    } else if (entryMode === 'ocr') {
      modeSpecificTopPanelHtml = `
        <div class="subpanel" style="margin:0;border-left:4px solid var(--caramel)">
          <h3 class="subpanel-title">MODO 3: OCR DE FOTOS DE CUPONS, ROMANEIOS OU RECIBOS</h3>
          <p class="subpanel-subtitle">Ideal para entregas de produtores locais, hortifrúti, gelo, gás ou cupons térmicos sem XML disponível. Tire foto do romaneio/cupom para pré-preencher os cards de conferência.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:8px">
            <input type="file" id="purchase-ocr-slip-file" accept="image/*,.pdf" capture="environment" style="max-width:340px">
            <button type="button" class="btn small" data-action="purchase-simulate-ocr-romaneio">[ 📸 Simular Leitura OCR de Romaneio / Cupom c/ Divergência ]</button>
          </div>
        </div>`;
    } else {
      modeSpecificTopPanelHtml = `
        <div class="prototype-note" style="margin:0">
          <span aria-hidden="true">✍️</span>
          <span><strong>Modo 2 — Entrada Manual Indispensável Ativo:</strong> Preencha ou ajuste livremente os itens na bancada, registre recebimento parcial/avarias em 1 toque e valide prazos sanitários. <button type="button" class="btn small secondary" style="margin-left:8px" data-action="purchase-load-divergence-scenario">[ Testar Exemplo: 10 Cx no Papel vs 8 Aceitas (Falta + Avaria) ]</button></span>
        </div>`;
    }

    const cardsHtml = lines.length ? lines.map((line, idx) => {
      const prod = currentProduct(line.productId);
      const invQty = Number(line.invoicedPackagesQty ?? line.packagesQty) || 0;
      const accQty = Number(line.acceptedPackagesQty ?? line.packagesQty) || 0;
      const refQty = Number(Math.max(0, invQty - accQty).toFixed(2));
      const invVal = Number(line.invoicedLineValue ?? line.totalLineValue) || 0;
      const pkgUnitPrice = invQty > 0 ? (invVal / invQty) : 0;
      const accVal = Number((accQty * pkgUnitPrice).toFixed(2));
      const refVal = Number((refQty * pkgUnitPrice).toFixed(2));
      const accBaseQty = (line.uep === 'g' || line.uep === 'ml')
        ? Math.round(accQty * line.pkgFactor)
        : Number((accQty * line.pkgFactor).toFixed(2));

      line.packagesQty = accQty;
      line.totalBaseQty = accBaseQty;
      line.totalLineValue = accVal;
      line.refusedValue = refVal;

      const lineUepCost = accBaseQty > 0 ? (accVal / accBaseQty) : 0;
      const uepWord = line.uep === 'g' ? 'grama' : line.uep === 'ml' ? 'ml' : 'unidade';
      let costBreakdownText = '';
      if (line.unitCode === 'CX24LT395' || line.subUnitCountPerPkg === 24) {
        const totalCans = accQty * 24;
        const costPerCan = totalCans > 0 ? (accVal / totalCans) : 0;
        costBreakdownText = `(${money(costPerCan)} por lata / R$ ${lineUepCost.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} por ${uepWord})`;
      } else if (line.uep === 'un') {
        costBreakdownText = `(R$ ${lineUepCost.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} por ${line.subUnitLabel || 'unidade'})`;
      } else {
        costBreakdownText = `(R$ ${lineUepCost.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} por ${uepWord})`;
      }

      const lineShelf = evaluateSanitaryShelfLife(prod, line.receivedAt || purchasesUiState.receivedAt, line.expiryDate, line.storageLocation);
      const shortLifeBadge = lineShelf.isShortShelfLife
        ? ` <span class="tag orange">⚠️ Validade Curta (${lineShelf.daysRemaining}d &lt; mín ${lineShelf.minSafeDays}d · Aceite sob Alerta)</span>`
        : '';

      const divergenceCardHtml = refQty > 0 ? `
        <div class="divergence-box">
          <div><strong>⚠️ DIVERGÊNCIA FÍSICA REGISTRADA:</strong> Faturado na NF: <strong>${number(invQty, 0)} ${escapeHtml(line.pkgLabel)}</strong> | Aceito p/ Estoque: <strong>${number(accQty, 0)} ${escapeHtml(line.pkgLabel)}</strong> | Recusado/Faltante: <strong style="color:var(--red,#b91c1c)">${number(refQty, 0)} ${escapeHtml(line.pkgLabel)}</strong></div>
          <div>Motivo: <strong>${escapeHtml(line.divergenceReason || 'Avaria / Falta na entrega')}</strong> · Valor a Abater / NF Devolução: <strong style="color:var(--red,#b91c1c)">${money(refVal)}</strong></div>
        </div>` : '';

      const traceabilityHtml = line.controlsFefo
        ? `Lote: <strong>${escapeHtml(line.manufacturerLot || 'LOTE-FORN')}</strong> | Validade: <strong>${friendlyDate(line.expiryDate)} (FEFO: Ativo)</strong>${shortLifeBadge} | Local: <strong>${escapeHtml(line.storageLocation)}</strong>`
        : `Rastreabilidade: <strong>Sem controle de validade (Embalagem não expira)</strong> | Local: <strong>${escapeHtml(line.storageLocation)}</strong>`;

      return `<article class="catalog-item-card" style="${refQty > 0 ? 'border-left:5px solid var(--red,#b91c1c)' : (lineShelf.isShortShelfLife ? 'border-left:5px solid #D97706' : '')}">
        <div class="catalog-card-header">
          <div class="catalog-card-title">
            <span class="catalog-card-code">ITEM ${idx + 1}:</span> ${escapeHtml(line.productName)} (Código: <code>${escapeHtml(line.productCode9)}</code>)
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn small secondary" data-action="purchase-print-lot-label" data-id="${escapeHtml(line.id)}">[ 🏷️ Imprimir Etiqueta de Lote ]</button>
            <button type="button" class="btn small secondary" data-action="purchase-edit-line" data-id="${escapeHtml(line.id)}">[ Editar / Divergência ]</button>
            <button type="button" class="btn small danger" data-action="purchase-remove-line" data-id="${escapeHtml(line.id)}">[ X ]</button>
          </div>
        </div>
        <div class="catalog-card-meta">
          Entrada Efetiva Aceita: <strong>${number(accQty, 0)} ${escapeHtml(line.pkgLabel || 'emb.')} (<code>${escapeHtml(line.unitCode)}</code>)</strong> | Total Convertido p/ Estoque: <strong>${number(accBaseQty, 0)} ${escapeHtml(line.uep)} (UEP)</strong>
        </div>
        <div class="catalog-card-meta">
          Custo Líquido Aceito: <strong>${money(accVal)}</strong> <span class="row-meta">${escapeHtml(costBreakdownText)}</span>
        </div>
        ${divergenceCardHtml}
        <div class="catalog-card-sub">
          ${traceabilityHtml}
        </div>
      </article>`;
    }).join('') : empty('Nenhum item adicionado à conferência desta entrada. Selecione um modo acima ou puxe uma Ordem de Compra do PCP na Aba 2.');

    // Totals & Divergence Summary
    const totalsByUep = { g: 0, ml: 0, un: 0 };
    let totalInvoicedGross = 0;
    let totalAcceptedNet = 0;
    let totalRefusedAbatement = 0;
    const divergentLines = [];

    lines.forEach((l) => {
      const u = (l.uep || 'g').toLowerCase();
      totalsByUep[u] = (totalsByUep[u] || 0) + Number(l.totalBaseQty || 0);
      const invQty = Number(l.invoicedPackagesQty ?? l.packagesQty) || 0;
      const accQty = Number(l.acceptedPackagesQty ?? l.packagesQty) || 0;
      const invVal = Number(l.invoicedLineValue ?? l.totalLineValue) || 0;
      const unitP = invQty > 0 ? (invVal / invQty) : 0;
      totalInvoicedGross += invVal;
      totalAcceptedNet += accQty * unitP;
      if (invQty > accQty) {
        totalRefusedAbatement += (invQty - accQty) * unitP;
        divergentLines.push(l);
      }
    });

    const volumeParts = [];
    if (totalsByUep.g > 0) volumeParts.push(`${number(totalsByUep.g, 0)} g`);
    if (totalsByUep.ml > 0) volumeParts.push(`${number(totalsByUep.ml, 0)} ml`);
    if (totalsByUep.un > 0) volumeParts.push(`${number(totalsByUep.un, 0)} un`);
    const volumeSummaryText = volumeParts.length ? volumeParts.join(' + ') : '0 g';

    const anomalyNoticeText = buildStandardAnomalyNotice(
      purchasesUiState.invoiceNumber,
      purchasesUiState.supplierName,
      purchasesUiState.receivedAt,
      divergentLines
    );
    purchasesUiState.lastAnomalyNoticeText = anomalyNoticeText;

    const anomalyNoticeBlockHtml = divergentLines.length ? `
      <div class="alert-banner-amber" style="margin-top:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <strong>📋 COMUNICADO PADRONIZADO DE ANOMALIA / RESSALVA AO FORNECEDOR (Abatimento: ${money(totalRefusedAbatement)}):</strong>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn small secondary" data-action="purchase-copy-anomaly-notice">[ 📋 Copiar Comunicado p/ WhatsApp / E-mail ]</button>
            <button type="button" class="btn small secondary" data-action="purchase-print-anomaly-notice">[ 🖨️ Imprimir Termo de Ressalva ]</button>
          </div>
        </div>
        <textarea rows="5" readonly style="font-family:monospace;font-size:12px;background:var(--surface)">${escapeHtml(anomalyNoticeText)}</textarea>
      </div>` : '';

    return `<div class="products-single-col">
      ${panel(
        'ABA 1: [ RECEBER MERCADORIA / NOVA ENTRADA ] (Recebimento Tri-Modal na Doca/Bancada)',
        'Suporta Importação XML de NF-e, Entrada Manual com Divergência Parcial/Avaria e OCR de Cupons/Romaneios, com Política de Validade Mínima, Cross-Docking de OPs e Contas a Pagar automático.',
        `<div class="stack" style="gap:16px">

          ${crossDockingBannerHtml}
          ${activeLabelPreviewHtml}

          <!-- SELETOR TRI-MODAL -->
          <div>
            <p class="row-meta" style="margin:0 0 6px"><strong>[ SELECIONE O MODO DE ENTRADA NA BANCADA / DOCA (TRI-MODAL) ]</strong></p>
            <div class="uep-subtabs" role="tablist">
              <button type="button" class="uep-subtab-btn ${entryMode === 'xml' ? 'is-active' : ''}" data-action="switch-purchase-entry-mode" data-mode="xml">
                ${entryMode === 'xml' ? '(•)' : '( )'} Modo 1: XML de NF-e
              </button>
              <button type="button" class="uep-subtab-btn ${entryMode === 'manual' ? 'is-active' : ''}" data-action="switch-purchase-entry-mode" data-mode="manual">
                ${entryMode === 'manual' ? '(•)' : '( )'} Modo 2: Formulário Manual
              </button>
              <button type="button" class="uep-subtab-btn ${entryMode === 'ocr' ? 'is-active' : ''}" data-action="switch-purchase-entry-mode" data-mode="ocr">
                ${entryMode === 'ocr' ? '(•)' : '( )'} Modo 3: OCR Foto / Romaneio
              </button>
            </div>
            ${modeSpecificTopPanelHtml}
          </div>

          <!-- 1. CABEÇALHO DO DOCUMENTO FISCAL / PEDIDO -->
          <div class="subpanel" style="margin:0">
            <h3 class="subpanel-title">1. CABEÇALHO DO DOCUMENTO FISCAL / ROMANEIO / PEDIDO</h3>
            <div class="form-grid" style="margin-top:8px">
              ${field('Fornecedor *:', 'purchase-rec-supplier', `<select id="purchase-rec-supplier" name="supplierName">${selectOptions(supplierOpts, purchasesUiState.supplierName)}</select>`, true)}
              ${field('Número da NF / Romaneio / Pedido:', 'purchase-rec-nf', `<input id="purchase-rec-nf" name="invoiceNumber" maxlength="30" value="${escapeHtml(purchasesUiState.invoiceNumber)}" placeholder="Ex: NF-0048210" required>`)}
              ${field('Data de Recebimento:', 'purchase-rec-date', `<input id="purchase-rec-date" name="receivedAt" type="date" value="${escapeHtml(purchasesUiState.receivedAt)}" required>`)}
              ${field('Vincular à Ordem de Compra PCP? (Cross-Docking):', 'purchase-rec-oc', `<select id="purchase-rec-oc" name="linkedOcId">${selectOptions(ocOptions, purchasesUiState.linkedOcId)}</select><span class="inline-hint">(i) Se vinculada (ex.: OC-00042 da OP-00128), o sistema pré-carrega os itens esperados e desbloqueia a OP automaticamente ao concluir.</span>`, true)}
            </div>
          </div>

          <!-- 2. ADICIONAR / CONFERIR ITEM & TRATAMENTO DE DIVERGÊNCIAS -->
          <div class="subpanel" style="margin:0">
            <h3 class="subpanel-title">2. ADICIONAR / CONFERIR ITEM (Conversão UEP + Recebimento Parcial / Avarias)</h3>
            <form id="purchase-add-item-form">
              <div class="form-grid" style="margin-top:8px">
                ${field('Localizar Item * (Filtro rápido / Código de Barras):', 'purchase-item-search', `<input id="purchase-item-search" name="itemSearch" type="search" value="${escapeHtml(purchasesUiState.searchQuery)}" placeholder="Digite nome, código 9 dígitos ou bipe o código de barras...">`, true)}
                ${field('Item Selecionado do Catálogo *:', 'purchase-item-product', `<select id="purchase-item-product" name="productId" required>${productOptionsHtml}</select>`, true)}
                ${field('Embalagem Comercial na NF / Romaneio *:', 'purchase-item-pkg', `<select id="purchase-item-pkg" name="unitCode" required>${pkgSelectHtml}</select><span class="inline-hint" style="color:var(--green,#15803d);font-weight:700">--&gt; Fator de Conversão Automático (Dicionário UEP): x ${pkgFactor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${escapeHtml(selectedProdUep)} por embalagem</span>`, true)}
                ${field('Qtd. Faturada no Papel / XML *:', 'purchase-item-invoiced-qty', `<input id="purchase-item-invoiced-qty" name="invoicedPackagesQty" type="number" min="0.01" step="0.01" value="${invoicedQty}" required><span class="inline-hint">Ex.: 10 caixas constantes na nota</span>`)}
                ${field('Qtd. ACEITA Fisicamente (Vai p/ Estoque) *:', 'purchase-item-qty', `<input id="purchase-item-qty" name="acceptedPackagesQty" type="number" min="0" max="${invoicedQty}" step="0.01" value="${acceptedQty}" required><span class="inline-hint">Entrada real no estoque: <strong>+${number(totalConvertedBase, 0)} ${escapeHtml(selectedProdUep)}</strong>${hasFormDivergence ? ` · <strong style="color:var(--red,#b91c1c)">Recusado: ${number(refusedQty, 0)} emb. (${money(refusedLineValue)})</strong>` : ''}</span>`)}
                ${field('Valor Total Faturado na Linha (R$) *:', 'purchase-item-total', `<input id="purchase-item-total" name="lineTotalValue" type="number" min="0.01" step="0.01" value="${invoicedLineTotal.toFixed(2)}" required><span class="inline-hint">Valor Líquido Aceito: <strong>${money(acceptedLineValue)}</strong> (Custo UEP: <strong>R$ ${unitBaseCost.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 6 })}/${escapeHtml(uepSingularName)}</strong>)</span>`, true)}
              </div>

              ${hasFormDivergence ? `
                <div class="divergence-box" style="margin-top:10px">
                  <strong>⚠️ Tratamento de Divergência Ativo (Faturado: ${number(invoicedQty, 0)} vs Aceito: ${number(acceptedQty, 0)} → Recusado: ${number(refusedQty, 0)} volumes = ${money(refusedLineValue)}):</strong>
                  ${field('Motivo da Recusa Parcial / Avaria *:', 'purchase-item-divergence-reason', `<select id="purchase-item-divergence-reason" name="divergenceReason">${selectOptions(DIVERGENCE_REASONS_LIST.map((r) => [r, r]), purchasesUiState.divergenceReason)}</select>`, true)}
                </div>
              ` : ''}

              <div class="subpanel" style="margin-top:12px;background:var(--surface);border-left:4px solid ${fefoRequired ? 'var(--amber,#b45309)' : 'var(--green,#15803d)'}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
                  <h4 style="margin:0;font-size:13px">CRITÉRIO DE ACEITE SANITÁRIO &amp; RASTREABILIDADE FEFO (${fefoRequired ? `Política Mínima Segura: ${shelfEval.minSafeDays} dias` : 'Isento p/ Embalagens/MRO'})</h4>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    ${fefoRequired ? '<button type="button" class="btn small secondary" data-action="purchase-simulate-short-expiry">[ ⚠️ Testar Validade Curta (7 dias) ]</button>' : ''}
                    ${fefoRequired ? '<button type="button" class="btn small secondary" data-action="purchase-ocr-label-photo">[ [o] Tirar Foto do Rótulo (OCR) ]</button>' : '<span class="tag green">Sem Controle de Validade</span>'}
                  </div>
                </div>
                <div class="form-grid">
                  ${fefoRequired ? `
                    ${field('Número do Lote do Fabricante *:', 'purchase-item-lot', `<input id="purchase-item-lot" name="manufacturerLot" maxlength="40" value="${escapeHtml(purchasesUiState.manufacturerLot)}" placeholder="Ex: LOTE-NESTLE-9482B" required>`)}
                    ${field('Data de Validade na Embalagem *:', 'purchase-item-expiry', `<input id="purchase-item-expiry" name="expiryDate" type="date" value="${escapeHtml(purchasesUiState.expiryDate)}" required>`)}
                  ` : `
                    <div class="field full"><p class="row-meta" style="margin:0">Este item (${escapeHtml(selectedProd?.name || 'Embalagem')}) não expira e não exige lote ou data de validade FEFO.</p></div>
                  `}
                  ${field('Local Físico de Armazenamento:', 'purchase-item-location', `<select id="purchase-item-location" name="storageLocation">${storageOptsHtml}</select>`, true)}
                </div>

                ${shelfEval.isExpired ? `
                  <div class="divergence-box" style="margin-top:10px">
                    <strong>⛔ BLOQUEIO SANITÁRIO: Produto com validade vencida (${shelfEval.daysRemaining} dias)! Recuse o lote imediatamente.</strong>
                  </div>
                ` : shelfEval.isShortShelfLife ? `
                  <div class="alert-banner-amber" style="margin-top:10px">
                    <strong>⚠️ Atenção: Validade curta (${shelfEval.daysRemaining} dias restantes — política mínima segura: ${shelfEval.minSafeDays} dias). Risco de vencimento antes do giro médio da confeitaria! Deseja aceitar este lote mesmo assim?</strong>
                    <label class="check-pill" style="background:var(--surface);padding:8px 12px">
                      <input type="checkbox" id="purchase-accept-short-life" name="acceptShortShelfLife" value="1" ${purchasesUiState.acceptShortShelfLife ? 'checked' : ''}>
                      <span><strong>Sim, desejo aceitar este lote com validade curta sob ciência da gestão (Ex.: uso imediato em OP hoje)</strong></span>
                    </label>
                  </div>
                ` : ''}
              </div>

              <div class="form-actions" style="margin-top:12px">
                <button type="submit" class="btn secondary">[ ${purchasesUiState.editingLineId ? 'SALVAR ALTERAÇÃO DO ITEM' : '+ ADICIONAR ITEM À NOTA'} ]</button>
              </div>
            </form>
          </div>

          <!-- 3. CARDS DE CONFERÊNCIA DOS ITENS DESTA ENTRADA -->
          <div class="subpanel" style="margin:0">
            <h3 class="subpanel-title" style="margin-bottom:10px">3. CARDS DE CONFERÊNCIA DOS ITENS DESTA ENTRADA (Mobile Touch + Etiqueta de Lote)</h3>
            <div class="catalog-cards-list">
              ${cardsHtml}
            </div>

            ${anomalyNoticeBlockHtml}

            <div class="code-generator-banner" style="margin-top:14px">
              <div class="code-generator-label" style="margin-bottom:4px">RESUMO FÍSICO E CONTÁBIL DA ENTRADA:</div>
              <div class="code-generator-row">
                <span class="code-generator-label">Itens: <strong>${lines.length} linha${lines.length === 1 ? '' : 's'}</strong> | Volume Aceito no Estoque: <strong>${escapeHtml(volumeSummaryText)}</strong></span>
                <strong class="code-generator-display">Líquido Aceito: ${money(totalAcceptedNet)}</strong>
              </div>
              ${totalRefusedAbatement > 0 ? `
                <div class="code-generator-row" style="margin-top:4px">
                  <span class="code-generator-label">Valor Bruto NF: ${money(totalInvoicedGross)}</span>
                  <span class="code-generator-db"><strong style="color:#FCA5A5">Glosa / Valor a Abater (Falta/Avaria): - ${money(totalRefusedAbatement)}</strong></span>
                </div>
              ` : ''}
            </div>

            <!-- 4. INTEGRAÇÃO FINANCEIRA (GERAÇÃO AUTOMÁTICA DE CONTAS A PAGAR) -->
            <form id="purchase-finalize-receipt-form" style="margin-top:14px">
              <div class="subpanel" style="margin:0 0 14px;background:var(--surface)">
                <h3 class="subpanel-title">4. INTEGRAÇÃO FINANCEIRA (Geração Automática de Título no Contas a Pagar)</h3>
                <div class="form-grid" style="margin-top:8px">
                  ${field('Condição de Pagamento *:', 'purchase-fin-terms', `<select id="purchase-fin-terms" name="paymentTermsDays">${selectOptions([
                    ['15', '1x Boleto p/ 15 dias (Gera Contas a Pagar em aberto)'],
                    ['28', '1x Boleto p/ 28 dias (Gera Contas a Pagar em aberto)'],
                    ['7', '1x Boleto p/ 7 dias (Gera Contas a Pagar em aberto)'],
                    ['0', 'PIX / À Vista (Lança como liquidado no Caixa)']
                  ], String(purchasesUiState.paymentTermsDays ?? 15))}</select>`)}
                  ${field('Data de Vencimento do Título *:', 'purchase-fin-due', `<input id="purchase-fin-due" name="payableDueDate" type="date" value="${escapeHtml(purchasesUiState.payableDueDate || addDays(purchasesUiState.receivedAt, 15))}" required>`)}
                </div>

                ${totalRefusedAbatement > 0 ? `
                  <div style="margin-top:10px">
                    <label style="display:block;font-size:12px;font-weight:700;color:var(--label-ink);margin-bottom:6px">Tratamento Financeiro da Recusa Parcial (${money(totalRefusedAbatement)}):</label>
                    <div style="display:grid;gap:8px">
                      <label class="check-pill" style="padding:10px 12px">
                        <input type="radio" name="divergenceFinancePolicy" value="net_accepted" ${purchasesUiState.divergenceFinancePolicy !== 'gross_with_rebate_alert' ? 'checked' : ''}>
                        <span><strong>(•) Ajustar Contas a Pagar para o Valor Líquido Aceito (${money(totalAcceptedNet)}) — abater ${money(totalRefusedAbatement)} já na duplicata</strong></span>
                      </label>
                      <label class="check-pill" style="padding:10px 12px">
                        <input type="radio" name="divergenceFinancePolicy" value="gross_with_rebate_alert" ${purchasesUiState.divergenceFinancePolicy === 'gross_with_rebate_alert' ? 'checked' : ''}>
                        <span><strong>( ) Manter Valor Bruto da NF (${money(totalInvoicedGross)}) com Alerta de Abatimento / NF Devolução / Cashback pendente de ${money(totalRefusedAbatement)}</strong></span>
                      </label>
                    </div>
                  </div>
                ` : `
                  <p class="inline-hint" style="margin:8px 0 0">--&gt; Ao concluir, será gerado automaticamente o título de <strong>1x de ${money(totalAcceptedNet)}</strong> no <strong>Contas a Pagar</strong> com vencimento em <strong>${friendlyDate(purchasesUiState.payableDueDate || addDays(purchasesUiState.receivedAt, 15))}</strong>.</p>
                `}
              </div>

              <div class="form-actions" style="justify-content:space-between">
                <button type="button" class="btn secondary" data-action="purchase-cancel-receipt">[ CANCELAR ENTRADA ]</button>
                <button type="submit" class="btn">[ [V] CONCLUIR ENTRADA, GERAR CONTAS A PAGAR &amp; LIBERAR OPs ]</button>
              </div>
            </form>
          </div>
        </div>`
      )}
    </div>`;
  }

  function renderPurchasesTab2PendingOcs() {
    const ocs = Array.isArray(state.purchaseOrders) ? state.purchaseOrders : [];

    const cardsHtml = ocs.length ? ocs.map((oc) => {
      const isReceived = oc.status === 'RECEBIDA';
      const itemsHtml = (oc.items || []).map((it) =>
        `<div style="font-size:13px;padding:3px 0"><strong>-&gt; ${escapeHtml(it.productName)}:</strong> ${escapeHtml(it.summaryText || `Comprar ${it.packagesQty}× ${it.unitCode}`)}</div>`
      ).join('');

      return `<article class="catalog-item-card" style="border-left:5px solid ${isReceived ? 'var(--green,#15803d)' : 'var(--amber,#b45309)'}">
        <div class="catalog-card-header">
          <div class="catalog-card-title">
            <span class="catalog-card-code">${escapeHtml(oc.code)}</span> :: ${escapeHtml(oc.title)}
          </div>
          <span class="tag ${isReceived ? 'green' : 'orange'}">[ STATUS: ${escapeHtml(oc.status || 'AGUARDANDO')} ]</span>
        </div>
        <div class="catalog-card-meta">
          Data de Emissão: <strong>${escapeHtml(oc.issuedAtLabel || 'Hoje às 08:30')}</strong> | Previsão de Entrega: <strong>${escapeHtml(oc.expectedDeliveryLabel || 'Hoje até 14:00')}</strong> | Fornecedor Sugerido: <strong>${escapeHtml(oc.supplierName || 'Atacadão Distribuidora de Alimentos Ltda')}</strong>
        </div>
        <div class="catalog-card-sub" style="margin-top:6px">
          <div style="font-weight:700;font-size:12px;color:var(--label-ink);margin-bottom:4px">Itens Requisitados pelo Sistema (Motor de Déficit PCP Via Direta):</div>
          ${itemsHtml}
        </div>
        <div class="catalog-card-actions" style="margin-top:10px">
          <button type="button" class="btn small" data-action="purchase-pull-oc-to-tab1" data-id="${escapeHtml(oc.id)}">[ [v] RECEBER ESTA ORDEM AGORA (Puxar p/ Aba 1 · Cross-Docking) ]</button>
          <button type="button" class="btn small secondary" data-action="purchase-print-oc" data-id="${escapeHtml(oc.id)}">[ Imprimir Pedido Compra ]</button>
        </div>
      </article>`;
    }).join('') : empty('Nenhuma Ordem de Compra pendente no momento.');

    return `<div class="products-single-col">
      ${panel(
        'ABA 2: [ ORDENS DE COMPRA PENDENTES / GERAÇÃO PCP ]',
        '(i) Ordens de compra geradas automaticamente pelo motor de cálculo de déficit da Via Direta do PCP. Ao receber a OC-00042, a OP-00128 é automaticamente desbloqueada na cozinha (Cross-Docking Interno).',
        `<div class="catalog-cards-list">
          ${cardsHtml}
        </div>`
      )}
    </div>`;
  }

  function renderPurchasesTab3History() {
    const purchasesList = Array.isArray(state.purchases) ? state.purchases : [];
    const search = (purchasesUiState.historySearch || '').trim().toLowerCase();
    const filter = purchasesUiState.historyFilter || 'all';

    const filtered = purchasesList.filter((p) => {
      if (filter === 'paid' && !p.paid) return false;
      if (filter === 'open' && p.paid) return false;
      if (!search) return true;
      return (
        String(p.invoiceNumber || '').toLowerCase().includes(search) ||
        String(p.supplierName || '').toLowerCase().includes(search) ||
        String(p.itemsSummary || '').toLowerCase().includes(search) ||
        String(p.labelsSummary || '').toLowerCase().includes(search)
      );
    });

    const cardsHtml = filtered.length ? filtered.map((p) => {
      const isExpanded = purchasesUiState.expandedHistoryId === p.id;
      const mode = purchasesUiState.expandedHistoryMode;
      let drawerHtml = '';
      if (isExpanded) {
        if (mode === 'cost_mirror') {
          drawerHtml = `<div class="subpanel" style="margin-top:10px;background:var(--surface)">
            <h4 style="margin:0 0 6px;font-size:13px">📊 Espelho do Custo Médio Ponderado (CMP na UEP):</h4>
            <p class="row-meta" style="margin:0">${escapeHtml(p.costMirrorSummary || p.itemsSummary || 'Custo médio recalculado na UEP (g, ml, un) com 6 casas decimais.')}</p>
          </div>`;
        } else if (mode === 'labels') {
          drawerHtml = `<div class="subpanel" style="margin-top:10px;background:var(--surface)">
            <h4 style="margin:0 0 6px;font-size:13px">🏷️ Etiquetas de Rastreabilidade &amp; Pós-Abertura ANVISA:</h4>
            <p class="row-meta" style="margin:0 0 8px">${escapeHtml(p.labelsSummary || 'Etiquetas térmicas geradas com Lote do Fabricante, Data de Recebimento e Validade Pós-Abertura.')}</p>
            <button type="button" class="btn small" data-page="labels">[ Abrir Central de Etiquetas ANVISA &amp; Fracionamento ↗ ]</button>
          </div>`;
        } else {
          drawerHtml = `<div class="subpanel" style="margin-top:10px;background:var(--surface)">
            <h4 style="margin:0 0 6px;font-size:13px">📋 Detalhes da Nota Fiscal (${escapeHtml(p.invoiceNumber)}):</h4>
            <p class="row-meta" style="margin:0">${escapeHtml(p.itemsSummary || 'Itens convertidos na fronteira de entrada para g, ml e un.')}</p>
            ${p.anomalyNotice ? `<pre style="margin:8px 0 0;padding:8px;border:1px dashed #DC2626;border-radius:8px;font-size:11.5px;white-space:pre-wrap">${escapeHtml(p.anomalyNotice)}</pre>` : ''}
          </div>`;
        }
      }

      return `<article class="catalog-item-card">
        <div class="catalog-card-header">
          <div class="catalog-card-title">
            <span class="catalog-card-code">${escapeHtml(p.invoiceNumber)}</span> :: ${escapeHtml(p.supplierName)} | Recebido em: <strong>${friendlyDate(p.receivedAt)}</strong> | Valor Aceito: <strong>${money(p.totalAmount)}</strong>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${p.rebateAmount > 0 ? `<span class="tag red">Glosa/Abatimento: ${money(p.rebateAmount)}</span>` : ''}
            <span class="tag ${p.paid ? 'green' : 'orange'}">${p.paid ? 'Liquidado' : `Contas a Pagar (${friendlyDate(p.dueDate)})`}</span>
          </div>
        </div>
        <div class="catalog-card-meta">
          Itens: <strong>${escapeHtml(p.itemsHeadline || `${p.itemsCount || 1} insumo(s) convertido(s) na UEP`)}</strong> | <strong>${escapeHtml(p.fefoSummary || 'Lotes registrados no FEFO')}</strong>
        </div>
        ${drawerHtml}
        <div class="catalog-card-actions" style="margin-top:8px">
          <button type="button" class="btn small secondary" data-action="purchase-history-inspect" data-id="${escapeHtml(p.id)}" data-mode="details">[ Ver Detalhes da Nota ]</button>
          <button type="button" class="btn small secondary" data-action="purchase-history-inspect" data-id="${escapeHtml(p.id)}" data-mode="cost_mirror">[ Espelho do Custo Médio ]</button>
          <button type="button" class="btn small secondary" data-action="purchase-history-inspect" data-id="${escapeHtml(p.id)}" data-mode="labels">[ Imprimir Etiqueta de Lote ]</button>
        </div>
      </article>`;
    }).join('') : empty('Nenhuma nota fiscal encontrada para o filtro informado.');

    const stockLots = (Array.isArray(state.stockLots) ? state.stockLots : []).slice().sort((a, b) =>
      String(a.expiryDate || '9999-12-31').localeCompare(String(b.expiryDate || '9999-12-31'))
    );
    const lotRows = stockLots.map((lot, idx) => {
      const prod = currentProduct(lot.productId);
      const code9 = prod ? formatProductCode9(ensureProductCode(prod)) : '—';
      return `<tr>
        <td><strong><code>${escapeHtml(lot.lotCode || 'LOTE')}</code></strong></td>
        <td><code>${escapeHtml(code9)}</code> · <strong>${escapeHtml(prod?.name || 'Insumo')}</strong></td>
        <td>Entrada/Abert.: <strong>${friendlyDate(lot.entryDate)}</strong> → Validade FEFO: <strong>${friendlyDate(lot.expiryDate)}</strong></td>
        <td><strong>${escapeHtml(formatComfortStock(lot.qtyBase, lot.baseUnit || prod?.unit || 'g'))}</strong></td>
        <td>
          <span class="tag ${lot.sourceType === 'fractioning' ? 'orange' : 'green'}">${lot.sourceType === 'fractioning' ? 'ANVISA Pós-Abertura' : `FEFO #${idx + 1}`}</span>
          <span class="row-meta">${escapeHtml(lot.note || '')}</span>
        </td>
      </tr>`;
    });

    return `<div class="products-single-col">
      ${panel(
        'ABA 3: [ HISTÓRICO DE ENTRADAS & RASTREABILIDADE DE LOTES ]',
        'Consulta e rastreabilidade de notas fiscais recebidas, divergências/glosas, lotes no FEFO e espelho do custo médio ponderado.',
        `<div class="catalog-toolbar" style="margin-bottom:14px">
          <div class="catalog-toolbar-search">
            <input type="search" id="purchase-history-search" value="${escapeHtml(purchasesUiState.historySearch)}" placeholder="Buscar por número de NF, fornecedor ou lote...">
            <select id="purchase-history-filter" aria-label="Filtrar Histórico de Notas">
              ${selectOptions([
                ['all', 'Filtros: Todas as Notas'],
                ['open', 'Em Aberto no Contas a Pagar'],
                ['paid', 'Liquidadas / Pagas']
              ], filter)}
            </select>
          </div>
        </div>

        <div class="catalog-cards-list">
          ${cardsHtml}
        </div>

        <div style="margin-top:20px">
          <h3 class="subpanel-title" style="margin-bottom:8px">LOTES ATIVOS DE FORNECEDORES, FRACIONAMENTOS ANVISA E PRODUÇÃO (FEFO):</h3>
          ${table(['Lote / Sub-Lote', 'Código / Item', 'Entrada → Validade FEFO', 'Saldo na UEP', 'Regime / Local'], lotRows, 'Nenhum lote ativo registrado.')}
        </div>`
      )}
    </div>`;
  }

  function renderPurchases() {
    const activeTab = purchasesUiState.activeTab || 'receive';
    const pendingOcsCount = (Array.isArray(state.purchaseOrders) ? state.purchaseOrders : []).filter((o) => o.status !== 'RECEBIDA').length;

    const tabsNavHtml = `
      <nav class="products-tabs-bar" aria-label="Navegação de Compras e Recebimento">
        <button type="button" class="products-tab-btn ${activeTab === 'receive' ? 'is-active' : ''}" data-action="switch-purchases-tab" data-tab="receive">
          <span class="tab-title">RECEBER MERCADORIA</span>
          <span class="tab-sub">(Tri-Modal: XML · Manual · OCR)</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'pending_ocs' ? 'is-active' : ''}" data-action="switch-purchases-tab" data-tab="pending_ocs">
          <span class="tab-title">ORDENS PENDENTES (PCP)</span>
          <span class="tab-sub">(Aguardando Entrega: ${pendingOcsCount})</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'history' ? 'is-active' : ''}" data-action="switch-purchases-tab" data-tab="history">
          <span class="tab-title">HISTÓRICO DE NOTAS &amp; LOTES</span>
          <span class="tab-sub">(Consulta, Glosas &amp; Etiquetas)</span>
        </button>
      </nav>`;

    let activeContentHtml = '';
    if (activeTab === 'pending_ocs') activeContentHtml = renderPurchasesTab2PendingOcs();
    else if (activeTab === 'history') activeContentHtml = renderPurchasesTab3History();
    else activeContentHtml = renderPurchasesTab1Receive();

    return `${pageHeading('KITCHEN :: COMPRAS & ALMOXARIFADO > COMPRAS E RECEBIMENTO', 'Recebimento Tri-Modal (XML, Manual e OCR), Divergências, Validade Segura, Cross-Docking e Contas a Pagar', 'Conferência real de doca: registre faltas/avarias com glosa automática, receba alerta amarelo de validade curta, desbloqueie OPs instantaneamente e imprima etiquetas de lote ANVISA.')}
      ${tabsNavHtml}
      ${activeContentHtml}`;
  }

  // ====================================================================================================
  // NOVA ROTINA: ETIQUETAS INTERNAS DE LOTE, LAYOUTS & FRACIONAMENTO PÓS-ABERTURA (ANVISA RDC 216)
  // ====================================================================================================
  function renderLabelsTab1Fractioning() {
    const prodList = (state.products || []).filter((p) => p.movesStock !== false);
    const selectedProd = currentProduct(labelsUiState.selectedProductId) ||
      currentProduct('ingredient-sugar-25kg') ||
      prodList[0];
    const uep = (selectedProd?.unit || 'g').toLowerCase();

    const lotsForProd = (state.stockLots || []).filter((l) => l.productId === selectedProd?.id);
    const activeLot = lotsForProd.find((l) => l.id === labelsUiState.selectedStockLotId) || lotsForProd[0];
    const supplierLotCode = activeLot?.lotCode || `LOTE-${(selectedProd?.shortAlias || 'FORN').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}-01`;
    const receivedDate = activeLot?.entryDate || isoToday();
    const originalExpiry = activeLot?.expiryDate || addDays(isoToday(), 180);

    const totalQty = Math.max(1, Number(labelsUiState.totalFractionQty) || (selectedProd?.id === 'ingredient-sugar-25kg' ? 25000 : 1000));
    const containersCount = Math.max(1, Number(labelsUiState.containersCount) || 5);
    const perContainerQty = Number((totalQty / containersCount).toFixed(2));
    const secondaryDays = Math.max(1, Number(labelsUiState.secondaryDays) || 30);
    const secondaryExpiry = computeSecondaryAnvisaExpiry(isoToday(), secondaryDays, originalExpiry);

    const layouts = Array.isArray(state.labelLayouts) ? state.labelLayouts : [];
    const selectedLayout = layouts.find((l) => l.id === labelsUiState.selectedLayoutId) || layouts[1] || layouts[0];
    const operatorName = user?.name || user?.email || 'Maria Confeiteira';

    const samplePreviewLabel = {
      layoutId: selectedLayout?.id || 'layout-anvisa-60x40',
      productCode9: selectedProd ? formatProductCode9(ensureProductCode(selectedProd)) : '01.00.00025',
      productName: `${selectedProd?.name || 'Insumo'} (${labelsUiState.containerType || 'Pote'} #1/${containersCount})`,
      supplierLot: supplierLotCode,
      subLotCode: `FRAC-${supplierLotCode.slice(-6)}-01`,
      qtyFormatted: `${formatComfortStock(perContainerQty, uep)} / recipiente`,
      receivedDate,
      openedDate: isoToday(),
      originalExpiryDate: originalExpiry,
      secondaryExpiryDate: secondaryExpiry,
      storageLocation: labelsUiState.destinationLocation,
      operator: operatorName,
      copies: containersCount
    };

    const prodOptsHtml = prodList.map((p, idx) => {
      const c9 = formatProductCode9(ensureProductCode(p, idx + 1));
      return `<option value="${escapeHtml(p.id)}"${p.id === selectedProd?.id ? ' selected' : ''}>${escapeHtml(c9)} - ${escapeHtml(p.name)} (Saldo: ${escapeHtml(formatComfortStock(p.stock, p.unit))})</option>`;
    }).join('');

    const presetOptsHtml = ANVISA_CONSERVATION_PRESETS.map((pr) =>
      `<option value="${escapeHtml(pr.id)}" data-days="${pr.days}"${pr.id === labelsUiState.conservationPreset ? ' selected' : ''}>${escapeHtml(pr.label)}</option>`
    ).join('');

    const layoutOptsHtml = layouts.map((ly) =>
      `<option value="${escapeHtml(ly.id)}"${ly.id === selectedLayout?.id ? ' selected' : ''}>${escapeHtml(ly.name)}</option>`
    ).join('');

    const origLocOpts = STORAGE_LOCATIONS_LIST.map((loc) =>
      `<option value="${escapeHtml(loc)}"${loc === labelsUiState.originLocation ? ' selected' : ''}>${escapeHtml(loc)}</option>`
    ).join('');
    const destLocOpts = STORAGE_LOCATIONS_LIST.map((loc) =>
      `<option value="${escapeHtml(loc)}"${loc === labelsUiState.destinationLocation ? ' selected' : ''}>${escapeHtml(loc)}</option>`
    ).join('');

    return `<div class="products-single-col">
      ${panel(
        'ABA 1: [ FRACIONAMENTO, PÓS-ABERTURA ANVISA & MOVIMENTAÇÃO INTERNA ]',
        'Regra de Ouro da ANVISA (RDC 216): Ao abrir uma caixa/sacaria fechada e transferir para potes herméticos, bisnagas ou caixas organizadoras, o insumo assume a Validade Secundária Pós-Abertura.',
        `<form id="anvisa-fractioning-form">
          <div class="stack" style="gap:16px">
            <div class="prototype-note" style="margin:0">
              <span aria-hidden="true">🛡️</span>
              <span><strong>Exemplos Práticos Prontos:</strong> Sacaria de Açúcar de 25 kg dividida em 5 potes plásticos de 5 kg, Leite Condensado transferido para bisnagas de bancada ou Chocolate Nobre 54% derretido/fracionado.</span>
            </div>

            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">1. INSUMO DE ORIGEM &amp; OPERAÇÃO DE BANCADA</h3>
              <div class="form-grid" style="margin-top:8px">
                ${field('Insumo / Embalagem Primária Aberta *:', 'frac-product', `<select id="frac-product" name="productId" required>${prodOptsHtml}</select>`, true)}
                ${field('Tipo de Movimentação Interna *:', 'frac-op-type', `<select id="frac-op-type" name="operationType">${selectOptions([
                  ['fractioning', 'Abertura + Fracionamento em Potes / Bisnagas / Caixas Organizadoras'],
                  ['opening', 'Abertura Simples da Embalagem Original (Etiqueta Pós-Abertura)'],
                  ['transfer', 'Movimentação / Transferência entre Almoxarifado e Cozinha']
                ], labelsUiState.operationType)}</select>`, true)}
                ${field('Lote Original do Fornecedor:', 'frac-supplier-lot', `<input id="frac-supplier-lot" name="supplierLot" value="${escapeHtml(supplierLotCode)}" required>`)}
                ${field('Validade Original Fechada:', 'frac-orig-expiry', `<input id="frac-orig-expiry" name="originalExpiryDate" type="date" value="${escapeHtml(originalExpiry)}" required>`)}
                ${field(`Quantidade Total Manipulada (${uep}) *:`, 'frac-total-qty', `<input id="frac-total-qty" name="totalFractionQty" type="number" min="1" step="0.01" value="${totalQty}" required>`)}
                ${field('Nº de Potes / Etiquetas a Gerar *:', 'frac-containers-count', `<input id="frac-containers-count" name="containersCount" type="number" min="1" max="100" step="1" value="${containersCount}" required><span class="inline-hint">Cada etiqueta sairá com <strong>${escapeHtml(formatComfortStock(perContainerQty, uep))}</strong></span>`)}
                ${field('Recipiente de Destino:', 'frac-container-type', `<select id="frac-container-type" name="containerType">${selectOptions([
                  ['Pote Plástico Hermético', 'Pote Plástico Hermético'],
                  ['Bisnaga Dosadora Cozinha', 'Bisnaga Dosadora Cozinha'],
                  ['Caixa Organizadora Vedada', 'Caixa Organizadora Vedada'],
                  ['Cuba Gastronorm (GN) c/ Filme', 'Cuba Gastronorm (GN) c/ Filme']
                ], labelsUiState.containerType)}</select>`)}
                ${field('Layout da Etiqueta Térmica:', 'frac-layout-select', `<select id="frac-layout-select" name="layoutId">${layoutOptsHtml}</select>`)}
              </div>
            </div>

            <div class="subpanel" style="margin:0;border-left:4px solid var(--amber,#b45309)">
              <h3 class="subpanel-title">2. VALIDADE SECUNDÁRIA PÓS-ABERTURA (ANVISA) &amp; ENDEREÇAMENTO</h3>
              <div class="form-grid" style="margin-top:8px">
                ${field('Regra de Conservação Pós-Abertura *:', 'frac-conservation-preset', `<select id="frac-conservation-preset" name="conservationPreset">${presetOptsHtml}</select>`, true)}
                ${field('Prazo Pós-Abertura (Dias):', 'frac-secondary-days', `<input id="frac-secondary-days" name="secondaryDays" type="number" min="1" max="365" value="${secondaryDays}" required>`)}
                ${field('Data Limite de Consumo Calculada (ANVISA):', 'frac-calc-expiry', `<div class="tag orange" style="font-size:14px;padding:10px 12px;width:100%">USO ATÉ: <strong>${friendlyDate(secondaryExpiry)}</strong> (Trava: nunca ultrapassa a validade original)</div>`)}
                ${field('Local de Origem (Saída):', 'frac-origin-loc', `<select id="frac-origin-loc" name="originLocation">${origLocOpts}</select>`)}
                ${field('Local de Destino na Cozinha (Entrada):', 'frac-dest-loc', `<select id="frac-dest-loc" name="destinationLocation">${destLocOpts}</select>`)}
              </div>
            </div>

            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title" style="margin-bottom:8px">3. PRÉ-VISUALIZAÇÃO EM TEMPO REAL DA ETIQUETA TÉRMICA (${containersCount} cópia${containersCount > 1 ? 's' : ''}):</h3>
              <div style="max-width:360px">
                ${renderThermalLabelCardHtml(samplePreviewLabel, selectedLayout)}
              </div>
            </div>

            <div class="form-actions" style="justify-content:space-between">
              <button type="button" class="btn secondary" data-action="labels-load-choc-example">[ 🍫 Carregar Exemplo Chocolate Nobre Derretido ]</button>
              <button type="submit" class="btn">[ 🏷️ REGISTRAR FRACIONAMENTO, ATUALIZAR SUB-LOTE &amp; GERAR ${containersCount} ETIQUETA(S) ]</button>
            </div>
          </div>
        </form>`
      )}
    </div>`;
  }

  function renderLabelsTab2Layouts() {
    const layouts = Array.isArray(state.labelLayouts) ? state.labelLayouts : [];
    const editingLayout = layouts.find((l) => l.id === labelsUiState.editingLayoutId) || layouts[0];

    const layoutCardsHtml = layouts.map((ly) => `
      <article class="catalog-item-card" style="${ly.id === editingLayout?.id ? 'border:2px solid var(--accent)' : ''}">
        <div class="catalog-card-header">
          <div class="catalog-card-title">
            <span class="catalog-card-code">${escapeHtml(ly.dimensions)}</span> :: ${escapeHtml(ly.name)}
          </div>
          ${ly.isDefault ? '<span class="tag green">Padrão Recebimento</span>' : '<span class="tag">Homologado ANVISA</span>'}
        </div>
        <div class="catalog-card-sub">${escapeHtml(ly.usage || 'Etiqueta térmica de rastreabilidade interna')}</div>
        <div class="catalog-card-actions">
          <button type="button" class="btn small secondary" data-action="labels-select-edit-layout" data-id="${escapeHtml(ly.id)}">[ Configurar Campos / Visualizar ]</button>
          <button type="button" class="btn small secondary" data-action="labels-set-default-layout" data-id="${escapeHtml(ly.id)}">[ Definir como Padrão da Doca ]</button>
        </div>
      </article>
    `).join('');

    const demoPreview = {
      productCode9: '01.00.00001',
      productName: 'Leite Condensado Integral 395g',
      supplierLot: 'LOTE-NESTLE-9482B',
      subLotCode: 'FRAC-9482B-01',
      qtyFormatted: '1.200 g (Bisnaga #1)',
      receivedDate: isoToday(),
      openedDate: isoToday(),
      originalExpiryDate: '2027-08-15',
      secondaryExpiryDate: addDays(isoToday(), 5),
      storageLocation: 'Geladeira de Apoio Produção',
      operator: user?.name || 'Operador Cozinha'
    };

    return `<div class="products-single-col">
      ${panel(
        'ABA 2: [ CRIADOR E CONFIGURADOR DE LAYOUTS DE ETIQUETAS ]',
        'Personalize os campos impressos nas etiquetas compactas de recebimento (doca), fracionamento pós-abertura (ANVISA RDC 216) e caixas organizadoras.',
        `<div class="stack" style="gap:16px">
          <div class="catalog-cards-list">
            ${layoutCardsHtml}
          </div>

          <div class="subpanel" style="margin:0">
            <h3 class="subpanel-title">EDITOR DE LAYOUT :: ${escapeHtml(editingLayout?.name || 'Modelo')}</h3>
            <form id="label-layout-save-form">
              <input type="hidden" name="editingLayoutId" value="${escapeHtml(editingLayout?.id || '')}">
              <div class="form-grid" style="margin-top:8px">
                ${field('Nome do Layout *:', 'lbl-layout-name', `<input id="lbl-layout-name" name="name" required value="${escapeHtml(editingLayout?.name || '')}">`)}
                ${field('Dimensão da Bobina Térmica *:', 'lbl-layout-dim', `<select id="lbl-layout-dim" name="dimensions">${selectOptions([
                  ['50×30 mm', '50×30 mm (Compacta 1 Coluna — Zebra/Elgin)'],
                  ['60×40 mm', '60×40 mm (Padrão ANVISA RDC 216)'],
                  ['80×50 mm', '80×50 mm (Caixa Organizadora / Expedição)']
                ], editingLayout?.dimensions || '60×40 mm')}</select>`)}
              </div>

              <div style="margin-top:12px">
                <label style="display:block;font-size:12px;font-weight:700;color:var(--label-ink);margin-bottom:8px">Campos Exibidos na Etiqueta:</label>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px">
                  <label class="check-pill"><input type="checkbox" data-layout-toggle="showCode9" name="showCode9" ${editingLayout?.showCode9 ? 'checked' : ''}><span>Código 9 Dígitos (XX.XX.XXXXX)</span></label>
                  <label class="check-pill"><input type="checkbox" data-layout-toggle="showSupplierLot" name="showSupplierLot" ${editingLayout?.showSupplierLot !== false ? 'checked' : ''}><span>Lote do Fornecedor / Sub-Lote</span></label>
                  <label class="check-pill"><input type="checkbox" data-layout-toggle="showReceivedDate" name="showReceivedDate" ${editingLayout?.showReceivedDate !== false ? 'checked' : ''}><span>Data de Recebimento</span></label>
                  <label class="check-pill"><input type="checkbox" data-layout-toggle="showOpenedDate" name="showOpenedDate" ${editingLayout?.showOpenedDate ? 'checked' : ''}><span>Data de Abertura / Manipulação</span></label>
                  <label class="check-pill"><input type="checkbox" data-layout-toggle="showSecondaryExpiry" name="showSecondaryExpiry" ${editingLayout?.showSecondaryExpiry !== false ? 'checked' : ''}><span>Data Limite Pós-Abertura (Destaque)</span></label>
                  <label class="check-pill"><input type="checkbox" data-layout-toggle="showOriginalExpiry" name="showOriginalExpiry" ${editingLayout?.showOriginalExpiry ? 'checked' : ''}><span>Validade Original Fechada</span></label>
                  <label class="check-pill"><input type="checkbox" data-layout-toggle="showStorageLocation" name="showStorageLocation" ${editingLayout?.showStorageLocation !== false ? 'checked' : ''}><span>Local de Armazenamento</span></label>
                  <label class="check-pill"><input type="checkbox" data-layout-toggle="showOperator" name="showOperator" ${editingLayout?.showOperator ? 'checked' : ''}><span>Responsável Técnico / Operador</span></label>
                </div>
              </div>

              <div style="margin-top:14px">
                <h4 style="margin:0 0 8px;font-size:12.5px">PRÉ-VISUALIZAÇÃO DO LAYOUT SELECIONADO:</h4>
                <div style="max-width:360px">
                  ${renderThermalLabelCardHtml(demoPreview, editingLayout)}
                </div>
              </div>

              <div class="form-actions" style="margin-top:14px;justify-content:space-between">
                <button type="submit" name="saveAsNew" value="1" class="btn secondary">[ + Salvar Como Novo Layout ]</button>
                <button type="submit" name="saveAsNew" value="0" class="btn">[ Salvar Alterações neste Layout ]</button>
              </div>
            </form>
          </div>
        </div>`
      )}
    </div>`;
  }

  function renderLabelsTab3Queue() {
    const queue = Array.isArray(state.printedLabels) ? state.printedLabels : [];
    const filter = labelsUiState.queueFilter || 'all';
    const filtered = queue.filter((lbl) => {
      if (filter === 'receipt') return lbl.sourceType === 'receipt';
      if (filter === 'fractioning') return lbl.sourceType === 'fractioning';
      if (filter === 'production') return lbl.sourceType === 'production';
      return true;
    });

    const cardsGridHtml = filtered.length
      ? `<div class="anvisa-label-grid">
          ${filtered.map((lbl) => `
            <div>
              ${renderThermalLabelCardHtml(lbl)}
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
                <span class="tag ${lbl.sourceType === 'fractioning' ? 'orange' : 'green'}">${lbl.sourceType === 'production' ? 'Saída Produção (02/04)' : lbl.sourceType === 'fractioning' ? 'Fracionamento ANVISA (01)' : 'Recebimento Doca'} · ${lbl.copies || 1} cópia(s)</span>
                <button type="button" class="btn small secondary" data-action="labels-print-one" data-id="${escapeHtml(lbl.id)}">[ 🖨️ Imprimir ]</button>
              </div>
            </div>
          `).join('')}
        </div>`
      : empty('Nenhuma etiqueta na fila de impressão.');

    return `<div class="products-single-col">
      ${panel(
        'ABA 3: [ FILA DE IMPRESSÃO TÉRMICA & HISTÓRICO DE ETIQUETAS ]',
        'Imprima etiquetas avulsas ou dispare toda a fila de lote/fracionamento para impressora térmica (50×30mm, 60×40mm ou 80×50mm).',
        `<div class="catalog-toolbar" style="margin-bottom:14px">
          <div class="catalog-toolbar-actions" style="justify-content:space-between;width:100%">
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn small ${filter === 'all' ? '' : 'secondary'}" data-action="labels-filter-queue" data-filter="all">Todas (${queue.length})</button>
              <button type="button" class="btn small ${filter === 'receipt' ? '' : 'secondary'}" data-action="labels-filter-queue" data-filter="receipt">Recebimento Doca</button>
              <button type="button" class="btn small ${filter === 'fractioning' ? '' : 'secondary'}" data-action="labels-filter-queue" data-filter="fractioning">Fracionamento (01)</button>
              <button type="button" class="btn small ${filter === 'production' ? '' : 'secondary'}" data-action="labels-filter-queue" data-filter="production">Saída Produção (02/04)</button>
            </div>
            <button type="button" class="btn small" data-action="labels-print-all">[ 🖨️ Imprimir Fila Completa (${filtered.length}) ]</button>
          </div>
        </div>
        ${cardsGridHtml}`
      )}
    </div>`;
  }

  function renderLabels() {
    const activeTab = labelsUiState.activeTab || 'fractioning';
    const layoutsCount = Array.isArray(state.labelLayouts) ? state.labelLayouts.length : 3;
    const queueCount = Array.isArray(state.printedLabels) ? state.printedLabels.length : 0;

    const tabsNavHtml = `
      <nav class="products-tabs-bar" aria-label="Navegação de Etiquetas ANVISA e Fracionamento">
        <button type="button" class="products-tab-btn ${activeTab === 'fractioning' ? 'is-active' : ''}" data-action="switch-labels-tab" data-tab="fractioning">
          <span class="tab-title">FRACIONAMENTO &amp; PÓS-ABERTURA</span>
          <span class="tab-sub">(Validade Secundária ANVISA)</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'layouts' ? 'is-active' : ''}" data-action="switch-labels-tab" data-tab="layouts">
          <span class="tab-title">LAYOUTS DE ETIQUETAS</span>
          <span class="tab-sub">(${layoutsCount} Modelos Térmicos)</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'queue' ? 'is-active' : ''}" data-action="switch-labels-tab" data-tab="queue">
          <span class="tab-title">FILA DE IMPRESSÃO</span>
          <span class="tab-sub">(${queueCount} Etiquetas Geradas)</span>
        </button>
      </nav>`;

    let activeContentHtml = '';
    if (activeTab === 'layouts') activeContentHtml = renderLabelsTab2Layouts();
    else if (activeTab === 'queue') activeContentHtml = renderLabelsTab3Queue();
    else activeContentHtml = renderLabelsTab1Fractioning();

    return `${pageHeading('KITCHEN :: PRODUÇÃO E ESTOQUE > ETIQUETAS ANVISA, LAYOUTS & FRACIONAMENTO', 'Validade Secundária Pós-Abertura (RDC 216), Fracionamento de Sacarias/Caixas e Impressão Térmica', 'Quando um insumo sai da embalagem original fechada para potes herméticos ou bisnagas, perde a validade da caixa e assume automaticamente a Validade Secundária Pós-Abertura.')}
      ${tabsNavHtml}
      ${activeContentHtml}`;
  }

  function renderMovements() {
    const titularName = user?.name || user?.email || 'Titular da conta';
    const activeUsers = (Array.isArray(state.users) ? state.users : []).filter((u) => u.status !== 'Inativo');
    const operatorOptions = [
      [titularName, `${titularName} (Titular)`],
      ...activeUsers.map((u) => [u.name, `${u.name} (${u.jobTitle || 'Operador'})`])
    ];
    const allMovements = Array.isArray(state.inventoryMovements) ? state.inventoryMovements : [];
    const countByType = (types) => allMovements.filter((m) => types.includes(m.type)).length;
    const firstProduct = state.products[0];
    const firstPkgs = ensureProductPackagings(firstProduct);

    const mroProducts = state.products.filter((p) => p.kind === 'mro_consumable' || p.typeCode === '08' || p.isInternalMro);
    const firstMro = mroProducts.find((p) => p.id === 'mro-vinyl-gloves') || mroProducts[0];
    const mroBulletins = Array.isArray(state.mroBulletins) ? state.mroBulletins : [];

    const stockLots = (Array.isArray(state.stockLots) ? state.stockLots : []).slice().sort((a, b) =>
      String(a.expiryDate || '9999-12-31').localeCompare(String(b.expiryDate || '9999-12-31'))
    );

    const lotRows = stockLots.map((lot, idx) => {
      const prod = currentProduct(lot.productId);
      const code9 = prod ? formatProductCode9(ensureProductCode(prod)) : '—';
      const daysRemaining = Math.ceil((new Date(`${lot.expiryDate}T12:00:00`) - new Date(`${isoToday()}T12:00:00`)) / 86400000);
      const statusBadge = daysRemaining < 0
        ? '<span class="tag red">⛔ Vencido</span>'
        : daysRemaining <= 7
          ? `<span class="tag orange">⚠️ Usar Primeiro (FEFO #${idx + 1} · ${daysRemaining}d)</span>`
          : `<span class="tag green">FEFO #${idx + 1} (${daysRemaining} dias restantes)</span>`;
      return `<tr>
        <td><strong><code>${escapeHtml(lot.lotCode || 'LOTE')}</code></strong><br><span class="row-meta">${lot.sourceType === 'production' ? '🥣 Gerado na OP (Produção)' : '🛒 Entrada Compra (Rótulo Fornecedor)'}</span></td>
        <td><code>${escapeHtml(code9)}</code> · <strong>${escapeHtml(prod?.name || 'Item')}</strong></td>
        <td>Entrada/Prod.: <strong>${friendlyDate(lot.entryDate)}</strong><br>Validade: <strong>${friendlyDate(lot.expiryDate)}</strong></td>
        <td><strong>${escapeHtml(formatComfortStock(lot.qtyBase, lot.baseUnit || prod?.unit || 'g'))}</strong></td>
        <td>${statusBadge}<br><span class="row-meta">${escapeHtml(lot.note || '')}</span></td>
      </tr>`;
    });

    const mroRows = mroBulletins.map((bul) => {
      const prod = currentProduct(bul.productId);
      const code9 = prod ? formatProductCode9(ensureProductCode(prod)) : '08.00.00002';
      return `<tr>
        <td>${friendlyDate(bul.date)}<br><span class="row-meta">Resp.: ${escapeHtml(bul.operator || titularName)}</span></td>
        <td><code>${escapeHtml(code9)}</code> · <strong>${escapeHtml(prod?.name || 'Consumível MRO')}</strong></td>
        <td>${bul.method === 'periodic_inventory' ? '<span class="tag orange">Inventário Periódico (Contagem)</span>' : '<span class="tag">Baixa de Caixa/Pacote Fechado</span>'}</td>
        <td><code>EI (${number(bul.openingStock, 0)}) + Compras (${number(bul.purchasesInPeriod, 0)}) − Contagem (${number(bul.finalPhysicalCount, 0)}) = <strong>${number(bul.consumedQty, 0)} un</strong></code></td>
        <td><strong>${money(bul.totalExpense)}</strong><br><span class="row-meta">${escapeHtml(bul.turnoverNote || '')}</span></td>
      </tr>`;
    });

    const movementRows = allMovements.slice(0, 150).map((movement) => {
      const delta = Number(movement.quantityDelta);
      const prod = currentProduct(movement.productId);
      const code9 = prod ? formatProductCode9(ensureProductCode(prod)) : '—';
      const baseUnit = movement.baseUnit || movement.unit || prod?.unit || 'g';
      const commUnit = movement.commercialUnit || (movement.purchaseQuantity ? (prod?.purchaseUnit || 'emb.') : baseUnit);
      const commQty = movement.commercialQty ?? movement.purchaseQuantity ?? Math.abs(delta);
      const factorUsed = movement.factorUsed ?? (movement.purchaseQuantity && Number(movement.purchaseQuantity) > 0 ? Math.abs(delta) / Number(movement.purchaseQuantity) : 1);
      const commUnitValue = movement.commercialUnitValue ?? 0;
      const baseUnitCost = movement.baseUnitCost ?? computeBaseUnitCost(prod);

      const snapshotCommercialHtml = `<strong>${number(commQty, 3)} × ${escapeHtml(commUnit)}</strong><br><span class="row-meta">Fator usado: <code>${number(factorUsed, 3)}</code>${commUnitValue > 0 ? ` · Val. Com.: ${money(commUnitValue)}` : ''}</span>`;
      const snapshotBaseHtml = `<span class="tag ${delta < 0 ? 'orange' : 'green'}">${delta > 0 ? '+' : ''}${escapeHtml(formatComfortStock(delta, baseUnit))}</span><br><span class="row-meta">Custo base: <code>${escapeHtml(formatBaseCost6(baseUnitCost, baseUnit))}</code></span>`;

      return `<tr>
        <td>${escapeHtml(new Date(movement.createdAt).toLocaleString('pt-BR'))}</td>
        <td><code>${escapeHtml(code9)}</code><br><strong>${escapeHtml(movement.productName || productName(movement.productId))}</strong></td>
        <td><span class="tag">${escapeHtml(movementLabels[movement.type] || movement.type)}</span></td>
        <td>${snapshotCommercialHtml}</td>
        <td>${snapshotBaseHtml}</td>
        <td><strong>${escapeHtml(formatComfortStock(movement.balanceAfter, baseUnit))}</strong><br><span class="row-meta">${escapeHtml(movement.reason || '—')}${movement.operator ? ` · Resp.: ${escapeHtml(movement.operator)}` : ''}</span></td>
      </tr>`;
    });

    const commentMroBulletinHtml = `
      <p style="margin:0 0 6px"><strong>Controladoria de Consumíveis MRO (08 · Luvas, Toucas, Detergente):</strong></p>
      <ul>
        <li>Consumíveis que não vão no produto final <strong>nunca</strong> entram na ficha técnica do brigadeiro.</li>
        <li><strong>Via 1 — Equação de Inventário Periódico:</strong><br><code>Consumo do Mês = Estoque Inicial + Entradas (Compras) − Contagem Física Final</code>.<br>Ex.: Luvas: 100 no dia 01 + 100 compradas no dia 20 − 60 contadas no fim = <strong>140 luvas consumidas</strong>.</li>
        <li><strong>Via 2 — Baixa por Pacote/Caixa Fechada:</strong> Ao abrir uma caixa de 100 luvas para a bancada, dá-se baixa total da caixa como despesa operacional (CIF).</li>
      </ul>`;

    const movementForm = inventoryReadOnly ? '' : panel(
      '1. Entrada de Compra (c/ Validade do Rótulo FEFO) ou Ajuste de Inventário',
      'Para insumos comprados (01 e 05), quem define a validade é o fabricante: informe a Data de Validade impressa na embalagem no momento da entrada para ordenar os lotes pelo FEFO.',
      `<form id="movement-form"><div class="form-grid">
        ${field('Item do catálogo (9 dígitos)', 'movement-product', `<select id="movement-product" name="productId" required>${productOptions('any')}</select>`, true)}
        ${field('Tipo de movimento', 'movement-type', `<select id="movement-type" name="type">${selectOptions([
          ['receipt', 'Recebimento de Compra (Converte Embalagem → Base + Registra Lote e Validade do Fabricante FEFO)'],
          ['tasting_sample', 'Saída para Degustação / Cortesia / Amostra de Noivos (Baixa estoque → Custo Marketing)'],
          ['byproduct_entry', 'Entrada de Subproduto / Refugo Reaproveitável (03 → Farelo de Bolo / Caldo)'],
          ['loan_return', 'Movimentação de Guarda / Devolução de Comodato (11 → Bandejas e Acervo)'],
          ['adjustment', 'Ajuste físico de inventário (Direto na Unidade-Base)']
        ], 'receipt')}</select>`)}
        ${field('Responsável pela movimentação', 'movement-operator', `<select id="movement-operator" name="operator">${selectOptions(operatorOptions, titularName)}</select>`)}
        <div id="receipt-fields" class="field full"><div class="form-grid">
          ${field('Embalagem de compra (1:N cadastradas no produto)', 'movement-packaging', `<select id="movement-packaging" name="packagingId">${firstPkgs.map((pk) => `<option value="${escapeHtml(pk.id)}" data-factor="${Number(pk.factor)}" data-label="${escapeHtml(pk.label)}">${escapeHtml(pk.label)} (fator ${number(pk.factor, 3)})</option>`).join('')}<option value="custom">Outra embalagem / Reduflação (informar ao lado)</option></select>`)}
          ${field('Unidade comercial na NF', 'movement-commercial-unit', `<input id="movement-commercial-unit" name="commercialUnit" value="${escapeHtml(firstPkgs[0]?.label || firstProduct?.purchaseUnit || 'UN')}" required maxlength="40">`)}
          ${field('Fator de entrada na nota (editável p/ reduflação)', 'movement-factor', `<input id="movement-factor" name="factorUsed" type="number" min="0.001" step="0.001" value="${Number(firstPkgs[0]?.factor || firstProduct?.conversion || 1)}" required>`)}
          ${field('Quantidade comercial comprada', 'purchase-quantity', '<input id="purchase-quantity" name="purchaseQuantity" type="number" min="0.001" step="0.001" value="1" required>')}
          ${field('Data de Validade impressa no rótulo do fabricante (Lote FEFO)', 'movement-expiry-date', `<input id="movement-expiry-date" name="expiryDate" type="date" value="${addDays(isoToday(), 30)}">`, false, 'Validade de Mercadoria Comprada', '<p style="margin:0">Quem compra não determina a validade da mercadoria comprada — apenas constata a data impressa pelo fabricante na embalagem ao dar entrada no lote.</p>')}
          ${field('Código do Lote na embalagem (opcional)', 'movement-lot-code', '<input id="movement-lot-code" name="lotCode" maxlength="30" placeholder="Ex.: LOTE-FORN-104">')}
          ${field('Valor TOTAL do item na NF c/ frete e impostos (R$)', 'movement-total-value', '<input id="movement-total-value" name="totalItemValue" type="number" min="0" step="0.01" placeholder="Ex.: 165.00" required><span class="inline-hint" id="movement-cost-preview">Qtd Base = Qtd Compra × Fator · Custo Base = Valor Total ÷ Qtd Base</span>', true)}
        </div></div>
        <div id="adjustment-fields" class="field full" hidden><div class="form-grid">
          ${field('Natureza / Direção no estoque', 'movement-direction', `<select id="movement-direction" name="direction">${selectOptions([
            ['in', 'Entrada (+ Adicionar ao saldo na unidade-base)'],
            ['out', 'Saída (- Consumo, baixa ou ajuste negativo na unidade-base)']
          ], 'in')}</select>`)}
          ${field('Quantidade na unidade-base (g, mL ou UN)', 'movement-quantity', '<input id="movement-quantity" name="qty" type="number" min="0.001" step="0.001">')}
        </div></div>
        ${field('Motivo / documento / observação', 'movement-reason', '<input id="movement-reason" name="reason" required maxlength="160" placeholder="Ex.: NF 1420 · Lote validade fabricante conferida">', true)}
      </div><div class="form-actions"><button class="btn" type="submit">Confirmar entrada: Gravar Lote FEFO + Snapshot no Kardex</button></div></form>`
    );

    const mroBulletinForm = inventoryReadOnly ? '' : panel(
      '2. Boletim de Consumo e Giro Periódico de Consumíveis MRO (08 · Luvas, Toucas, Limpeza)',
      'Apure o consumo de itens que não entram em ficha técnica por Contagem de Inventário Periódico (EI + Compras − Contagem Final) ou Baixa de Caixa/Pacote Fechado.',
      `<form id="mro-bulletin-form"><div class="form-grid">
        ${field('Consumível Operacional / MRO (Tipo 08)', 'mro-product', `<select id="mro-product" name="productId" required>${mroProducts.map((p) => `<option value="${escapeHtml(p.id)}"${p.id === firstMro?.id ? ' selected' : ''}>[${escapeHtml(formatProductCode9(ensureProductCode(p)))}] ${escapeHtml(p.name)} (Saldo atual: ${number(p.stock, 0)} ${escapeHtml(p.unit)})</option>`).join('')}</select>`, true, 'Lógica de Baixa de Consumíveis MRO', commentMroBulletinHtml)}
        ${field('Método de apuração do boletim', 'mro-method', `<select id="mro-method" name="method">${selectOptions([
          ['periodic_inventory', 'Via 1 · Equação de Inventário Periódico: Consumo = Estoque Inicial + Compras − Contagem Física Final'],
          ['closed_pack_writeoff', 'Via 2 · Baixa Total de Pacote / Caixa Fechada aberta para uso (ex.: 1 Caixa c/ 100 luvas)']
        ], 'periodic_inventory')}</select>`, true)}
        ${field('Estoque Inicial do período (Un/ml)', 'mro-opening', `<input id="mro-opening" name="openingStock" type="number" min="0" step="1" value="${Number(firstMro?.openingStockMonth ?? 100)}" required>`)}
        ${field('+ Entradas (Compras no período, ex.: +100 no dia 20)', 'mro-purchases', `<input id="mro-purchases" name="purchasesInPeriod" type="number" min="0" step="1" value="${Number(firstMro?.purchasedStockMonth ?? 100)}" required>`)}
        ${field('− Contagem Física Final no armário (0 p/ baixa total)', 'mro-final-count', '<input id="mro-final-count" name="finalPhysicalCount" type="number" min="0" step="1" value="60" required>')}
        ${field('Período analisado (dias p/ cálculo de giro)', 'mro-days', '<input id="mro-days" name="periodDays" type="number" min="1" max="365" value="20" required>')}
      </div>
      <div class="form-actions"><button class="btn secondary" type="submit">Emitir Boletim de Consumo MRO (Ajustar Saldo + Lançar Despesa CIF)</button></div></form>`
    );

    return `${pageHeading('Produção e estoque · Gestão de Lotes FEFO, Boletim de Consumíveis MRO e Kardex', 'Movimentações de estoque, validade FEFO e boletim MRO', 'Registra a validade do fabricante na entrada de compras (FEFO), calcula automaticamente a validade dos itens produzidos na cozinha e apura o consumo periódico de luvas/limpeza (MRO 08).')}
      <div class="grid metrics">
        ${metric('Lotes Ativos (FEFO)', String(stockLots.length), 'Ordenados do vencimento mais próximo ao mais distante')}
        ${metric('Boletins MRO (08)', String(mroBulletins.length), 'Consumo = EI + Compras − Contagem Final')}
        ${metric('Entradas e Recebimentos', String(countByType(['opening', 'receipt', 'adjustment_in'])), 'Compras c/ snapshot comercial + base')}
        ${metric('Produção e Baixas', String(countByType(['production_in', 'production_out', 'mro_out', 'mro_count_out'])), 'Ordens de produção e boletins MRO')}
      </div>
      <div class="grid section-grid" style="margin-bottom:18px">
        ${movementForm}
        ${mroBulletinForm}
      </div>
      <div class="grid section-grid" style="margin-bottom:18px">
        ${panel('Lotes em Estoque Ordenados por FEFO (First Expire, First Out)', 'Compara lotes comprados (validade impressa pelo fornecedor) e lotes produzidos na cozinha (Data Produção + Dias de Validade).', table(['Lote / Origem', 'Código / Produto', 'Entrada/Prod. → Validade', 'Saldo do Lote', 'Prioridade FEFO'], lotRows, 'Nenhum lote com validade registrada.'))}
        ${panel('Histórico de Boletins de Consumo e Giro de Consumíveis (08 · MRO)', 'Exemplo das Luvas: 100 início do mês + 100 dia 20 − contagem física = consumo real apropriado em CIF.', table(['Data / Resp.', 'Consumível MRO (08)', 'Método', 'Equação (EI + Compras − Contagem)', 'Custo CIF e Giro'], mroRows, 'Nenhum boletim MRO emitido.'))}
      </div>
      ${panel('Kardex Geral com Snapshot Imutável (Comercial vs Núcleo Base)', 'Mesmo que o fornecedor mude a embalagem no futuro, o histórico antigo permanece auditável.', table(['Data / Hora', 'Código / Item', 'Operação', 'Snapshot Comercial (Original)', 'Snapshot Base (Padronizado)', 'Saldo Final (Confortável) / Motivo'], movementRows, 'Nenhuma movimentação registrada no estoque.'), '<button type="button" class="btn small secondary" data-page="purchases">Importar NF com OCR ↗</button>')}`;
  }

  function findEquivalencesForIngredient(productId) {
    const list = Array.isArray(state.equivalences) ? state.equivalences : [];
    return list.filter((eq) => eq.primaryProductId === productId);
  }

  const recipesUiState = {
    activeTab: 'catalog', // 'catalog' | 'editor'
    editingRecipeId: null,
    catalogSearch: '',
    catalogStatusFilter: 'all', // 'all' | 'ok' | 'draft' | 'provisional'
    expandedSubstitutesIdx: null,
    pendingSaveMode: 'ok',
    draftRecipe: null
  };

  const RECIPE_CULINARY_MEASURES = [
    { id: 'can_395g', label: 'Lata 395g', factor: 395, uep: 'g' },
    { id: 'base_g', label: 'Gramas (g)', factor: 1, uep: 'g' },
    { id: 'base_ml', label: 'Mililitros (ml)', factor: 1, uep: 'ml' },
    { id: 'tbsp_20g', label: 'Colher Sopa (20g)', factor: 20, uep: 'g' },
    { id: 'cup_240ml', label: 'Xícara Chá (240ml)', factor: 240, uep: 'ml' },
    { id: 'cup_120g', label: 'Xícara Farinha (120g)', factor: 120, uep: 'g' },
    { id: 'cup_180g', label: 'Xícara Açúcar (180g)', factor: 180, uep: 'g' },
    { id: 'glass_190ml', label: 'Copo Americano (190ml)', factor: 190, uep: 'ml' },
    { id: 'kilo_1000g', label: 'Quilo (1.000g)', factor: 1000, uep: 'g' },
    { id: 'liter_1000ml', label: 'Litro (1.000ml)', factor: 1000, uep: 'ml' },
    { id: 'base_un', label: 'Unidade (un)', factor: 1, uep: 'un' }
  ];

  function getRecipeMeasureMeta(measureId) {
    return RECIPE_CULINARY_MEASURES.find((m) => m.id === measureId) || RECIPE_CULINARY_MEASURES[1];
  }

  function computeRecipeRawMass(recipe) {
    if (!recipe || !Array.isArray(recipe.items)) return Number(recipe?.rawInputQty) || 0;
    const sum = recipe.items.reduce((acc, it) => {
      const p = currentProduct(it.productId);
      const isPkg = Boolean(it.isPackaging || p?.kind === 'supply' || p?.typeCode === '07');
      if (isPkg) return acc;
      return acc + Number(it.qty || 0);
    }, 0);
    return sum > 0 ? sum : (Number(recipe.rawInputQty) || 0);
  }

  function computeRecipeCookedWeight(recipe) {
    if (!recipe) return 200;
    if (Number(recipe.cookedExpectedWeightG) > 0) return Number(recipe.cookedExpectedWeightG);
    const rawG = computeRecipeRawMass(recipe);
    if (rawG > 0 && Number.isFinite(Number(recipe.cookingLossPercent))) {
      const loss = Math.min(95, Math.max(0, Number(recipe.cookingLossPercent)));
      return Number((rawG * (1 - loss / 100)).toFixed(2));
    }
    const yieldQ = Math.max(1, Number(recipe.yieldQty) || 1);
    const portionG = Math.max(1, Number(recipe.portionNetWeightG) || 100);
    return Number((yieldQ * portionG).toFixed(2));
  }

  function buildDefaultRecipeDraft(recipe = null) {
    if (recipe) {
      const targetProd = currentProduct(recipe.productId);
      const massItems = (recipe.items || []).filter((it) => {
        const p = currentProduct(it.productId);
        const isPkg = it.isPackaging || p?.kind === 'supply' || p?.typeCode === '07';
        return !isPkg && (!recipe.isAutoGenerated || it.productId !== recipe.productId);
      }).map((it) => ({
        id: makeId(),
        productId: it.productId || 'ingredient-milk',
        inputQty: Number(it.inputQty) || Number(it.qty) || 1,
        inputMeasure: it.inputMeasure || 'base_g',
        qty: Number(it.qty) || 1
      }));

      const pkgItems = (recipe.items || []).filter((it) => {
        const p = currentProduct(it.productId);
        return Boolean(it.isPackaging || p?.kind === 'supply' || p?.typeCode === '07');
      }).map((it) => ({
        id: makeId(),
        productId: it.productId || 'packaging-pote-100ml',
        qty: Number(it.qty) || Number(it.inputQty) || 1
      }));

      const defaultMass = [
        { id: makeId(), productId: 'ingredient-milk', inputQty: 1, inputMeasure: 'can_395g', qty: 395 },
        { id: makeId(), productId: 'ingredient-butter-unsalted', inputQty: 50, inputMeasure: 'base_g', qty: 50 },
        { id: makeId(), productId: 'ingredient-cocoa', inputQty: 50, inputMeasure: 'base_g', qty: 50 }
      ];
      const defaultPkg = [
        { id: makeId(), productId: 'packaging-pote-100ml', qty: 2 },
        { id: makeId(), productId: 'packaging-adesivo-logo', qty: 2 }
      ];
      const useMass = massItems.length ? massItems : defaultMass;
      const cookedG = recipe.isAutoGenerated ? 200 : computeRecipeCookedWeight(recipe);
      const yieldQ = recipe.isAutoGenerated ? 2 : (Number(recipe.yieldQty) || 2);

      return {
        id: recipe.id,
        code: recipe.code || 'RT-00042',
        status: recipe.isAutoGenerated ? 'provisional' : (recipe.status || 'ok'),
        isAutoGenerated: Boolean(recipe.isAutoGenerated),
        productId: recipe.productId || targetProd?.id || 'finished-brigadeiro-pote-3un',
        name: recipe.isAutoGenerated ? `Massa Base ${recipe.name}` : (recipe.name || 'Massa Base Brigadeiro de Panela - Rendimento 2 Potes'),
        cookedExpectedWeightG: cookedG,
        cookingTimeMinutes: Number(recipe.cookingTimeMinutes) || 15,
        prepTimeMinutes: Number(recipe.prepTimeMinutes) || 20,
        equipment: recipe.equipment || 'Fogão Industrial Boca 2',
        yieldQty: yieldQ,
        yieldUnit: recipe.yieldUnit || targetProd?.unit || 'un',
        massItems: useMass,
        packagingItems: pkgItems.length ? pkgItems : (recipe.isAutoGenerated ? defaultPkg : [])
      };
    }

    return {
      id: '',
      code: nextRecipeCode(),
      status: 'draft',
      isAutoGenerated: false,
      productId: 'finished-brigadeiro-pote-3un',
      name: 'Massa Base Brigadeiro de Panela - Rendimento 2 Potes',
      cookedExpectedWeightG: 200,
      cookingTimeMinutes: 15,
      prepTimeMinutes: 20,
      equipment: 'Fogão Industrial Boca 2',
      yieldQty: 2,
      yieldUnit: 'un',
      massItems: [
        { id: makeId(), productId: 'ingredient-milk', inputQty: 1, inputMeasure: 'can_395g', qty: 395 },
        { id: makeId(), productId: 'ingredient-butter-unsalted', inputQty: 50, inputMeasure: 'base_g', qty: 50 },
        { id: makeId(), productId: 'ingredient-cocoa', inputQty: 50, inputMeasure: 'base_g', qty: 50 }
      ],
      packagingItems: [
        { id: makeId(), productId: 'packaging-pote-100ml', qty: 2 },
        { id: makeId(), productId: 'packaging-adesivo-logo', qty: 2 }
      ]
    };
  }

  function ensureDraftRecipe() {
    if (!recipesUiState.draftRecipe) {
      const editing = recipesUiState.editingRecipeId
        ? (state.recipes || []).find((r) => r.id === recipesUiState.editingRecipeId)
        : null;
      recipesUiState.draftRecipe = buildDefaultRecipeDraft(editing);
    }
    return recipesUiState.draftRecipe;
  }

  function recipeCost(recipe) {
    if (!recipe || !Array.isArray(recipe.items)) return 0;
    return recipe.items.reduce((sum, item) => {
      const product = currentProduct(item.productId);
      if (!product) return sum;
      return sum + Number(item.qty || 0) * computeBaseUnitCost(product);
    }, 0);
  }

  function computeDraftLiveMetrics(draft) {
    let rawMassTotalG = 0;
    let massCostTotal = 0;
    (draft.massItems || []).forEach((item) => {
      const measureMeta = getRecipeMeasureMeta(item.inputMeasure);
      const inputQty = Math.max(0, Number(item.inputQty) || 0);
      const convertedQty = Number((inputQty * measureMeta.factor).toFixed(2));
      item.qty = convertedQty;
      rawMassTotalG += convertedQty;
      const prod = currentProduct(item.productId);
      if (prod) {
        massCostTotal += convertedQty * computeBaseUnitCost(prod);
      }
    });

    let pkgCostTotal = 0;
    (draft.packagingItems || []).forEach((pkg) => {
      const q = Math.max(0, Number(pkg.qty) || 0);
      const prod = currentProduct(pkg.productId);
      if (prod) {
        pkgCostTotal += q * computeBaseUnitCost(prod);
      }
    });

    const cookedWeightG = Math.max(0.01, Number(draft.cookedExpectedWeightG) || 200);
    const cookingFactor = rawMassTotalG > 0 ? (cookedWeightG / rawMassTotalG) : 1;
    const cookingLossPct = rawMassTotalG > 0 ? ((1 - cookingFactor) * 100) : 0;
    const yieldUnits = Math.max(1, Number(draft.yieldQty) || 1);
    const portionNetWeightG = cookedWeightG / yieldUnits;
    const massCostPerUnit = massCostTotal / yieldUnits;
    const pkgCostPerUnit = pkgCostTotal / yieldUnits;
    const totalBatchCost = massCostTotal + pkgCostTotal;
    const unitTheoreticalCost = totalBatchCost / yieldUnits;

    return {
      rawMassTotalG,
      cookedWeightG,
      cookingFactor,
      cookingLossPct,
      yieldUnits,
      portionNetWeightG,
      massCostTotal,
      massCostPerUnit,
      pkgCostTotal,
      pkgCostPerUnit,
      totalBatchCost,
      unitTheoreticalCost
    };
  }

  function formatFcVariationText(cookingFactor, cookingLossPct) {
    const fcStr = cookingFactor.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
    if (cookingLossPct >= 0) {
      return `FATOR DE COCÇÃO CALCULADO (FC):  ${fcStr} (Perda por Evaporação/Raspagem: ${cookingLossPct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%)`;
    }
    const gainPct = Math.abs(cookingLossPct);
    return `FATOR DE COCÇÃO CALCULADO (FC):  ${fcStr} (Ganho por Hidratação/Absorção: +${gainPct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%)`;
  }

  function updateRecipeEditorLiveDom() {
    const draft = recipesUiState.draftRecipe;
    if (!draft) return;
    const m = computeDraftLiveMetrics(draft);

    draft.massItems.forEach((item, idx) => {
      const cell = document.querySelector(`[data-mass-uep-cell="${idx}"]`);
      if (cell) {
        const measureMeta = getRecipeMeasureMeta(item.inputMeasure);
        cell.textContent = `= ${item.qty.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${measureMeta.uep}`;
      }
    });

    draft.packagingItems.forEach((pkg, idx) => {
      const cell = document.querySelector(`[data-pkg-per-unit-cell="${idx}"]`);
      if (cell) {
        const prod = currentProduct(pkg.productId);
        const uep = (prod?.unit || 'un').toLowerCase();
        const perUnit = (Number(pkg.qty) || 0) / m.yieldUnits;
        const fmt = Number.isInteger(Number(perUnit.toFixed(2)))
          ? perUnit.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
          : perUnit.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        cell.textContent = `${fmt} ${uep} / unid.`;
      }
    });

    const rawSummaryEl = document.getElementById('recipe-raw-mass-summary');
    if (rawSummaryEl) {
      rawSummaryEl.innerHTML = `--&gt; PESO TOTAL DA MASSA CRUA: <strong>${m.rawMassTotalG.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} g</strong>`;
    }

    const fcTitleEl = document.getElementById('recipe-fc-title-text');
    if (fcTitleEl) {
      fcTitleEl.textContent = formatFcVariationText(m.cookingFactor, m.cookingLossPct);
    }

    const portionBadgeEl = document.getElementById('recipe-portion-weight-badge');
    if (portionBadgeEl) {
      portionBadgeEl.textContent = `unidades de venda de ${m.portionNetWeightG.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 1 })}g cada`;
    }

    const costBoxEl = document.getElementById('recipe-cost-summary-box');
    if (costBoxEl) {
      costBoxEl.innerHTML = `
        <div class="recipe-cost-row">
          <span>Custo Total dos Insumos de Massa:</span>
          <span><strong>${money(m.massCostTotal)}</strong> <span class="row-meta">(${money(m.massCostPerUnit)} por porção)</span></span>
        </div>
        <div class="recipe-cost-row">
          <span>Custo Total das Embalagens e Rótulos:</span>
          <span><strong>${money(m.pkgCostTotal)}</strong> <span class="row-meta">(${money(m.pkgCostPerUnit)} por porção)</span></span>
        </div>
        <div class="recipe-cost-total">
          <span>CUSTO TEÓRICO POR UNIDADE DE VENDA:</span>
          <span>${money(m.unitTheoreticalCost)} <small style="font-weight:500;color:var(--muted)">por unidade montada (Lote: ${money(m.totalBatchCost)})</small></span>
        </div>`;
    }
  }

  function renderRecipesTab1Catalog() {
    const allRecipes = Array.isArray(state.recipes) ? state.recipes : [];
    const search = (recipesUiState.catalogSearch || '').trim().toLowerCase();
    const statusFilter = recipesUiState.catalogStatusFilter || 'all';

    const filtered = allRecipes.filter((rec, idx) => {
      const isAuto = Boolean(rec.isAutoGenerated || rec.status === 'provisional');
      const isDraft = rec.status === 'draft';
      if (statusFilter === 'ok' && (isAuto || isDraft)) return false;
      if (statusFilter === 'draft' && !isDraft) return false;
      if (statusFilter === 'provisional' && !isAuto) return false;
      if (!search) return true;
      const targetProd = currentProduct(rec.productId);
      const targetCode = targetProd ? formatProductCode9(ensureProductCode(targetProd)) : '';
      const recCode = rec.code || `RT-${String(idx + 1).padStart(5, '0')}`;
      return (
        recCode.toLowerCase().includes(search) ||
        String(rec.name || '').toLowerCase().includes(search) ||
        String(targetProd?.name || '').toLowerCase().includes(search) ||
        targetCode.toLowerCase().includes(search)
      );
    });

    const cardsHtml = filtered.length ? filtered.map((recipe, idx) => {
      const recCode = recipe.code || `RT-${String(idx + 1).padStart(5, '0')}`;
      const targetProd = currentProduct(recipe.productId);
      const targetCode = targetProd ? formatProductCode9(ensureProductCode(targetProd)) : '04.00.00000';
      const isAuto = Boolean(recipe.isAutoGenerated || recipe.status === 'provisional');
      const isDraft = recipe.status === 'draft';

      if (isAuto) {
        return `<article class="catalog-item-card" style="border-left:4px solid var(--amber, #b45309)">
          <div class="catalog-card-header">
            <div class="catalog-card-title">
              <span class="catalog-card-code">${escapeHtml(recCode)}</span> :: ${escapeHtml(String(recipe.name || targetProd?.name || 'RECEITA PROVISÓRIA').toUpperCase())}
            </div>
            <span class="tag orange">[ ! FICHA AUTO-GERADA ]</span>
          </div>
          <div class="catalog-card-meta">
            Produto Vinculado: <strong>${escapeHtml(targetCode)} - ${escapeHtml(targetProd?.name || recipe.name)}</strong>
          </div>
          <div class="catalog-card-sub" style="color:var(--amber, #92400e);font-weight:600">
            (i) Atenção: Ficha técnica provisória (1:1). Insumos reais de produção ainda não cadastrados. Se houver venda agora, o sistema dará baixa em 1 unidade direta do próprio produto sem travar o PDV ou o PCP.
          </div>
          <div class="catalog-card-actions">
            <button type="button" class="btn small" data-action="recipe-detail-now" data-id="${escapeHtml(recipe.id)}">[ + Detalhar Receita Agora ]</button>
          </div>
        </article>`;
      }

      const massItems = (recipe.items || []).filter((it) => {
        const p = currentProduct(it.productId);
        return !(it.isPackaging || p?.kind === 'supply' || p?.typeCode === '07');
      });
      const pkgItems = (recipe.items || []).filter((it) => {
        const p = currentProduct(it.productId);
        return Boolean(it.isPackaging || p?.kind === 'supply' || p?.typeCode === '07');
      });
      const totalMassG = computeRecipeRawMass(recipe) || 495;
      const cookedMassG = computeRecipeCookedWeight(recipe);
      const fcVal = totalMassG > 0 ? (cookedMassG / totalMassG) : 1;
      const totalCost = recipeCost(recipe);
      const yieldQty = Math.max(1, Number(recipe.yieldQty) || 2);
      const unitCost = totalCost / yieldQty;
      const portionG = Math.round(cookedMassG / yieldQty);
      const cookMin = Number(recipe.cookingTimeMinutes) || 15;
      const pkgSummary = pkgItems.length
        ? pkgItems.map((pk) => `${number(pk.qty, 0)}× ${currentProduct(pk.productId)?.shortAlias || currentProduct(pk.productId)?.name || 'emb.'}`).join(' + ')
        : 'Sem embalagem 07 vinculada';
      const totalHomologatedSubs = massItems.reduce((acc, it) => acc + findEquivalencesForIngredient(it.productId).length, 0);

      return `<article class="catalog-item-card">
        <div class="catalog-card-header">
          <div class="catalog-card-title">
            <span class="catalog-card-code">${escapeHtml(recCode)}</span> :: ${escapeHtml(String(recipe.name || '').toUpperCase())}
          </div>
          ${isDraft ? '<span class="tag orange">[ 🟡 Rascunho ]</span>' : '<span class="tag green">[ 🟢 Homologada ]</span>'}
        </div>
        <div class="catalog-card-meta">
          Produto Acabado de Venda: <strong>${escapeHtml(targetCode)} - ${escapeHtml(targetProd?.name || 'SKU Venda')}</strong>
        </div>
        <div class="catalog-card-meta">
          Massa Crua: <strong>${number(totalMassG, 0)} g</strong> → Cozida: <strong>${number(cookedMassG, 0)} g</strong> (<code>FC ${fcVal.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}</code> · ${cookMin} min fogo) | Rendimento: <strong>${number(yieldQty, 0)} un de ${portionG}g</strong>
        </div>
        <div class="catalog-card-sub">
          Insumos Reais: <strong>${massItems.length} SKUs</strong> (${totalHomologatedSubs} substitutos homologados na Matriz) | Embalagens (07): <strong>${escapeHtml(pkgSummary)}</strong> | Custo Unitário: <strong>${money(unitCost)}/un</strong> (Lote: ${money(totalCost)})
        </div>
        <div class="catalog-card-actions">
          <button type="button" class="btn small" data-action="recipe-edit" data-id="${escapeHtml(recipe.id)}">[ Abrir / Editar Ficha Técnica ]</button>
          <button type="button" class="btn small secondary" data-action="recipe-simulate-mrp" data-id="${escapeHtml(recipe.id)}">[ Simular Produção / Gargalo ]</button>
          <button type="button" class="btn small danger" data-action="recipe-delete-pin" data-id="${escapeHtml(recipe.id)}">[ 🔐 Excluir Ficha ]</button>
        </div>
      </article>`;
    }).join('') : empty('Nenhuma ficha técnica encontrada para o filtro selecionado.');

    return `<div class="products-single-col">
      ${panel(
        'LISTA DE RECEITAS (SKUs Reais & Equivalência Direta)',
        'Sem itens genéricos abstratos: cada receita aponta diretamente para o SKU real de referência da casa e consulta substitutos homologados na Matriz de Equivalências.',
        `<div class="catalog-toolbar">
          <div class="catalog-toolbar-search">
            <input type="search" id="recipe-catalog-search" value="${escapeHtml(recipesUiState.catalogSearch)}" placeholder="Buscar receita, código RT ou produto de venda...">
            <select id="recipe-status-select" aria-label="Status da Receita">
              ${selectOptions([
                ['all', 'Status: Todas'],
                ['ok', '🟢 Homologadas'],
                ['draft', '🟡 Rascunhos'],
                ['provisional', '[!] Fichas Auto-Geradas (1:1)']
              ], statusFilter)}
            </select>
          </div>
          <div class="catalog-toolbar-actions">
            <button type="button" class="btn small" data-action="recipe-new-blank">[ + Nova Ficha Técnica ]</button>
          </div>
        </div>

        <div class="uep-subtabs" role="tablist" style="margin-bottom:14px">
          <button type="button" class="uep-subtab-btn ${statusFilter === 'all' ? 'is-active' : ''}" data-action="recipe-filter-status" data-status="all">
            ${statusFilter === 'all' ? '(•)' : '( )'} Todas (${allRecipes.length})
          </button>
          <button type="button" class="uep-subtab-btn ${statusFilter === 'ok' ? 'is-active' : ''}" data-action="recipe-filter-status" data-status="ok">
            ${statusFilter === 'ok' ? '(•)' : '( )'} 🟢 Homologadas (${allRecipes.filter((r) => !r.isAutoGenerated && r.status === 'ok').length})
          </button>
          <button type="button" class="uep-subtab-btn ${statusFilter === 'provisional' ? 'is-active' : ''}" data-action="recipe-filter-status" data-status="provisional">
            ${statusFilter === 'provisional' ? '(•)' : '( )'} [!] Auto-Geradas (${allRecipes.filter((r) => r.isAutoGenerated || r.status === 'provisional').length})
          </button>
        </div>

        <div class="catalog-cards-list">
          ${cardsHtml}
        </div>`
      )}
    </div>`;
  }

  function renderRecipesTab2Editor() {
    const draft = ensureDraftRecipe();
    const targetProducts = recipeTargetProducts();
    const rawIngredients = ingredients().filter((p) => {
      const isPkg = p.kind === 'supply' || p.typeCode === '07';
      const u = (p.unit || 'g').toLowerCase();
      return !isPkg && (u === 'g' || u === 'ml');
    });
    const fallbackIngredients = rawIngredients.length ? rawIngredients : ingredients().filter((p) => p.kind !== 'supply' && p.typeCode !== '07');
    const packagingProducts = (state.products || []).filter((p) => p.kind === 'supply' || p.typeCode === '07');

    const targetProductOptionsHtml = targetProducts.map((prod, idx) => {
      const code9 = formatProductCode9(ensureProductCode(prod, idx + 1));
      return `<option value="${escapeHtml(prod.id)}"${prod.id === draft.productId ? ' selected' : ''}>${escapeHtml(code9)} - ${escapeHtml(prod.name)}</option>`;
    }).join('');

    const skuSelectorOptions = (selectedProductId) => fallbackIngredients.map((p, i) => {
      const c9 = formatProductCode9(ensureProductCode(p, i + 1));
      const isSel = selectedProductId === p.id;
      return `<option value="${escapeHtml(p.id)}"${isSel ? ' selected' : ''}>${escapeHtml(c9)} - ${escapeHtml(p.name)}</option>`;
    }).join('');

    const metrics = computeDraftLiveMetrics(draft);

    const massRowsHtml = draft.massItems.map((item, idx) => {
      const selectedSku = currentProduct(item.productId) || fallbackIngredients[0];
      const measureMeta = getRecipeMeasureMeta(item.inputMeasure);
      const inputQty = Number(item.inputQty) || 0;
      const convertedUepQty = Number(item.qty) || 0;
      const equivs = findEquivalencesForIngredient(item.productId);
      const equivCount = equivs.length;
      const equivBadgeLabel = equivCount === 0
        ? '[ Nenhum ]'
        : equivCount === 1
          ? '[ 1 Homologado ]'
          : `[ ${equivCount} Homologados ]`;
      const isExpanded = recipesUiState.expandedSubstitutesIdx === idx;

      const measureOptsHtml = RECIPE_CULINARY_MEASURES
        .filter((m) => m.uep !== 'un')
        .map((m) => `<option value="${escapeHtml(m.id)}"${m.id === item.inputMeasure ? ' selected' : ''}>${escapeHtml(m.label)}</option>`)
        .join('');

      let expandedDrawerHtml = '';
      if (isExpanded) {
        const priCode = selectedSku ? formatProductCode9(ensureProductCode(selectedSku)) : '01.00.00001';
        const subsListHtml = equivs.length ? equivs.map((eq) => {
          const subProd = currentProduct(eq.equivalentProductId);
          if (!subProd) return '';
          const subCode = formatProductCode9(ensureProductCode(subProd));
          const subStock = formatComfortStock(subProd.stock || 0, subProd.unit || 'g');
          const factorNum = Number(eq.factor) || 1;
          const neededSubQty = (convertedUepQty * factorNum).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          return `<div class="row-card" style="padding:8px 11px">
            <div class="row-main">
              <strong class="row-title"><code>${escapeHtml(subCode)}</code> - ${escapeHtml(subProd.name)}</strong>
              <span class="row-meta">Fator: <strong>${factorNum.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}×</strong> (Usa ${neededSubQty} ${escapeHtml(subProd.unit || 'g')} na receita) · ${escapeHtml(eq.technicalNote || 'Substituto direto')}</span>
            </div>
            <span class="tag ${Number(subProd.stock) >= convertedUepQty * factorNum ? 'green' : 'orange'}">Saldo disponível: ${escapeHtml(subStock)}</span>
          </div>`;
        }).join('') : '<span class="row-meta">Nenhum substituto cadastrado na Matriz de Equivalências para este insumo de referência.</span>';

        expandedDrawerHtml = `<tr>
          <td colspan="4" style="padding-top:4px;padding-bottom:12px;background:var(--subpanel-bg)">
            <div class="recipe-substitutes-drawer">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <strong style="font-size:12.5px">Substitutos Homologados para <code>${escapeHtml(priCode)}</code> - ${escapeHtml(selectedSku?.name || 'Insumo')}:</strong>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="btn small secondary" data-action="recipe-open-product-equivalences" data-product-id="${escapeHtml(item.productId)}">[ Configurar na Matriz de Equivalências ↗ ]</button>
                  <button type="button" class="btn small secondary" data-action="recipe-toggle-substitutes" data-index="${idx}">Fechar ×</button>
                </div>
              </div>
              ${subsListHtml}
            </div>
          </td>
        </tr>`;
      }

      return `<tr>
        <td data-cell-label="Insumo de Referência (SKU Real)">
          <select name="massItemProductId_${idx}" data-recipe-draft-mass="${idx}" data-field="productId" aria-label="Insumo de Referência (SKU Real)">
            ${skuSelectorOptions(item.productId)}
          </select>
        </td>
        <td data-cell-label="Quantidade Informada">
          <div style="display:grid;grid-template-columns:92px 1fr;gap:6px;align-items:center">
            <input type="number" name="massItemInputQty_${idx}" data-recipe-draft-mass="${idx}" data-field="inputQty" min="0.001" step="0.001" value="${inputQty}" required>
            <select name="massItemMeasure_${idx}" data-recipe-draft-mass="${idx}" data-field="inputMeasure" aria-label="Medida Culinária / UEP">
              ${measureOptsHtml}
            </select>
          </div>
        </td>
        <td data-cell-label="Conversão UEP">
          <strong><code data-mass-uep-cell="${idx}">= ${convertedUepQty.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${escapeHtml(measureMeta.uep)}</code></strong>
        </td>
        <td data-cell-label="Substitutos">
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            <button type="button" class="btn small ${equivCount > 0 ? 'secondary' : 'secondary'}" style="${equivCount > 0 ? 'border-color:var(--green,#15803d);color:var(--green,#15803d)' : 'opacity:0.8'}" data-action="recipe-toggle-substitutes" data-index="${idx}" title="Clique para ver os SKUs substitutos cadastrados na Matriz de Equivalências">
              ${escapeHtml(equivBadgeLabel)}
            </button>
            <button type="button" class="btn small danger" data-action="recipe-remove-mass-line" data-index="${idx}" title="Remover insumo">[ X ]</button>
          </div>
        </td>
      </tr>${expandedDrawerHtml}`;
    }).join('');

    const pkgRowsHtml = draft.packagingItems.map((pkg, idx) => {
      const selectedPkgProd = currentProduct(pkg.productId) || packagingProducts[0];
      const uepUnit = (selectedPkgProd?.unit || 'un').toLowerCase();
      const pkgQty = Number(pkg.qty) || 1;
      const perUnitQty = pkgQty / metrics.yieldUnits;
      const perUnitText = Number.isInteger(Number(perUnitQty.toFixed(2)))
        ? perUnitQty.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
        : perUnitQty.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

      const pkgOptionsHtml = packagingProducts.map((p, i) => {
        const c9 = formatProductCode9(ensureProductCode(p, i + 1));
        return `<option value="${escapeHtml(p.id)}"${p.id === pkg.productId ? ' selected' : ''}>${escapeHtml(c9)} - ${escapeHtml(p.name)}</option>`;
      }).join('');

      return `<tr>
        <td data-cell-label="Componente Físico (SKU Real)">
          <select name="pkgItemProductId_${idx}" data-recipe-draft-pkg="${idx}" data-field="productId" aria-label="Componente Físico de Embalagem (SKU Real)">
            ${pkgOptionsHtml}
          </select>
        </td>
        <td data-cell-label="Qtd Total p/ o Lote">
          <div style="display:flex;align-items:center;gap:6px">
            <input type="number" name="pkgItemQty_${idx}" data-recipe-draft-pkg="${idx}" data-field="qty" min="0.01" step="0.01" value="${pkgQty}" style="max-width:100px" required>
            <span class="tag">${escapeHtml(uepUnit)}</span>
          </div>
        </td>
        <td data-cell-label="Porção Unidade">
          <strong><code data-pkg-per-unit-cell="${idx}">${escapeHtml(perUnitText)} ${escapeHtml(uepUnit)} / unid.</code></strong>
        </td>
        <td data-cell-label="Ações">
          <button type="button" class="btn small danger" data-action="recipe-remove-pkg-line" data-index="${idx}" title="Remover embalagem">[ X ]</button>
        </td>
      </tr>`;
    }).join('');

    const statusBadgeHtml = draft.isAutoGenerated || draft.status === 'provisional'
      ? '<span class="tag orange">[ ! Ficha Auto-Gerada ]</span>'
      : draft.status === 'draft'
        ? '<span class="tag orange">[ 🟡 Rascunho ]</span>'
        : '<span class="tag green">[ 🟢 Homologada ]</span>';

    return `<div class="products-single-col">
      <!-- NAVEGAÇÃO SUPERIOR -->
      <div class="recipe-top-nav">
        <button type="button" class="btn small secondary" data-action="recipe-back-to-list">[ &lt; Voltar para Lista de Receitas ]</button>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span class="row-meta">Ficha <code>${escapeHtml(draft.code || 'RT')}</code> · Status:</span>
          ${statusBadgeHtml}
        </div>
      </div>

      <form id="recipe-form">
        <input type="hidden" name="editingRecipeId" value="${escapeHtml(draft.id || '')}">
        <input type="hidden" name="recipeCode" value="${escapeHtml(draft.code || '')}">
        <div class="stack" style="gap:16px">

          <!-- [ 1. IDENTIFICAÇÃO & PRODUTO DE VENDA ] -->
          <section class="panel" style="margin:0">
            <h3 class="subpanel-title">[ 1. IDENTIFICAÇÃO &amp; PRODUTO DE VENDA ]</h3>
            <p class="subpanel-subtitle">Vincule a receita diretamente ao SKU real de venda cadastrado no catálogo.</p>
            <div class="form-grid">
              ${field('Produto Acabado de Venda *:', 'recipe-product', `<select id="recipe-product" name="productId" required>${targetProductOptionsHtml}</select>`, true)}
              ${field('Nome da Receita:', 'recipe-name', `<input id="recipe-name" name="name" required maxlength="100" value="${escapeHtml(draft.name)}" placeholder="Ex: Massa Base Brigadeiro de Panela - Rendimento 2 Potes">`, true)}
            </div>
          </section>

          <!-- [ 2. ITENS DE PRODUÇÃO (INSUMOS CRUS DE PANELA) ] -->
          <section class="panel" style="margin:0">
            <h3 class="subpanel-title">[ 2. ITENS DE PRODUÇÃO (INSUMOS CRUS DE PANELA) ]</h3>
            <p class="subpanel-subtitle">Adicione os ingredientes de referência da receita usando SKUs reais. (Calculado estritamente na UEP: <code>g</code> ou <code>ml</code>)</p>
            ${table(['Insumo de Referência (SKU Real)', 'Quantidade Informada', 'Conversão UEP', 'Substitutos'], [massRowsHtml], 'Adicione o primeiro insumo à panela.')}
            <div style="margin-top:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
              <button type="button" class="btn small secondary" data-action="recipe-add-mass-line">[ + Adicionar Insumo à Panela ]</button>
              <div class="tag orange" style="font-size:13.5px;padding:9px 14px" id="recipe-raw-mass-summary">
                --&gt; PESO TOTAL DA MASSA CRUA: <strong>${metrics.rawMassTotalG.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} g</strong>
              </div>
            </div>
          </section>

          <!-- [ 3. RENDIMENTO, COCÇÃO E TEMPO ] -->
          <section class="panel" style="margin:0">
            <h3 class="subpanel-title">[ 3. RENDIMENTO, COCÇÃO E TEMPO ]</h3>
            <p class="subpanel-subtitle">Ponte matemática entre a massa crua que entra na panela e o peso cozido obtido após o fogo.</p>
            <div class="form-grid">
              ${field('Peso Real da Massa Cozida Esperada *:', 'recipe-cooked-weight', `<div style="display:flex;align-items:center;gap:8px"><input id="recipe-cooked-weight" name="cookedExpectedWeightG" type="number" min="1" step="0.01" value="${metrics.cookedWeightG}" required><span class="tag">gramas (g)</span></div>`)}
              ${field('Tempo Estimado de Fogo / Preparo:', 'recipe-cooking-time', `<div style="display:flex;align-items:center;gap:8px"><input id="recipe-cooking-time" name="cookingTimeMinutes" type="number" min="0" max="600" step="1" value="${draft.cookingTimeMinutes}"><span class="tag">minutos</span></div>`)}
            </div>
            <div class="recipe-fc-box" id="recipe-fc-callout">
              <div class="recipe-fc-title" id="recipe-fc-title-text">${escapeHtml(formatFcVariationText(metrics.cookingFactor, metrics.cookingLossPct))}</div>
              <div class="recipe-fc-note">(i) Este fator é a base para o sistema auditar desvios de rendimento nas bateladas reais apontadas no PCP.</div>
            </div>
          </section>

          <!-- [ 4. EMBALAGEM E APRESENTAÇÃO FINAL (POR UNIDADE DE VENDA) ] -->
          <section class="panel" style="margin:0">
            <h3 class="subpanel-title">[ 4. EMBALAGEM E APRESENTAÇÃO FINAL (POR UNIDADE DE VENDA) ]</h3>
            <p class="subpanel-subtitle">Componentes que transformam a massa cozida no produto acabado pronto para entrega (UEP: <code>un</code>).</p>
            <div class="form-grid" style="margin-bottom:12px">
              ${field('Rendimento em Unidades de Venda *:', 'recipe-yield', `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><input id="recipe-yield" name="yieldQty" type="number" min="1" step="1" value="${metrics.yieldUnits}" style="max-width:130px" required><span class="tag green" id="recipe-portion-weight-badge">unidades de venda de ${metrics.portionNetWeightG.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 1 })}g cada</span></div>`, true)}
            </div>
            ${table(['Componente Físico (SKU Real)', 'Qtd Total p/ o Lote', 'Porção Unidade', 'Ações'], [pkgRowsHtml], 'Nenhuma embalagem ou rótulo adicionado para este lote.')}
            <div style="margin-top:12px">
              <button type="button" class="btn small secondary" data-action="recipe-add-pkg-line">[ + Adicionar Embalagem / Descartável ]</button>
            </div>
          </section>

          <!-- [ 5. RESUMO DE CUSTO TEÓRICO DA PORÇÃO (AUTO-CALCULADO) ] -->
          <section class="panel" style="margin:0">
            <h3 class="subpanel-title">[ 5. RESUMO DE CUSTO TEÓRICO DA PORÇÃO (AUTO-CALCULADO) ]</h3>
            <p class="subpanel-subtitle">Calculado em tempo real sobre o custo real da UEP dos SKUs de referência.</p>
            <div class="recipe-cost-box" id="recipe-cost-summary-box">
              <div class="recipe-cost-row">
                <span>Custo Total dos Insumos de Massa:</span>
                <span><strong>${money(metrics.massCostTotal)}</strong> <span class="row-meta">(${money(metrics.massCostPerUnit)} por porção)</span></span>
              </div>
              <div class="recipe-cost-row">
                <span>Custo Total das Embalagens e Rótulos:</span>
                <span><strong>${money(metrics.pkgCostTotal)}</strong> <span class="row-meta">(${money(metrics.pkgCostPerUnit)} por porção)</span></span>
              </div>
              <div class="recipe-cost-total">
                <span>CUSTO TEÓRICO POR UNIDADE DE VENDA:</span>
                <span>${money(metrics.unitTheoreticalCost)} <small style="font-weight:500;color:var(--muted)">por unidade montada (Lote: ${money(metrics.totalBatchCost)})</small></span>
              </div>
            </div>

            <div class="form-actions" style="justify-content:space-between;margin-top:16px">
              <div>
                ${draft.id
                  ? `<button type="button" class="btn danger" data-action="recipe-delete" data-id="${escapeHtml(draft.id)}">[ Excluir Receita ]</button>`
                  : `<button type="button" class="btn secondary" data-action="recipe-back-to-list">[ Cancelar ]</button>`}
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="submit" class="btn secondary" data-action="recipe-set-save-mode" data-save-mode="draft">[ Salvar Rascunho ]</button>
                <button type="submit" class="btn" data-action="recipe-set-save-mode" data-save-mode="ok">[ [V] SALVAR FICHA TÉCNICA ]</button>
              </div>
            </div>
          </section>

        </div>
      </form>
    </div>`;
  }

  function renderRecipes() {
    const activeTab = recipesUiState.activeTab === 'editor' ? 'editor' : 'catalog';
    const contentHtml = activeTab === 'editor'
      ? renderRecipesTab2Editor()
      : renderRecipesTab1Catalog();

    return `${pageHeading('KITCHEN :: PRODUÇÃO E ESTOQUE > FICHA TÉCNICA (RECEITA)', 'Insumos de Referência Reais (g/ml), Fator de Cocção, Embalagens (un) e Equivalência Direta', 'Estrutura linear Mobile-First sem itens genéricos: monte a receita com o SKU padrão da casa, acompanhe o Fator de Cocção e consulte os substitutos homologados com 1 toque.')}
      ${contentHtml}`;
  }

  function computeRecipeTheoreticalMass(recipe, batches = 1) {
    if (!recipe) return 500 * batches;
    if (Number(recipe.rawInputQty) > 0) return Number(recipe.rawInputQty) * batches;
    const sumMass = (recipe.items || []).reduce((acc, it) => {
      const ing = currentProduct(it.productId);
      const u = (ing?.unit || 'g').toLowerCase();
      return (u === 'g' || u === 'ml') ? acc + Number(it.qty || 0) : acc;
    }, 0);
    return (sumMass > 0 ? sumMass : Number(recipe.yieldQty || 1)) * batches;
  }

  const pcpUiState = {
    activeTab: 'queue', // 'queue' | 'simulator' | 'cooking'
    queueFilter: 'all', // 'all' | 'blocked' | 'ready' | 'substitute' | 'in_progress'
    showNewOpModal: false,
    showGlobalPurchaseDrawer: false,
    simulatorProductId: 'finished-brigadeiro-pote-3un',
    simulatorUseBenchDemoStock: true,
    selectedCookingOpId: 'pcp-op-00130',
    cookingRealWeightG: 4210,
    cookingPortionsQty: 29,
    cookingDiscardG: 85,
    cookingDeviationReason: 'Ponto de brigadeiro mais firme (fogão alto)',
    cookingStorageLocation: 'Câmara de Resfriamento A'
  };

  function computeHistoricalCookingStats(recipeId = '') {
    const orders = (Array.isArray(state.productionOrders) ? state.productionOrders : []).filter((o) =>
      (!recipeId || o.recipeId === recipeId) && Number(o.cookingFactor) > 0
    );
    if (!orders.length) {
      return { count: 1, avgFactor: 0.85, avgLossPct: 15.0 };
    }
    const avgFactor = orders.reduce((s, o) => s + Number(o.cookingFactor), 0) / orders.length;
    const avgLossPct = Math.max(0, (1 - avgFactor) * 100);
    return { count: orders.length, avgFactor: Number(avgFactor.toFixed(4)), avgLossPct: Number(avgLossPct.toFixed(2)) };
  }

  function computeAllocatedStockForProduct(productId, excludeOpId = '') {
    const queue = Array.isArray(state.pcpQueue) ? state.pcpQueue : [];
    let allocated = 0;
    queue.forEach((op) => {
      if (op.id === excludeOpId || op.status !== 'in_progress') return;
      const rec = (state.recipes || []).find((r) => r.id === op.recipeId || r.productId === op.productId);
      if (!rec || !Array.isArray(rec.items)) return;
      const yieldQty = Math.max(0.001, Number(rec.yieldQty) || 1);
      const factor = (Number(op.demandUnits) || 1) / yieldQty;
      rec.items.forEach((it) => {
        if (it.productId === productId) {
          allocated += Number(it.qty || 0) * factor;
        }
      });
    });
    return allocated;
  }

  function evaluatePcpOrderMaterials(op) {
    const recipe = (state.recipes || []).find((r) => r.id === op.recipeId) ||
      (state.recipes || []).find((r) => r.productId === op.productId);
    if (!recipe || !Array.isArray(recipe.items)) {
      return { status: 'ready', statusLabel: '🟢 PRONTA', lines: [], purchaseSuggestions: [], bottleneckLine: null };
    }

    const isPoteRecipe = recipe.id === 'recipe-brigadeiro-pote-100ml' || op.productId === 'finished-brigadeiro-pote-3un';
    const yieldQty = Math.max(0.001, Number(recipe.yieldQty) || 1);
    const demandUnits = Math.max(1, Number(op.demandUnits) || 1);

    const lines = recipe.items.map((item) => {
      const prod = currentProduct(item.productId);
      const uep = (prod?.unit || 'g').toLowerCase();
      const isPkg = Boolean(item.isPackaging || prod?.kind === 'supply' || prod?.typeCode === '07');
      const perRecipeQty = Number(item.qty || 0);
      const perSaleUnitQty = isPoteRecipe
        ? (isPkg ? perRecipeQty : (perRecipeQty / yieldQty))
        : (perRecipeQty / yieldQty);
      const grossRequired = uep === 'g' || uep === 'ml'
        ? Math.round(demandUnits * perSaleUnitQty)
        : Math.round(demandUnits * perSaleUnitQty);

      const physicalStock = op.overrideAvailabilities && op.overrideAvailabilities[item.productId] !== undefined
        ? Number(op.overrideAvailabilities[item.productId])
        : Math.max(0, Number(prod?.stock) || 0);
      const allocatedOtherOps = op.overrideAvailabilities && op.overrideAvailabilities[item.productId] !== undefined
        ? 0
        : computeAllocatedStockForProduct(item.productId, op.id);
      const availableReal = Math.max(0, physicalStock - allocatedOtherOps);
      const deficit = Math.max(0, grossRequired - availableReal);

      // Check equivalents if deficit > 0 or if op forces substitute check
      const equivs = findEquivalencesForIngredient(item.productId);
      const viableEquiv = equivs.find((eq) => {
        const alt = currentProduct(eq.equivalentProductId);
        return alt && Number(alt.stock) >= grossRequired * (Number(eq.factor) || 1);
      });

      // Commercial packaging conversion for deficit: Qtd_Compra = CEIL(Delta / Fator_Embalagem)
      let purchaseOrderLine = null;
      if (deficit > 0 && prod) {
        const pkgs = ensureProductPackagings(prod);
        const primaryPkg = pkgs[0] || { label: prod.purchaseUnit || 'UN', factor: Number(prod.conversion) || 1, unitId: '' };
        const pkgFactor = Math.max(1, Number(primaryPkg.factor) || Number(prod.conversion) || 1);
        const packagesToBuy = Math.ceil(deficit / pkgFactor);
        const unitObj = (state.units || []).find((u) => u.id === primaryPkg.unitId);
        const unitCode = unitObj?.code || (item.productId === 'packaging-pote-100ml' ? 'PCT50PT' : item.productId === 'packaging-adesivo-logo' ? 'FL30AD' : 'EMB');
        const friendlyPkgName = item.productId === 'packaging-pote-100ml'
          ? `${packagesToBuy} Pacote${packagesToBuy > 1 ? 's' : ''} c/ 50 potes 100ml (\`${unitCode}\`)`
          : item.productId === 'packaging-adesivo-logo'
            ? `${packagesToBuy} Folha${packagesToBuy > 1 ? 's' : ''} c/ 30 adesivos (\`${unitCode}\`)`
            : `${packagesToBuy}× ${primaryPkg.label} (\`${unitCode}\`)`;

        purchaseOrderLine = {
          productId: prod.id,
          productName: prod.name,
          deficit,
          uep,
          packagesToBuy,
          pkgFactor,
          totalPurchasedBase: packagesToBuy * pkgFactor,
          unitCode,
          friendlyPkgName,
          estimatedCost: packagesToBuy * (Number(primaryPkg.lastTotalValue) || (pkgFactor * computeBaseUnitCost(prod)))
        };
      }

      const displayName = item.productId === 'ingredient-milk'
        ? 'Leite Condensado'
        : item.productId === 'ingredient-cocoa'
          ? 'Achocolatado em Pó'
          : item.productId === 'ingredient-butter-unsalted'
            ? 'Manteiga s/ Sal'
            : item.productId === 'packaging-pote-100ml'
              ? 'Pote Plástico 100ml'
              : item.productId === 'packaging-adesivo-logo'
                ? 'Adesivo Personalizado'
                : (prod?.shortAlias || prod?.name || 'Componente');

      return {
        productId: item.productId,
        displayName,
        uep,
        isPkg,
        grossRequired,
        physicalStock,
        allocatedOtherOps,
        availableReal,
        deficit,
        viableEquiv,
        purchaseOrderLine
      };
    });

    const deficitLines = lines.filter((l) => l.deficit > 0);
    let bottleneckLine = null;
    if (deficitLines.length) {
      bottleneckLine = deficitLines.find((l) => l.productId === 'packaging-pote-100ml') || deficitLines[0];
    }

    let semaphore = 'ready'; // 'ready' (🟢) | 'substitute' (🟡) | 'blocked' (🔴)
    let statusBadgeHtml = '<span class="tag green">[ STATUS: 🟢 PRONTA ]</span>';

    if (op.status === 'in_progress') {
      semaphore = 'in_progress';
      statusBadgeHtml = '<span class="tag orange">[ STATUS: 🔥 EM PRODUÇÃO NA BANCADA ]</span>';
    } else if (deficitLines.length > 0) {
      const allCoveredByEquiv = deficitLines.every((l) => Boolean(l.viableEquiv));
      if (allCoveredByEquiv) {
        semaphore = 'substitute';
        statusBadgeHtml = '<span class="tag orange">[ STATUS: 🟡 REQUER SUBSTITUTO ]</span>';
      } else {
        semaphore = 'blocked';
        statusBadgeHtml = '<span class="tag red">[ STATUS: 🔴 BLOQUEADA ]</span>';
      }
    } else if (op.forceSubstituteWarning) {
      semaphore = 'substitute';
      statusBadgeHtml = '<span class="tag orange">[ STATUS: 🟡 INSUMO SUBSTITUTO ATIVO ]</span>';
    }

    return {
      recipe,
      semaphore,
      statusBadgeHtml,
      lines,
      deficitLines,
      bottleneckLine,
      purchaseSuggestions: deficitLines.map((l) => l.purchaseOrderLine).filter(Boolean)
    };
  }

  function computeInverseTocSimulation(productId = 'finished-brigadeiro-pote-3un') {
    const prod = currentProduct(productId) || currentProduct('finished-brigadeiro-pote-3un') || state.products[0];
    const recipe = (state.recipes || []).find((r) => r.productId === prod?.id) || state.recipes[0];
    if (!recipe || !Array.isArray(recipe.items)) {
      return { product: prod, recipe: null, maxSaleUnits: 0, readyPotsCount: 0, bottleneck: null, rows: [] };
    }

    const isPoteDemo = prod?.id === 'finished-brigadeiro-pote-3un' && pcpUiState.simulatorUseBenchDemoStock;
    const demoBenchStocks = {
      'ingredient-milk': 4800,
      'ingredient-cocoa': 1200,
      'ingredient-butter-unsalted': 500,
      'packaging-tampa-100ml': 150,
      'packaging-pote-100ml': 18,
      'packaging-adesivo-logo': 20
    };

    const yieldQty = Math.max(1, Number(recipe.yieldQty) || 3);
    const rows = recipe.items.map((item) => {
      const ing = currentProduct(item.productId);
      const uep = (ing?.unit || 'g').toLowerCase();
      const isPkg = Boolean(item.isPackaging || ing?.kind === 'supply' || ing?.typeCode === '07');
      const availableStock = isPoteDemo && demoBenchStocks[item.productId] !== undefined
        ? demoBenchStocks[item.productId]
        : Math.max(0, (Number(ing?.stock) || 0) - computeAllocatedStockForProduct(item.productId));

      // Consumo por Unidade de Venda:
      // No exemplo da bancada: Leite Cond. 395g / 3 = 131,67g; Achoc. 80g / 3 = 26,67g; Manteiga 40g / 3 = 13,33g; Embalagens = 3 un por kit
      const consumptionPerSaleUnit = (prod?.id === 'finished-brigadeiro-pote-3un')
        ? (isPkg ? Number(item.qty || 3) : (Number(item.qty || 1) / yieldQty))
        : (Number(item.qty || 1) / yieldQty);

      const capacityUnits = Math.floor(availableStock / Math.max(0.0001, consumptionPerSaleUnit));
      const label = item.productId === 'ingredient-milk'
        ? 'Leite Condensado (g)'
        : item.productId === 'ingredient-cocoa'
          ? 'Achocolatado em Pó (g)'
          : item.productId === 'ingredient-butter-unsalted'
            ? 'Manteiga Sem Sal (g)'
            : item.productId === 'packaging-tampa-100ml'
              ? 'Tampa Pote 100ml (un)'
              : item.productId === 'packaging-pote-100ml'
                ? 'Pote Plástico 100ml (un)'
                : item.productId === 'packaging-adesivo-logo'
                  ? 'Adesivo Redondo Logo (un)'
                  : `${ing?.shortAlias || ing?.name || 'Componente'} (${uep})`;

      return {
        productId: item.productId,
        label,
        fullName: ing?.name || label,
        uep,
        isPkg,
        availableStock,
        consumptionPerSaleUnit,
        capacityUnits
      };
    });

    const minCapacity = rows.length ? Math.min(...rows.map((r) => r.capacityUnits)) : 0;
    rows.forEach((r) => {
      r.isBottleneck = r.capacityUnits === minCapacity;
    });
    const bottleneck = rows.find((r) => r.isBottleneck && r.productId === 'packaging-pote-100ml') ||
      rows.find((r) => r.isBottleneck) ||
      rows[0];

    // Calculate next jump if bottleneck packages are replenished (+1 pacote 50 potes & +1 folha 30 adesivos)
    const afterReplenishCapacities = rows.map((r) => {
      let extra = 0;
      if (r.productId === 'packaging-pote-100ml') extra = 50;
      else if (r.productId === 'packaging-adesivo-logo') extra = 30;
      else if (r.isBottleneck) extra = 50;
      return Math.floor((r.availableStock + extra) / Math.max(0.0001, r.consumptionPerSaleUnit));
    });
    const jumpedCapacity = afterReplenishCapacities.length ? Math.min(...afterReplenishCapacities) : minCapacity;

    return {
      product: prod,
      recipe,
      yieldQty,
      maxSaleUnits: minCapacity,
      readyPotsCount: minCapacity * yieldQty,
      bottleneck,
      jumpedCapacity: Math.max(minCapacity, jumpedCapacity || 22),
      rows
    };
  }

  function renderPcpTab1Queue() {
    const queue = Array.isArray(state.pcpQueue) ? state.pcpQueue : [];
    const filter = pcpUiState.queueFilter || 'all';
    const evaluatedList = queue.map((op) => ({ op, evalResult: evaluatePcpOrderMaterials(op) }));

    const filtered = evaluatedList.filter(({ evalResult }) => {
      if (filter === 'all') return true;
      return evalResult.semaphore === filter;
    });

    const globalPurchaseMap = new Map();
    evaluatedList.forEach(({ evalResult }) => {
      evalResult.purchaseSuggestions.forEach((sug) => {
        const prev = globalPurchaseMap.get(sug.productId);
        if (prev) {
          prev.deficit += sug.deficit;
          prev.packagesToBuy = Math.ceil(prev.deficit / prev.pkgFactor);
          prev.totalPurchasedBase = prev.packagesToBuy * prev.pkgFactor;
        } else {
          globalPurchaseMap.set(sug.productId, { ...sug });
        }
      });
    });
    const globalPurchaseList = [...globalPurchaseMap.values()];

    const newOpModalHtml = pcpUiState.showNewOpModal ? `
      <div class="subpanel" style="margin-bottom:14px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
          <h3 class="subpanel-title">[ + Criar Nova Ordem de Produção (Explosão Automática na UEP) ]</h3>
          <button type="button" class="btn small secondary" data-action="pcp-toggle-new-op-modal">Fechar ×</button>
        </div>
        <form id="pcp-new-op-form">
          <div class="form-grid">
            ${field('Produto / Ficha Técnica *:', 'pcp-new-recipe', `<select id="pcp-new-recipe" name="recipeId" required>${(state.recipes || []).map((r) => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.code || 'RT')} · ${escapeHtml(r.name)}</option>`).join('')}</select>`, true)}
            ${field('Quantidade Demandada (Unidades / Lotes) *:', 'pcp-new-qty', '<input id="pcp-new-qty" name="demandUnits" type="number" min="1" step="1" value="20" required>')}
            ${field('Origem / Pedido de Venda:', 'pcp-new-origin', '<input id="pcp-new-origin" name="originLabel" maxlength="60" value="Pedido de Venda #495" required>')}
            ${field('Prazo de Entrega:', 'pcp-new-delivery', '<input id="pcp-new-delivery" name="deliveryLabel" maxlength="40" value="Hoje às 18:00" required>')}
            ${field('Responsável na Bancada:', 'pcp-new-resp', '<input id="pcp-new-resp" name="responsible" maxlength="50" value="Equipe Confeitaria" required>')}
          </div>
          <div class="form-actions">
            <button type="submit" class="btn">[ Inserir Ordem na Fila do PCP ]</button>
          </div>
        </form>
      </div>` : '';

    const globalPurchaseDrawerHtml = pcpUiState.showGlobalPurchaseDrawer ? `
      <div class="subpanel" style="margin-bottom:14px;border-left:4px solid var(--amber, #b45309)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
          <h3 class="subpanel-title">[!] Sugestão de Compras Global do PCP (Arredondamento CEIL p/ Embalagens Comerciais)</h3>
          <button type="button" class="btn small secondary" data-action="pcp-toggle-global-purchase">Fechar ×</button>
        </div>
        ${globalPurchaseList.length ? `
          <div class="stack" style="margin-bottom:10px">
            ${globalPurchaseList.map((item) => `
              <div class="row-card">
                <div class="row-main">
                  <strong class="row-title">-> Comprar ${escapeHtml(item.friendlyPkgName)} — ${escapeHtml(item.productName)}</strong>
                  <span class="row-meta">Déficit Líquido Acumulado: ${number(item.deficit, 0)} ${escapeHtml(item.uep)} → Entrada comercial: +${number(item.totalPurchasedBase, 0)} ${escapeHtml(item.uep)}</span>
                </div>
                <span class="tag orange">${money(item.estimatedCost)}</span>
              </div>
            `).join('')}
          </div>
          <button type="button" class="btn small" data-action="pcp-receive-global-purchases">[ [v] Receber Todas as Embalagens Comerciais e Desbloquear OPs ]</button>
        ` : '<p class="row-meta">Nenhum déficit ativo nas Ordens de Produção abertas. 100% dos materiais estão cobertos!</p>'}
      </div>` : '';

    const opCardsHtml = filtered.length ? filtered.map(({ op, evalResult }) => {
      const isBlocked = evalResult.semaphore === 'blocked';
      const isSubstitute = evalResult.semaphore === 'substitute';
      const isInProgress = evalResult.semaphore === 'in_progress';
      const borderColor = isBlocked
        ? 'var(--red, #b91c1c)'
        : (isSubstitute || isInProgress)
          ? 'var(--amber, #b45309)'
          : 'var(--green, #15803d)';

      let diagnosisHtml = '';
      if (isBlocked || op.code === 'OP-00128') {
        const matLinesHtml = evalResult.lines
          .filter((l) => l.productId !== 'packaging-tampa-100ml')
          .map((l) => {
            const isDef = l.deficit > 0;
            const isBottle = evalResult.bottleneckLine && evalResult.bottleneckLine.productId === l.productId;
            const prefix = isDef ? '[!!]' : '[OK]';
            const statusText = isDef
              ? `(🔴 Déficit: ${number(l.deficit, 0)} ${escapeHtml(l.uep)})${isBottle ? ' &lt;--- GARGALO' : ''}`
              : '(🟢 Saldo Suficiente)';
            return `<div style="display:grid;grid-template-columns:minmax(180px,1.4fr) minmax(110px,0.9fr) minmax(110px,0.9fr) 1.5fr;gap:6px;padding:5px 0;border-bottom:1px dashed var(--line);font-size:13px">
              <span><strong>${prefix} ${escapeHtml(l.displayName)}:</strong></span>
              <span>Req: <strong>${number(l.grossRequired, 0)} ${escapeHtml(l.uep)}</strong></span>
              <span>Disp: <strong>${number(l.availableReal, 0)} ${escapeHtml(l.uep)}</strong></span>
              <span style="font-weight:700;color:${isDef ? 'var(--red,#b91c1c)' : 'var(--green,#15803d)'}">${statusText}</span>
            </div>`;
          }).join('');

        const suggestionsHtml = evalResult.purchaseSuggestions.length ? `
          <div class="subpanel" style="margin-top:10px;background:var(--surface)">
            <div style="font-weight:700;font-size:12px;color:var(--label-ink);margin-bottom:6px">AÇÃO DO SISTEMA DE COMPRAS SUGERIDA (Convertida em Embalagens Comerciais):</div>
            ${evalResult.purchaseSuggestions.map((s) => `<div style="font-size:13px;margin-bottom:4px"><strong>-&gt; Comprar ${escapeHtml(s.friendlyPkgName)}</strong> <span class="row-meta">(Déficit: ${number(s.deficit, 0)} ${escapeHtml(s.uep)} ÷ Fator ${number(s.pkgFactor, 0)} → TETO = ${s.packagesToBuy} emb.)</span></div>`).join('')}
            <div class="catalog-card-actions" style="margin-top:10px">
              <button type="button" class="btn small" data-action="pcp-send-op-to-purchase" data-id="${escapeHtml(op.id)}">[ [v] Enviar Potes e Adesivos p/ Ordem de Compra ]</button>
              <button type="button" class="btn small secondary" data-action="pcp-apply-alt-packaging" data-id="${escapeHtml(op.id)}">[ Aplicar Embalagem Alternat. ]</button>
            </div>
          </div>` : `
          <div class="catalog-card-actions" style="margin-top:10px">
            <button type="button" class="btn small" data-action="pcp-start-op-now" data-id="${escapeHtml(op.id)}">[ [&gt;] INICIAR PRODUÇÃO AGORA (Reservar Estoque Físico) ]</button>
          </div>`;

        diagnosisHtml = `
          <div style="margin-top:8px">
            <div style="font-weight:700;font-size:12px;color:var(--label-ink);margin-bottom:4px">DIAGNÓSTICO DE MATERIAIS (Explosão da Ficha Técnica):</div>
            <div>${matLinesHtml}</div>
          </div>
          ${suggestionsHtml}`;
      } else if (isInProgress) {
        diagnosisHtml = `
          <div class="catalog-card-sub" style="margin-top:6px">
            Diagnóstico: Estoque físico reservado (${escapeHtml(op.lotCode || 'Lote Ativo')}). Panela em cocção na bancada.
          </div>
          <div class="catalog-card-actions" style="margin-top:10px">
            <button type="button" class="btn small" data-action="pcp-go-to-cooking" data-id="${escapeHtml(op.id)}">[ [&gt;] IR PARA APONTAMENTO &amp; PESAGEM DA PANELA (ABA 3) ]</button>
          </div>`;
      } else if (isSubstitute) {
        const subSuggestions = evalResult.deficitLines
          .filter((l) => l.viableEquiv)
          .map((l) => {
            const alt = currentProduct(l.viableEquiv.equivalentProductId);
            if (!alt) return '';
            const altCode = formatProductCode9(ensureProductCode(alt));
            return `Usar ${altCode} - ${alt.shortAlias || alt.name} (saldo disponível: ${formatComfortStock(alt.stock, alt.unit)})`;
          })
          .filter(Boolean);
        const subHint = subSuggestions.length
          ? subSuggestions.join(' · ')
          : (() => {
            const itambe = currentProduct('ingredient-milk-itambe');
            return itambe
              ? `Usar ${formatProductCode9(ensureProductCode(itambe))} - ${itambe.shortAlias || itambe.name} (saldo disponível: ${formatComfortStock(itambe.stock, itambe.unit)})`
              : 'Usar substituto homologado 1:1 da Matriz de Equivalências';
          })();
        diagnosisHtml = `
          <div class="catalog-card-sub" style="margin-top:6px;color:var(--amber,#92400e);font-weight:600">
            Diagnóstico (Equivalência Direta de SKUs): ${escapeHtml(subHint)}.
          </div>
          <div class="catalog-card-actions" style="margin-top:10px">
            <button type="button" class="btn small" data-action="pcp-start-op-now" data-id="${escapeHtml(op.id)}">[ [&gt;] INICIAR PRODUÇÃO COM SUBSTITUTO HOMOLOGADO ]</button>
          </div>`;
      } else {
        diagnosisHtml = `
          <div class="catalog-card-sub" style="margin-top:6px">
            Diagnóstico: Todos os ${evalResult.lines.length} insumos e embalagens estão 100% disponíveis e alocados.
          </div>
          <div class="catalog-card-actions" style="margin-top:10px">
            <button type="button" class="btn small" data-action="pcp-start-op-now" data-id="${escapeHtml(op.id)}">[ [&gt;] INICIAR PRODUÇÃO AGORA (Reservar Estoque Físico) ]</button>
          </div>`;
      }

      return `<article class="catalog-item-card" style="border-left:5px solid ${borderColor}">
        <div class="catalog-card-header">
          <div class="catalog-card-title">
            <span class="catalog-card-code">${escapeHtml(op.code)}</span> :: ${number(op.demandUnits, 0)} un - ${escapeHtml(op.productName)}
          </div>
          ${evalResult.statusBadgeHtml}
        </div>
        <div class="catalog-card-meta">
          Origem: <strong>${escapeHtml(op.originLabel)}</strong> | Entrega: <strong>${escapeHtml(op.deliveryLabel)}</strong> | Responsável: <strong>${escapeHtml(op.responsible)}</strong>
        </div>
        ${diagnosisHtml}
      </article>`;
    }).join('') : empty('Nenhuma Ordem de Produção encontrada para o filtro selecionado.');

    return `<div class="products-single-col">
      ${panel(
        'ABA 1: [ FILA DE PRODUÇÃO / VIA DIRETA ] (Demandas, MRP e Bloqueios)',
        'Semáforo visual de bancada: 🟢 Verde (100% disponível), 🟡 Amarelo (usa substituto homologado) e 🔴 Vermelho (déficit crítico com conversão em embalagens comerciais em 1 toque).',
        `<div class="catalog-toolbar">
          <div class="catalog-toolbar-actions">
            <button type="button" class="btn small" data-action="pcp-toggle-new-op-modal">[ + Criar Nova Ordem de Produção ]</button>
            <button type="button" class="btn small secondary" data-action="pcp-toggle-global-purchase">[ [!] Gerar Sugestão de Compras Global ]</button>
            <button type="button" class="btn small secondary" data-action="pcp-reset-demo-queue" title="Restaurar cenário OP-00128 com gargalo de 18 potes e 15 adesivos">[ ↺ Restaurar Cenário OP-00128 ]</button>
          </div>
          <div class="catalog-toolbar-search" style="max-width:260px">
            <select id="pcp-queue-filter-select" aria-label="Filtrar Ordens de Produção">
              ${selectOptions([
                ['all', 'Filtros: Todas (' + queue.length + ')'],
                ['blocked', '🔴 Bloqueadas (Déficit)'],
                ['ready', '🟢 Prontas p/ Iniciar'],
                ['substitute', '🟡 Com Substituto'],
                ['in_progress', '🔥 Em Produção na Bancada']
              ], filter)}
            </select>
          </div>
        </div>

        ${newOpModalHtml}
        ${globalPurchaseDrawerHtml}

        <h3 class="subpanel-title" style="margin:6px 0 10px">CARDS DE ORDENS DE PRODUÇÃO (Priorizadas por Data de Entrega):</h3>
        <div class="catalog-cards-list">
          ${opCardsHtml}
        </div>`
      )}
    </div>`;
  }

  function renderPcpTab2Simulator() {
    const sim = computeInverseTocSimulation(pcpUiState.simulatorProductId);
    const targetProducts = recipeTargetProducts();

    const prodOptionsHtml = targetProducts.map((p, idx) => {
      const c9 = formatProductCode9(ensureProductCode(p, idx + 1));
      const rec = (state.recipes || []).find((r) => r.productId === p.id);
      const yieldHint = rec ? ` (${number(rec.yieldQty || 1, 0)} porções)` : '';
      return `<option value="${escapeHtml(p.id)}"${p.id === sim.product?.id ? ' selected' : ''}>${escapeHtml(c9)} - ${escapeHtml(p.name)}${escapeHtml(yieldHint)}</option>`;
    }).join('');

    const tocRowsHtml = sim.rows.map((r) => {
      const isBottle = r.isBottleneck;
      return `<tr class="${isBottle ? 'is-selected' : ''}">
        <td data-cell-label="Componente da Receita"><strong>${escapeHtml(r.label)}</strong></td>
        <td data-cell-label="Saldo Disponível"><strong>${number(r.availableStock, 0)} ${escapeHtml(r.uep)}</strong></td>
        <td data-cell-label="Consumo p/ Unidade"><strong>${r.consumptionPerSaleUnit.toLocaleString('pt-BR', { minimumFractionDigits: r.uep === 'un' ? 0 : 2, maximumFractionDigits: 2 })} ${escapeHtml(r.uep)}</strong></td>
        <td data-cell-label="Capacidade Individual"><strong>${number(r.capacityUnits, 0)} unidades</strong></td>
        <td data-cell-label="Status">
          ${isBottle
            ? '<span class="tag red">GARGALO!</span>'
            : '<span class="tag green">Folga</span>'}
        </td>
      </tr>`;
    });

    return `<div class="products-single-col">
      ${panel(
        'ABA 2: [ SIMULADOR DE CAPACIDADE & GARGALOS / VIA INVERSA ]',
        '(i) Responde instantaneamente à pergunta: "Quanto consigo produzir deste item agora com o que tenho na cozinha, e qual ingrediente ou embalagem está travando o lote?"',
        `<div class="stack" style="gap:16px">
          <div class="subpanel" style="margin:0">
            <h3 class="subpanel-title">[ SELETOR DO PRODUTO PARA SIMULAÇÃO ]</h3>
            <div class="form-grid" style="margin-top:8px">
              ${field('Produto Acabado *:', 'pcp-simulator-product', `<select id="pcp-simulator-product" name="simulatorProductId">${prodOptionsHtml}</select>`, true)}
            </div>
          </div>

          <div class="code-generator-banner" style="background:linear-gradient(135deg,#3b1d11,#572816);border:2px solid var(--accent-border)">
            <div class="code-generator-label" style="margin-bottom:4px">RESULTADO DA CAPACIDADE MÁXIMA ESTIMADA (TEORIA DAS RESTRIÇÕES - TOC):</div>
            <div class="code-generator-row">
              <span class="code-generator-label">CAPACIDADE MÁXIMA IMEDIATA:</span>
              <strong class="code-generator-display">[ ${number(sim.maxSaleUnits, 0)} UNIDADES DE VENDA ] (${number(sim.readyPotsCount, 0)} Potes Prontos)</strong>
            </div>
            <div class="code-generator-row" style="margin-top:4px">
              <span class="code-generator-label">FATOR LIMITANTE (GARGALO CRÍTICO):</span>
              <span class="code-generator-db"><strong style="color:#FCA5A5">${escapeHtml(sim.bottleneck?.fullName || 'Pote Plástico Descartável 100ml')} (Saldo: ${number(sim.bottleneck?.availableStock || 0, 0)} ${escapeHtml(sim.bottleneck?.uep || 'un')})</strong></span>
            </div>
          </div>

          <div>
            <h3 class="subpanel-title" style="margin-bottom:8px">DETALHAMENTO DA TEORIA DAS RESTRIÇÕES (Por Componente da Receita):</h3>
            ${table(
              ['Componente da Receita', 'Saldo Disponível', 'Consumo p/ Unidade', 'Capacidade Individual', 'Status'],
              tocRowsHtml,
              'Selecione um produto com ficha técnica.'
            )}
          </div>

          <div class="subpanel" style="margin:0;border-left:4px solid var(--green,#15803d)">
            <h3 class="subpanel-title">💡 Insight do Sistema:</h3>
            <p style="margin:6px 0 12px;font-size:14px">
              <strong>"Se você repor apenas 1 pacote de 50 potes e 1 folha de adesivos, sua capacidade salta de ${number(sim.maxSaleUnits, 0)} para ${number(sim.jumpedCapacity, 0)} unidades!"</strong>
            </p>
            <div class="catalog-card-actions" style="justify-content:space-between">
              <button type="button" class="btn small secondary" data-action="pcp-simulate-bottleneck-replenish">[ + Simular Reposição de Gargalo ]</button>
              <button type="button" class="btn small" data-action="pcp-create-op-at-max-limit" data-max-units="${sim.maxSaleUnits}" data-product-id="${escapeHtml(sim.product?.id || '')}">[ Criar Ordem no Limite Máximo (${number(sim.maxSaleUnits, 0)} un) ]</button>
            </div>
          </div>
        </div>`
      )}
    </div>`;
  }

  function renderPcpTab3Cooking() {
    const queue = Array.isArray(state.pcpQueue) ? state.pcpQueue : [];
    const activeOp = queue.find((o) => o.id === pcpUiState.selectedCookingOpId) ||
      queue.find((o) => o.status === 'in_progress') ||
      queue[0];

    const recipe = (state.recipes || []).find((r) => r.id === activeOp?.recipeId) ||
      (state.recipes || []).find((r) => r.id === 'recipe-brigadeiro-pote-100ml') ||
      state.recipes[0];
    const targetProd = currentProduct(activeOp?.productId || recipe?.productId) || currentProduct('finished-brigadeiro-pote-3un');

    const rawMassInputG = Number(activeOp?.theoreticalInputWeightG) || 5150;
    const expectedPortions = Number(activeOp?.expectedPortions) || 30;
    const expectedLossPct = Number(recipe?.cookingLossPercent ?? 15);
    const expectedCookedWeightG = Number((rawMassInputG * (1 - expectedLossPct / 100)).toFixed(0)) || 4377;

    const realCookedWeightG = Math.max(1, Number(pcpUiState.cookingRealWeightG) || 4210);
    const realPortionsQty = Math.max(1, Number(pcpUiState.cookingPortionsQty) || 29);
    const discardWeightG = Math.max(0, Number(pcpUiState.cookingDiscardG ?? 85));

    const batchCookingFactor = rawMassInputG > 0 ? (realCookedWeightG / rawMassInputG) : 0.8175;
    const batchRealLossPct = Math.max(0, (1 - batchCookingFactor) * 100);

    const histStats = computeHistoricalCookingStats(recipe?.id);
    const histFactor = Number(histStats.avgFactor) || 0.85;
    const histLossPct = Number(histStats.avgLossPct) || 15.0;

    // Desvio de Desempenho = (Fator_Real - Fator_Historico) * 100  (ex: 81,75% - 85,00% = -3,25%)
    const performanceDeviationPct = (batchCookingFactor - histFactor) * 100;
    const absDeviationPct = Math.abs(performanceDeviationPct);
    const isDeviationMandatory = absDeviationPct > 3.0;

    const prodCode9 = targetProd ? ensureProductCode(targetProd) : '040000015';
    const yymmdd = isoToday().replace(/-/g, '').slice(2);
    const generatedLotCode = `L-${prodCode9}-${yymmdd}`;
    const shelfLifeDays = Number(targetProd?.shelfLifeDays) || 5;
    const expiryDateIso = addDays(isoToday(), shelfLifeDays);

    const opOptionsHtml = queue.map((o) => {
      const label = `${o.code} - ${o.productName} (Lote ${o.lotCode || 'L-202611-04'})`;
      return `<option value="${escapeHtml(o.id)}"${o.id === activeOp?.id ? ' selected' : ''}>${escapeHtml(label)}</option>`;
    }).join('');

    const deviationReasons = [
      'Ponto de brigadeiro mais firme (fogão alto)',
      'Excesso de massa retida no fundo/paredes da panela',
      'Desvio de pesagem no início dos insumos'
    ];

    const historyRows = (state.productionOrders || []).slice(0, 6).map((ord) => {
      const fc = Number(ord.cookingFactor || 0.85);
      const loss = Number(ord.lossPercent ?? ((1 - fc) * 100));
      return `<tr>
        <td><strong><code>${escapeHtml(ord.opCode || 'OP')}</code></strong> · ${escapeHtml(ord.lotCode || 'Lote')}<br><span class="row-meta">Validade FEFO: ${friendlyDate(ord.expiryDate || expiryDateIso)}</span></td>
        <td><strong>${escapeHtml(ord.recipeName || 'Receita')}</strong><br><span class="row-meta">Local: ${escapeHtml(ord.storageLocation || 'Câmara de Resfriamento A')}</span></td>
        <td>Cru: <strong>${number(ord.theoreticalInputWeight || 5150, 0)} g</strong> → Cozido: <strong>${number(ord.realCookedWeightG || 4210, 0)} g</strong><br><span class="row-meta">Envasado: <strong>${number(ord.outputQty || 29, 0)} un</strong> (Sobra: ${number(ord.discardWeightG || 0, 0)} g)</span></td>
        <td>
          <strong>FC: ${fc.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}</strong> (Perda: ${loss.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:5px">
            <span class="tag ${String(ord.efficiencyStatus || '').includes('abaixo') || String(ord.efficiencyStatus || '').includes('Desvio') ? 'orange' : 'green'}">${escapeHtml(ord.efficiencyStatus || 'Normal')}</span>
            <button type="button" class="btn small secondary" data-action="pcp-print-batch-label" data-lot="${escapeHtml(ord.lotCode || generatedLotCode)}" data-recipe="${escapeHtml(ord.recipeId || '')}" data-weight="${Number(ord.realCookedWeightG) || 4210}" data-loc="${escapeHtml(ord.storageLocation || 'Câmara Fria A')}" data-exp="${escapeHtml(ord.expiryDate || expiryDateIso)}">[ 🖨️ Imprimir Etiqueta ]</button>
          </div>
        </td>
      </tr>`;
    });

    return `<div class="products-single-col">
      ${panel(
        'ABA 3: [ APONTAMENTO DE PRODUÇÃO & FATOR DE COCÇÃO ]',
        '(i) Registro pós-cocção para baixa definitiva de estoque, geração do Lote do Produto Acabado e apuração da eficiência da cozinha.',
        `<form id="pcp-cooking-form">
          <input type="hidden" name="pcpOpId" value="${escapeHtml(activeOp?.id || '')}">
          <input type="hidden" name="recipeId" value="${escapeHtml(recipe?.id || '')}">
          <input type="hidden" name="theoreticalInputWeight" value="${rawMassInputG}">
          <input type="hidden" name="generatedLotCode" value="${escapeHtml(generatedLotCode)}">
          <input type="hidden" name="expiryDate" value="${escapeHtml(expiryDateIso)}">
          <div class="stack" style="gap:16px">

            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">[ SELEÇÃO DA ORDEM EM ANDAMENTO ]</h3>
              <div class="form-grid" style="margin-top:8px">
                ${field('Ordem de Produção:', 'pcp-cooking-op-select', `<select id="pcp-cooking-op-select" name="selectedOpId">${opOptionsHtml}</select>`, true)}
              </div>
            </div>

            <!-- 1. DADOS DE ENTRADA TEÓRICOS -->
            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">1. DADOS DE ENTRADA TEÓRICOS (Base da Ficha Técnica):</h3>
              <p style="margin:6px 0 4px;font-size:14px">
                Insumos Crus Utilizados: <strong>${number(rawMassInputG, 0)} g</strong> de massa crua total informada.
              </p>
              <p style="margin:0;font-size:14px">
                Rendimento Esperado: <strong>${number(expectedPortions, 0)} potes</strong> (Peso teórico cozido estimado com ${number(expectedLossPct, 0)}% de perda: <strong>${number(expectedCookedWeightG, 0)} g</strong>)
              </p>
            </div>

            <!-- 2. PESAGEM REAL DA BANCADA -->
            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">2. PESAGEM REAL DA BANCADA (Preenchimento pelo Confeiteiro):</h3>
              <div class="form-grid" style="margin-top:8px">
                ${field('Peso Real da Massa Cozida Final * (gramas - g):', 'pcp-real-cooked-weight', `<input id="pcp-real-cooked-weight" name="realCookedWeightG" type="number" min="1" step="1" value="${realCookedWeightG}" required>`)}
                ${field('Potes Efetivamente Envasados * (unidades):', 'pcp-real-portions', `<input id="pcp-real-portions" name="realPortionsQty" type="number" min="1" step="1" value="${realPortionsQty}" required>`)}
                ${field('Descarte / Sobra de Panela (gramas):', 'pcp-discard-weight', `<input id="pcp-discard-weight" name="discardWeightG" type="number" min="0" step="1" value="${discardWeightG}">`)}
              </div>
            </div>

            <!-- 3. INDICADOR DE EFICIÊNCIA CALCULADO PELO SISTEMA -->
            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">3. INDICADOR DE EFICIÊNCIA CALCULADO PELO SISTEMA:</h3>
              <div class="code-generator-banner" style="margin-top:8px">
                <div class="code-generator-row">
                  <span class="code-generator-label">Fator de Cocção Desta Batelada:</span>
                  <strong class="code-generator-display">${batchCookingFactor.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} (Perda Real: ${batchRealLossPct.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)</strong>
                </div>
                <div class="code-generator-row">
                  <span class="code-generator-label">Fator de Cocção Médio Histórico:</span>
                  <span class="code-generator-db"><strong style="color:#F6E2A1">${histFactor.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} (Perda Padrão: ${histLossPct.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)</strong></span>
                </div>
                <div class="code-generator-row" style="margin-top:4px">
                  <span class="code-generator-label">Desvio de Desempenho:</span>
                  <span class="code-generator-db">
                    <strong style="color:${performanceDeviationPct < -3 ? '#FCA5A5' : performanceDeviationPct > 3 ? '#FCD34D' : '#86EFAC'}">
                      ${performanceDeviationPct >= 0 ? '+ ' : '- '}${Math.abs(performanceDeviationPct).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                      (${performanceDeviationPct < -1 ? 'Rendimento abaixo da média esperada' : performanceDeviationPct > 1 ? 'Perda menor que a média — verificar ponto' : 'Dentro da faixa ideal'})
                    </strong>
                  </span>
                </div>
              </div>

              <div style="margin-top:12px">
                <label style="display:block;font-size:12px;font-weight:700;color:var(--label-ink);margin-bottom:6px">
                  Motivo do Desvio (Obrigatório se desvio &gt; 3%)${isDeviationMandatory ? ' <span class="tag red">Obrigatório (Desvio &gt; 3%)</span>' : ''}:
                </label>
                <div style="display:grid;gap:8px">
                  ${deviationReasons.map((reason) => `
                    <label class="check-pill" style="padding:10px 12px">
                      <input type="radio" name="deviationReason" value="${escapeHtml(reason)}" ${pcpUiState.cookingDeviationReason === reason ? 'checked' : ''} ${isDeviationMandatory ? 'required' : ''}>
                      <span><strong>${escapeHtml(reason)}</strong></span>
                    </label>
                  `).join('')}
                </div>
              </div>
            </div>

            <!-- 4. CONCLUSÃO E GERAÇÃO DE LOTE -->
            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">4. CONCLUSÃO E GERAÇÃO DE LOTE:</h3>
              <div style="display:grid;gap:6px;margin-top:8px;font-size:14px">
                <div>Lote Gerado: <strong><code>${escapeHtml(generatedLotCode)}</code></strong></div>
                <div>Data de Validade Calculada (FEFO): <strong>${friendlyDate(expiryDateIso)} (${shelfLifeDays} dias a partir de hoje)</strong></div>
                <div style="margin-top:4px">
                  ${field('Local de Armazenamento:', 'pcp-storage-location', `<input id="pcp-storage-location" name="storageLocation" value="${escapeHtml(pcpUiState.cookingStorageLocation)}" required>`, true)}
                </div>
              </div>
            </div>

            <div class="form-actions" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
              <button type="button" class="btn secondary" data-action="pcp-cancel-cooking">[ CANCELAR ]</button>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn secondary" data-action="pcp-preview-print-current-label">[ 🖨️ Imprimir Etiqueta RDC 216 Agora ]</button>
                <button type="submit" class="btn">[ [V] CONCLUIR, ENTRAR ESTOQUE E GERAR ETIQUETA ]</button>
              </div>
            </div>
          </div>
        </form>

        <div style="margin-top:20px">
          <h3 class="subpanel-title" style="margin-bottom:8px">SÉRIE TEMPORAL DE APONTAMENTOS & TENDÊNCIA DO FATOR DE COCÇÃO:</h3>
          ${table(['OP / Lote FEFO', 'Receita / Local', 'Balanço de Massa (Cru → Cozido)', 'Fator de Cocção & Diagnóstico'], historyRows, 'Nenhum apontamento concluído.')}
        </div>`
      )}
    </div>`;
  }

  function renderProduction() {
    const activeTab = pcpUiState.activeTab || 'queue';
    const queueCount = Array.isArray(state.pcpQueue) ? state.pcpQueue.length : 0;

    const tabsNavHtml = `
      <nav class="products-tabs-bar" aria-label="Navegação de PCP e Ordens de Produção">
        <button type="button" class="products-tab-btn ${activeTab === 'queue' ? 'is-active' : ''}" data-action="switch-pcp-tab" data-tab="queue">
          <span class="tab-title">FILA DE PRODUÇÃO (OPs)</span>
          <span class="tab-sub">(Ordens Ativas: ${queueCount})</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'simulator' ? 'is-active' : ''}" data-action="switch-pcp-tab" data-tab="simulator">
          <span class="tab-title">SIMULADOR &amp; GARGALOS</span>
          <span class="tab-sub">(Via Inversa / Estoque)</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'cooking' ? 'is-active' : ''}" data-action="switch-pcp-tab" data-tab="cooking">
          <span class="tab-title">APONTAMENTO &amp; COCÇÃO</span>
          <span class="tab-sub">(Eficiência da Panela)</span>
        </button>
      </nav>`;

    let activeContentHtml = '';
    if (activeTab === 'simulator') activeContentHtml = renderPcpTab2Simulator();
    else if (activeTab === 'cooking') activeContentHtml = renderPcpTab3Cooking();
    else activeContentHtml = renderPcpTab1Queue();

    return `${pageHeading('KITCHEN :: PRODUÇÃO E ESTOQUE > PCP & ORDENS DE PRODUÇÃO', 'Explosão Multinível na UEP, Teoria das Restrições (Via Inversa) e Apontamento de Cocção', 'Painel Mobile-First de bancada com semáforo de disponibilidade (🟢 Pronta, 🟡 Substituto, 🔴 Bloqueada com compra comercial em 1 toque), simulador de gargalo crítico e série temporal do fator de cocção.')}
      ${tabsNavHtml}
      ${activeContentHtml}`;
  }

  const STANDARDIZED_LOSS_REASONS = [
    { code: '01', label: '01 - Validade Expirada (FEFO Estourado)', short: 'Validade Expirada (FEFO)', dreGroup: 'Perda por Validade (01)' },
    { code: '02', label: '02 - Avaria Física / Queda no Chão', short: 'Avaria Física / Queda', dreGroup: 'Avaria Física / Armazenagem (02)' },
    { code: '03', label: '03 - Contaminação Cruzada / Armazenamento Incorreto', short: 'Contaminação / Sanitário', dreGroup: 'Descarte Sanitário (03)' },
    { code: '04', label: '04 - Queima na Panela / Desvio de Fogo / Erro de Produção', short: 'Queima na Panela / Cocção', dreGroup: 'Erro de Cocção / Produção (04)' },
    { code: '05', label: '05 - Divergência Não Explicada / Furto', short: 'Divergência de Inventário', dreGroup: 'Furo de Inventário / Não Explicada (05)' },
    { code: '06', label: '06 - Degustação / Amostra / Prova de Qualidade (Consumo Não-Faturado)', short: 'Degustação / Amostra (MKT/Chef)', dreGroup: 'Consumo Não-Faturado / Degustação (06)' }
  ];

  const KITCHEN_PHYSICAL_SECTORS = [
    { id: 'seco', label: 'Almoxarifado Seco - Prateleira A (Lácteos, Farinhas e Embalagens)', shortTitle: 'ALMOXARIFADO SECO (PRATELEIRA A)' },
    { id: 'frio', label: 'Câmara de Resfriamento / Geladeira (2°C a 8°C — Lácteos e Massas)', shortTitle: 'CÂMARA DE RESFRIAMENTO (2°C A 8°C)' },
    { id: 'freezer', label: 'Freezer / Congelados (-18°C — Polpas, Bases e Subprodutos)', shortTitle: 'FREEZER / CONGELADOS (-18°C)' },
    { id: 'bancada', label: 'Bancada de Confeitaria / WIP (Massas Semi-Acabadas e Potes)', shortTitle: 'BANCADA DE CONFEITARIA / WIP' }
  ];

  const inventoryUiState = {
    activeTab: 'blind_count', // 'blind_count' | 'conciliation' | 'quick_loss'
    selectedSectorId: 'seco',
    operatorName: 'Maria Confeiteira',
    searchBarcodeQuery: '',
    showAddExtraModal: false,
    blindLinesBySector: {},
    selectedSessionId: 'inv-session-demo-01',
    adjustingLineId: 'inv-line-1',
    adjustingReasonCode: '02',
    quickLossProductId: 'semi-brigadeiro-mass',
    quickLossLotCode: 'L-MASSA-261130-01',
    quickLossInputQty: 250,
    quickLossMeasureKey: 'uep',
    quickLossReasonCode: '04',
    quickLossNotes: 'Massa passou do ponto na panela de cobre boca 2 e açucarou'
  };

  const expressUiState = {
    operation: 'finish_pan', // 'finish_pan' | 'quick_loss' | 'open_pack'
    productId: 'semi-brigadeiro-mass',
    qty: 450,
    unitKey: 'uep',
    destOrReason: 'Câmara Fria A',
    operator: 'Maria Confeiteira',
    lastGeneratedLabelId: 'lbl-demo-prod-1',
    lastExecutionSummary: ''
  };

  function getLossReasonMeta(codeOrText) {
    const clean = String(codeOrText || '04').trim();
    return STANDARDIZED_LOSS_REASONS.find((r) => r.code === clean || clean.startsWith(r.code)) || STANDARDIZED_LOSS_REASONS[3];
  }

  function buildBlindLineForProduct(prod, sectorId, preset = null) {
    const pkgs = ensureProductPackagings(prod);
    const primaryPkg = pkgs[0] || { label: prod.purchaseUnit || 'Embalagem Fechada', factor: Math.max(1, Number(prod.conversion) || 1) };
    const secondaryPkg = pkgs[1] || pkgs.find((pk) => Number(pk.factor) !== Number(primaryPkg.factor));
    const uep = (prod.unit || 'g').toLowerCase();

    let closedFactor = Math.max(1, Number(preset?.closedFactor) || Number(primaryPkg.factor) || Number(prod.conversion) || 1);
    let closedLabel = preset?.closedLabel || `${primaryPkg.label} (${number(closedFactor, 0)} ${uep})`;
    let looseFactor = Number(preset?.looseFactor) || (secondaryPkg ? Number(secondaryPkg.factor) : 1);
    let looseLabel = preset?.looseLabel || (secondaryPkg ? `${secondaryPkg.label}` : (uep === 'un' ? 'Unidade avulsa (UN · 1 un)' : `Peso/Volume solto (${uep})`));

    if (prod.id === 'ingredient-milk' && !preset) {
      closedFactor = 9480;
      closedLabel = 'Caixa c/ 24 Latas (CX24LT395 · 9.480 g)';
      looseFactor = 395;
      looseLabel = 'Lata avulsa 395g (LT395G · 395 g)';
    } else if (prod.id === 'packaging-pote-100ml' && !preset) {
      closedFactor = 50;
      closedLabel = 'Pacote c/ 50 unidades (PCT50PT · 50 un)';
      looseFactor = 1;
      looseLabel = 'Unidade avulsa (UN · 1 un)';
    } else if (prod.id === 'packaging-adesivo-logo' && !preset) {
      closedFactor = 30;
      closedLabel = 'Folha c/ 30 adesivos (FL30AD · 30 un)';
      looseFactor = 1;
      looseLabel = 'Adesivo avulso (UN · 1 un)';
    }

    const activeLot = (state.stockLots || []).find((l) => l.productId === prod.id);
    const closedQty = preset?.closedQty !== undefined ? Number(preset.closedQty) : 0;
    const looseQty = preset?.looseQty !== undefined ? Number(preset.looseQty) : 0;
    const countedStatus = preset?.counted !== undefined ? Boolean(preset.counted) : false;

    return {
      id: makeId(),
      productId: prod.id,
      lotCode: preset?.lotCode || activeLot?.lotCode || (prod.typeCode === '07' ? 'ISENTO-EMB' : `L-${ensureProductCode(prod).slice(-4)}-01`),
      location: preset?.location || (sectorId === 'frio' ? 'Câmara Fria - Prateleira 1' : sectorId === 'freezer' ? 'Freezer - Gaveta 2' : sectorId === 'bancada' ? 'Bancada Confeitaria' : (prod.typeCode === '07' ? 'Gaveteiro de Embalagens' : 'Almoxarifado Seco')),
      closedQty,
      closedFactor,
      closedLabel,
      looseQty,
      looseFactor,
      looseLabel,
      uep,
      counted: countedStatus
    };
  }

  function ensureBlindSectorLines(sectorId = inventoryUiState.selectedSectorId) {
    if (!inventoryUiState.blindLinesBySector[sectorId]) {
      if (sectorId === 'seco') {
        const defs = [
          { id: 'ingredient-milk', closedQty: 2, closedFactor: 9480, closedLabel: 'Caixa c/ 24 Latas (CX24LT395)', looseQty: 5, looseFactor: 395, looseLabel: 'Lata avulsa 395g (LT395G)', lotCode: 'L-NESTLE-9482B', location: 'Almoxarifado Seco', counted: true },
          { id: 'packaging-pote-100ml', closedQty: 1, closedFactor: 50, closedLabel: 'Pacote c/ 50 unidades (PCT50PT)', looseQty: 12, looseFactor: 1, looseLabel: 'Unidade avulsa (UN)', lotCode: 'ISENTO-EMB', location: 'Gaveteiro de Embalagens', counted: true },
          { id: 'ingredient-cocoa', closedQty: 1, closedFactor: 1000, closedLabel: 'Pacote de 1 kg (PCT1KG)', looseQty: 0, looseFactor: 1, looseLabel: 'Potes abertos (g)', lotCode: 'L-NESTLE-551', location: 'Almoxarifado Seco', counted: false },
          { id: 'packaging-adesivo-logo', closedQty: 2, closedFactor: 30, closedLabel: 'Folha c/ 30 un (FL30AD)', looseQty: 0, looseFactor: 1, looseLabel: 'Adesivos avulsos (UN)', lotCode: 'ISENTO-EMB', location: 'Pasta de Rótulos', counted: false }
        ];
        inventoryUiState.blindLinesBySector.seco = defs
          .map((d) => {
            const p = currentProduct(d.id);
            return p ? buildBlindLineForProduct(p, 'seco', d) : null;
          })
          .filter(Boolean);
      } else if (sectorId === 'frio') {
        const ids = ['ingredient-butter-unsalted', 'ingredient-butter-aviacao', 'milk-uht-integral', 'semi-brigadeiro-mass'];
        inventoryUiState.blindLinesBySector.frio = ids
          .map((id) => currentProduct(id))
          .filter(Boolean)
          .map((p) => buildBlindLineForProduct(p, 'frio'));
      } else if (sectorId === 'freezer') {
        const ids = ['byproduct-cake-crumbs', 'finished-brigadeiro-zerolact'];
        inventoryUiState.blindLinesBySector.freezer = ids
          .map((id) => currentProduct(id))
          .filter(Boolean)
          .map((p) => buildBlindLineForProduct(p, 'freezer'));
      } else {
        const ids = ['semi-brigadeiro-mass', 'ingredient-chocolate-nobre', 'finished-brigadeiro-pote-3un'];
        inventoryUiState.blindLinesBySector.bancada = ids
          .map((id) => currentProduct(id))
          .filter(Boolean)
          .map((p) => buildBlindLineForProduct(p, 'bancada'));
      }
    }
    return inventoryUiState.blindLinesBySector[sectorId];
  }

  function computeBlindLineTotalUep(line) {
    const cQty = Math.max(0, Number(line.closedQty) || 0);
    const lQty = Math.max(0, Number(line.looseQty) || 0);
    return Number((cQty * (Number(line.closedFactor) || 1) + lQty * (Number(line.looseFactor) || 1)).toFixed(2));
  }

  function openPrintWindowForBlindSheet(sectorId) {
    if (typeof window === 'undefined' || typeof window.open !== 'function') return false;
    const sectorMeta = KITCHEN_PHYSICAL_SECTORS.find((s) => s.id === sectorId) || KITCHEN_PHYSICAL_SECTORS[0];
    const lines = ensureBlindSectorLines(sectorId);
    const win = window.open('', '_blank', 'width=840,height=720');
    if (!win || !win.document) return false;

    const rowsHtml = lines.map((line) => {
      const prod = currentProduct(line.productId);
      const code9 = prod ? ensureProductCode(prod) : '010000001';
      return `
        <tr>
          <td style="padding:10px 8px;border:1px solid #000;font-weight:bold;vertical-align:top">${escapeHtml(code9)}</td>
          <td style="padding:10px 8px;border:1px solid #000;vertical-align:top">
            <strong>${escapeHtml(prod?.name || 'Item')}</strong><br>
            <span style="font-size:11px">Local: ${escapeHtml(line.location)} | Lote Atual: ${escapeHtml(line.lotCode)}</span>
          </td>
          <td style="padding:10px 8px;border:1px solid #000;vertical-align:top;font-size:12px">
            1) ${escapeHtml(line.closedLabel)}<br>
            2) ${escapeHtml(line.looseLabel)}
          </td>
          <td style="padding:10px 8px;border:1px solid #000;vertical-align:top;font-size:12.5px">
            [ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ] emb. fechadas<br>
            [ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ] avulsos (${escapeHtml(line.uep)})
          </td>
        </tr>`;
    }).join('');

    win.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Folha de Auditoria e Contagem Cega</title></head>
      <body onload="window.print()" style="font-family:monospace;padding:18px;color:#000">
        <div style="border-top:3px solid #000;border-bottom:3px solid #000;padding:10px 0;margin-bottom:10px">
          <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:14px">
            <span>KITCHEN :: FOLHA DE AUDITORIA &amp; CONTAGEM CEGA</span>
            <span>DATA: ____/____/________</span>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:6px;font-size:13px">
            <span><strong>SETOR: ${escapeHtml(sectorMeta.shortTitle)}</strong></span>
            <span>AUDITOR: ___________________________</span>
          </div>
        </div>
        <p style="margin:6px 0 12px;font-size:12px"><strong>Instruções:</strong> Anote exatamente as embalagens fechadas e as unidades/pesos soltos encontrados na prateleira. Não estime pesos (Folha 100% Cega — sem saldo teórico).</p>
        <table style="width:100%;border-collapse:collapse;font-size:12.5px">
          <thead>
            <tr style="background:#f3f4f6">
              <th style="padding:8px;border:1px solid #000;text-align:left">CÓDIGO</th>
              <th style="padding:8px;border:1px solid #000;text-align:left">DESCRIÇÃO DO ITEM / LOTE</th>
              <th style="padding:8px;border:1px solid #000;text-align:left">EMBALAGEM / UNIDADE</th>
              <th style="padding:8px;border:1px solid #000;text-align:left">CONTAGEM FÍSICA ENCONTRADA</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div style="display:flex;justify-content:space-between;margin-top:28px;padding-top:12px;border-top:1.5px solid #000;font-size:12.5px">
          <span>Assinatura do Responsável pela Contagem: ___________________________________</span>
          <span>Hora Fim: ____:____</span>
        </div>
      </body></html>`);
    win.document.close();
    return true;
  }

  function updateBlindCountLiveDom(lineIdx) {
    const lines = ensureBlindSectorLines(inventoryUiState.selectedSectorId);
    const line = lines[lineIdx];
    if (!line) return;
    const totalUep = computeBlindLineTotalUep(line);
    const el = document.querySelector(`[data-blind-total-display="${lineIdx}"]`);
    if (el) {
      const decimals = line.uep === 'un' ? 0 : 2;
      el.innerHTML = `--&gt; Total Físico Apurado pelo Sistema: <strong>${totalUep.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} ${escapeHtml(line.uep)}</strong>`;
    }
  }

  function renderLossesTab1BlindCount() {
    const sectorId = inventoryUiState.selectedSectorId || 'seco';
    const lines = ensureBlindSectorLines(sectorId);
    const searchQ = (inventoryUiState.searchBarcodeQuery || '').trim().toLowerCase();

    const visibleLines = lines.map((line, idx) => ({ line, idx })).filter(({ line }) => {
      if (!searchQ) return true;
      const prod = currentProduct(line.productId);
      const code9 = prod ? ensureProductCode(prod) : '';
      const fmt9 = prod ? formatProductCode9(code9) : '';
      const eans = (prod?.purchasePackagings || []).map((pk) => String(pk.supplierEan || '')).join(' ');
      return (
        code9.includes(searchQ) ||
        fmt9.includes(searchQ) ||
        eans.includes(searchQ) ||
        String(prod?.name || '').toLowerCase().includes(searchQ) ||
        String(line.lotCode || '').toLowerCase().includes(searchQ)
      );
    });

    const extraModalHtml = inventoryUiState.showAddExtraModal ? `
      <div class="subpanel" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
          <h3 class="subpanel-title">[ + Adicionar Item Avulso Encontrado no Setor ]</h3>
          <button type="button" class="btn small secondary" data-action="inv-toggle-add-extra">Fechar ×</button>
        </div>
        <form id="inv-add-extra-item-form">
          <div class="form-grid">
            ${field('Produto / Insumo Físico *:', 'inv-extra-prod', `<select id="inv-extra-prod" name="productId" required>${(state.products || []).filter((p) => p.movesStock !== false).map((p, i) => `<option value="${escapeHtml(p.id)}">${escapeHtml(formatProductCode9(ensureProductCode(p, i + 1)))} - ${escapeHtml(p.name)}</option>`).join('')}</select>`, true)}
          </div>
          <div class="form-actions">
            <button type="submit" class="btn small">[ Inserir na Folha Cega Deste Setor ]</button>
          </div>
        </form>
      </div>` : '';

    const cardsHtml = visibleLines.length ? visibleLines.map(({ line, idx }) => {
      const prod = currentProduct(line.productId);
      const code9 = prod ? formatProductCode9(ensureProductCode(prod)) : '01.00.00001';
      const totalUep = computeBlindLineTotalUep(line);
      const decimals = line.uep === 'un' ? 0 : 2;
      const closedTitle = line.uep === 'un' ? 'Pacotes Fechados:' : 'Embalagens Fechadas:';
      const looseTitle = line.uep === 'un' ? 'Unidades Soltas:' : 'Unidades / Peso Avulso:';

      const pkgs = prod ? ensureProductPackagings(prod) : [];
      const closedOptions = [
        { factor: line.closedFactor, label: line.closedLabel },
        ...pkgs.filter((pk) => Number(pk.factor) !== Number(line.closedFactor)).map((pk) => ({
          factor: Number(pk.factor) || 1,
          label: `${pk.label} (${number(pk.factor, 0)} ${line.uep})`
        }))
      ];

      const looseOptions = [
        { factor: line.looseFactor, label: line.looseLabel },
        ...(line.looseFactor !== 1 ? [{ factor: 1, label: `Unidade Base Direta (${line.uep.toUpperCase()} · fator 1)` }] : []),
        ...(prod?.id === 'ingredient-milk' && line.looseFactor !== 395 ? [{ factor: 395, label: 'Lata avulsa 395g (LT395G)' }] : [])
      ];

      return `<article class="blind-count-card ${line.counted ? 'is-counted' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px">
          <div>
            <div style="font:700 15px/1.3 'Space Grotesk',sans-serif;color:var(--ink)">
              ITEM: <code>${escapeHtml(code9)}</code> - ${escapeHtml(prod?.name || 'Item')} <span class="tag">UEP: ${escapeHtml(line.uep)}</span>
            </div>
            <div class="row-meta" style="margin-top:3px">
              Local: <strong>${escapeHtml(line.location)}</strong> | Lote Ativo: <strong><code>${escapeHtml(line.lotCode)}</code></strong>
            </div>
          </div>
          <span class="tag ${line.counted ? 'green' : 'orange'}">${line.counted ? '[ 🟢 Contado ]' : '[ ⚪ Aguardando Contagem ]'}</span>
        </div>

        <div style="font-size:11.5px;font-weight:700;color:var(--muted);letter-spacing:.04em;text-transform:uppercase">
          INFORME EXATAMENTE O QUE ENCONTROU NA PRATELEIRA (SEM SALDO DO SISTEMA):
        </div>

        <div class="blind-count-inputs">
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px">${closedTitle}</label>
            <div style="display:grid;grid-template-columns:88px 1fr;gap:6px">
              <input type="number" min="0" step="1" value="${line.closedQty}" data-blind-line="${idx}" data-blind-field="closedQty" aria-label="${closedTitle}">
              <select data-blind-line="${idx}" data-blind-field="closedFactor" aria-label="Tipo de Embalagem Fechada">
                ${closedOptions.map((o) => `<option value="${o.factor}" data-label="${escapeHtml(o.label)}"${Number(o.factor) === Number(line.closedFactor) ? ' selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px">${looseTitle}</label>
            <div style="display:grid;grid-template-columns:88px 1fr;gap:6px">
              <input type="number" min="0" step="any" value="${line.looseQty}" data-blind-line="${idx}" data-blind-field="looseQty" aria-label="${looseTitle}">
              <select data-blind-line="${idx}" data-blind-field="looseFactor" aria-label="Unidade Avulsa">
                ${looseOptions.map((o) => `<option value="${o.factor}" data-label="${escapeHtml(o.label)}"${Number(o.factor) === Number(line.looseFactor) ? ' selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>

        <div class="blind-count-total-bar">
          <div class="tag ${line.counted ? 'green' : ''}" style="font-size:13px;padding:7px 12px" data-blind-total-display="${idx}">
            --&gt; Total Físico Apurado pelo Sistema: <strong>${totalUep.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} ${escapeHtml(line.uep)}</strong>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn small secondary" data-action="inv-recount-line" data-index="${idx}">[ Recontar ]</button>
            <button type="button" class="btn small" data-action="inv-save-blind-line" data-index="${idx}">[ Salvar Linha ]</button>
          </div>
        </div>
      </article>`;
    }).join('') : empty('Nenhum insumo encontrado neste setor para o filtro informado.');

    const countedCount = lines.filter((l) => l.counted).length;

    return `<div class="products-single-col">
      ${panel(
        'ABA 1: [ CONTAGEM ATIVA / FOLHA CEGA ] (Uso Operacional com Celular/Tablet ou Prancheta)',
        'Contagem Cega Estrita: o saldo teórico do sistema fica 100% oculto para evitar viés de confirmação. Informe caixas fechadas + unidades soltas e o motor converte para a UEP.',
        `<div class="stack" style="gap:14px">
          <div class="subpanel" style="margin:0">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
              <h3 class="subpanel-title">[ CABEÇALHO DA CONTAGEM CÍCLICA POR SETOR ]</h3>
              <button type="button" class="btn small secondary" data-action="inv-print-blind-sheet">[ 🖨️ Imprimir Folha Padronizada de Contagem Cega ]</button>
            </div>
            <div class="form-grid">
              ${field('Setor Físico da Cozinha *:', 'inv-sector-select', `<select id="inv-sector-select">${KITCHEN_PHYSICAL_SECTORS.map((s) => `<option value="${escapeHtml(s.id)}"${s.id === sectorId ? ' selected' : ''}>${escapeHtml(s.label)}</option>`).join('')}</select>`, true)}
              ${field('Responsável / Auditor:', 'inv-operator-input', `<input id="inv-operator-input" value="${escapeHtml(inventoryUiState.operatorName)}" maxlength="60">`)}
              ${field('Data / Progresso da Folha:', 'inv-progress-chip', `<div class="tag green" style="padding:10px 12px;font-size:13px">${friendlyDate(isoToday())} · <strong>${countedCount}/${lines.length} itens contados</strong></div>`)}
            </div>
          </div>

          <div class="catalog-toolbar" style="margin:0">
            <div class="catalog-toolbar-search" style="width:100%">
              <input type="search" id="inv-blind-search" value="${escapeHtml(inventoryUiState.searchBarcodeQuery)}" placeholder="🔍 Bipar código de barras EAN / SKU 9 dígitos ou buscar nome do insumo...">
            </div>
          </div>

          ${extraModalHtml}

          <div class="stack" style="gap:12px">
            ${cardsHtml}
          </div>

          <div class="form-actions" style="justify-content:space-between;margin-top:8px">
            <button type="button" class="btn secondary" data-action="inv-toggle-add-extra">[ + Adicionar Item Avulso Fora da Lista ]</button>
            <button type="button" class="btn" data-action="inv-finalize-blind-count">[ [V] FINALIZAR E ENVIAR P/ CONCILIAÇÃO ]</button>
          </div>
        </div>`
      )}
    </div>`;
  }

  function renderLossesTab2Conciliation() {
    if (!Array.isArray(state.inventorySessions) || !state.inventorySessions.length) {
      state.inventorySessions = initialData(true).inventorySessions;
    }
    const sessions = state.inventorySessions;
    const activeSession = sessions.find((s) => s.id === inventoryUiState.selectedSessionId) || sessions[0];
    const lines = activeSession?.lines || [];

    const totalSkusCounted = lines.length + (Number(activeSession?.extraConformCount) || 0);
    const divergentLines = lines.filter((l) => Math.abs(Number(l.diffQty) || 0) > 0.001);
    const conformCount = Math.max(0, totalSkusCounted - divergentLines.length);
    const accuracyPct = totalSkusCounted > 0 ? ((conformCount / totalSkusCounted) * 100) : 100;
    const netFinancialImpact = lines.reduce((acc, l) => acc + (Number(l.financialImpact) || 0), 0);

    const sessionOptsHtml = sessions.map((s) =>
      `<option value="${escapeHtml(s.id)}"${s.id === activeSession?.id ? ' selected' : ''}>${escapeHtml(s.code)} - ${escapeHtml(s.sectorLabel)} (Concluído por ${escapeHtml(s.operator)} · ${s.status === 'homologated' ? 'Homologado' : s.status === 'recount_requested' ? '2ª Contagem Exigida' : 'Aguardando Aprovação'})</option>`
    ).join('');

    const tableRows = lines.map((line) => {
      const prod = currentProduct(line.productId);
      const decimals = line.uep === 'un' ? 0 : 0;
      const isDiv = Math.abs(Number(line.diffQty) || 0) > 0.001;
      const diffSign = line.diffQty > 0 ? '+ ' : '- ';
      const variationText = isDiv
        ? `${diffSign}${number(Math.abs(line.diffQty), decimals)} ${line.uep}${line.diffCommercialHint ? ` (${line.diffCommercialHint})` : ''}`
        : `0 ${line.uep} (100%)`;
      const impactText = isDiv
        ? `${line.financialImpact < 0 ? '- ' : '+ '}${money(Math.abs(line.financialImpact))}`
        : money(0);

      let actionBtnHtml = '<span class="tag green">[ OK ]</span>';
      if (isDiv) {
        if (line.adjusted) {
          actionBtnHtml = `<span class="tag green">[ Homologado · ${escapeHtml(line.reasonCode || 'Ajuste')} ]</span>`;
        } else {
          actionBtnHtml = `<button type="button" class="btn small ${inventoryUiState.adjustingLineId === line.id ? '' : 'danger'}" data-action="inv-open-adjust-modal" data-line-id="${escapeHtml(line.id)}">[ Ajustar ]</button>`;
        }
      }

      return `<tr>
        <td><strong>${escapeHtml(prod?.shortAlias || prod?.name || 'SKU')}</strong><br><span class="row-meta">Lote: <code>${escapeHtml(line.lotCode)}</code> · ${escapeHtml(line.location)}</span></td>
        <td><strong>${number(line.theoreticalQty, decimals)} ${escapeHtml(line.uep)}</strong></td>
        <td><strong>${number(line.countedQty, decimals)} ${escapeHtml(line.uep)}</strong><br><span class="row-meta">${line.closedQty}× emb. + ${line.looseQty} avulso</span></td>
        <td style="font-weight:700;color:${isDiv ? (line.diffQty < 0 ? 'var(--red,#b91c1c)' : 'var(--amber,#b45309)') : 'var(--green,#15803d)'}">${escapeHtml(variationText)}</td>
        <td style="font-weight:700;color:${line.financialImpact < 0 ? 'var(--red,#b91c1c)' : 'var(--ink)'}">${escapeHtml(impactText)}</td>
        <td>${actionBtnHtml}</td>
      </tr>`;
    });

    const adjustingLine = lines.find((l) => l.id === inventoryUiState.adjustingLineId && Math.abs(Number(l.diffQty) || 0) > 0.001 && !l.adjusted) ||
      divergentLines.find((l) => !l.adjusted);

    let adjustModalHtml = '';
    if (adjustingLine && activeSession?.status !== 'recount_requested') {
      const adjProd = currentProduct(adjustingLine.productId);
      const isShortage = adjustingLine.diffQty < 0;
      const selectedReason = inventoryUiState.adjustingReasonCode || adjustingLine.reasonCode || '02';

      adjustModalHtml = `
        <div class="subpanel" style="margin-top:16px;border:2px solid var(--caramel);background:var(--surface)">
          <h3 class="subpanel-title">[ MODAL DE JUSTIFICATIVA DO AJUSTE &amp; AUDITORIA GERENCIAL ]</h3>
          <p style="margin:6px 0 12px;font-size:13.5px">
            Item: <strong>${escapeHtml(adjProd?.name || 'Insumo')}</strong> |
            ${isShortage ? 'Falta Apurada:' : 'Sobra Apurada:'}
            <strong style="color:${isShortage ? 'var(--red,#b91c1c)' : 'var(--green,#15803d)'}">${number(Math.abs(adjustingLine.diffQty), 0)} ${escapeHtml(adjustingLine.uep)} (${escapeHtml(adjustingLine.diffCommercialHint || 'Divergência física')})</strong> |
            Impacto Financeiro: <strong>${adjustingLine.financialImpact < 0 ? '- ' : '+ '}${money(Math.abs(adjustingLine.financialImpact))}</strong>
          </p>
          <form id="inv-homologate-adjustment-form">
            <input type="hidden" name="sessionId" value="${escapeHtml(activeSession.id)}">
            <input type="hidden" name="lineId" value="${escapeHtml(adjustingLine.id)}">
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:8px">Motivo Obrigatório da Divergência (Alimenta o DRE):</label>
            <div style="display:grid;gap:8px;margin-bottom:14px">
              ${STANDARDIZED_LOSS_REASONS.map((r) => `
                <label class="check-pill" style="padding:10px 12px">
                  <input type="radio" name="reasonCode" value="${escapeHtml(r.code)}" ${selectedReason === r.code ? 'checked' : ''} required>
                  <span><strong>${escapeHtml(r.label)}</strong></span>
                </label>
              `).join('')}
            </div>
            <div style="margin-bottom:12px;max-width:340px">
              <label for="inv-manager-pin" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px">🔐 PIN do Gestor p/ Homologar Ajuste (Padrão: 1234) *</label>
              <input id="inv-manager-pin" name="managerPin" type="password" inputmode="numeric" maxlength="8" placeholder="Digite o PIN do Gestor (1234)" required>
            </div>
            <div class="inline-hint" style="margin-bottom:12px">
              --&gt; Ao homologar: o saldo do sistema será ajustado para <strong>${number(adjustingLine.countedQty, 0)} ${escapeHtml(adjustingLine.uep)}</strong>, gravando snapshot no Kardex, lançando <strong>${money(Math.abs(adjustingLine.financialImpact))}</strong> no DRE e registrando na Trilha Imutável.
            </div>
            <div class="form-actions" style="justify-content:space-between">
              <button type="button" class="btn danger" data-action="inv-reject-recount" data-session-id="${escapeHtml(activeSession.id)}">[ REJEITAR CONTAGEM (Exigir 2ª Contagem Cega) ]</button>
              <button type="submit" class="btn">[ [V] HOMOLOGAR AJUSTE DE ESTOQUE ]</button>
            </div>
          </form>
        </div>`;
    } else if (activeSession?.status === 'recount_requested') {
      adjustModalHtml = `
        <div class="alert-banner-amber" style="margin-top:14px">
          <strong>🔄 2ª CONTAGEM CEGA SOLICITADA PELO GESTOR:</strong> A sessão <code>${escapeHtml(activeSession.code)}</code> foi rejeitada na conciliação e reaberta na Aba 1 para recontagem física sem saldo visível.
          <div><button type="button" class="btn small" data-action="switch-inventory-tab" data-tab="blind_count">[ Ir para Aba 1: Recontar Setor ]</button></div>
        </div>`;
    }

    return `<div class="products-single-col">
      ${panel(
        'ABA 2: [ CONCILIAÇÃO & DIVERGÊNCIAS ] (Visão Gerencial / Auditoria)',
        '(i) Compara a contagem física cega com o saldo teórico do banco de dados, mede a acurácia do estoque e gera os ajustes contábeis/DRE mediante aprovação.',
        `<div class="stack" style="gap:16px">
          ${field('Sessão de Inventário Auditada:', 'inv-session-select', `<select id="inv-session-select">${sessionOptsHtml}</select>`, true)}

          <div class="grid metrics">
            ${metric('Total de Itens Contados', `${totalSkusCounted} SKUs`, `Setor: ${activeSession?.sectorLabel?.split(' - ')[0] || 'Almoxarifado'}`)}
            ${metric('Acurácia de Estoque', `${accuracyPct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`, `${conformCount} conformes / ${divergentLines.length} divergente(s)`)}
            ${metric('Impacto Financeiro Líquido', `${netFinancialImpact < 0 ? '- ' : ''}${money(Math.abs(netFinancialImpact))}`, netFinancialImpact < 0 ? 'Prejuízo apurado no lote' : 'Sem perda líquida')}
          </div>

          <div>
            <h3 class="subpanel-title" style="margin-bottom:8px">TABELA DE DIVERGÊNCIAS E CONFORMIDADE:</h3>
            ${table(['Produto / Lote', 'Teórico (BD)', 'Físico Real', 'Variação', 'Impacto R$', 'Ação'], tableRows, 'Nenhum item nesta sessão.')}
          </div>

          ${adjustModalHtml}
        </div>`
      )}
    </div>`;
  }

  function renderLossesTab3QuickLoss() {
    const stockProducts = (state.products || []).filter((p) => p.movesStock !== false);
    const selectedProd = currentProduct(inventoryUiState.quickLossProductId) || currentProduct('semi-brigadeiro-mass') || stockProducts[0];
    const uep = (selectedProd?.unit || 'g').toLowerCase();
    const pkgs = selectedProd ? ensureProductPackagings(selectedProd) : [];

    const prodLots = (state.stockLots || []).filter((l) => l.productId === selectedProd?.id);
    const lotOptions = prodLots.length
      ? prodLots.map((l) => [l.lotCode, `${l.lotCode} (Validade: ${friendlyDate(l.expiryDate)} · Saldo: ${number(l.qtyBase, 0)} ${l.baseUnit || uep})`])
      : [[
        selectedProd?.id === 'semi-brigadeiro-mass' ? 'L-MASSA-261130-01' : `L-${ensureProductCode(selectedProd).slice(-4)}-ATUAL`,
        selectedProd?.id === 'semi-brigadeiro-mass'
          ? `L-MASSA-261130-01 (Validade: ${friendlyDate(addDays(isoToday(), 4))})`
          : `L-${ensureProductCode(selectedProd).slice(-4)}-ATUAL (Lote em uso na bancada)`
      ]];

    const measureOptions = [
      ['uep', `${uep === 'g' ? 'Gramas (g)' : uep === 'ml' ? 'Mililitros (ml)' : 'Unidades (un)'} — UEP Direta`],
      ...pkgs.map((pk) => [`pkg:${pk.factor}:${pk.label}`, `${pk.label} (${number(pk.factor, 0)} ${uep})`])
    ];

    let measureFactor = 1;
    if (String(inventoryUiState.quickLossMeasureKey || '').startsWith('pkg:')) {
      measureFactor = Math.max(1, Number(inventoryUiState.quickLossMeasureKey.split(':')[1]) || 1);
    }
    const baseLossQty = (Number(inventoryUiState.quickLossInputQty) || 0) * measureFactor;
    const unitCostVal = selectedProd ? (costPerUnit(selectedProd.id) || computeBaseUnitCost(selectedProd)) : 0;
    const estimatedLossCost = baseLossQty * unitCostVal;

    const historyRows = (state.losses || []).slice().reverse().map((loss) => {
      const prod = currentProduct(loss.productId);
      const rMeta = getLossReasonMeta(loss.reasonCode || loss.reason);
      return `<tr>
        <td>${friendlyDate(loss.date)}<br><span class="row-meta">Lote: <code>${escapeHtml(loss.lotCode || 'FEFO')}</code></span></td>
        <td><strong>${escapeHtml(prod?.name || productName(loss.productId))}</strong>${loss.notes ? `<br><span class="row-meta">${escapeHtml(loss.notes)}</span>` : ''}</td>
        <td><strong>-${escapeHtml(formatComfortStock(loss.qty, prod?.unit || 'un'))}</strong></td>
        <td><span class="tag ${rMeta.code === '06' ? 'orange' : 'red'}">${escapeHtml(rMeta.short)}</span></td>
        <td><strong>${money(loss.cost)}</strong></td>
      </tr>`;
    });

    return `<div class="products-single-col">
      ${panel(
        'ABA 3: [ REGISTRO RÁPIDO DE PERDA / DESCARTE NA BANCADA ]',
        '(i) Para o dia a dia da cozinha: queimou uma calda, quebrou um pote ou retirou amostra de degustação? Lance em menos de 10 segundos para blindar o estoque e alimentar o DRE.',
        `<form id="loss-form">
          <div class="stack" style="gap:16px">
            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">1. O QUE FOI DESCARTADO OU CONSUMIDO?</h3>
              <div class="form-grid" style="margin-top:8px">
                ${field('Produto / Insumo / Semi-Acabado *:', 'loss-product', `<select id="loss-product" name="productId" required>${stockProducts.map((p, i) => `<option value="${escapeHtml(p.id)}"${p.id === selectedProd?.id ? ' selected' : ''}>${escapeHtml(formatProductCode9(ensureProductCode(p, i + 1)))} - ${escapeHtml(p.name)}</option>`).join('')}</select>`, true)}
                ${field('Lote do Item (FEFO) *:', 'loss-lot', `<select id="loss-lot" name="lotCode" required>${selectOptions(lotOptions, inventoryUiState.quickLossLotCode)}</select>`, true)}
              </div>
            </div>

            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">2. QUANTIDADE PERDIDA</h3>
              <div class="form-grid" style="margin-top:8px">
                ${field('Informar em *:', 'loss-input-qty', `<div style="display:grid;grid-template-columns:130px 1fr;gap:8px"><input id="loss-input-qty" name="inputQty" type="number" min="0.001" step="any" value="${inventoryUiState.quickLossInputQty}" required><select id="loss-measure" name="measureKey">${selectOptions(measureOptions, inventoryUiState.quickLossMeasureKey)}</select></div>`, true)}
                ${field('Impacto Calculado na UEP / DRE:', 'loss-preview-chip', `<div class="tag red" style="padding:10px 12px;font-size:13px">Baixa: <strong>-${number(baseLossQty, uep === 'un' ? 0 : 2)} ${escapeHtml(uep)}</strong> · Custo DRE: <strong>${money(estimatedLossCost)}</strong></div>`)}
              </div>
            </div>

            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">3. MOTIVO PADRONIZADO DO DESCARTE / BAIXA *</h3>
              <div style="display:grid;gap:8px;margin-top:8px">
                ${STANDARDIZED_LOSS_REASONS.map((r) => `
                  <label class="check-pill" style="padding:11px 14px">
                    <input type="radio" name="reasonCode" value="${escapeHtml(r.code)}" ${inventoryUiState.quickLossReasonCode === r.code ? 'checked' : ''} required>
                    <span><strong>${escapeHtml(r.label)}</strong></span>
                  </label>
                `).join('')}
              </div>
              <div style="margin-top:12px">
                ${field('Observação Curta da Bancada:', 'loss-notes', `<input id="loss-notes" name="notes" maxlength="140" value="${escapeHtml(inventoryUiState.quickLossNotes)}" placeholder="Ex: Massa passou do ponto na panela de cobre boca 2 e açucarou">`)}
              </div>
            </div>

            <div class="form-actions" style="justify-content:space-between">
              <button type="button" class="btn secondary" data-action="loss-reset-quick-form">[ CANCELAR / LIMPAR ]</button>
              <button type="submit" class="btn danger">[ [X] REGISTRAR BAIXA POR PERDA ]</button>
            </div>
          </div>
        </form>

        <div style="margin-top:22px">
          <h3 class="subpanel-title" style="margin-bottom:8px">HISTÓRICO AUDITÁVEL DE PERDAS, QUEBRAS &amp; AMOSTRAS (INTEGRADO AO DRE):</h3>
          ${table(['Data / Lote', 'Item / Observação', 'Baixa na UEP', 'Classificação', 'Impacto DRE'], historyRows, 'Nenhuma perda registrada.')}
        </div>`
      )}
    </div>`;
  }

  function renderLosses() {
    const activeTab = inventoryUiState.activeTab || 'blind_count';
    const sessionsCount = Array.isArray(state.inventorySessions) ? state.inventorySessions.length : 1;
    const lossesCount = Array.isArray(state.losses) ? state.losses.length : 0;

    const tabsNavHtml = `
      <nav class="products-tabs-bar" aria-label="Navegação de Inventário e Controle de Perdas">
        <button type="button" class="products-tab-btn ${activeTab === 'blind_count' ? 'is-active' : ''}" data-action="switch-inventory-tab" data-tab="blind_count">
          <span class="tab-title">CONTAGEM ATIVA</span>
          <span class="tab-sub">(Folha Cega Mobile / Prancheta)</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'conciliation' ? 'is-active' : ''}" data-action="switch-inventory-tab" data-tab="conciliation">
          <span class="tab-title">CONCILIAÇÃO &amp; DIVERGÊNCIA</span>
          <span class="tab-sub">(Aprovação Gerencial · ${sessionsCount})</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'quick_loss' ? 'is-active' : ''}" data-action="switch-inventory-tab" data-tab="quick_loss">
          <span class="tab-title">REGISTRO RÁPIDO DE PERDA</span>
          <span class="tab-sub">(Descarte na Bancada · ${lossesCount})</span>
        </button>
      </nav>`;

    let contentHtml = '';
    if (activeTab === 'conciliation') contentHtml = renderLossesTab2Conciliation();
    else if (activeTab === 'quick_loss') contentHtml = renderLossesTab3QuickLoss();
    else contentHtml = renderLossesTab1BlindCount();

    return `${pageHeading('KITCHEN :: PRODUÇÃO E ESTOQUE > INVENTÁRIO & CONTROLE DE PERDAS', 'Contagem Cega Multi-Unidade por Setor, Conciliação Gerencial e Baixa Rápida Classificada (01 a 06)', 'Impeça que o estoque virtual descole da prateleira física: conte caixas fechadas + avulsos sem viés, audite o impacto em R$ e alimente o DRE automaticamente.')}
      ${tabsNavHtml}
      ${contentHtml}`;
  }

  function renderExpress() {
    const op = expressUiState.operation || 'finish_pan';
    const allStockProds = (state.products || []).filter((p) => p.movesStock !== false);
    const candidateProds = op === 'finish_pan'
      ? allStockProds.filter((p) => p.typeCode === '02' || p.typeCode === '04' || p.kind === 'semi_finished' || p.kind === 'finished_product')
      : op === 'open_pack'
        ? allStockProds.filter((p) => p.typeCode === '01' || p.kind === 'raw_material')
        : allStockProds;
    const prodList = candidateProds.length ? candidateProds : allStockProds;
    const selectedProd = prodList.find((p) => p.id === expressUiState.productId) || prodList[0];
    const uep = (selectedProd?.unit || 'g').toLowerCase();
    const pkgs = selectedProd ? ensureProductPackagings(selectedProd) : [];

    const unitOpts = [
      ['uep', uep],
      ...pkgs.map((pk) => [`pkg:${pk.factor}:${pk.label}`, `${pk.label} (${number(pk.factor, 0)} ${uep})`])
    ];

    const destOrReasonOpts = op === 'finish_pan'
      ? [
        ['Câmara Fria A', 'Câmara Fria A (Refrig. 2°C-8°C · +5 dias)'],
        ['Bancada Confeitaria', 'Bancada Confeitaria (Ambiente Fresco · +3 dias)'],
        ['Freezer (-18°C)', 'Freezer Congelados (-18°C · +30 dias)'],
        ['Vitrine / Expedição', 'Vitrine / Expedição Pronta Entrega']
      ]
      : op === 'open_pack'
        ? [
          ['Pote Hermético Seco (+30d)', 'Pote Plástico Hermético Seco (+30 dias ANVISA)'],
          ['Geladeira 2°C-8°C (+5d)', 'Câmara Fria / Geladeira 2°C-8°C (+5 dias ANVISA)'],
          ['Bisnaga / Cuba Bancada (+15d)', 'Bisnaga / Cuba Vedada na Bancada (+15 dias ANVISA)']
        ]
        : STANDARDIZED_LOSS_REASONS.map((r) => [r.code, r.label]);

    const step3Label = op === 'quick_loss' ? '3. Motivo da Perda / Baixa *:' : '3. Destino / Conservação ANVISA *:';
    const btnText = op === 'quick_loss'
      ? '[ [X] CONFIRMAR BAIXA IMEDIATA NO ESTOQUE ]'
      : '[ [V] CONFIRMAR E IMPRIMIR ETIQUETA 🖨️ ]';

    const lastLbl = (state.printedLabels || []).find((l) => l.id === expressUiState.lastGeneratedLabelId) || (state.printedLabels || [])[0];

    return `<div class="products-single-col">
      ${panel(
        '⚡ KITCHEN EXPRESS :: REGISTRO RÁPIDO DE BANCADA (3 CLIQUES)',
        'Modo de alta ergonomia (botões >= 56px) para operação com luva ou celular em suporte de parede. Registra estoque, lote FEFO e etiqueta térmica RDC 216 em uma única ação.',
        `<div class="stack" style="gap:18px">
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.05em">SELECIONE A OPERAÇÃO DE BANCADA:</div>
            <div class="express-ops-grid">
              <button type="button" class="express-op-btn ${op === 'finish_pan' ? 'is-active' : ''}" data-action="express-select-op" data-op="finish_pan">
                <span>🍳 FINALIZAR PANELA</span>
                <small>Entrada 02/04 + Etiqueta RDC 216</small>
              </button>
              <button type="button" class="express-op-btn ${op === 'quick_loss' ? 'is-active' : ''}" data-action="express-select-op" data-op="quick_loss">
                <span>🗑️ PERDA / DESCARTE</span>
                <small>Baixa imediata + DRE (01 a 06)</small>
              </button>
              <button type="button" class="express-op-btn ${op === 'open_pack' ? 'is-active' : ''}" data-action="express-select-op" data-op="open_pack">
                <span>📦 ABRIR PACOTE</span>
                <small>Pós-abertura ANVISA + Etiqueta</small>
              </button>
            </div>
          </div>

          <form id="kitchen-express-form" class="subpanel" style="margin:0;padding:18px">
            <input type="hidden" name="operation" value="${escapeHtml(op)}">
            <div class="stack express-touch-field" style="gap:14px">
              ${field('1. Item *:', 'express-product', `<select id="express-product" name="productId" required>${prodList.map((p, i) => `<option value="${escapeHtml(p.id)}"${p.id === selectedProd?.id ? ' selected' : ''}>${escapeHtml(formatProductCode9(ensureProductCode(p, i + 1)))} - ${escapeHtml(p.name)}</option>`).join('')}</select>`, true)}
              ${field('2. Quantidade Pesada na Balança / Contada *:', 'express-qty', `<div style="display:grid;grid-template-columns:1fr 170px;gap:10px"><input id="express-qty" name="qty" type="number" min="0.01" step="any" value="${expressUiState.qty}" required><select id="express-unit" name="unitKey">${selectOptions(unitOpts, expressUiState.unitKey)}</select></div>`, true)}
              ${field(step3Label, 'express-dest-reason', `<select id="express-dest-reason" name="destOrReason">${selectOptions(destOrReasonOpts, expressUiState.destOrReason)}</select>`, true)}
            </div>
            <div style="margin-top:18px">
              <button type="submit" class="btn ${op === 'quick_loss' ? 'danger' : ''} express-confirm-btn">${btnText}</button>
            </div>
          </form>

          ${lastLbl ? `
            <div class="subpanel" style="margin:0">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
                <h3 class="subpanel-title">ÚLTIMA ETIQUETA TÉRMICA RDC 216 PRONTA PARA IMPRESSÃO:</h3>
                <button type="button" class="btn small" data-action="labels-print-one" data-id="${escapeHtml(lastLbl.id)}">[ 🖨️ Imprimir Etiqueta Agora ]</button>
              </div>
              <div style="max-width:380px">
                ${renderThermalLabelCardHtml(lastLbl)}
              </div>
            </div>` : ''}
        </div>`
      )}
    </div>`;
  }

  const POS_PAYMENT_METHODS = [
    { id: 'pix', label: 'Pix Direto (Conta Loja)', feeRate: 0, settlement: 'D+0' },
    { id: 'credit_1x', label: 'Cartão Crédito 1x', feeRate: 3.2, settlement: 'D+30' },
    { id: 'debit', label: 'Cartão Débito', feeRate: 1.5, settlement: 'D+1' },
    { id: 'cash', label: 'Dinheiro (Gaveta Física)', feeRate: 0, settlement: 'Imediato' },
    { id: 'boleto_pix_prazo', label: 'Boleto / Pix Agendado (A Prazo)', feeRate: 0, settlement: 'No Vencimento' }
  ];

  const posUiState = {
    activeTab: 'checkout', // 'checkout' | 'pv_center' | 'treasury'
    channel: 'Balcão', // 'Balcão' | 'WhatsApp / Direto' | 'Delivery' | 'Encomenda Futura'
    saleProfile: 'standard', // 'standard' | 'direct_no_nf'
    customerName: '',
    customerDoc: '',
    deliveryDateIso: '',
    deliveryTimeStr: '14:00',
    menuSearch: '',
    menuTypeFilter: 'all', // 'all' | '04' | '05' | '06' | '10'
    cart: [
      { id: 'cart-1', productId: 'finished-brigadeiro-pote-3un', qty: 2, unitPrice: 12.0 },
      { id: 'cart-2', productId: 'resale-soda-can', qty: 1, unitPrice: 6.0 },
      { id: 'cart-3', productId: 'service-delivery-fee', qty: 1, unitPrice: 10.0 }
    ],
    showComodatoPicker: false,
    attachedComodato: null, // { productId, qty, returnDueDate }
    discount: 0,
    paymentCondition: 'full', // 'full' | 'deposit_50' | 'term_b2b'
    splitPayments: [
      { id: 'sp-1', method: 'pix', amount: 40.0 }
    ],
    fiscalChoice: 'receipt_only', // 'receipt_only' | 'nfce_now' | 'pending_nfe'
    pvSearchQuery: '',
    pvFiscalFilter: 'all', // 'all' | 'receipt_only' | 'with_nf' | 'pending_nfe' | 'open_balance' | 'canceled'
    inspectingReceiptPvId: '',
    showDrawerModal: '', // '' | 'supply' | 'bleed' | 'close_shift'
    physicalCashCounted: 480.0
  };

  const ordersUiState = {
    activeTab: 'expedition', // 'expedition' | 'scheduled' | 'comodatos'
    checkedPickItems: {}
  };

  function getPosPaymentMeta(methodId) {
    const found = POS_PAYMENT_METHODS.find((m) => m.id === methodId) || POS_PAYMENT_METHODS[0];
    let rate = found.feeRate;
    if (methodId === 'debit' && Number.isFinite(Number(state.settings?.debitCardRate))) {
      rate = Number(state.settings.debitCardRate);
    } else if (methodId === 'credit_1x' && Number.isFinite(Number(state.settings?.cardRate))) {
      rate = Math.max(rate, Number(state.settings.cardRate));
    }
    return { ...found, feeRate: rate };
  }

  function nextPvSequenceCodes() {
    const list = Array.isArray(state.salesOrders) ? state.salesOrders : [];
    const yyyymm = isoToday().slice(0, 7).replace('-', '');
    const seq = 491 + list.length;
    const padded = String(seq).padStart(4, '0');
    return {
      pvCode: `PV-${yyyymm}-${padded}`,
      receiptNumber: `R-${padded}`,
      seqNum: padded
    };
  }

  function computeCartTotals() {
    let subtotal = 0;
    (posUiState.cart || []).forEach((line) => {
      const prod = currentProduct(line.productId);
      const price = Number.isFinite(Number(line.unitPrice)) && Number(line.unitPrice) >= 0
        ? Number(line.unitPrice)
        : Number(prod?.suggestedPrice || 0);
      line.unitPrice = price;
      subtotal += price * (Number(line.qty) || 0);
    });
    const discount = Math.min(subtotal, Math.max(0, Number(posUiState.discount) || 0));
    const total = Math.max(0, Number((subtotal - discount).toFixed(2)));

    const dueNow = posUiState.paymentCondition === 'deposit_50'
      ? Number((total * 0.5).toFixed(2))
      : posUiState.paymentCondition === 'term_b2b'
        ? 0
        : total;

    let paidNow = 0;
    let feeTotal = 0;
    (posUiState.splitPayments || []).forEach((sp) => {
      const amt = Math.max(0, Number(sp.amount) || 0);
      const meta = getPosPaymentMeta(sp.method);
      paidNow += amt;
      feeTotal += Number(((amt * meta.feeRate) / 100).toFixed(2));
    });

    const changeAmount = paidNow > dueNow && dueNow > 0 ? Number((paidNow - dueNow).toFixed(2)) : 0;
    const effectivePaidTowardsOrder = Math.min(total, Math.max(0, paidNow - changeAmount));
    const remainingAmount = Math.max(0, Number((total - effectivePaidTowardsOrder).toFixed(2)));
    const netNow = Math.max(0, Number((effectivePaidTowardsOrder - feeTotal).toFixed(2)));

    return {
      subtotal,
      discount,
      total,
      dueNow,
      paidNow,
      feeTotal,
      netNow,
      changeAmount,
      effectivePaidTowardsOrder,
      remainingAmount
    };
  }

  function syncFirstSplitPaymentWithDueNow() {
    const totals = computeCartTotals();
    if (posUiState.splitPayments.length === 1) {
      posUiState.splitPayments[0].amount = totals.dueNow;
    }
  }

  function suggestFefoLotLabelForProduct(prod) {
    if (!prod) return 'Estoque Padrão';
    const tCode = String(prod.typeCode || productKindMeta(prod.kind).code || '04').padStart(2, '0');
    if (tCode === '10') return 'Serviço (Sem Estoque)';
    if (tCode === '06') return 'Combo Virtual Explodido nos SKUs Físicos';
    const lots = (state.stockLots || [])
      .filter((l) => l.productId === prod.id && Number(l.qtyBase) > 0)
      .sort((a, b) => String(a.expiryDate || '9999').localeCompare(String(b.expiryDate || '9999')));
    if (lots[0]) {
      return `${lots[0].lotCode} (Venc: ${friendlyDate(lots[0].expiryDate).slice(0, 5)})`;
    }
    return `L-${ensureProductCode(prod)}-${isoToday().replace(/-/g, '').slice(2)}`;
  }

  function formatOperationalReceiptText(pv) {
    const lines = [
      '================================================',
      `KITCHEN GOURMET :: PEDIDO ${pv.code}`,
      `RECIBO: #${pv.receiptNumber || 'R-0001'}  |  DATA: ${pv.createdAt}`,
      `CLIENTE: ${pv.customerName || 'Consumidor Final'}  |  CANAL: ${pv.channel}`,
      '------------------------------------------------',
      'ITENS DO PEDIDO:'
    ];
    (pv.items || []).forEach((it) => {
      lines.push(`  ${it.qty}x ${it.name} (${it.code9}) -> ${money(it.subtotal)}`);
    });
    lines.push('------------------------------------------------');
    lines.push(`SUBTOTAL: ${money(pv.subtotal)} | DESC: ${money(pv.discount)} | TOTAL: ${money(pv.total)}`);
    lines.push(`PAGO AGORA: ${money(pv.paidAmount)} | RESTANTE A PAGAR: ${money(pv.remainingAmount)}`);
    if (Array.isArray(pv.payments) && pv.payments.length) {
      lines.push('PAGAMENTOS: ' + pv.payments.map((p) => `${p.label}: ${money(p.amount)}`).join(' + '));
    }
    if (pv.comodato) {
      lines.push('------------------------------------------------');
      lines.push(`TERMO DE COMODATO (11): ${pv.comodato.qty}x ${pv.comodato.name}`);
      lines.push(`DEVOLUÇÃO PREVISTA ATÉ: ${friendlyDate(pv.comodato.returnDueDate)} (${pv.comodato.returned ? 'DEVOLVIDO' : 'EM PODER DO CLIENTE'})`);
    }
    lines.push('------------------------------------------------');
    if (pv.fiscalStatus === 'nfce_issued' || pv.fiscalStatus === 'nfe_issued') {
      lines.push(`DOC. FISCAL: ${pv.fiscalDocLabel}`);
      if (pv.fiscalKey) lines.push(`CHAVE SEFAZ: ${pv.fiscalKey}`);
    } else {
      lines.push('Comprovante interno de pedido — Sem valor fiscal');
    }
    lines.push('================================================');
    return lines.join('\n');
  }

  function openPrintWindowForReceiptOrOrder(pv, mode = 'receipt') {
    if (typeof window === 'undefined' || typeof window.open !== 'function') return false;
    const win = window.open('', '_blank', 'width=460,height=660');
    if (!win || !win.document) return false;
    const text = mode === 'kds'
      ? [
        '========================================',
        `COMANDA DE EXPEDIÇÃO KDS :: ${pv.code}`,
        `CLIENTE: ${pv.customerName} | MODALIDADE: ${pv.channel}`,
        `ENTREGA: ${pv.deliveryDateTime || 'Imediata'}`,
        '----------------------------------------',
        ...(pv.items || []).map((it) => `[ ] ${it.qty}x ${it.name}\n    Pegar Lote FEFO: ${it.fefoLot || 'Padrão'}`),
        '----------------------------------------',
        `EMBALAGEM DESPACHO (07): ${pv.dispatchPackLabel || '1x Sacola Kraft M'}`,
        pv.comodato ? `COMODATO (11): ${pv.comodato.qty}x ${pv.comodato.name} (Retorno: ${friendlyDate(pv.comodato.returnDueDate)})` : '',
        '========================================'
      ].filter(Boolean).join('\n')
      : formatOperationalReceiptText(pv);

    win.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escapeHtml(pv.code)}</title></head><body onload="window.print()" style="font-family:monospace;white-space:pre-wrap;padding:14px;font-size:12px">${escapeHtml(text)}</body></html>`);
    win.document.close();
    return true;
  }

  function renderPosShiftBanner() {
    const shift = state.cashShift || { shiftNumber: 18, status: 'open', operator: 'Ana Caixa', openingFloat: 150 };
    const kdsCount = (state.salesOrders || []).filter((pv) => !pv.canceled && pv.dispatchStatus === 'separating').length;
    const isOpen = shift.status === 'open';

    return `<div class="shift-banner">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <span class="tag ${isOpen ? 'green' : 'red'}">[ Caixa: ${isOpen ? `ABERTO (Turno #${shift.shiftNumber})` : 'FECHADO'} ]</span>
        <span class="tag">[ Operador: ${escapeHtml(shift.operator || user?.name || 'Ana Caixa')} ]</span>
        <span class="row-meta">Fundo Inicial: <strong>${money(shift.openingFloat || 0)}</strong></span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn small secondary" data-page="orders">[ 📦 Fila Expedição KDS (${kdsCount}) ↗ ]</button>
        <button type="button" class="btn small secondary" data-action="switch-pos-tab" data-tab="treasury">[ 💰 Gaveta / Turno ]</button>
      </div>
    </div>`;
  }

  function renderPosTab1Checkout() {
    const menuItems = menuProducts();
    const search = (posUiState.menuSearch || '').trim().toLowerCase();
    const typeFilter = posUiState.menuTypeFilter || 'all';
    const isFuture = posUiState.channel === 'Encomenda Futura';
    const nextCodes = nextPvSequenceCodes();
    const totals = computeCartTotals();

    const filteredMenu = menuItems.filter((prod) => {
      const tCode = String(prod.typeCode || productKindMeta(prod.kind).code || '04').padStart(2, '0');
      if (typeFilter !== 'all' && tCode !== typeFilter) return false;
      if (!search) return true;
      const code9 = ensureProductCode(prod);
      const fmt9 = formatProductCode9(code9);
      return (
        code9.includes(search) ||
        fmt9.includes(search) ||
        String(prod.name || '').toLowerCase().includes(search) ||
        String(prod.shortAlias || '').toLowerCase().includes(search)
      );
    });

    const clients = (state.people || []).filter((p) => p.role === 'Cliente');
    const selectedClientObj = clients.find((c) => c.name === posUiState.customerName);
    const clientOptionsHtml = [
      '<option value="">Consumidor Final (Venda Balcão / Rápida)</option>',
      ...clients.map((c) => `<option value="${escapeHtml(c.name)}"${c.name === posUiState.customerName ? ' selected' : ''}>${escapeHtml(c.name)}${c.company ? ` (${escapeHtml(c.company)})` : ''}</option>`)
    ].join('');

    // Via Inversa TOC alert when Encomenda Futura is selected
    let tocCapacityBannerHtml = '';
    if (isFuture) {
      const firstFinishedInCart = posUiState.cart
        .map((c) => currentProduct(c.productId))
        .find((p) => p && (p.typeCode === '04' || p.kind === 'finished_product'));
      const tocSim = computeInverseTocSimulation(firstFinishedInCart?.id || 'finished-brigadeiro-pote-3un');
      const delivIso = posUiState.deliveryDateIso || addDays(isoToday(), 2);
      tocCapacityBannerHtml = `
        <div class="alert-banner-amber" style="margin-top:10px">
          <div><strong>⏱️ ENCOMENDA &amp; CONSULTA À VIA INVERSA DO PCP:</strong> Para pedidos no mesmo dia, a cozinha tem insumos em estoque para produzir imediatamente até <strong>${tocSim.maxSaleUnits} lotes/kits (${tocSim.readyPotsCount} potes)</strong> de <em>${escapeHtml(tocSim.product?.name || 'Brigadeiro')}</em>${tocSim.bottleneck ? ` (Gargalo atual: ${escapeHtml(tocSim.bottleneck.label)})` : ''}. Ao confirmar esta encomenda, uma <strong>Ordem de Produção (OP)</strong> será aberta automaticamente na fila do PCP!</div>
          <div class="form-grid" style="margin-top:6px">
            ${field('Data de Entrega da Encomenda *:', 'pos-delivery-date', `<input id="pos-delivery-date" type="date" value="${escapeHtml(delivIso)}" min="${isoToday()}" required>`)}
            ${field('Horário Previsto *:', 'pos-delivery-time', `<input id="pos-delivery-time" type="time" value="${escapeHtml(posUiState.deliveryTimeStr || '14:00')}" required>`)}
          </div>
        </div>`;
    }

    const menuCardsHtml = filteredMenu.map((prod, idx) => {
      const code9 = formatProductCode9(ensureProductCode(prod, idx + 1));
      const tCode = String(prod.typeCode || productKindMeta(prod.kind).code || '04').padStart(2, '0');
      const price = Number(prod.suggestedPrice || ensureSalePresentations(prod)[0]?.suggestedPrice || 10);
      let stockMetaHtml = '';
      if (tCode === '06') {
        stockMetaHtml = '<span class="tag orange">Tipo 06: Combo Virtual (Explode SKUs)</span>';
      } else if (tCode === '10') {
        stockMetaHtml = '<span class="tag">Tipo 10: Serviço (Sem Estoque)</span>';
      } else {
        const avail = Math.max(0, Number(prod.stock) || 0);
        stockMetaHtml = `<span class="tag ${avail > 0 ? 'green' : 'red'}">Disp. Pronta-Entrega: ${escapeHtml(formatComfortStock(avail, prod.unit))}</span>`;
      }

      return `<article class="pos-menu-card">
        <div>
          <div style="font-size:11.5px;color:var(--muted);font-weight:700"><code>${escapeHtml(code9)}</code></div>
          <div style="font:700 14px/1.25 'Space Grotesk',sans-serif;color:var(--ink);margin:3px 0 6px">${escapeHtml(prod.shortAlias || prod.name)}</div>
          ${stockMetaHtml}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:6px;border-top:1px dashed var(--line)">
          <strong style="font-size:15px">${money(price)}</strong>
          <button type="button" class="btn small" data-action="pos-cart-add" data-product-id="${escapeHtml(prod.id)}">[ + ADICIONAR ]</button>
        </div>
      </article>`;
    }).join('');

    const cartRowsHtml = posUiState.cart.length ? posUiState.cart.map((item, idx) => {
      const prod = currentProduct(item.productId);
      const code9 = prod ? formatProductCode9(ensureProductCode(prod)) : '04.00.00000';
      const tCode = String(prod?.typeCode || '04').padStart(2, '0');
      const lineTotal = (Number(item.qty) || 1) * (Number(item.unitPrice) || 0);

      return `<div class="pos-cart-row">
        <div>
          <strong>${number(item.qty, 0)}x ${escapeHtml(prod?.shortAlias || prod?.name || 'Item')}</strong> <code>(${escapeHtml(code9)})</code>
          <div class="row-meta">Unitário: ${money(item.unitPrice)} · Regra Tipo ${tCode}</div>
        </div>
        <div style="display:flex;align-items:center;gap:12px">
          <strong>${money(lineTotal)}</strong>
          ${tCode === '10'
            ? `<button type="button" class="btn small danger" data-action="pos-cart-remove" data-index="${idx}">[ X ]</button>`
            : `<div class="pos-qty-stepper">
                <button type="button" data-action="pos-cart-step" data-index="${idx}" data-delta="-1">-</button>
                <span style="min-width:24px;text-align:center;font-weight:700">${number(item.qty, 0)}</span>
                <button type="button" data-action="pos-cart-step" data-index="${idx}" data-delta="1">+</button>
                <button type="button" class="btn small danger" data-action="pos-cart-remove" data-index="${idx}" title="Remover">×</button>
              </div>`}
        </div>
      </div>`;
    }).join('') : empty('Carrinho vazio. Toque em [ + ADICIONAR ] nos itens do cardápio acima.');

    const comodatoProducts = (state.products || []).filter((p) => p.typeCode === '11' || p.kind === 'comodato' || p.isReturnableLoan || p.flowCode === '08');
    const comodatoPickerHtml = posUiState.showComodatoPicker ? `
      <div class="subpanel" style="margin-top:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <h4 class="subpanel-title">[ Anexar Acervo Retornável em Comodato (Tipo 11) ]</h4>
          <button type="button" class="btn small secondary" data-action="pos-toggle-comodato-picker">Fechar ×</button>
        </div>
        <div class="form-grid">
          ${field('Bandeja / Suporte Retornável:', 'pos-comodato-prod', `<select id="pos-comodato-prod">${comodatoProducts.map((cp) => `<option value="${escapeHtml(cp.id)}">${escapeHtml(formatProductCode9(ensureProductCode(cp)))} - ${escapeHtml(cp.name)} (Disp: ${number(cp.stock, 0)} un)</option>`).join('')}</select>`)}
          ${field('Qtd Emprestada:', 'pos-comodato-qty', '<input id="pos-comodato-qty" type="number" min="1" step="1" value="1">')}
          ${field('Data Prevista de Devolução *:', 'pos-comodato-return', `<input id="pos-comodato-return" type="date" value="${addDays(isoToday(), 2)}" min="${isoToday()}">`)}
        </div>
        <div class="form-actions">
          <button type="button" class="btn small" data-action="pos-confirm-attach-comodato">[ Anexar Comodato e Termo ao Pedido ]</button>
        </div>
      </div>` : '';

    const attachedComodatoHtml = posUiState.attachedComodato ? (() => {
      const cp = currentProduct(posUiState.attachedComodato.productId);
      return `<div class="pos-cart-row" style="border-style:dashed;border-color:var(--caramel)">
        <div>
          <span class="tag orange">Comodato (11)</span> <strong>${posUiState.attachedComodato.qty}x ${escapeHtml(cp?.shortAlias || cp?.name || 'Bandeja')}</strong>
          <div class="row-meta">Saída sem venda (R$ 0,00) · Devolução prevista: <strong>${friendlyDate(posUiState.attachedComodato.returnDueDate)}</strong></div>
        </div>
        <button type="button" class="btn small secondary" data-action="pos-remove-comodato">[ Remover ]</button>
      </div>`;
    })() : '';

    const splitRowsHtml = posUiState.splitPayments.map((sp, idx) => {
      const meta = getPosPaymentMeta(sp.method);
      const amt = Math.max(0, Number(sp.amount) || 0);
      const feeAmt = Number(((amt * meta.feeRate) / 100).toFixed(2));
      return `<div class="pos-cart-row" style="padding:8px 12px">
        <div style="display:grid;grid-template-columns:minmax(190px,1.3fr) minmax(120px,0.8fr);gap:8px;align-items:center;flex:1">
          <select data-pos-split="${idx}" data-split-field="method" aria-label="Forma de Pagamento ${idx + 1}">
            ${POS_PAYMENT_METHODS.map((pm) => `<option value="${escapeHtml(pm.id)}"${pm.id === sp.method ? ' selected' : ''}>${escapeHtml(pm.label)}</option>`).join('')}
          </select>
          <input type="number" min="0" step="0.01" value="${amt.toFixed(2)}" data-pos-split="${idx}" data-split-field="amount" aria-label="Valor Pago na Forma ${idx + 1}">
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="row-meta">Taxa: <strong>${meta.feeRate > 0 ? `${meta.feeRate.toLocaleString('pt-BR')}% (-${money(feeAmt)})` : 'R$ 0,00'}</strong> · ${escapeHtml(meta.settlement)}</span>
          ${posUiState.splitPayments.length > 1 ? `<button type="button" class="btn small danger" data-action="pos-remove-split" data-index="${idx}">×</button>` : ''}
        </div>
      </div>`;
    }).join('');

    return `<div class="products-single-col">
      <form id="pos-checkout-form" class="stack" style="gap:16px">

        <!-- [ 1. MODALIDADE & ORIGEM ] -->
        <section class="panel" style="margin:0">
          <h3 class="subpanel-title">[ 1. MODALIDADE, ORIGEM &amp; CLIENTE ]</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 12px">
            ${['Balcão', 'WhatsApp / Direto', 'Delivery', 'Encomenda Futura'].map((ch) => `
              <label class="check-pill" style="padding:9px 13px">
                <input type="radio" name="posChannel" value="${escapeHtml(ch)}" ${posUiState.channel === ch ? 'checked' : ''}>
                <span><strong>${escapeHtml(ch)}</strong></span>
              </label>
            `).join('')}
          </div>
          <div class="form-grid">
            ${field('Perfil da Venda *:', 'pos-sale-profile', `<select id="pos-sale-profile" name="saleProfile">${selectOptions([
              ['standard', 'Venda Padrão (Permite Recibo, NFC-e ou NF-e)'],
              ['direct_no_nf', 'Venda Direta s/ Emissão Fiscal (Por Fora — Só Recibo Operacional)']
            ], posUiState.saleProfile)}</select>`)}
            ${field(`Cliente ${isFuture || posUiState.attachedComodato ? '*' : '(Opcional no balcão)'}:`, 'pos-customer-select', `<select id="pos-customer-select" name="customerName">${clientOptionsHtml}</select>`)}
            ${field('CPF / CNPJ (Opcional p/ NFC-e ou NF-e):', 'pos-customer-doc', `<input id="pos-customer-doc" name="customerDoc" value="${escapeHtml(posUiState.customerDoc)}" placeholder="000.000.000-00 ou CNPJ">`)}
          </div>
          ${selectedClientObj?.allergies ? `<div class="alert-banner-amber" style="margin-top:10px"><strong>⚠️ ALERTA SANITÁRIO DE ALERGIA DO CLIENTE:</strong> ${escapeHtml(selectedClientObj.allergies)} — confirme protocolo segregado antes de concluir!</div>` : ''}
          ${(() => {
            const ovComs = findClientOverdueComodatos(posUiState.customerName);
            if (!ovComs.length) return '';
            const itemsTxt = ovComs.map((pv) => `${pv.comodato.qty}x ${pv.comodato.name} (${pv.code} · venceu em ${friendlyDate(pv.comodato.returnDueDate)})`).join('; ');
            return `<div class="comodato-overdue-banner" style="margin-top:10px">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
                <div><strong>🚨 ALERTA AUTOMÁTICO — CLIENTE COM COMODATO (11) EM ATRASO:</strong> <span>${escapeHtml(posUiState.customerName)} possui acervo retornável pendente: <strong>${escapeHtml(itemsTxt)}</strong>. Cobre a devolução ou caução antes de fechar este novo pedido!</span></div>
                <button type="button" class="btn small secondary" data-action="tower-open-comodatos">[ ↩️ Ver Custódia / Baixar Retorno ]</button>
              </div>
            </div>`;
          })()}
          ${tocCapacityBannerHtml}
        </section>

        <!-- [ 2. CARDÁPIO RÁPIDO (04, 05, 06 e 10) & CARRINHO ] -->
        <section class="panel" style="margin:0">
          <h3 class="subpanel-title">[ 2. CARDÁPIO RÁPIDO (MATRIZ DE 11 TIPOS: APENAS 04, 05, 06 E 10) ]</h3>
          <div class="catalog-toolbar" style="margin-top:8px">
            <div class="catalog-toolbar-search">
              <input type="search" id="pos-menu-search" value="${escapeHtml(posUiState.menuSearch)}" placeholder="Buscar item do cardápio ou bipar código de 9 dígitos...">
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${[
                ['all', 'Todos'],
                ['04', '04 - Acabados'],
                ['05', '05 - Revenda'],
                ['06', '06 - Kits/Combos'],
                ['10', '10 - Serviços']
              ].map(([code, lbl]) => `<button type="button" class="btn small ${typeFilter === code ? '' : 'secondary'}" data-action="pos-filter-menu-type" data-type="${code}">${lbl}</button>`).join('')}
            </div>
          </div>

          <div class="pos-menu-grid">
            ${menuCardsHtml}
          </div>

          <div style="margin-top:18px">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
              <h4 class="subpanel-title" style="margin:0">[ CARRINHO DO PEDIDO (${posUiState.cart.reduce((s, i) => s + Number(i.qty || 0), 0)} itens) ]</h4>
              <button type="button" class="btn small secondary" data-action="pos-toggle-comodato-picker">[ + Vincular Item em Comodato (11) a este pedido ]</button>
            </div>
            <div class="stack" style="gap:8px">
              ${cartRowsHtml}
              ${attachedComodatoHtml}
            </div>
            ${comodatoPickerHtml}

            <div class="recipe-cost-box" style="margin-top:12px">
              <div class="recipe-cost-row">
                <span>Subtotal dos Itens: <strong>${money(totals.subtotal)}</strong></span>
                <span style="display:inline-flex;align-items:center;gap:6px">Desconto (R$): <input id="pos-discount-input" name="discount" type="number" min="0" step="0.5" value="${totals.discount}" style="max-width:100px;min-height:34px;padding:4px 8px"></span>
              </div>
              <div class="recipe-cost-total">
                <span>TOTAL DO PEDIDO:</span>
                <span>${money(totals.total)}</span>
              </div>
            </div>
          </div>
        </section>

        <!-- [ 3. PAGAMENTO & COMPOSIÇÃO (SPLIT / SINAL / A PRAZO) ] -->
        <section class="panel" style="margin:0">
          <h3 class="subpanel-title">[ 3. PAGAMENTO &amp; COMPOSIÇÃO (SPLIT DE MEIOS, TAXAS E SINAL) ]</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 12px">
            ${[
              ['full', 'Pagamento no Ato (Total 100%)'],
              ['deposit_50', `Sinal 50% (${money(totals.total * 0.5)} agora / ${money(totals.total * 0.5)} na entrega)`],
              ['term_b2b', 'Faturar a Prazo (Contas a Receber / B2B)']
            ].map(([cond, lbl]) => `
              <label class="check-pill" style="padding:9px 13px">
                <input type="radio" name="posPaymentCondition" value="${cond}" ${posUiState.paymentCondition === cond ? 'checked' : ''}>
                <span><strong>${lbl}</strong></span>
              </label>
            `).join('')}
          </div>

          ${posUiState.paymentCondition !== 'term_b2b' ? `
            <div class="stack" style="gap:8px">
              ${splitRowsHtml}
            </div>
            <div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
              <button type="button" class="btn small secondary" data-action="pos-add-split-line">[ + Adicionar Outra Forma de Pagamento (Split) ]</button>
              <div class="tag ${totals.remainingAmount > 0 ? 'orange' : 'green'}" style="font-size:13px;padding:8px 12px" id="pos-payment-summary-chip">
                --&gt; Pago Agora: <strong>${money(totals.paidNow)}</strong> | Líquido Real: <strong>${money(totals.netNow)}</strong> | Troco: <strong>${money(totals.changeAmount)}</strong> | Saldo Restante: <strong>${money(totals.remainingAmount)}</strong>
              </div>
            </div>` : `
            <div class="prototype-note" style="margin:0">
              <span aria-hidden="true">💳</span>
              <span><strong>Faturamento a Prazo:</strong> O título integral de <strong>${money(totals.total)}</strong> será gerado automaticamente em <em>Contas a Receber</em> vinculado ao código <code>${escapeHtml(nextCodes.pvCode)}</code>.</span>
            </div>`}
        </section>

        <!-- [ 4. ESCOLHA DO DOCUMENTO DE SAÍDA ] -->
        <section class="panel" style="margin:0">
          <h3 class="subpanel-title">[ 4. ESCOLHA DO DOCUMENTO DE SAÍDA (TRILHA FISCAL DESACOPLADA) ]</h3>
          <p class="subpanel-subtitle">Regra de Ouro: a baixa de estoque e o caixa acontecem pelo código PV. Se emitir apenas recibo agora e converter em NF-e depois, nada será duplicado.</p>
          <div style="display:grid;gap:8px;margin-bottom:14px">
            <label class="check-pill" style="padding:11px 14px">
              <input type="radio" name="posFiscalChoice" value="receipt_only" ${posUiState.fiscalChoice === 'receipt_only' || posUiState.saleProfile === 'direct_no_nf' ? 'checked' : ''}>
              <span><strong>Emitir Apenas RECIBO OPERACIONAL (#${escapeHtml(nextCodes.receiptNumber)})</strong> — Não-Fiscal / Envio WhatsApp ou Impressora 80mm</span>
            </label>
            <label class="check-pill" style="padding:11px 14px">
              <input type="radio" name="posFiscalChoice" value="nfce_now" ${posUiState.fiscalChoice === 'nfce_now' && posUiState.saleProfile !== 'direct_no_nf' ? 'checked' : ''} ${posUiState.saleProfile === 'direct_no_nf' ? 'disabled' : ''}>
              <span><strong>Emitir NFC-e / Cupom Fiscal Agora</strong> — Transmite NCM/CFOP à SEFAZ no encerramento do pedido</span>
            </label>
            <label class="check-pill" style="padding:11px 14px">
              <input type="radio" name="posFiscalChoice" value="pending_nfe" ${posUiState.fiscalChoice === 'pending_nfe' && posUiState.saleProfile !== 'direct_no_nf' ? 'checked' : ''} ${posUiState.saleProfile === 'direct_no_nf' ? 'disabled' : ''}>
              <span><strong>Deixar em Aberto p/ Faturar NF-e Completa Depois</strong> — Puxar a qualquer momento pelo código <code>${escapeHtml(nextCodes.pvCode)}</code></span>
            </label>
          </div>

          <div class="form-actions" style="justify-content:space-between">
            <button type="button" class="btn secondary" data-action="pos-save-as-quote">[ SALVAR COMO ORÇAMENTO ]</button>
            <button type="submit" class="btn">[ [V] CONCLUIR PEDIDO &amp; GERAR ${escapeHtml(nextCodes.pvCode)} ]</button>
          </div>
        </section>

      </form>
    </div>`;
  }

  function renderPosTab2PvCenter() {
    const list = Array.isArray(state.salesOrders) ? state.salesOrders : [];
    const search = (posUiState.pvSearchQuery || '').trim().toLowerCase();
    const filter = posUiState.pvFiscalFilter || 'all';

    const filtered = list.filter((pv) => {
      if (filter === 'receipt_only' && (pv.canceled || pv.fiscalStatus !== 'receipt_only')) return false;
      if (filter === 'with_nf' && (pv.canceled || !['nfce_issued', 'nfe_issued'].includes(pv.fiscalStatus))) return false;
      if (filter === 'pending_nfe' && (pv.canceled || pv.fiscalStatus !== 'pending_nfe')) return false;
      if (filter === 'open_balance' && (pv.canceled || Number(pv.remainingAmount || 0) <= 0.01)) return false;
      if (filter === 'canceled' && !pv.canceled) return false;
      if (!search) return true;
      return (
        String(pv.code || '').toLowerCase().includes(search) ||
        String(pv.customerName || '').toLowerCase().includes(search) ||
        String(pv.receiptNumber || '').toLowerCase().includes(search)
      );
    });

    const cardsHtml = filtered.length ? filtered.map((pv) => {
      const stockBadge = pv.canceled
        ? '<span class="tag red">[ 🔴 Estornado ao Estoque ]</span>'
        : pv.stockTrackStatus === 'pcp_queued'
          ? `<span class="tag orange">[ 🟡 Na Fila PCP (${escapeHtml(pv.linkedOpCode || 'OP')}) ]</span>`
          : '<span class="tag green">[ 🟢 Baixado FEFO ]</span>';

      const finBadge = pv.canceled
        ? '<span class="tag red">[ 🔴 Estornado no Caixa ]</span>'
        : Number(pv.remainingAmount || 0) > 0.01
          ? `<span class="tag orange">[ 🟡 Parcial · Falta ${money(pv.remainingAmount)} ]</span>`
          : '<span class="tag green">[ 🟢 Quitado ]</span>';

      const fiscBadge = pv.canceled
        ? '<span class="tag red">[ 🔴 Cancelado ]</span>'
        : pv.fiscalStatus === 'nfce_issued' || pv.fiscalStatus === 'nfe_issued'
          ? '<span class="tag green">[ 🟢 NF Autorizada SEFAZ ]</span>'
          : pv.fiscalStatus === 'pending_nfe'
            ? '<span class="tag orange">[ ⏳ Aguardando NF-e ]</span>'
            : '<span class="tag">[ ⚪ Recibo Apenas ]</span>';

      const payDesc = (pv.payments || []).map((p) => `${p.label.split(' ')[0]} ${money(p.amount)}`).join(' + ') || 'A Prazo';
      const isReceiptOpen = posUiState.inspectingReceiptPvId === pv.id;

      return `<article class="pv-card ${pv.canceled ? 'is-canceled' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px">
          <div>
            <div style="font:700 15.5px/1.3 'Space Grotesk',sans-serif;color:var(--ink)">
              CÓDIGO: <code>${escapeHtml(pv.code)}</code> :: ${escapeHtml(pv.customerName || 'Consumidor Final')}
            </div>
            <div class="row-meta" style="margin-top:3px">
              Total: <strong>${money(pv.total)}</strong> | Pago: <strong>${money(pv.paidAmount)}</strong> (${escapeHtml(payDesc)}) | Canal: <strong>${escapeHtml(pv.channel)}</strong>
            </div>
          </div>
          <span class="row-meta">${escapeHtml(pv.createdAt)}</span>
        </div>

        <div class="pv-tracks-box">
          <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em">PAINEL DE TRILHAS INDEPENDENTES (ESTADO ATUAL DESTE PV):</div>
          <div class="pv-track-line">
            <strong>* Estoque / PCP:</strong>
            ${stockBadge}
            <span class="row-meta">${escapeHtml(pv.stockTrackSummary || '')}</span>
          </div>
          <div class="pv-track-line">
            <strong>* Financeiro:</strong>
            ${finBadge}
            <span class="row-meta">Líquido real após taxas: <strong>${money(pv.netAmount ?? pv.paidAmount)}</strong>${pv.feeTotal > 0 ? ` (Taxas: -${money(pv.feeTotal)})` : ''}</span>
          </div>
          <div class="pv-track-line">
            <strong>* Fiscal / Doc:</strong>
            ${fiscBadge}
            <span class="row-meta">${escapeHtml(pv.fiscalDocLabel || '')}</span>
          </div>
        </div>

        ${isReceiptOpen ? `
          <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start">
            <pre class="receipt-80mm-box" style="margin:0;white-space:pre-wrap">${escapeHtml(formatOperationalReceiptText(pv))}</pre>
            <div class="stack" style="gap:8px">
              <button type="button" class="btn small" data-action="pv-print-receipt" data-id="${escapeHtml(pv.id)}">[ 🖨️ Imprimir 80mm / PDF ]</button>
              <button type="button" class="btn small secondary" data-action="pv-copy-whatsapp" data-id="${escapeHtml(pv.id)}">[ 📱 Copiar p/ WhatsApp ]</button>
              <button type="button" class="btn small secondary" data-action="pv-toggle-receipt-preview" data-id="${escapeHtml(pv.id)}">Fechar Prévia ×</button>
            </div>
          </div>` : ''}

        ${!pv.canceled ? `
          <div class="catalog-card-actions" style="gap:8px">
            <button type="button" class="btn small secondary" data-action="pv-toggle-receipt-preview" data-id="${escapeHtml(pv.id)}">[ 📄 Reimprimir / Enviar Recibo (WhatsApp) ]</button>
            ${!['nfce_issued', 'nfe_issued'].includes(pv.fiscalStatus) ? `
              <button type="button" class="btn small" data-action="pv-convert-fiscal-now" data-id="${escapeHtml(pv.id)}">[ 🧾 Converter em NFC-e / NF-e Agora (S/ Duplicar Estoque) ]</button>
            ` : ''}
            ${Number(pv.remainingAmount || 0) > 0.01 ? `
              <button type="button" class="btn small" data-action="pv-settle-remaining" data-id="${escapeHtml(pv.id)}">[ 💰 Receber Saldo Restante (${money(pv.remainingAmount)}) ]</button>
            ` : ''}
            <button type="button" class="btn small secondary" data-page="movements">[ 📦 Ver Kardex / Lotes ]</button>
            ${pv.comodato && !pv.comodato.returned ? `
              <button type="button" class="btn small secondary" data-action="pv-return-comodato" data-id="${escapeHtml(pv.id)}">[ ↩️ Devolver Comodato (11) ]</button>
            ` : ''}
            <button type="button" class="btn small danger" data-action="pv-cancel-reverse" data-id="${escapeHtml(pv.id)}">[ ❌ Cancelar / Estornar PV ]</button>
          </div>` : ''}
      </article>`;
    }).join('') : empty('Nenhum Pedido de Venda (PV) localizado para este filtro.');

    const noNfCount = list.filter((p) => !p.canceled && p.fiscalStatus === 'receipt_only').length;

    return `<div class="products-single-col">
      ${panel(
        'ABA 2: [ CENTRAL DE PEDIDOS (PV) & FATURAMENTO POSTERIOR ]',
        '(i) Busque qualquer Pedido de Venda (PV) para emitir Recibo, converter em NF-e/NFC-e dias depois sem duplicar estoque nem caixa, quitar sinal restante ou estornar a operação.',
        `<div class="stack" style="gap:14px">
          <div class="catalog-toolbar" style="margin:0">
            <div class="catalog-toolbar-search">
              <input type="search" id="pv-center-search" value="${escapeHtml(posUiState.pvSearchQuery)}" placeholder="Buscar por Código PV (ex: 0489), Cliente ou Recibo...">
              <select id="pv-center-filter" aria-label="Filtro Fiscal e Financeiro de PV">
                ${selectOptions([
                  ['all', `Filtro: Todos os PVs (${list.length})`],
                  ['receipt_only', `Sem NF / Só Recibo (${noNfCount})`],
                  ['pending_nfe', 'Aguardando Faturamento NF-e'],
                  ['with_nf', 'Com NFC-e / NF-e Emitida'],
                  ['open_balance', 'Com Saldo Restante a Receber'],
                  ['canceled', 'Cancelados / Estornados']
                ], filter)}
              </select>
            </div>
          </div>

          <div class="stack" style="gap:12px">
            ${cardsHtml}
          </div>
        </div>`
      )}
    </div>`;
  }

  function computeShiftSummaryMatrix() {
    const shift = state.cashShift || { openingFloat: 150, baselineSales: [], drawerMovements: [] };
    const buckets = {
      cash: { label: 'Dinheiro (Gaveta Física)', withNf: 0, receiptOnly: 0, netTotal: 0 },
      pix: { label: 'Pix', withNf: 0, receiptOnly: 0, netTotal: 0 },
      debit: { label: 'Cartão Débito', withNf: 0, receiptOnly: 0, netTotal: 0 },
      credit_1x: { label: 'Cartão Crédito', withNf: 0, receiptOnly: 0, netTotal: 0 }
    };

    (shift.baselineSales || []).forEach((b) => {
      const row = buckets[b.method] || buckets.pix;
      row.withNf += Number(b.withNf || 0);
      row.receiptOnly += Number(b.receiptOnly || 0);
      const gross = Number(b.withNf || 0) + Number(b.receiptOnly || 0);
      const fee = (gross * Number(b.feeRate || 0)) / 100;
      row.netTotal += (gross - fee);
    });

    (state.salesOrders || []).forEach((pv) => {
      if (pv.canceled) return;
      const hasNf = pv.fiscalStatus === 'nfce_issued' || pv.fiscalStatus === 'nfe_issued';
      (pv.payments || []).forEach((pay) => {
        const key = buckets[pay.method] ? pay.method : 'pix';
        const amt = Number(pay.amount || 0);
        const net = Number(pay.netAmount ?? amt);
        if (hasNf) buckets[key].withNf += amt;
        else buckets[key].receiptOnly += amt;
        buckets[key].netTotal += net;
      });
    });

    const rows = Object.entries(buckets).map(([key, b]) => ({
      key,
      label: b.label,
      withNf: Number(b.withNf.toFixed(2)),
      receiptOnly: Number(b.receiptOnly.toFixed(2)),
      gross: Number((b.withNf + b.receiptOnly).toFixed(2)),
      net: Number(b.netTotal.toFixed(2))
    }));

    const totals = rows.reduce((acc, r) => ({
      withNf: acc.withNf + r.withNf,
      receiptOnly: acc.receiptOnly + r.receiptOnly,
      gross: acc.gross + r.gross,
      net: acc.net + r.net
    }), { withNf: 0, receiptOnly: 0, gross: 0, net: 0 });

    const supplies = (shift.drawerMovements || []).filter((m) => m.type === 'supply').reduce((s, m) => s + Number(m.amount || 0), 0);
    const bleeds = (shift.drawerMovements || []).filter((m) => m.type === 'bleed').reduce((s, m) => s + Number(m.amount || 0), 0);
    const expectedCashInDrawer = Number((Number(shift.openingFloat || 0) + buckets.cash.withNf + buckets.cash.receiptOnly + supplies - bleeds).toFixed(2));

    return { rows, totals, supplies, bleeds, expectedCashInDrawer };
  }

  function renderPosTab3Treasury() {
    const shift = state.cashShift || { shiftNumber: 18, status: 'open', operator: 'Ana Caixa', openedAt: 'Hoje às 08:00', openingFloat: 150, drawerMovements: [] };
    const summary = computeShiftSummaryMatrix();
    const modalMode = posUiState.showDrawerModal || '';

    const matrixRows = summary.rows.map((r) => `<tr>
      <td><strong>${escapeHtml(r.label)}</strong></td>
      <td>${money(r.withNf)}</td>
      <td>${money(r.receiptOnly)}</td>
      <td><strong>${money(r.gross)}</strong></td>
      <td style="color:var(--green,#15803d);font-weight:700">${money(r.net)}</td>
    </tr>`);

    matrixRows.push(`<tr style="background:var(--subpanel-bg);font-weight:700">
      <td><strong>TOTAL DO TURNO #${shift.shiftNumber}</strong></td>
      <td><strong>${money(summary.totals.withNf)}</strong></td>
      <td><strong>${money(summary.totals.receiptOnly)}</strong></td>
      <td><strong>${money(summary.totals.gross)}</strong></td>
      <td><strong style="color:var(--green,#15803d)">${money(summary.totals.net)}</strong></td>
    </tr>`);

    let drawerActionModalHtml = '';
    if (modalMode === 'supply' || modalMode === 'bleed') {
      const isSupply = modalMode === 'supply';
      drawerActionModalHtml = `
        <div class="subpanel" style="border:2px solid var(--caramel)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <h3 class="subpanel-title">${isSupply ? '[ + Registrar Suprimento (Entrada de Troco na Gaveta) ]' : '[ - Registrar Sangria (Retirada p/ Cofre) ]'}</h3>
            <button type="button" class="btn small secondary" data-action="pos-open-drawer-modal" data-mode="">Fechar ×</button>
          </div>
          <form id="pos-drawer-movement-form">
            <input type="hidden" name="movementType" value="${escapeHtml(modalMode)}">
            <div class="form-grid">
              ${field('Valor em Espécie (R$) *:', 'drawer-mov-amount', '<input id="drawer-mov-amount" name="amount" type="number" min="1" step="0.5" value="50" required>')}
              ${field('Motivo / Observação *:', 'drawer-mov-note', `<input id="drawer-mov-note" name="note" required value="${isSupply ? 'Reforço de moedas e notas de R$ 5' : 'Sangria de segurança p/ cofre interno'}">`)}
            </div>
            <div class="form-actions">
              <button type="submit" class="btn ${isSupply ? '' : 'danger'}">[ Confirmar ${isSupply ? 'Suprimento' : 'Sangria'} na Gaveta ]</button>
            </div>
          </form>
        </div>`;
    } else if (modalMode === 'close_shift') {
      const diff = Number((Number(posUiState.physicalCashCounted || 0) - summary.expectedCashInDrawer).toFixed(2));
      drawerActionModalHtml = `
        <div class="subpanel" style="border:2px solid var(--accent)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <h3 class="subpanel-title">[ 🔒 Conferência &amp; Fechamento do Turno #${shift.shiftNumber} ]</h3>
            <button type="button" class="btn small secondary" data-action="pos-open-drawer-modal" data-mode="">Fechar ×</button>
          </div>
          <form id="pos-close-shift-form">
            <div class="form-grid">
              ${field('Dinheiro Esperado na Gaveta:', 'shift-exp-cash', `<input id="shift-exp-cash" value="${money(summary.expectedCashInDrawer)}" readonly>`)}
              ${field('Dinheiro Contado Fisicamente (R$) *:', 'shift-counted-cash', `<input id="shift-counted-cash" name="countedCash" type="number" min="0" step="0.01" value="${summary.expectedCashInDrawer.toFixed(2)}" required>`)}
              ${field('Diferença de Caixa:', 'shift-diff-preview', `<div class="tag ${Math.abs(diff) < 0.01 ? 'green' : 'red'}" style="padding:10px 12px">${Math.abs(diff) < 0.01 ? 'Gaveta 100% batida (R$ 0,00)' : `Diferença: ${money(diff)}`}</div>`)}
            </div>
            <div class="form-actions">
              <button type="submit" class="btn">[ Encerrar Turno #${shift.shiftNumber} e Abrir Próximo Turno ]</button>
            </div>
          </form>
        </div>`;
    }

    const movRows = (shift.drawerMovements || []).slice().reverse().map((m) => `<tr>
      <td>${escapeHtml(m.time || 'Hoje')}</td>
      <td><span class="tag ${m.type === 'bleed' ? 'orange' : 'green'}">${m.type === 'supply' ? '+ Suprimento' : m.type === 'bleed' ? '- Sangria' : 'Abertura'}</span></td>
      <td>${escapeHtml(m.note || '')}</td>
      <td><strong>${m.type === 'bleed' ? '- ' : '+ '}${money(m.amount)}</strong></td>
    </tr>`);

    return `<div class="products-single-col">
      ${panel(
        'ABA 3: [ TESOURARIA & CAIXA DO TURNO ] (Controle Real do Dinheiro: Formal + Recibo)',
        `Turno Atual: #${shift.shiftNumber} | Aberto em: ${shift.openedAt} por ${shift.operator} | Fundo de Troco Inicial: ${money(shift.openingFloat)}`,
        `<div class="stack" style="gap:16px">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn small secondary" data-action="pos-open-drawer-modal" data-mode="supply">[ + Suprimento (Entrada Troco) ]</button>
            <button type="button" class="btn small secondary" data-action="pos-open-drawer-modal" data-mode="bleed">[ - Sangria (Retirada Cofre) ]</button>
            <button type="button" class="btn small" data-action="pos-open-drawer-modal" data-mode="close_shift">[ 🔒 Fechar / Conferir Turno de Caixa ]</button>
          </div>

          ${drawerActionModalHtml}

          <div>
            <h3 class="subpanel-title" style="margin-bottom:8px">RESUMO DO MOVIMENTO DO TURNO (VISÃO GERENCIAL REAL: FORMAL C/ NF + POR FORA C/ RECIBO):</h3>
            ${table(['Meio de Pagamento', 'Vendas c/ NF', 'Vendas Recibo (Por Fora)', 'Total Bruto', 'Líquido Real (s/ Taxas)'], matrixRows, 'Sem vendas no turno.')}
          </div>

          <div class="alert-banner-green">
            <strong>💵 Saldo Esperado em Dinheiro na Gaveta Física: ${money(summary.expectedCashInDrawer)}</strong>
            <span>Composição: ${money(shift.openingFloat)} Troco Inicial + ${money(summary.rows[0].gross)} Vendas em Espécie + ${money(summary.supplies)} Suprimentos − ${money(summary.bleeds)} Sangrias.</span>
          </div>

          <div>
            <h3 class="subpanel-title" style="margin-bottom:8px">MOVIMENTAÇÕES DE GAVETA DO TURNO (ABERTURA, SUPRIMENTOS E SANGRIAS):</h3>
            ${table(['Horário', 'Operação', 'Observação', 'Valor Espécie'], movRows, 'Nenhuma movimentação de gaveta.')}
          </div>
        </div>`
      )}
    </div>`;
  }

  function renderPos() {
    const activeTab = posUiState.activeTab || 'checkout';
    const pvCount = (state.salesOrders || []).length;
    const shiftNum = state.cashShift?.shiftNumber || 18;

    const tabsNavHtml = `
      <nav class="products-tabs-bar" aria-label="Navegação de PDV, Central PV e Tesouraria">
        <button type="button" class="products-tab-btn ${activeTab === 'checkout' ? 'is-active' : ''}" data-action="switch-pos-tab" data-tab="checkout">
          <span class="tab-title">FRENTE DE CAIXA (PDV)</span>
          <span class="tab-sub">(Vender, Split &amp; Recibo/NF)</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'pv_center' ? 'is-active' : ''}" data-action="switch-pos-tab" data-tab="pv_center">
          <span class="tab-title">CENTRAL DE PEDIDOS (PV)</span>
          <span class="tab-sub">(3 Trilhas, NF Depois &amp; Estorno · ${pvCount})</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'treasury' ? 'is-active' : ''}" data-action="switch-pos-tab" data-tab="treasury">
          <span class="tab-title">TESOURARIA &amp; CAIXA DO TURNO</span>
          <span class="tab-sub">(Turno #${shiftNum} · Formal + Por Fora)</span>
        </button>
      </nav>`;

    let contentHtml = '';
    if (activeTab === 'pv_center') contentHtml = renderPosTab2PvCenter();
    else if (activeTab === 'treasury') contentHtml = renderPosTab3Treasury();
    else contentHtml = renderPosTab1Checkout();

    return `${pageHeading('KITCHEN :: COMERCIAL > PDV, CAIXA & FATURAMENTO', 'Orquestrador por Código Único (PV), Matriz de Cardápio (04, 05, 06, 10), Split Financeiro e Faturamento Idempotente', 'Venda formal ou por fora sem perder estoque nem caixa: baixe lotes FEFO e exploda combos pelo PV, controle taxas de maquininha e converta Recibo em NF-e quando precisar.')}
      ${renderPosShiftBanner()}
      ${tabsNavHtml}
      ${contentHtml}`;
  }

  function renderOrders() {
    const activeTab = ordersUiState.activeTab || 'expedition';
    const allPvs = Array.isArray(state.salesOrders) ? state.salesOrders.filter((pv) => !pv.canceled) : [];
    const kdsList = allPvs.filter((pv) => pv.dispatchStatus === 'separating');
    const scheduledList = allPvs.filter((pv) => pv.isFutureOrder || pv.dispatchStatus === 'scheduled');
    const openComodatos = allPvs.filter((pv) => pv.comodato && !pv.comodato.returned);

    const tabsNavHtml = `
      <nav class="products-tabs-bar" aria-label="Navegação de Expedição KDS, Encomendas e Comodatos">
        <button type="button" class="products-tab-btn ${activeTab === 'expedition' ? 'is-active' : ''}" data-action="switch-orders-tab" data-tab="expedition">
          <span class="tab-title">EXPEDIÇÃO &amp; MONTAGEM (KDS)</span>
          <span class="tab-sub">(Fila de Saída: ${kdsList.length})</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'scheduled' ? 'is-active' : ''}" data-action="switch-orders-tab" data-tab="scheduled">
          <span class="tab-title">ENCOMENDAS FUTURAS</span>
          <span class="tab-sub">(Agendados &amp; PCP: ${scheduledList.length})</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'comodatos' ? 'is-active' : ''}" data-action="switch-orders-tab" data-tab="comodatos">
          <span class="tab-title">COMODATOS FORA DA LOJA (11)</span>
          <span class="tab-sub">(Retornos Pendentes: ${openComodatos.length})</span>
        </button>
      </nav>`;

    let bodyHtml = '';
    if (activeTab === 'expedition') {
      const kdsCards = kdsList.length ? kdsList.map((pv) => {
        const itemsPickHtml = (pv.items || []).filter((it) => it.typeCode !== '10').map((it, i) => {
          const pickKey = `${pv.id}_${i}`;
          const isChecked = Boolean(ordersUiState.checkedPickItems[pickKey]);
          return `<label class="check-pill" style="padding:9px 12px">
            <input type="checkbox" data-kds-pick="${escapeHtml(pickKey)}" ${isChecked ? 'checked' : ''}>
            <span><strong>${it.qty}x ${escapeHtml(it.name)}</strong> — Pegar Lote FEFO: <code>${escapeHtml(it.fefoLot || 'Estoque')}</code></span>
          </label>`;
        }).join('');

        return `<article class="pv-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div>
              <strong style="font-size:15.5px">PEDIDO <code>${escapeHtml(pv.code)}</code> :: ${escapeHtml(pv.channel.toUpperCase())}</strong>
              <div class="row-meta">Cliente: <strong>${escapeHtml(pv.customerName || 'Balcão')}</strong> | Horário: ${escapeHtml(pv.createdAt)}</div>
            </div>
            <span class="tag orange">[ STATUS: 🟡 SEPARANDO ]</span>
          </div>
          <div class="stack" style="gap:7px">
            <div style="font-size:12px;font-weight:700;color:var(--muted)">ITENS A SEPARAR (LOTE FEFO SUGERIDO):</div>
            ${itemsPickHtml}
          </div>
          <div class="prototype-note" style="margin:0">
            <span aria-hidden="true">🛍️</span>
            <span><strong>Embalagem de Despacho (07):</strong> ${escapeHtml(pv.dispatchPackLabel || '1x Sacola Kraft M (07.00.00050)')} — <em>Baixa automática no estoque ao marcar como despachado</em>.</span>
          </div>
          <div class="form-actions" style="justify-content:space-between;margin-top:4px">
            <button type="button" class="btn small secondary" data-action="kds-print-ticket" data-id="${escapeHtml(pv.id)}">[ 🖨️ Imprimir Comanda ]</button>
            <button type="button" class="btn small" data-action="kds-mark-dispatched" data-id="${escapeHtml(pv.id)}">[ [V] MARCAR COMO ENTREGUE / DESPACHADO ]</button>
          </div>
        </article>`;
      }).join('') : empty('Nenhum pedido aguardando separação na bancada de expedição.');

      bodyHtml = panel(
        'ABA 1: [ EXPEDIÇÃO & MONTAGEM — TELA DE DESPACHO KDS ]',
        '(i) Pedidos pagos prontos para separação física por lote FEFO, baixa automática da embalagem de transporte (07) e entrega ao cliente/motoboy.',
        `<div class="stack" style="gap:12px">${kdsCards}</div>`
      );
    } else if (activeTab === 'scheduled') {
      const schedCards = scheduledList.length ? scheduledList.map((pv) => {
        const linkedOp = (state.pcpQueue || []).find((o) => o.code === pv.linkedOpCode);
        const evalOp = linkedOp ? evaluatePcpOrderMaterials(linkedOp) : null;
        const pcpBadge = evalOp
          ? (evalOp.semaphore === 'blocked' ? '<span class="tag red">[ PCP: 🔴 INSUMOS EM FALTA ]</span>' : '<span class="tag green">[ PCP: 🟢 INSUMOS PRONTOS ]</span>')
          : '<span class="tag green">[ PCP: 🟢 CONCLUÍDA / PRONTA ]</span>';

        return `<article class="pv-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div>
              <strong style="font-size:15.5px">ENCOMENDA <code>${escapeHtml(pv.code)}</code> :: Entrega ${escapeHtml(pv.deliveryDateTime || friendlyDate(pv.deliveryDateIso))}</strong>
              <div class="row-meta">Cliente: <strong>${escapeHtml(pv.customerName)}</strong> | Sinal Pago: <strong>${money(pv.paidAmount)}</strong> | Resta Receber: <strong>${money(pv.remainingAmount)}</strong></div>
            </div>
            ${pcpBadge}
          </div>
          <div style="font-size:13.5px">
            <div>Pedido: <strong>${(pv.items || []).map((i) => `${i.qty}x ${i.name} (${i.code9})`).join(' + ')}</strong></div>
            ${pv.linkedOpCode ? `<div style="margin-top:4px">Vínculo PCP: <code>${escapeHtml(pv.linkedOpCode)}</code> gerada automaticamente → Status: <strong>Pronta para Produção</strong></div>` : ''}
            ${pv.comodato ? `<div style="margin-top:4px">Comodato Vinculado (<code>11</code>): <strong>${pv.comodato.qty}x ${escapeHtml(pv.comodato.name)}</strong> (Devolução prevista: ${friendlyDate(pv.comodato.returnDueDate)})</div>` : ''}
          </div>
          <div class="catalog-card-actions" style="gap:8px">
            <button type="button" class="btn small secondary" data-page="production">[ Ver OP no PCP ]</button>
            ${Number(pv.remainingAmount || 0) > 0.01 ? `
              <button type="button" class="btn small" data-action="pv-settle-remaining" data-id="${escapeHtml(pv.id)}">[ Receber Restante (${money(pv.remainingAmount)}) ]</button>
            ` : ''}
            ${pv.dispatchStatus === 'scheduled' ? `
              <button type="button" class="btn small secondary" data-action="kds-send-scheduled-to-sep" data-id="${escapeHtml(pv.id)}">[ Enviar p/ Expedição KDS ]</button>
            ` : ''}
            ${pv.comodato && !pv.comodato.returned ? `
              <button type="button" class="btn small secondary" data-action="pv-return-comodato" data-id="${escapeHtml(pv.id)}">[ Registrar Retorno Comodato ]</button>
            ` : ''}
          </div>
        </article>`;
      }).join('') : empty('Nenhuma encomenda futura agendada no momento.');

      bodyHtml = panel(
        'ABA 2: [ ENCOMENDAS AGENDADAS & INTEGRAÇÃO DIRETA COM PCP ]',
        'Acompanhe o status dos insumos no PCP, receba os 50% restantes na entrega e libere para expedição.',
        `<div style="margin-bottom:12px"><button type="button" class="btn small" data-action="orders-new-future-in-pos">[ + Lançar Nova Encomenda no PDV ]</button></div>
         <div class="stack" style="gap:12px">${schedCards}</div>`
      );
    } else {
      const comCards = openComodatos.length ? openComodatos.map((pv) => `
        <article class="pv-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div>
              <strong><code>${escapeHtml(pv.comodato.code9 || '11.00.00001')}</code> - ${pv.comodato.qty}x ${escapeHtml(pv.comodato.name)}</strong>
              <div class="row-meta">Vinculado ao Pedido <code>${escapeHtml(pv.code)}</code> · Cliente: <strong>${escapeHtml(pv.customerName)}</strong></div>
            </div>
            <span class="tag orange">Devolução até: ${friendlyDate(pv.comodato.returnDueDate)}</span>
          </div>
          <div class="catalog-card-actions" style="gap:8px">
            <button type="button" class="btn small secondary" data-action="pv-print-receipt" data-id="${escapeHtml(pv.id)}">[ 📄 Imprimir Termo de Comodato ]</button>
            <button type="button" class="btn small" data-action="pv-return-comodato" data-id="${escapeHtml(pv.id)}">[ ↩️ Confirmar Devolução Física à Loja ]</button>
          </div>
        </article>
      `).join('') : empty('Todas as bandejas e suportes em comodato (11) já foram devolvidos à loja!');

      bodyHtml = panel(
        'ABA 3: [ CONTROLE DE ACERVO EM COMODATO FORA DA LOJA (TIPO 11) ]',
        'Rastreie bandejas, suportes provençais e peças emprestadas em festas e dê baixa no retorno.',
        `<div class="stack" style="gap:12px">${comCards}</div>`
      );
    }

    return `${pageHeading('KITCHEN :: COMERCIAL > EXPEDIÇÃO, ENCOMENDAS & COMODATOS', 'Despacho KDS com Lote FEFO e Baixa de Sacola (07), Encomendas Vinculadas ao PCP e Controle de Comodatos (11)', 'Separe pedidos pagos sem erro de validade, monitore OPs de encomendas futuras e acompanhe o retorno de bandejas emprestadas.')}
      <div class="products-single-col">
        ${tabsNavHtml}
        ${bodyHtml}
      </div>`;
  }

  function renderQuotes() {
    const rows = state.quotes.slice().reverse().map((quote) => `<tr><td><strong>${escapeHtml(quote.event)}</strong><br><span class="row-meta">${escapeHtml(quote.customer)}</span></td><td>${number(quote.qty)} un.</td><td>${money(quote.price)}</td><td>${money(quote.cost)}</td><td><span class="tag ${quote.price < quote.cost ? 'red' : 'green'}">${quote.price < quote.cost ? 'Prejuízo' : `Margem ${number(quote.margin)}%`}</span></td></tr>`);
    return `${pageHeading('Comercial e operação', 'Orçamentos para eventos', 'Simule custos, preço e margem antes de enviar uma proposta.')}
      <div class="grid section-grid">
        ${panel('Nova proposta', 'O custo usa a ficha técnica; sem ficha, é usada uma estimativa de 0.', `<form id="quote-form"><div class="form-grid">
          ${field('Cliente / empresa', 'quote-customer', `<select name="customer" required>${personOptions('Cliente') || '<option value="">Cadastre um cliente</option>'}</select>`)}
          ${field('Evento', 'quote-event', '<input name="event" required maxlength="80" placeholder="Ex.: Festa de aniversário">')}
          ${field('Produto', 'quote-product', `<select name="productId" required>${productOptions('finished')}</select>`)}
          ${field('Quantidade total', 'quote-qty', '<input name="qty" type="number" min="1" step="1" required>')}
          ${field('Preço proposto (R$)', 'quote-price', '<input name="price" type="number" min="0" step="0.01" required>')}
        </div><div class="form-actions"><button class="btn" type="submit">Calcular e salvar</button></div></form>`)}
        ${panel('Propostas registradas', 'Compare o preço proposto com o custo estimado.', table(['Evento','Qtd.','Preço','Custo','Margem'], rows, 'Nenhuma proposta cadastrada.'))}
      </div>`;
  }

  function unitCost(product) {
    return computeBaseUnitCost(product);
  }

  function costPerUnit(productId) {
    const recipe = state.recipes.find((item) => item.productId === productId);
    if (recipe && Number(recipe.yieldQty) > 0) {
      return Number((recipeCost(recipe) / Number(recipe.yieldQty)).toFixed(6));
    }
    const product = currentProduct(productId);
    return computeBaseUnitCost(product);
  }

  const pricingUiState = {
    activeTab: 'channels', // 'channels' | 'breakeven' | 'cmv_audit'
    selectedProductId: 'finished-brigadeiro-pote-3un',
    targetMarginPct: 35,
    taxRatePct: 6,
    cardFeePct: 3.2,
    deliveryAppFeePct: 18,
    dispatchPackCost: 0.95,
    simulatedPriceOverride: 0
  };

  const payablesUiState = {
    activeTab: 'titles', // 'titles' | 'dfc_projected' | 'reconciliation'
    filterKind: 'all', // 'all' | 'expense' | 'income' | 'open'
    availableBankBalance: 1120.0
  };

  const reportsUiState = {
    activeTab: 'dre', // 'dre' | 'stock_capital' | 'tax_partners'
    convertReceiptsSim: false
  };

  function computeChannelMarginBreakdown(product, baseSalePrice, taxPct, cardPct, appPct, packCost) {
    const cmvRecipe = costPerUnit(product?.id) || computeBaseUnitCost(product) || 0;
    const price = Math.max(0.01, Number(baseSalePrice) || Number(product?.suggestedPrice) || 12);

    const buildChannel = (name, feePct, includeDispatchPack, appliesTax) => {
      const pack = includeDispatchPack ? Number(packCost || 0) : 0;
      const taxAmt = appliesTax ? (price * (Number(taxPct || 0) / 100)) : 0;
      const feeAmt = price * (Number(feePct || 0) / 100);
      const totalVarCost = cmvRecipe + pack + taxAmt + feeAmt;
      const contributionR = price - totalVarCost;
      const contributionPct = price > 0 ? ((contributionR / price) * 100) : 0;
      return {
        name,
        price,
        cmvRecipe,
        pack,
        taxAmt,
        feePct,
        feeAmt,
        totalVarCost,
        contributionR,
        contributionPct
      };
    };

    return [
      buildChannel('Balcão / Pix Direto (D+0)', 0, false, true),
      buildChannel(`WhatsApp / Cartão Créd. (${cardPct}%)`, cardPct, true, true),
      buildChannel(`App Delivery / Plataforma (${appPct}%)`, appPct, true, true)
    ];
  }

  function computeCatalogWeightedContributionMarginPct() {
    const prods = menuProducts().filter((p) => p.typeCode !== '10');
    if (!prods.length) return 48;
    const taxRate = Number(state.settings?.taxRate || 6) / 100;
    const avgCardRate = Number(state.settings?.cardRate || 2.5) / 100;
    let sumPrice = 0;
    let sumContrib = 0;
    prods.forEach((p) => {
      const pr = Number(p.suggestedPrice) || 10;
      const cmv = costPerUnit(p.id) || computeBaseUnitCost(p) || 0;
      const varDeductions = cmv + pr * (taxRate + avgCardRate);
      sumPrice += pr;
      sumContrib += (pr - varDeductions);
    });
    return sumPrice > 0 ? Math.max(10, Math.min(85, (sumContrib / sumPrice) * 100)) : 48;
  }

  function computeStockImmobilizedCapital() {
    const groups = {
      '01': { label: '01 · Matérias-Primas e Insumos Secos/Frios', value: 0, skus: 0 },
      '02_03': { label: '02/03 · Massas Semi-Acabadas (WIP) e Subprodutos', value: 0, skus: 0 },
      '04_05': { label: '04/05 · Produtos Acabados Prontos e Revenda', value: 0, skus: 0 },
      '07': { label: '07 · Embalagens Primárias e Sacolas de Despacho', value: 0, skus: 0 },
      '08_09': { label: '08/09 · Consumíveis MRO e Utensílios', value: 0, skus: 0 }
    };

    const topItems = [];
    let totalStockValue = 0;

    (state.products || []).forEach((p) => {
      if (p.movesStock === false || p.typeCode === '10' || p.typeCode === '06' || p.typeCode === '11') return;
      const qty = Math.max(0, Number(p.stock) || 0);
      const unitC = p.typeCode === '04' ? (costPerUnit(p.id) || computeBaseUnitCost(p)) : computeBaseUnitCost(p);
      const val = Number((qty * unitC).toFixed(2));
      if (val <= 0) return;

      totalStockValue += val;
      const t = String(p.typeCode || '01').padStart(2, '0');
      const gKey = t === '01' ? '01' : (t === '02' || t === '03') ? '02_03' : (t === '04' || t === '05') ? '04_05' : t === '07' ? '07' : '08_09';
      groups[gKey].value += val;
      groups[gKey].skus += 1;

      topItems.push({
        id: p.id,
        code9: formatProductCode9(ensureProductCode(p)),
        name: p.name,
        stockFormatted: formatComfortStock(qty, p.unit),
        unitCostFormatted: formatBaseCost6(unitC, p.unit),
        totalValue: val,
        controlsFefo: Boolean(p.controlsFefo)
      });
    });

    topItems.sort((a, b) => b.totalValue - a.totalValue);
    return {
      totalStockValue: Number(totalStockValue.toFixed(2)),
      groups: Object.values(groups),
      topItems: topItems.slice(0, 8)
    };
  }

  function computeComprehensiveDreMetrics(simulateAllReceiptsAsNf = false) {
    const shiftSummary = computeShiftSummaryMatrix();
    const ledgerPaid = (state.ledger || []).filter((l) => l.paid);

    // Base revenue from historical paid ledger (excluding individual PV entries already counted in shiftSummary if needed)
    const historicalMonthRevenue = ledgerPaid
      .filter((l) => l.kind === 'income' && l.id === 'demo-rev-shift')
      .reduce((s, l) => s + Number(l.amount || 0), 0);

    // Split between Fiscal Billed (with NF) vs Operational Receipt (Por Fora)
    const shiftWithNfGross = shiftSummary.totals.withNf;
    const shiftReceiptOnlyGross = shiftSummary.totals.receiptOnly;
    const grossWithNf = Number((historicalMonthRevenue * 0.72 + shiftWithNfGross + (simulateAllReceiptsAsNf ? shiftReceiptOnlyGross : 0)).toFixed(2));
    const grossReceiptOnly = simulateAllReceiptsAsNf ? 0 : Number((historicalMonthRevenue * 0.28 + shiftReceiptOnlyGross).toFixed(2));
    const totalGrossRevenue = Number((grossWithNf + grossReceiptOnly).toFixed(2));

    // Pillar 5: Tax Provision strictly over Fiscal Billed Revenue (Simples / DAS)
    const dasRatePct = Number(state.settings?.taxRate || 6);
    const taxProvisionDas = Number(((grossWithNf * dasRatePct) / 100).toFixed(2));

    // Pillar 2: Acquirer theoretical fees + Bank Reconciliation extra fees
    const shiftAcquirerFees = Number((shiftSummary.totals.gross - shiftSummary.totals.net).toFixed(2));
    const reconciliationExtraFees = (state.bankReconciliations || [])
      .reduce((acc, rec) => acc + Math.max(0, Number((rec.expectedNet - rec.actualBankCredited).toFixed(2))), 0);
    const totalAcquirerAndAppFees = Number((historicalMonthRevenue * 0.018 + shiftAcquirerFees + reconciliationExtraFees).toFixed(2));

    const netOperatingRevenue = Number((totalGrossRevenue - taxProvisionDas - totalAcquirerAndAppFees).toFixed(2));

    // True Accrual CMV (Consumption of sold PVs + KDS Dispatch Packaging — NOT raw stock purchases!)
    const pvCmvConsumed = (state.salesOrders || [])
      .filter((pv) => !pv.canceled)
      .reduce((acc, pv) => {
        const itemsCmv = (pv.items || []).reduce((s, it) => {
          if (it.typeCode === '10') return s;
          return s + (costPerUnit(it.productId) || 0) * Number(it.qty || 1);
        }, 0);
        const kdsPackCost = pv.dispatchStatus === 'dispatched' ? 0.95 : 0;
        return acc + itemsCmv + kdsPackCost;
      }, 0);
    const totalAccrualCmv = Number((historicalMonthRevenue * 0.34 + pvCmvConsumed).toFixed(2));

    // Losses & Waste (01 to 06)
    const totalLossesCost = Number(((state.losses || []).reduce((s, l) => s + Number(l.cost || 0), 0)).toFixed(2));

    const grossProfitContribution = Number((netOperatingRevenue - totalAccrualCmv - totalLossesCost).toFixed(2));
    const contributionMarginPct = totalGrossRevenue > 0 ? ((grossProfitContribution / totalGrossRevenue) * 100) : 0;

    // Operating Expenses & Fixed Pro-Labore (EXCLUDING raw inventory purchases & EXCLUDING partner profit withdrawals!)
    const fixedAndOpExpenses = ledgerPaid
      .filter((l) =>
        l.kind === 'expense' &&
        l.dreCategory !== 'inventory_purchase' &&
        l.dreCategory !== 'profit_distribution' &&
        l.dreCategory !== 'pro_labore' &&
        !String(l.source || '').startsWith('Perda') &&
        l.source !== 'Ajuste Inventário' &&
        l.source !== 'Compra OCR NF' &&
        l.source !== 'Compra Estoque'
      )
      .reduce((s, l) => s + Number(l.amount || 0), 0);

    const proLaboreFixed = ledgerPaid
      .filter((l) => l.kind === 'expense' && l.dreCategory === 'pro_labore')
      .reduce((s, l) => s + Number(l.amount || 0), 0);

    const netEconomicProfit = Number((grossProfitContribution - fixedAndOpExpenses - proLaboreFixed).toFixed(2));
    const netProfitMarginPct = totalGrossRevenue > 0 ? ((netEconomicProfit / totalGrossRevenue) * 100) : 0;

    // Below-the-line: Partner Profit Distribution
    const profitDistributions = ledgerPaid
      .filter((l) => l.kind === 'expense' && l.dreCategory === 'profit_distribution')
      .reduce((s, l) => s + Number(l.amount || 0), 0);

    const retainedCashGeneration = Number((netEconomicProfit - profitDistributions).toFixed(2));

    return {
      grossWithNf,
      grossReceiptOnly,
      totalGrossRevenue,
      dasRatePct,
      taxProvisionDas,
      totalAcquirerAndAppFees,
      reconciliationExtraFees,
      netOperatingRevenue,
      totalAccrualCmv,
      totalLossesCost,
      grossProfitContribution,
      contributionMarginPct,
      fixedAndOpExpenses,
      proLaboreFixed,
      netEconomicProfit,
      netProfitMarginPct,
      profitDistributions,
      retainedCashGeneration
    };
  }

  function renderPricing() {
    const activeTab = pricingUiState.activeTab || 'channels';
    const sellableProds = menuProducts().filter((p) => p.typeCode !== '10');
    const selectedProd = sellableProds.find((p) => p.id === pricingUiState.selectedProductId) || sellableProds[0];

    const tabsNavHtml = `
      <nav class="products-tabs-bar" aria-label="Navegação de Precificação, Margem por Canal e Break-even">
        <button type="button" class="products-tab-btn ${activeTab === 'channels' ? 'is-active' : ''}" data-action="switch-pricing-tab" data-tab="channels">
          <span class="tab-title">MARGEM REAL POR CANAL</span>
          <span class="tab-sub">(Balcão vs. Cartão vs. Delivery)</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'breakeven' ? 'is-active' : ''}" data-action="switch-pricing-tab" data-tab="breakeven">
          <span class="tab-title">PONTO DE EQUILÍBRIO</span>
          <span class="tab-sub">(Break-even &amp; Custos Fixos)</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'cmv_audit' ? 'is-active' : ''}" data-action="switch-pricing-tab" data-tab="cmv_audit">
          <span class="tab-title">AUDITORIA DE CMV DO CARDÁPIO</span>
          <span class="tab-sub">(${sellableProds.length} SKUs de Venda)</span>
        </button>
      </nav>`;

    let bodyHtml = '';
    if (activeTab === 'channels') {
      const unitCmv = selectedProd ? (costPerUnit(selectedProd.id) || computeBaseUnitCost(selectedProd)) : 2.28;
      const taxPct = Number(pricingUiState.taxRatePct ?? state.settings?.taxRate ?? 6);
      const cardPct = Number(pricingUiState.cardFeePct ?? state.settings?.cardRate ?? 3.2);
      const appPct = Number(pricingUiState.deliveryAppFeePct ?? 18);
      const packCost = Number(pricingUiState.dispatchPackCost ?? 0.95);
      const desiredMargin = Number(pricingUiState.targetMarginPct ?? 35);

      const denomBalcao = Math.max(0.05, 1 - (taxPct + cardPct + desiredMargin) / 100);
      const suggestedCardPrice = (unitCmv + packCost) / denomBalcao;
      const denomApp = Math.max(0.05, 1 - (taxPct + appPct + desiredMargin) / 100);
      const suggestedAppPrice = (unitCmv + packCost) / denomApp;

      const currentMenuPrice = pricingUiState.simulatedPriceOverride > 0
        ? pricingUiState.simulatedPriceOverride
        : (Number(selectedProd?.suggestedPrice) || Number(suggestedCardPrice.toFixed(2)));

      const channelCards = computeChannelMarginBreakdown(selectedProd, currentMenuPrice, taxPct, cardPct, appPct, packCost);

      const channelCardsHtml = channelCards.map((ch) => {
        const cls = ch.contributionR < 0 ? 'is-danger' : ch.contributionPct < 20 ? 'is-warning' : '';
        return `<article class="channel-sim-card ${cls}">
          <strong style="font-size:14px">${escapeHtml(ch.name)}</strong>
          <div class="row-meta">Preço Praticado: <strong>${money(ch.price)}</strong></div>
          <div style="font-size:12px;border-top:1px dashed var(--line);padding-top:6px;display:grid;gap:3px">
            <div>(-) CMV Ficha Técnica: <strong>${money(ch.cmvRecipe)}</strong></div>
            <div>(-) Sacola Despacho KDS (07): <strong>${money(ch.pack)}</strong></div>
            <div>(-) Imposto Fiscal (${taxPct}%): <strong>${money(ch.taxAmt)}</strong></div>
            <div>(-) Taxa Canal/Adquirente (${ch.feePct}%): <strong>${money(ch.feeAmt)}</strong></div>
          </div>
          <div style="margin-top:6px;padding-top:6px;border-top:1.5px solid var(--line);display:flex;justify-content:space-between;align-items:baseline">
            <span style="font-size:12px;font-weight:700">Margem Contrib.:</span>
            <strong style="font-size:15px;color:${ch.contributionR < 0 ? 'var(--red,#b91c1c)' : 'var(--green,#15803d)'}">${money(ch.contributionR)} (${ch.contributionPct.toFixed(1)}%)</strong>
          </div>
        </article>`;
      }).join('');

      bodyHtml = panel(
        'ABA 1: [ SIMULADOR DE PRECIFICAÇÃO & MARGEM DE CONTRIBUIÇÃO POR CANAL ]',
        'Evite a armadilha do doce com bom CMV na panela que dá prejuízo no Delivery após somar Sacola Kraft (07), taxa de aplicativo e imposto.',
        `<form id="pricing-form" class="stack" style="gap:16px">
          <div class="form-grid">
            ${field('Produto de Venda (04, 05 ou 06) *:', 'pricing-product', `<select id="pricing-product" name="productId" required>${sellableProds.map((p) => `<option value="${escapeHtml(p.id)}"${p.id === selectedProd?.id ? ' selected' : ''}>${escapeHtml(formatProductCode9(ensureProductCode(p)))} - ${escapeHtml(p.name)} (Atual: ${money(p.suggestedPrice || 0)})</option>`).join('')}</select>`, true)}
            ${field('Margem Líquida Desejada (%):', 'pricing-margin', `<input id="pricing-margin" name="margin" type="number" min="5" max="75" step="0.5" value="${desiredMargin}" required>`)}
            ${field('Alíquota Imposto NF / DAS (%):', 'pricing-tax', `<input id="pricing-tax" name="tax" type="number" min="0" max="30" step="0.1" value="${taxPct}" required>`)}
            ${field('Taxa Cartão Loja (%):', 'pricing-card', `<input id="pricing-card" name="card" type="number" min="0" max="20" step="0.1" value="${cardPct}" required>`)}
            ${field('Taxa App Delivery / iFood (%):', 'pricing-app-fee', `<input id="pricing-app-fee" name="appFee" type="number" min="0" max="35" step="0.5" value="${appPct}">`)}
            ${field('Custo Embalagem Despacho KDS (R$):', 'pricing-pack-cost', `<input id="pricing-pack-cost" name="packCost" type="number" min="0" max="20" step="0.05" value="${packCost.toFixed(2)}">`)}
          </div>

          <div class="alert-banner-green" id="pricing-result">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
              <div>
                <div>Preço Sugerido Loja / WhatsApp (p/ ${desiredMargin}% livre): <strong>${money(suggestedCardPrice)}</strong></div>
                <div style="font-size:12.5px">Preço Sugerido App Delivery (compensando taxa de ${appPct}% + Sacola): <strong>${money(suggestedAppPrice)}</strong></div>
              </div>
              <button class="btn small" type="submit">[ Salvar Preço Sugerido (${money(suggestedCardPrice)}) no Cardápio PDV ]</button>
            </div>
          </div>

          <div>
            <h3 class="subpanel-title" style="margin-bottom:6px">RAIO-X DE MARGEM REAL DO PREÇO ATUAL (${money(currentMenuPrice)}) EM CADA CANAL:</h3>
            <div class="channel-sim-grid">
              ${channelCardsHtml}
            </div>
          </div>
        </form>`
      );
    } else if (activeTab === 'breakeven') {
      const fixedList = Array.isArray(state.fixedCosts) ? state.fixedCosts : [];
      const totalFixedMonthly = fixedList.reduce((s, f) => s + Number(f.monthlyAmount || 0), 0);
      const weightedMcPct = computeCatalogWeightedContributionMarginPct();
      const breakEvenRevenueMonthly = weightedMcPct > 0 ? (totalFixedMonthly / (weightedMcPct / 100)) : 0;
      const breakEvenDaily = breakEvenRevenueMonthly / 26; // 26 operating days
      const avgTicketUnit = 12.0;
      const unitsPerMonth = Math.ceil(breakEvenRevenueMonthly / avgTicketUnit);
      const unitsPerDay = Math.ceil(unitsPerMonth / 26);

      const dre = computeComprehensiveDreMetrics(false);
      const progressPct = breakEvenRevenueMonthly > 0
        ? Math.min(100, Math.max(0, (dre.totalGrossRevenue / breakEvenRevenueMonthly) * 100))
        : 100;

      const fixedRows = fixedList.map((fc) => `<tr>
        <td><strong>${escapeHtml(fc.name)}</strong></td>
        <td><strong>${money(fc.monthlyAmount)}</strong></td>
        <td><button type="button" class="btn small danger" data-action="pricing-remove-fixed-cost" data-id="${escapeHtml(fc.id)}">×</button></td>
      </tr>`);

      bodyHtml = panel(
        'ABA 2: [ PONTO DE EQUILÍBRIO (BREAK-EVEN) & CUSTOS FIXOS MENSAIS ]',
        'Descubra exatamente quanto a cozinha precisa faturar (e quantos potes vender por dia) para cobrir 100% dos custos fixos e pró-labore antes de gerar lucro livre.',
        `<div class="stack" style="gap:16px">
          <div class="grid metrics">
            ${metric('Custos Fixos Mensais', money(totalFixedMonthly), 'Aluguel + Luz/Gás + Equipe + Pró-Labore')}
            ${metric('Margem Contrib. Média', `${weightedMcPct.toFixed(1)}%`, 'Após CMV, impostos e maquininha')}
            ${metric('Faturamento Break-even', money(breakEvenRevenueMonthly), `Meta diária (26d): ${money(breakEvenDaily)}/dia`)}
            ${metric('Volume de Equilíbrio', `${unitsPerDay} un/dia`, `~${unitsPerMonth} potes/mês (Ticket base R$ 12)`)}
          </div>

          <div class="subpanel" style="margin:0">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:13px">
              <strong> Termômetro do Mês Atual vs. Ponto de Equilíbrio:</strong>
              <span>Faturado: <strong>${money(dre.totalGrossRevenue)}</strong> de <strong>${money(breakEvenRevenueMonthly)}</strong> (${progressPct.toFixed(1)}%)</span>
            </div>
            <div class="breakeven-meter">
              <div class="breakeven-meter-fill" style="width:${progressPct}%"></div>
            </div>
            <div class="row-meta" style="margin-top:6px">
              ${dre.totalGrossRevenue >= breakEvenRevenueMonthly
                ? `🟢 Ponto de equilíbrio superado em ${money(dre.totalGrossRevenue - breakEvenRevenueMonthly)}! A cozinha já opera na zona de geração de lucro líquido.`
                : `🟡 Faltam ${money(breakEvenRevenueMonthly - dre.totalGrossRevenue)} em vendas para quitar todos os custos fixos deste mês.`}
            </div>
          </div>

          <div class="grid section-grid">
            <div>
              <h3 class="subpanel-title" style="margin-bottom:8px">ESTRUTURA DE CUSTOS FIXOS MENSAIS:</h3>
              ${table(['Conta de Custo Fixo / Pró-Labore', 'Valor Mensal', ''], fixedRows, 'Nenhum custo fixo cadastrado.')}
            </div>
            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">[ + Adicionar Custo Fixo Mensal ]</h3>
              <form id="fixed-cost-add-form" class="stack" style="gap:10px;margin-top:8px">
                ${field('Descrição do Custo Fixo *:', 'fc-name', '<input id="fc-name" name="name" required placeholder="Ex: Seguro Loja / Manutenção Frio">')}
                ${field('Valor Mensal (R$) *:', 'fc-amount', '<input id="fc-amount" name="monthlyAmount" type="number" min="1" step="1" value="250" required>')}
                <button type="submit" class="btn small">[ Incluir no Cálculo de Break-even ]</button>
              </form>
            </div>
          </div>
        </div>`
      );
    } else {
      const auditRows = sellableProds.map((p) => {
        const cmv = costPerUnit(p.id) || computeBaseUnitCost(p) || 0;
        const price = Number(p.suggestedPrice || 0);
        const grossMarginPct = price > 0 ? (((price - cmv) / price) * 100) : 0;
        return `<tr>
          <td><strong><code>${escapeHtml(formatProductCode9(ensureProductCode(p)))}</code> - ${escapeHtml(p.name)}</strong></td>
          <td>${money(cmv)}</td>
          <td><strong>${money(price)}</strong></td>
          <td><span class="tag ${grossMarginPct < 45 ? 'orange' : 'green'}">${grossMarginPct.toFixed(1)}% (${money(price - cmv)}/un)</span></td>
          <td>${escapeHtml(formatComfortStock(p.stock, p.unit))}</td>
        </tr>`;
      });

      bodyHtml = panel(
        'ABA 3: [ AUDITORIA DE CMV & RENTABILIDADE DO CARDÁPIO ]',
        'Cruzamento direto entre o Custo Médio Ponderado atual dos insumos comprados e o preço praticado no PDV.',
        table(['SKU Cardápio', 'CMV Atual (Ficha/UEP)', 'Preço PDV', 'Margem Bruta s/ Insumo', 'Saldo Pronto'], auditRows, 'Cadastre produtos acabados.')
      );
    }

    return `${pageHeading('KITCHEN :: FINANCEIRO > PRECIFICAÇÃO, CANAIS & BREAK-EVEN', 'Margem de Contribuição por Canal (Balcão vs. Cartão vs. App Delivery) e Ponto de Equilíbrio Operacional', 'Garanta que nenhum canal corroa o lucro da Ficha Técnica e acompanhe a meta diária para cobrir os custos fixos.')}
      <div class="products-single-col">
        ${tabsNavHtml}
        ${bodyHtml}
      </div>`;
  }

  function renderPayables() {
    const activeTab = payablesUiState.activeTab || 'titles';
    const divergReconciliations = (state.bankReconciliations || []).filter((r) => r.status === 'divergent').length;

    const tabsNavHtml = `
      <nav class="products-tabs-bar" aria-label="Navegação de Contas, Fluxo Projetado DFC e Conciliação">
        <button type="button" class="products-tab-btn ${activeTab === 'titles' ? 'is-active' : ''}" data-action="switch-payables-tab" data-tab="titles">
          <span class="tab-title">TÍTULOS A PAGAR &amp; RECEBER</span>
          <span class="tab-sub">(Fornecedores, Glosas &amp; Sócios)</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'dfc_projected' ? 'is-active' : ''}" data-action="switch-payables-tab" data-tab="dfc_projected">
          <span class="tab-title">FLUXO PROJETADO (DFC)</span>
          <span class="tab-sub">(Descasamento Boletos × D+30)</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'reconciliation' ? 'is-active' : ''}" data-action="switch-payables-tab" data-tab="reconciliation">
          <span class="tab-title">CONCILIAÇÃO BANCÁRIA &amp; CARTÕES</span>
          <span class="tab-sub">(${divergReconciliations ? `⚠️ ${divergReconciliations} Divergência(s)` : '🟢 100% Conciliado'})</span>
        </button>
      </nav>`;

    let bodyHtml = '';
    if (activeTab === 'titles') {
      const fKind = payablesUiState.filterKind || 'all';
      const filteredLedger = (state.ledger || []).slice().reverse().filter((item) => {
        if (fKind === 'expense' && item.kind !== 'expense') return false;
        if (fKind === 'income' && item.kind !== 'income') return false;
        if (fKind === 'open' && item.paid) return false;
        return true;
      });

      const catLabels = {
        inventory_purchase: 'Compra Estoque (Ativo → CMV no consumo)',
        fixed_expense: 'Despesa / Custo Fixo (DRE)',
        pro_labore: 'Pró-Labore Fixo (Custo DRE)',
        profit_distribution: 'Retirada de Lucro Sócio (Pós-DRE)',
        revenue: 'Receita de Vendas / PV'
      };

      const rows = filteredLedger.map((item) => {
        const rebateAlertBadge = item.rebatePendingAmount > 0
          ? `<br><span class="tag red">⚠️ Cobrar Abatimento / NF Devolução / Cashback: ${money(item.rebatePendingAmount)}</span>`
          : item.rebateAppliedAmount > 0
            ? `<br><span class="tag green">✔ Líquido pós-glosa (-${money(item.rebateAppliedAmount)} recusado na doca)</span>`
            : '';
        const catTag = item.dreCategory && catLabels[item.dreCategory]
          ? `<br><span class="row-meta">Classificação: <strong>${escapeHtml(catLabels[item.dreCategory])}</strong></span>`
          : '';
        return `<tr>
          <td>${friendlyDate(item.dueDate)}${item.settlementDate && item.settlementDate !== item.dueDate ? `<br><span class="row-meta">Liq: ${friendlyDate(item.settlementDate)}</span>` : ''}</td>
          <td><span class="tag ${item.kind === 'income' ? 'green' : 'orange'}">${item.kind === 'income' ? 'A receber' : 'A pagar'}</span></td>
          <td><strong>${escapeHtml(item.description)}</strong>${catTag}${rebateAlertBadge}</td>
          <td><strong>${money(item.amount)}</strong></td>
          <td>${item.paid ? '<span class="tag green">Liquidado</span>' : '<span class="tag orange">Em aberto</span>'}</td>
          <td><button class="btn small secondary" data-action="toggle-ledger" data-id="${escapeHtml(item.id)}">${item.paid ? 'Reabrir' : 'Liquidar'}</button></td>
        </tr>`;
      });

      bodyHtml = `<div class="stack" style="gap:16px">
        ${panel(
          'NOVO TÍTULO FINANCEIRO (COM SEPARAÇÃO CONTÁBIL P/ DRE E CAIXA)',
          'Separe compras de estoque, despesas fixas, Pró-Labore (salário na cozinha) e Retirada de Lucros dos sócios.',
          `<form id="ledger-form">
            <div class="form-grid">
              ${field('Natureza *:', 'ledger-kind', `<select id="ledger-kind" name="kind">${selectOptions([['expense', 'Conta a Pagar (Saída)'], ['income', 'Conta a Receber (Entrada)']], 'expense')}</select>`)}
              ${field('Classificação no DRE *:', 'ledger-dre-cat', `<select id="ledger-dre-cat" name="dreCategory">${selectOptions([
                ['fixed_expense', 'Despesa Operacional / Fixa (Entra no DRE)'],
                ['inventory_purchase', 'Compra de Insumos / Estoque (Ativo — Vai ao DRE via CMV)'],
                ['pro_labore', 'Pró-Labore Fixo dos Sócios (Salário Operacional no DRE)'],
                ['profit_distribution', 'Distribuição de Lucro aos Sócios (Não distorce o DRE operacional)'],
                ['revenue', 'Recebível Comercial / Cartão / Encomenda']
              ], 'fixed_expense')}</select>`)}
              ${field('Descrição *:', 'ledger-description', '<input id="ledger-description" name="description" required maxlength="90" placeholder="Ex.: Boleto Fornecedor / Conta de Gás / Pró-Labore">')}
              ${field('Valor (R$) *:', 'ledger-amount', '<input id="ledger-amount" name="amount" type="number" min="0.01" step="0.01" required>')}
              ${field('Data Vencimento / Liquidação *:', 'ledger-date', `<input id="ledger-date" name="dueDate" type="date" value="${isoToday()}" required>`)}
              ${field('Prazo Maquininha (D+ dias):', 'ledger-settlement', `<input id="ledger-settlement" name="settlement" type="number" min="0" max="90" value="0">`)}
            </div>
            <div class="form-actions"><button class="btn" type="submit">[ + Registrar Título ]</button></div>
          </form>`
        )}
        ${panel(
          'CARTEIRA DE CONTAS A PAGAR E RECEBER',
          'Liquide títulos e acompanhe glosas pendentes de fornecedores.',
          `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
            ${[['all', 'Todos'], ['open', 'Em Aberto'], ['expense', 'Contas a Pagar'], ['income', 'Contas a Receber']].map(([k, lbl]) => `<button type="button" class="btn small ${fKind === k ? '' : 'secondary'}" data-action="payables-filter-kind" data-kind="${k}">${lbl}</button>`).join('')}
          </div>
          ${table(['Vencimento', 'Tipo', 'Descrição / Classificação DRE', 'Valor', 'Status', 'Ação'], rows, 'Nenhum lançamento registrado.')}`
        )}
      </div>`;
    } else if (activeTab === 'dfc_projected') {
      // Pillar 1: Projected Cash Flow (DFC) crossing open payables vs D+1/D+30 settlements
      const openItems = (state.ledger || []).filter((l) => !l.paid);
      const startBalance = Number(payablesUiState.availableBankBalance || 1120) + computeShiftSummaryMatrix().expectedCashInDrawer;

      const windows = [
        { label: '1) Hoje a +7 Dias (Curto Prazo Crítico)', minD: -365, maxD: 7 },
        { label: '2) +8 a +15 Dias', minD: 8, maxD: 15 },
        { label: '3) +16 a +30 Dias (Liquidação Crédito D+30)', minD: 16, maxD: 90 }
      ];

      let runningBalance = startBalance;
      let hasCashCrunch = false;
      const dfcRows = windows.map((w) => {
        let inflows = 0;
        let outflows = 0;
        openItems.forEach((it) => {
          const targetIso = it.settlementDate || it.dueDate || isoToday();
          const diffDays = Math.round((new Date(`${targetIso}T12:00:00`) - new Date(`${isoToday()}T12:00:00`)) / 86400000);
          if (diffDays >= w.minD && diffDays <= w.maxD) {
            if (it.kind === 'income') inflows += Number(it.amount || 0);
            else outflows += Number(it.amount || 0);
          }
        });
        const netWindow = inflows - outflows;
        runningBalance = Number((runningBalance + netWindow).toFixed(2));
        if (runningBalance < 0) hasCashCrunch = true;
        return `<tr>
          <td><strong>${escapeHtml(w.label)}</strong></td>
          <td style="color:var(--green,#15803d)">+ ${money(inflows)}</td>
          <td style="color:var(--red,#b91c1c)">- ${money(outflows)}</td>
          <td><strong>${netWindow >= 0 ? '+ ' : '- '}${money(Math.abs(netWindow))}</strong></td>
          <td style="font-weight:700;color:${runningBalance < 0 ? 'var(--red,#b91c1c)' : 'var(--ink)'}">${money(runningBalance)} ${runningBalance < 0 ? '⚠️ Furo de Giro' : ''}</td>
        </tr>`;
      });

      bodyHtml = panel(
        'ABA 2: [ FLUXO DE CAIXA PROJETADO (DFC) — PREVENÇÃO DE DESCASAMENTO DE CAIXA ]',
        '(i) O DRE pode dar lucro no mês, mas a conta ficar negativa na próxima semana se o boleto do fornecedor vencer em 5 dias e o cartão de crédito só cair em D+30.',
        `<div class="stack" style="gap:16px">
          <div class="form-grid">
            ${field('Saldo Atual Disponível em Conta Bancária (R$):', 'dfc-bank-balance', `<input id="dfc-bank-balance" type="number" min="0" step="10" value="${Number(payablesUiState.availableBankBalance || 1120).toFixed(2)}">`)}
            ${field('Saldo Consolidado Inicial (Banco + Gaveta Turno):', 'dfc-total-start', `<div class="tag green" style="padding:10px 12px;font-size:13.5px"><strong>${money(startBalance)}</strong> disponíveis hoje</div>`)}
          </div>

          ${hasCashCrunch ? `
            <div class="alert-banner-amber">
              <strong>⚠️ ALERTA DE DESCASAMENTO DE CAPITAL DE GIRO DETECTADO NOS PRÓXIMOS 7 DIAS:</strong> Você possui boletos de fornecedores vencendo antes da liquidação dos recebíveis de cartão (<code>D+30</code>). Evite antecipação automática cara na maquininha ou renegocie o vencimento da compra!
            </div>` : `
            <div class="alert-banner-green">
              <strong>🟢 LIQUIDEZ SAUDÁVEL NOS PRÓXIMOS 30 DIAS:</strong> O saldo inicial + recebimentos líquidos cobrem todos os vencimentos projetados sem necessidade de antecipar recebíveis.
            </div>`}

          ${table(['Janela Temporal', 'Entradas Liquidadas (Pix / Sinais / D+1 / D+30)', 'Saídas Previstas (Boletos / Fixos)', 'Geração na Janela', 'Saldo Projetado Acumulado'], dfcRows, 'Sem projeções.')}
        </div>`
      );
    } else {
      // Pillar 2: Bank & Card Acquirer / Delivery Platform Reconciliation
      const recs = Array.isArray(state.bankReconciliations) ? state.bankReconciliations : [];
      const recRows = recs.map((r) => {
        const diff = Number((Number(r.actualBankCredited || 0) - Number(r.expectedNet || 0)).toFixed(2));
        const isDiv = Math.abs(diff) > 0.01 && r.status === 'divergent';
        return `<tr>
          <td><strong>${escapeHtml(r.channelLabel)}</strong><br><span class="row-meta">Período: ${escapeHtml(r.periodLabel)} · ${escapeHtml(r.divergenceNote)}</span></td>
          <td>${money(r.grossSales)}<br><span class="row-meta">Taxa config.: ${r.expectedFeeRate}%</span></td>
          <td><strong>${money(r.expectedNet)}</strong></td>
          <td><strong>${money(r.actualBankCredited)}</strong></td>
          <td style="font-weight:700;color:${diff < -0.01 ? 'var(--red,#b91c1c)' : 'var(--green,#15803d)'}">${Math.abs(diff) < 0.01 ? 'R$ 0,00 (100%)' : `${diff < 0 ? '- ' : '+ '}${money(Math.abs(diff))}`}</td>
          <td>${isDiv
            ? `<button type="button" class="btn small" data-action="reconcile-bank-batch" data-id="${escapeHtml(r.id)}">[ Conciliar &amp; Lançar Taxa/Glosa no DRE ]</button>`
            : '<span class="tag green">[ 🟢 Conciliado ]</span>'}</td>
        </tr>`;
      });

      bodyHtml = panel(
        'ABA 3: [ CONCILIAÇÃO BANCÁRIA, MAQUININHAS E PLATAFORMAS DE DELIVERY ]',
        '(i) Compare o Líquido Esperado pelo PDV contra o valor que realmente caiu no extrato bancário (capturando antecipações automáticas, aluguel de POS ou chargebacks).',
        table(['Adquirente / Canal / Observação', 'Bruto Vendido', 'Líquido Esperado (PDV)', 'Creditado no Extrato', 'Diferença Real', 'Ação de Auditoria'], recRows, 'Nenhum lote para conciliar.')
      );
    }

    return `${pageHeading('KITCHEN :: FINANCEIRO > CONTAS, DFC PROJETADO & CONCILIAÇÃO', 'Gestão de Títulos, Previsão de Capital de Giro (Boletos vs. D+30) e Auditoria de Extrato/Maquininhas', 'Antecipe furos de caixa por descasamento de datas e impeça que taxas ocultas de operadoras distorçam seu saldo bancário.')}
      <div class="products-single-col">
        ${tabsNavHtml}
        ${bodyHtml}
      </div>`;
  }

  function renderReports() {
    const activeTab = reportsUiState.activeTab || 'dre';
    const dre = computeComprehensiveDreMetrics(reportsUiState.convertReceiptsSim);
    const stockCap = computeStockImmobilizedCapital();

    const tabsNavHtml = `
      <nav class="products-tabs-bar" aria-label="Navegação de DRE Competência, Capital em Estoque e Provisão Tributária">
        <button type="button" class="products-tab-btn ${activeTab === 'dre' ? 'is-active' : ''}" data-action="switch-reports-tab" data-tab="dre">
          <span class="tab-title">DRE POR COMPETÊNCIA</span>
          <span class="tab-sub">(Lucro Real: ${money(dre.netEconomicProfit)})</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'stock_capital' ? 'is-active' : ''}" data-action="switch-reports-tab" data-tab="stock_capital">
          <span class="tab-title">CAPITAL EM ESTOQUE &amp; GIRO</span>
          <span class="tab-sub">(Imobilizado: ${money(stockCap.totalStockValue)})</span>
        </button>
        <button type="button" class="products-tab-btn ${activeTab === 'tax_partners' ? 'is-active' : ''}" data-action="switch-reports-tab" data-tab="tax_partners">
          <span class="tab-title">RESERVA FISCAL &amp; SÓCIOS</span>
          <span class="tab-sub">(DAS: ${money(dre.taxProvisionDas)} · Pró-Labore × Lucro)</span>
        </button>
      </nav>`;

    let bodyHtml = '';
    if (activeTab === 'dre') {
      const lossBreakdownRows = STANDARDIZED_LOSS_REASONS.map((r) => {
        const itemsInCat = (state.losses || []).filter((l) => getLossReasonMeta(l.reasonCode || l.reason).code === r.code);
        const sumCat = itemsInCat.reduce((acc, l) => acc + Number(l.cost || 0), 0);
        const pct = dre.totalLossesCost > 0 ? ((sumCat / dre.totalLossesCost) * 100) : 0;
        return `<tr>
          <td><strong>${escapeHtml(r.dreGroup)}</strong></td>
          <td>${itemsInCat.length} evento(s)</td>
          <td><strong>${money(sumCat)}</strong></td>
          <td>${pct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</td>
        </tr>`;
      });

      const dreTableHtml = `
        <div class="table-wrap">
          <table class="dre-table">
            <thead>
              <tr><th>Estrutura do DRE Gerencial (Regime de Competência)</th><th>Valor (R$)</th><th>% s/ Bruto</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>1. (+) RECEITA OPERACIONAL BRUTA TOTAL (PVs)</strong><br><span class="row-meta">Vendas Faturadas c/ NF: ${money(dre.grossWithNf)} | Vendas Recibo (Por Fora): ${money(dre.grossReceiptOnly)}</span></td>
                <td><strong>${money(dre.totalGrossRevenue)}</strong></td>
                <td>100,0%</td>
              </tr>
              <tr>
                <td>(-) Provisão de Impostos s/ Faturamento Fiscal (${dre.dasRatePct}% Simples/DAS estritamente s/ vendas c/ NF)</td>
                <td style="color:var(--amber,#b45309)">- ${money(dre.taxProvisionDas)}</td>
                <td>${((dre.taxProvisionDas / Math.max(1, dre.totalGrossRevenue)) * 100).toFixed(1)}%</td>
              </tr>
              <tr>
                <td>(-) Taxas de Adquirentes, Maquininhas, Apps e Ajustes de Conciliação</td>
                <td style="color:var(--amber,#b45309)">- ${money(dre.totalAcquirerAndAppFees)}</td>
                <td>${((dre.totalAcquirerAndAppFees / Math.max(1, dre.totalGrossRevenue)) * 100).toFixed(1)}%</td>
              </tr>
              <tr class="dre-subtotal">
                <td>(=) RECEITA OPERACIONAL LÍQUIDA</td>
                <td>${money(dre.netOperatingRevenue)}</td>
                <td>${((dre.netOperatingRevenue / Math.max(1, dre.totalGrossRevenue)) * 100).toFixed(1)}%</td>
              </tr>
              <tr>
                <td>(-) CMV Real Consumido (Insumos das Fichas Técnicas + Revenda 05 + Sacolas KDS 07)</td>
                <td style="color:var(--red,#b91c1c)">- ${money(dre.totalAccrualCmv)}</td>
                <td>${((dre.totalAccrualCmv / Math.max(1, dre.totalGrossRevenue)) * 100).toFixed(1)}%</td>
              </tr>
              <tr>
                <td>(-) Perdas, Quebras, Furos de Inventário Cego e Amostras (Categorias 01 a 06)</td>
                <td style="color:var(--red,#b91c1c)">- ${money(dre.totalLossesCost)}</td>
                <td>${((dre.totalLossesCost / Math.max(1, dre.totalGrossRevenue)) * 100).toFixed(1)}%</td>
              </tr>
              <tr class="dre-subtotal">
                <td>(=) LUCRO BRUTO / MARGEM DE CONTRIBUIÇÃO OPERACIONAL</td>
                <td>${money(dre.grossProfitContribution)}</td>
                <td>${dre.contributionMarginPct.toFixed(1)}%</td>
              </tr>
              <tr>
                <td>(-) Despesas Operacionais Fixas (Aluguel, Energia, Gás, MRO 08)</td>
                <td>- ${money(dre.fixedAndOpExpenses)}</td>
                <td>${((dre.fixedAndOpExpenses / Math.max(1, dre.totalGrossRevenue)) * 100).toFixed(1)}%</td>
              </tr>
              <tr>
                <td>(-) Pró-Labore Fixo (Remuneração pelo Trabalho Operacional na Cozinha)</td>
                <td>- ${money(dre.proLaboreFixed)}</td>
                <td>${((dre.proLaboreFixed / Math.max(1, dre.totalGrossRevenue)) * 100).toFixed(1)}%</td>
              </tr>
              <tr class="dre-net-profit">
                <td>(=) RESULTADO ECONÔMICO LÍQUIDO DO EXERCÍCIO (LUCRO / PREJUÍZO REAL)</td>
                <td style="color:${dre.netEconomicProfit >= 0 ? 'var(--green,#15803d)' : 'var(--red,#b91c1c)'}">${money(dre.netEconomicProfit)}</td>
                <td>${dre.netProfitMarginPct.toFixed(1)}%</td>
              </tr>
              <tr>
                <td><em>(-) Destinação Abaixo da Linha: Distribuição / Retirada de Lucros aos Sócios</em></td>
                <td>- ${money(dre.profitDistributions)}</td>
                <td>—</td>
              </tr>
              <tr class="dre-subtotal">
                <td>(=) GERAÇÃO ECONÔMICA RETIDA NA EMPRESA (RESERVA DE EXPANSÃO / GIRO)</td>
                <td>${money(dre.retainedCashGeneration)}</td>
                <td>—</td>
              </tr>
            </tbody>
          </table>
        </div>`;

      bodyHtml = `<div class="stack" style="gap:16px">
        <div class="grid metrics">
          ${metric('Receita Bruta Total', money(dre.totalGrossRevenue), `NF: ${money(dre.grossWithNf)} | Recibo: ${money(dre.grossReceiptOnly)}`)}
          ${metric('CMV + Perdas Reais', money(dre.totalAccrualCmv + dre.totalLossesCost), `Perdas: ${money(dre.totalLossesCost)}`)}
          ${metric('Margem Contribuição', `${dre.contributionMarginPct.toFixed(1)}%`, money(dre.grossProfitContribution))}
          ${metric('Lucro Líquido (DRE)', money(dre.netEconomicProfit), `Margem líquida: ${dre.netProfitMarginPct.toFixed(1)}%`)}
        </div>
        ${panel('DEMONSTRATIVO DE RESULTADO DO EXERCÍCIO (DRE POR COMPETÊNCIA)', 'Compras estocadas na prateleira ficam no Ativo e só entram no CMV quando vendidas; retiradas de lucro de sócios ficam abaixo do Lucro Líquido.', dreTableHtml)}
        ${panel('Auditoria de Perdas no DRE por Categoria (01 a 06)', 'Permite identificar exatamente onde a margem está vazando (validade FEFO vs. queima na panela vs. degustação).', table(['Categoria Padronizada de Perda / Consumo Não-Faturado', 'Ocorrências', 'Impacto no DRE', '% das Perdas'], lossBreakdownRows, 'Nenhuma perda classificada.'))}
      </div>`;
    } else if (activeTab === 'stock_capital') {
      // Pillar 3: Capital Immobilized in Stock & Turnover / Loss Ratio
      const lossOverStockPct = stockCap.totalStockValue > 0 ? ((dre.totalLossesCost / stockCap.totalStockValue) * 100) : 0;
      const monthlyCmv = Math.max(1, dre.totalAccrualCmv);
      const stockCoverageDays = Math.round((stockCap.totalStockValue / monthlyCmv) * 30);

      const groupRows = stockCap.groups.map((g) => {
        const share = stockCap.totalStockValue > 0 ? ((g.value / stockCap.totalStockValue) * 100) : 0;
        return `<tr>
          <td><strong>${escapeHtml(g.label)}</strong></td>
          <td>${g.skus} SKU(s)</td>
          <td><strong>${money(g.value)}</strong></td>
          <td>${share.toFixed(1)}%</td>
        </tr>`;
      });

      const topItemRows = stockCap.topItems.map((it) => `<tr>
        <td><strong><code>${escapeHtml(it.code9)}</code> - ${escapeHtml(it.name)}</strong></td>
        <td>${escapeHtml(it.stockFormatted)}</td>
        <td>${escapeHtml(it.unitCostFormatted)}</td>
        <td><strong>${money(it.totalValue)}</strong></td>
        <td>${it.controlsFefo ? '<span class="tag orange">Monitorar FEFO</span>' : '<span class="tag">Não Perecível</span>'}</td>
      </tr>`);

      bodyHtml = `<div class="stack" style="gap:16px">
        <div class="grid metrics">
          ${metric('Capital Imobilizado Total', money(stockCap.totalStockValue), 'Dinheiro estacionado na prateleira')}
          ${metric('Cobertura Estimada', `${stockCoverageDays} dias`, 'Estoque atual ÷ CMV mensal')}
          ${metric('Índice Perdas / Estoque', `${lossOverStockPct.toFixed(2)}%`, lossOverStockPct > 3 ? '⚠️ Acima da meta (< 2%)' : '🟢 Sob controle')}
        </div>
        ${panel('CAPITAL ESTACIONADO NO ESTOQUE POR GRUPO DA MATRIZ (SALDO UEP × CMP)', 'Comprar 10 caixas em promoção não vira custo no DRE na hora, mas drena o caixa e aumenta o risco de vencimento FEFO.', table(['Grupo de Estoque', 'SKUs c/ Saldo', 'Valor Financeiro Imobilizado', '% do Capital'], groupRows, 'Sem estoque valorizado.'))}
        ${panel('TOP ITENS COM MAIOR DINHEIRO PARADO NA PRATELEIRA (CURVA A DE VALOR)', 'Priorize giro rápido em promoções/combos para os perecíveis com maior capital imobilizado.', table(['Código / Item', 'Saldo Físico', 'CMP por UEP', 'Capital Imobilizado', 'Risco Validade'], topItemRows, 'Sem itens.'))}
      </div>`;
    } else {
      // Pillar 5: Tax Provision Reserve (Formal NF vs Receipt) & Partner Separation (Pro-Labore vs Profit)
      const simDre = computeComprehensiveDreMetrics(true);
      const extraTaxIfAllConverted = Math.max(0, Number((simDre.taxProvisionDas - dre.taxProvisionDas).toFixed(2)));
      const freeProfitAfterTaxReserve = Math.max(0, Number((dre.netEconomicProfit - dre.profitDistributions).toFixed(2)));

      bodyHtml = `<div class="stack" style="gap:16px">
        ${panel(
          '1. PROVISÃO TRIBUTÁRIA ESTRITA SOBRE BASE FATURADA (NF-e / NFC-e)',
          'Separe na conta reserva o valor exato da guia de impostos (DAS/Simples) calculada sobre os PVs com documento fiscal antes de considerar o caixa como livre.',
          `<div class="stack" style="gap:14px">
            <div class="grid metrics">
              ${metric('Base Faturada c/ NF', money(dre.grossWithNf), 'NFC-e + NF-e emitidas no período')}
              ${metric('Vendas s/ NF (Só Recibo)', money(dre.grossReceiptOnly), 'Passíveis de conversão pelo PV')}
              ${metric(`Reserva Guia DAS (${dre.dasRatePct}%)`, money(dre.taxProvisionDas), 'Separar em conta reserva fiscal')}
            </div>
            <label class="check-pill" style="padding:11px 14px">
              <input type="checkbox" id="reports-sim-convert-nf" ${reportsUiState.convertReceiptsSim ? 'checked' : ''}>
              <span><strong>Simular conversão de 100% dos PVs "Só Recibo" em Nota Fiscal</strong> (Acréscimo tributário estimado: <strong>+ ${money(extraTaxIfAllConverted)}</strong>)</span>
            </label>
          </div>`
        )}

        ${panel(
          '2. BLINDAGEM PATRIMONIAL: PRÓ-LABORE (SALÁRIO NA COZINHA) × DISTRIBUIÇÃO DE LUCROS',
          'Nunca misture a remuneração fixa de quem trabalha na bancada com retirada de lucro dos sócios.',
          `<div class="grid section-grid">
            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">Resumo dos Sócios neste Período:</h3>
              <div style="display:grid;gap:8px;margin-top:10px;font-size:13.5px">
                <div>1) <strong>Pró-Labore Fixo Pago (Custo no DRE):</strong> ${money(dre.proLaboreFixed)}</div>
                <div>2) <strong>Lucro Líquido Apurado no DRE:</strong> <strong style="color:var(--green,#15803d)">${money(dre.netEconomicProfit)}</strong></div>
                <div>3) <strong>Retiradas de Lucro Já Realizadas:</strong> ${money(dre.profitDistributions)}</div>
                <div style="padding-top:8px;border-top:1.5px solid var(--line)">
                  <strong>Teto Seguro p/ Nova Retirada de Lucro (s/ descapitalizar o giro): ${money(freeProfitAfterTaxReserve * 0.5)}</strong>
                  <div class="row-meta">(Recomendação: reter ao menos 50% do lucro líquido remanescente como reserva de capital de giro)</div>
                </div>
              </div>
            </div>
            <div class="subpanel" style="margin:0">
              <h3 class="subpanel-title">[ Lançar Pró-Labore ou Retirada de Sócio ]</h3>
              <form id="partner-payout-form" class="stack" style="gap:10px;margin-top:8px">
                ${field('Tipo de Remuneração *:', 'partner-pay-type', `<select id="partner-pay-type" name="dreCategory">${selectOptions([
                  ['pro_labore', 'Pró-Labore Fixo (Trabalho na Cozinha → Entra como Custo no DRE)'],
                  ['profit_distribution', 'Distribuição de Lucro (Retirada Pós-Fechamento → Abaixo do DRE)']
                ], 'profit_distribution')}</select>`)}
                ${field('Sócio / Descrição *:', 'partner-pay-desc', '<input id="partner-pay-desc" name="description" required value="Retirada Mensal Sócio — Pós-Reserva DAS">')}
                ${field('Valor (R$) *:', 'partner-pay-amount', '<input id="partner-pay-amount" name="amount" type="number" min="1" step="10" value="500" required>')}
                <button type="submit" class="btn small">[ Registrar Movimentação de Sócio ]</button>
              </form>
            </div>
          </div>`
        )}
      </div>`;
    }

    return `${pageHeading('KITCHEN :: FINANCEIRO > DRE COMPETÊNCIA, ESTOQUE IMOBILIZADO & RESERVA FISCAL', 'Visão Econômica Completa: Lucro Real pós-CMV/Perdas, Capital Parado na Prateleira e Blindagem Tributária/Sócios', 'Cruze vendas formais e por fora, monitore quanto dinheiro está parado em insumos e separe a reserva de impostos e pró-labore.')}
      <div class="products-single-col">
        ${tabsNavHtml}
        ${bodyHtml}
      </div>`;
  }

  function recencyDays(personName) {
    const dates = state.orders.filter((order) => order.customer === personName).map((order) => new Date(`${order.date}T12:00:00`).getTime());
    if (!dates.length) return null;
    return Math.floor((Date.now() - Math.max(...dates)) / 86400000);
  }

  function rfm(person) {
    const purchases = state.orders.filter((order) => order.customer === person.name);
    const days = recencyDays(person.name);
    const value = purchases.reduce((sum, order) => sum + Number(order.total), 0);
    const tier = purchases.length >= 5 && value >= 200 ? 'Ouro' : purchases.length >= 2 || value >= 60 ? 'Prata' : 'Bronze';
    return { purchases, days, value, tier };
  }

  function renderCrm() {
    const people = state.people.filter((person) => person.role === 'Cliente');
    const rows = people.map((person) => {
      const stats = rfm(person);
      const badge = stats.days !== null && stats.days >= 90 ? '<span class="tag orange">Reativar</span>' : `<span class="tag ${stats.tier === 'Ouro' ? 'green' : ''}">${stats.tier}</span>`;
      return `<tr><td><strong>${escapeHtml(person.name)}</strong><br><span class="row-meta">${escapeHtml(person.company || 'Cliente')}</span></td><td>${stats.purchases.length}</td><td>${stats.days === null ? '—' : `${stats.days} dias`}</td><td>${money(stats.value)}</td><td>${badge}</td><td>${person.allergies ? `<span class="tag red">⚠ ${escapeHtml(person.allergies)}</span>` : '<span class="tag">Não informado</span>'}</td></tr>`;
    });
    const upcoming = people.filter((person) => {
      if (!person.birthday) return false;
      const birthday = new Date(`${person.birthday}T12:00:00`);
      birthday.setFullYear(today.getFullYear());
      const days = Math.ceil((birthday - today) / 86400000);
      return days >= 0 && days <= 15;
    });
    return `${pageHeading('CRM e retenção', 'Relacionamento com clientes', 'Acompanhe recorrência, datas comemorativas e alertas de restrições.')}
      <div class="grid section-grid" style="margin-bottom:16px">
        ${panel('Aniversários próximos', 'Lembretes locais para os próximos 15 dias.', `<div class="stack">${upcoming.length ? upcoming.map((person) => rowCard(person.name, `Data: ${friendlyDate(person.birthday)} · lembrete para contato`, '<span class="tag orange">Lembrar</span>')).join('') : empty('Nenhum aniversário próximo cadastrado.')}</div>`)}
        ${panel('Atenção a restrições', 'Confira os dados diretamente com o cliente antes de produzir.', `<div class="stack">${people.filter((person) => person.allergies).length ? people.filter((person) => person.allergies).map((person) => rowCard(person.name, person.allergies, '<span class="tag red">Confirmar</span>')).join('') : empty('Não há observações de alergia registradas.')}</div>`)}
      </div>
      ${panel('Segmentação RFM demonstrativa', 'Classificação baseada nos pedidos locais deste protótipo.', table(['Cliente','Pedidos','Recência','Valor total','Segmento','Alergias'], rows, 'Cadastre clientes e registre pedidos para formar segmentos.'))}
      <p class="inline-hint" style="margin-top:10px">Esta classificação é ilustrativa, não dispara mensagens nem campanhas.</p>`;
  }

  function renderPartnerships() {
    const stages = ['Lead', 'Contato feito', 'Proposta enviada', 'Negociação', 'Fechado'];
    const rows = state.partnerships.map((item) => `<tr><td><strong>${escapeHtml(item.company)}</strong></td><td>${escapeHtml(item.contact)}</td><td>${escapeHtml(item.type)}</td><td><select aria-label="Etapa do funil" data-partnership-stage="${escapeHtml(item.id)}">${selectOptions(stages.map((stage) => [stage, stage]), item.stage)}</select></td><td>${friendlyDate(item.followUp)}</td></tr>`);
    return `${pageHeading('CRM e retenção', 'Parcerias B2B', 'Organize buffets, cerimonialistas e empresas em um funil simples.')}
      <div class="grid section-grid">
        ${panel('Nova oportunidade', 'Use nomes fictícios neste protótipo local.', `<form id="partnership-form"><div class="form-grid">
          ${field('Empresa / parceiro', 'partner-company', '<input name="company" required maxlength="80">')}
          ${field('Contato fictício', 'partner-contact', '<input name="contact" required maxlength="80">')}
          ${field('Tipo de parceria', 'partner-type', `<select name="type">${selectOptions([['Buffet','Buffet'],['Cerimonial','Cerimonialista'],['Empresa','Empresa / RH'],['Outro','Outro']],'Buffet')}</select>`)}
          ${field('Próximo follow-up', 'partner-date', `<input name="followUp" type="date" value="${isoToday()}">`)}
        </div><div class="form-actions"><button class="btn" type="submit">Adicionar oportunidade</button></div></form>`)}
        ${panel('Funil de oportunidades', 'Altere a etapa conforme a conversa avança.', table(['Empresa','Contato','Tipo','Etapa','Follow-up'], rows, 'Nenhuma parceria cadastrada.'))}
      </div>`;
  }

  const renderers = {
    dashboard: renderDashboard,
    users: renderUsers,
    clients: renderClients,
    suppliers: renderSuppliers,
    people: renderClients,
    products: renderProducts,
    settings: renderSettings,
    mrp: renderMrp,
    purchases: renderPurchases,
    labels: renderLabels,
    movements: renderMovements,
    recipes: renderRecipes,
    production: renderProduction,
    losses: renderLosses,
    express: renderExpress,
    pos: renderPos,
    orders: renderOrders,
    quotes: renderQuotes,
    pricing: renderPricing,
    payables: renderPayables,
    reports: renderReports,
    crm: renderCrm,
    partnerships: renderPartnerships
  };
  let state;
  let storageKey;
  let user;
  let cloudInventory = false;
  let inventoryReadOnly = false;
  let localInventorySnapshot = null;
  let activePage = 'dashboard';

  const kitchenRouter = {
    routes: {
      dashboard: { templateId: 'tpl-kitchen-dashboard', title: 'Visão Geral' },
      users: { templateId: 'tpl-kitchen-users', title: 'Usuários da Conta' },
      clients: { templateId: 'tpl-kitchen-clients', title: 'Clientes' },
      people: { templateId: 'tpl-kitchen-clients', title: 'Clientes' },
      suppliers: { templateId: 'tpl-kitchen-suppliers', title: 'Fornecedores' },
      products: { templateId: 'tpl-kitchen-products', title: 'Produtos e Insumos (9 Dígitos)' },
      settings: { templateId: 'tpl-kitchen-settings', title: 'Fiscal e Recebimentos' },
      mrp: { templateId: 'tpl-kitchen-mrp', title: 'Lista de Compras (MRP)' },
      purchases: { templateId: 'tpl-kitchen-purchases', title: 'Compras e Recebimento' },
      labels: { templateId: 'tpl-kitchen-labels', title: 'Etiquetas ANVISA e Fracionamento' },
      movements: { templateId: 'tpl-kitchen-movements', title: 'Movimentações de Estoque (Kardex)' },
      recipes: { templateId: 'tpl-kitchen-recipes', title: 'Fichas Técnicas' },
      production: { templateId: 'tpl-kitchen-production', title: 'Ordem de Produção (OP)' },
      losses: { templateId: 'tpl-kitchen-losses', title: 'Inventário e Controle de Perdas' },
      express: { templateId: 'tpl-kitchen-express', title: 'Kitchen Express (Modo Bancada)' },
      pos: { templateId: 'tpl-kitchen-pos', title: 'PDV, Caixa e Faturamento (PV)' },
      orders: { templateId: 'tpl-kitchen-orders', title: 'Expedição KDS, Encomendas e Comodatos' },
      quotes: { templateId: 'tpl-kitchen-quotes', title: 'Orçamentos para Eventos' },
      pricing: { templateId: 'tpl-kitchen-pricing', title: 'Precificação, Canais e Break-even' },
      payables: { templateId: 'tpl-kitchen-payables', title: 'Contas, DFC Projetado e Conciliação' },
      reports: { templateId: 'tpl-kitchen-reports', title: 'DRE, Capital em Estoque e Impostos' },
      crm: { templateId: 'tpl-kitchen-crm', title: 'Relacionamento e RFM' },
      partnerships: { templateId: 'tpl-kitchen-partnerships', title: 'Parcerias B2B' }
    },
    renderTemplate(pageKey, container) {
      const route = this.routes[pageKey] || this.routes.dashboard;
      const template = document.getElementById(route.templateId);
      const allowed = isPageAllowedForCurrentRole(pageKey);
      const pinBanner = renderPinGuardBannerHtml();
      const pageHtml = pinBanner + (allowed ? renderers[pageKey]() : renderRbacBlockedView(route.title || pageKey));
      container.innerHTML = '';
      if (template && template.content) {
        const clone = template.content.cloneNode(true);
        const slot = clone.querySelector('[data-template-slot]');
        if (slot) {
          slot.innerHTML = pageHtml;
        }
        container.appendChild(clone);
      } else {
        container.innerHTML = pageHtml;
      }
      syncTopbarGovernanceChrome();
      document.dispatchEvent(new CustomEvent('kitchenRouteChanged', { detail: { page: pageKey, route } }));
    },
    resolveHashPage() {
      const hashPage = window.location.hash.replace(/^#\/?/, '').trim();
      return (hashPage && this.routes[hashPage]) ? hashPage : null;
    }
  };

  function render(page = activePage) {
    activePage = renderers[page] ? page : 'dashboard';
    kitchenRouter.renderTemplate(activePage, workspace);
    document.querySelectorAll('[data-page]').forEach((button) => {
      button.setAttribute('aria-current', button.dataset.page === activePage ? 'page' : 'false');
    });
  }

  window.addEventListener('popstate', () => {
    const hashPage = kitchenRouter.resolveHashPage();
    if (hashPage && hashPage !== activePage) {
      render(hashPage);
    }
  });

  function closeMenus(except) {
    document.querySelectorAll('.module-menu').forEach((menu) => {
      if (menu === except) return;
      const toggle = menu.querySelector('.module-toggle');
      const dropdown = menu.querySelector('.dropdown');
      toggle.setAttribute('aria-expanded', 'false');
      dropdown.hidden = true;
    });
  }

  function validateCpf(value) {
    const cpf = String(value).replace(/\D/g, '');
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += Number(cpf[i]) * (10 - i);
    let digit = (sum * 10) % 11;
    if (digit === 10) digit = 0;
    if (digit !== Number(cpf[9])) return false;
    sum = 0;
    for (let i = 0; i < 10; i++) sum += Number(cpf[i]) * (11 - i);
    digit = (sum * 10) % 11;
    if (digit === 10) digit = 0;
    return digit === Number(cpf[10]);
  }

  function validateCnpj(value) {
    const cnpj = /^[a-z0-9./\-\s]+$/i.test(String(value))
      ? String(value).replace(/[^a-z0-9]/gi, '').toUpperCase()
      : '';
    if (!/^[A-Z0-9]{12}\d{2}$/.test(cnpj) || /^([A-Z0-9])\1{13}$/.test(cnpj)) return false;
    const check = (base, weights) => {
      const sum = [...base].reduce((total, character, index) =>
        total + (character.charCodeAt(0) - 48) * weights[index], 0);
      const remainder = sum % 11;
      return remainder < 2 ? 0 : 11 - remainder;
    };
    const first = check(cnpj.slice(0, 12), [5,4,3,2,9,8,7,6,5,4,3,2]);
    const second = check(cnpj.slice(0, 12) + first, [6,5,4,3,2,9,8,7,6,5,4,3,2]);
    return first === Number(cnpj[12]) && second === Number(cnpj[13]);
  }

  async function handleFocusOut(target) {
    const cpfHints = {
      'cpf': 'cpf-hint',
      'rep-cpf': 'rep-cpf-hint',
      'user-cpf': 'user-cpf-hint',
      'supplier-cpf': 'supplier-cpf-hint'
    };
    const cnpjHints = {
      'cnpj': 'cnpj-hint',
      'supplier-cnpj': 'supplier-cnpj-hint'
    };
    if (cpfHints[target.id]) {
      const valid = !target.value || validateCpf(target.value);
      target.setAttribute('aria-invalid', String(!valid));
      const hint = document.getElementById(cpfHints[target.id]);
      if (hint) hint.textContent = valid ? 'CPF válido.' : 'CPF inválido: confira os dígitos.';
    } else if (cnpjHints[target.id]) {
      const valid = !target.value || validateCnpj(target.value);
      target.setAttribute('aria-invalid', String(!valid));
      const hint = document.getElementById(cnpjHints[target.id]);
      if (hint) hint.textContent = valid ? 'CNPJ válido.' : 'CNPJ inválido: confira os dígitos.';
    } else if (target.id === 'cep' || target.id === 'supplier-cep') {
      const postalCode = target.value.replace(/\D/g, '');
      if (postalCode.length !== 8) return;
      const response = await fetch(`https://viacep.com.br/ws/${postalCode}/json/`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Serviço de CEP indisponível.');
      const result = await response.json();
      if (result.erro) throw new Error('CEP não encontrado.');
      const cityId = target.id === 'supplier-cep' ? 'supplier-city' : 'city';
      const addressId = target.id === 'supplier-cep' ? 'supplier-address' : 'address';
      const cityEl = document.getElementById(cityId);
      const addressEl = document.getElementById(addressId);
      if (cityEl) cityEl.value = result.localidade || '';
      if (addressEl) addressEl.value = [result.logradouro, result.bairro].filter(Boolean).join(', ');
      showNotice('Endereço preenchido pelo ViaCEP.', false);
    }
  }

  function collectClientAllergies(form) {
    const checked = [...form.querySelectorAll('input[name="allergyPreset"]:checked')]
      .map((input) => input.value.trim())
      .filter(Boolean);
    const otherRaw = form.querySelector('[name="allergiesOther"]')?.value || '';
    const others = otherRaw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const seen = new Set();
    const combined = [];
    for (const item of [...checked, ...others]) {
      const key = item.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(item);
      }
    }
    return combined.join(', ');
  }

  function recordLocalMovement(product, delta, type, reason, snapshot = null) {
    const isNumberLegacy = typeof snapshot === 'number';
    const snap = isNumberLegacy ? { commercialQty: snapshot } : (snapshot || {});
    const baseUnit = snap.baseUnit || product.unit || 'g';
    const baseQty = Number(delta);
    const baseUnitCost = snap.baseUnitCost !== undefined ? Number(snap.baseUnitCost) : computeBaseUnitCost(product);
    const factorUsed = snap.factorUsed !== undefined ? Number(snap.factorUsed) : 1;
    const commercialUnit = snap.commercialUnit || (snap.commercialQty ? (product.purchaseUnit || baseUnit) : baseUnit);
    const commercialQty = snap.commercialQty !== undefined && snap.commercialQty !== null
      ? Number(snap.commercialQty)
      : (factorUsed > 0 ? Math.abs(baseQty) / factorUsed : Math.abs(baseQty));
    const commercialUnitValue = snap.commercialUnitValue !== undefined
      ? Number(snap.commercialUnitValue)
      : Number((baseUnitCost * factorUsed).toFixed(4));

    state.inventoryMovements.unshift({
      id: makeId(),
      productId: product.id,
      productName: product.name,
      type,
      quantityDelta: baseQty,
      unit: baseUnit,
      purchaseQuantity: snap.commercialQty ?? null,
      commercialUnit,
      commercialQty,
      commercialUnitValue,
      factorUsed,
      baseUnit,
      baseQty,
      baseUnitCost,
      balanceAfter: Number(product.stock),
      reason,
      operator: snap.operator || '',
      createdAt: new Date().toISOString()
    });
  }

  function updateProductStock(productId, delta, type = 'adjustment_in', reason = 'Ajuste local', snapshot = null) {
    const product = currentProduct(productId);
    if (!product) throw new Error('Produto não encontrado.');
    if (product.movesStock === false) {
      recordLocalMovement(product, 0, type, `${reason} (item não movimenta estoque físico)`, snapshot);
      return;
    }
    const next = Number(product.stock) + Number(delta);
    if (next < 0) throw new Error(`Estoque insuficiente de ${product.name}. Disponível: ${formatComfortStock(product.stock, product.unit)}.`);
    product.stock = next;
    recordLocalMovement(product, Number(delta), type, reason, snapshot);
  }

  async function handleCloudInventorySubmit(form, value) {
    const inventoryForms = new Set([
      'product-form', 'movement-form', 'recipe-form', 'production-form',
      'loss-form', 'pos-form'
    ]);
    if (!inventoryForms.has(form.id)) return false;
    if (inventoryReadOnly) throw new Error('A assinatura não está vigente. O estoque na nuvem está disponível somente para consulta.');

    const idempotencyKey = requestIdFor(form);
    if (form.id === 'product-form') {
      const rawKind = value('kind');
      const apiKind = rawKind === 'finished' ? 'finished' : 'ingredient';
      await apiRequest('/api/kitchen/inventory/products', {
        method: 'POST',
        body: JSON.stringify({
          idempotencyKey,
          name: value('name'),
          kind: apiKind,
          unit: value('unit'),
          purchaseUnit: value('purchaseUnit'),
          conversion: Number(value('conversion')),
          stock: Number(value('stock')),
          purchasePrice: Number(value('purchasePrice'))
        })
      });
      activePage = 'products';
    } else if (form.id === 'movement-form') {
      const type = value('type');
      const movement = {
        idempotencyKey,
        productId: value('productId'),
        type,
        direction: type === 'receipt' ? 'in' : value('direction'),
        reason: value('reason')
      };
      if (type === 'receipt') {
        movement.purchaseQuantity = Number(value('purchaseQuantity'));
        if (value('purchasePrice')) movement.purchasePrice = Number(value('purchasePrice'));
      } else {
        movement.qty = Number(value('qty'));
      }
      await apiRequest('/api/kitchen/inventory/movements', {
        method: 'POST',
        body: JSON.stringify(movement)
      });
      activePage = 'movements';
    } else if (form.id === 'recipe-form') {
      const draft = ensureDraftRecipe();
      const metrics = computeDraftLiveMetrics(draft);
      const items = [
        ...draft.massItems.map((m) => ({ productId: m.productId, qty: Number(m.qty) || 1 })),
        ...draft.packagingItems.map((pk) => ({ productId: pk.productId, qty: Number(pk.qty) || 1 }))
      ];
      await apiRequest('/api/kitchen/inventory/recipes', {
        method: 'POST',
        body: JSON.stringify({
          idempotencyKey,
          productId: value('productId') || draft.productId,
          name: value('name') || draft.name,
          yieldQty: Number(value('yieldQty')) || metrics.yieldUnits,
          items
        })
      });
      recipesUiState.editingRecipeId = null;
      recipesUiState.draftRecipe = null;
      recipesUiState.activeTab = 'catalog';
      activePage = 'recipes';
    } else if (form.id === 'equivalence-form') {
      const primaryProductId = value('primaryProductId');
      const equivalentProductId = value('equivalentProductId');
      if (!primaryProductId || !equivalentProductId) throw new Error('Selecione o insumo principal e o equivalente.');
      if (primaryProductId === equivalentProductId) throw new Error('O insumo equivalente deve ser diferente do insumo principal.');
      const factor = Number(value('factor')) || 1;
      if (!Array.isArray(state.equivalences)) state.equivalences = [];
      state.equivalences.push({
        id: makeId(),
        primaryProductId,
        equivalentProductId,
        factor,
        technicalNote: value('technicalNote') || 'Equivalência homologada'
      });
      activePage = 'recipes';
    } else if (form.id === 'mro-bulletin-form') {
      const product = currentProduct(value('productId'));
      if (!product) throw new Error('Selecione um consumível MRO válido.');
      const method = value('method') || 'periodic_inventory';
      const openingStock = Math.max(0, Number(value('openingStock')) || 0);
      const purchasesInPeriod = Math.max(0, Number(value('purchasesInPeriod')) || 0);
      const finalPhysicalCount = Math.max(0, Number(value('finalPhysicalCount')) || 0);
      const periodDays = Math.max(1, Number(value('periodDays')) || 20);
      const totalAvailable = openingStock + purchasesInPeriod;
      const consumedQty = method === 'closed_pack_writeoff'
        ? Math.max(1, totalAvailable - finalPhysicalCount)
        : Math.max(0, totalAvailable - finalPhysicalCount);
      if (consumedQty <= 0) {
        throw new Error('O consumo apurado (Estoque Inicial + Compras − Contagem Final) deve ser maior que zero.');
      }
      const unitCostVal = computeBaseUnitCost(product) || 0.24;
      const totalExpense = Number((consumedQty * unitCostVal).toFixed(2));
      const dailyTurnover = number(consumedQty / periodDays, 2);
      const turnoverNote = `EI (${openingStock}) + Compras (${purchasesInPeriod}) − Contagem (${finalPhysicalCount}) = ${consumedQty} ${product.unit} em ${periodDays} dias (Giro: ${dailyTurnover} ${product.unit}/dia)`;

      product.openingStockMonth = finalPhysicalCount;
      product.purchasedStockMonth = 0;
      product.lastCountedStock = finalPhysicalCount;
      product.lastPeriodicConsumption = consumedQty;
      const prevBalance = Number(product.stock) || 0;
      product.stock = finalPhysicalCount;
      recordLocalMovement(product, finalPhysicalCount - prevBalance, 'mro_count_out', `Boletim MRO: ${turnoverNote}`, {
        commercialUnit: product.purchaseUnit || product.unit,
        commercialQty: consumedQty,
        commercialUnitValue: unitCostVal,
        factorUsed: 1,
        baseUnit: product.unit,
        baseQty: -consumedQty,
        baseUnitCost: unitCostVal,
        operator: user?.name || 'Operador'
      });
      if (!Array.isArray(state.mroBulletins)) state.mroBulletins = [];
      state.mroBulletins.unshift({
        id: makeId(),
        productId: product.id,
        date: isoToday(),
        method,
        openingStock,
        purchasesInPeriod,
        finalPhysicalCount,
        consumedQty,
        unitCost: unitCostVal,
        totalExpense,
        turnoverNote,
        operator: user?.name || 'Operador'
      });
      state.ledger.push({
        id: makeId(),
        kind: 'expense',
        description: `Boletim de Consumo MRO (CIF) · ${product.name} (${consumedQty} ${product.unit} consumidos no período)`,
        amount: totalExpense || 1,
        dueDate: isoToday(),
        paid: true,
        source: 'Boletim Consumo MRO'
      });
      activePage = 'movements';
    } else if (form.id === 'pcp-new-op-form') {
      const recipe = (state.recipes || []).find((r) => r.id === value('recipeId')) || state.recipes[0];
      const prod = currentProduct(recipe?.productId);
      const demandUnits = Math.max(1, Number(value('demandUnits')) || 10);
      if (!Array.isArray(state.pcpQueue)) state.pcpQueue = [];
      const nextNum = 128 + state.pcpQueue.length + 1;
      const newOp = {
        id: makeId(),
        code: `OP-${String(nextNum).padStart(5, '0')}`,
        recipeId: recipe?.id || '',
        productId: prod?.id || recipe?.productId || '',
        productName: prod?.name || recipe?.name || 'Item de Produção',
        demandUnits,
        originLabel: value('originLabel') || 'Pedido Manual Bancada',
        deliveryLabel: value('deliveryLabel') || 'Hoje às 18:00',
        responsible: value('responsible') || 'Equipe Confeitaria',
        lotCode: `L-${isoToday().slice(0, 7).replace('-', '')}-0${state.pcpQueue.length + 1}`,
        status: 'open'
      };
      state.pcpQueue.unshift(newOp);
      pcpUiState.showNewOpModal = false;
      pcpUiState.activeTab = 'queue';
      showNotice(`Ordem de Produção ${newOp.code} (${demandUnits} un - ${newOp.productName}) inserida na Fila do PCP!`);
      activePage = 'production';
    } else if (form.id === 'pcp-cooking-form') {
      const opId = value('pcpOpId') || pcpUiState.selectedCookingOpId;
      const queue = Array.isArray(state.pcpQueue) ? state.pcpQueue : [];
      const activeOp = queue.find((o) => o.id === opId) || queue[0];
      const recipe = (state.recipes || []).find((r) => r.id === (value('recipeId') || activeOp?.recipeId)) || state.recipes[0];
      const targetProduct = currentProduct(activeOp?.productId || recipe?.productId);

      const rawMassG = Math.max(1, Number(value('theoreticalInputWeight')) || 5150);
      const realCookedWeightG = Math.max(1, Number(value('realCookedWeightG')) || 4210);
      const realPortionsQty = Math.max(1, Number(value('realPortionsQty')) || 29);
      const discardWeightG = Math.max(0, Number(value('discardWeightG')) || 0);
      const deviationReason = value('deviationReason') || '';
      const storageLocation = value('storageLocation') || 'Câmara de Resfriamento A';
      const generatedLotCode = value('generatedLotCode') || `L-040000015-${isoToday().replace(/-/g, '').slice(2)}`;
      const expiryDate = value('expiryDate') || addDays(isoToday(), Number(targetProduct?.shelfLifeDays) || 5);

      const histStats = computeHistoricalCookingStats(recipe?.id);
      const cookingFactor = Number((realCookedWeightG / rawMassG).toFixed(4));
      const lossPercent = Number(((1 - cookingFactor) * 100).toFixed(2));
      const deviationPct = Number(((cookingFactor - histStats.avgFactor) * 100).toFixed(2));

      if (Math.abs(deviationPct) > 3 && !deviationReason) {
        throw new Error('O desvio de desempenho superou 3%. Selecione obrigatoriamente o Motivo do Desvio.');
      }

      const efficiencyStatus = deviationPct < -3
        ? `Desvio ${deviationPct.toLocaleString('pt-BR')}% (Abaixo da média · ${deviationReason})`
        : deviationPct > 3
          ? `Desvio +${deviationPct.toLocaleString('pt-BR')}% (Acima da média · ${deviationReason})`
          : `Normal: Fator ${cookingFactor.toLocaleString('pt-BR')} alinhado ao histórico`;

      if (targetProduct) {
        updateProductStock(targetProduct.id, realPortionsQty, 'production_in', `Conclusão ${activeOp?.code || 'OP'} · Lote ${generatedLotCode} · FC: ${cookingFactor.toLocaleString('pt-BR')} (${efficiencyStatus})`, {
          commercialUnit: 'Batelada Cozida',
          commercialQty: 1,
          commercialUnitValue: recipeCost(recipe),
          factorUsed: realPortionsQty,
          baseUnit: targetProduct.unit || 'un',
          baseQty: realPortionsQty,
          baseUnitCost: computeBaseUnitCost(targetProduct)
        });
      }

      if (!Array.isArray(state.stockLots)) state.stockLots = [];
      state.stockLots.unshift({
        id: makeId(),
        productId: targetProduct?.id || 'finished-brigadeiro-pote-3un',
        lotCode: generatedLotCode,
        sourceType: 'production',
        entryDate: isoToday(),
        expiryDate,
        qtyBase: realPortionsQty,
        baseUnit: targetProduct?.unit || 'un',
        note: `Apontamento PCP (${activeOp?.code || 'OP-00129'}) · Massa cozida: ${realCookedWeightG}g · Local: ${storageLocation}`
      });

      if (!Array.isArray(state.productionOrders) || !state.productionOrders.length) state.productionOrders = initialData(true).productionOrders;
      if (!Array.isArray(state.pcpQueue) || !state.pcpQueue.length) state.pcpQueue = initialData(true).pcpQueue;
      state.productionOrders.unshift({
        id: makeId(),
        opCode: activeOp?.code || 'OP-00129',
        lotCode: generatedLotCode,
        recipeId: recipe?.id || '',
        recipeName: recipe?.name || activeOp?.productName || 'Ficha Técnica',
        batches: 10,
        theoreticalInputWeight: rawMassG,
        realCookedWeightG,
        outputQty: realPortionsQty,
        discardWeightG,
        cookingFactor,
        lossPercent,
        efficiencyStatus,
        deviationReason,
        storageLocation,
        productionDate: isoToday(),
        expiryDate,
        totalCost: recipeCost(recipe) * 10,
        unitCostAfterYield: Number(((recipeCost(recipe) * 10) / realPortionsQty).toFixed(6)),
        createdAt: new Date().toISOString()
      });

      if (activeOp) {
        activeOp.status = 'completed';
        state.pcpQueue = queue.filter((o) => o.id !== activeOp.id);
      }
      if (!Array.isArray(state.printedLabels)) state.printedLabels = [];
      const autoProdLabel = {
        id: makeId(),
        layoutId: 'layout-anvisa-60x40',
        sourceType: 'production',
        productId: targetProduct?.id || 'finished-brigadeiro-pote-3un',
        productCode9: targetProduct ? formatProductCode9(ensureProductCode(targetProduct)) : '04.00.00015',
        productName: targetProduct?.name || activeOp?.productName || 'Produto Produzido',
        supplierLot: generatedLotCode,
        subLotCode: generatedLotCode,
        qtyFormatted: `${realPortionsQty} ${targetProduct?.unit || 'un'} (${realCookedWeightG} g massa)`,
        receivedDate: isoToday(),
        openedDate: isoToday(),
        originalExpiryDate: expiryDate,
        secondaryExpiryDate: expiryDate,
        temperatureBand: deriveTemperatureBand(storageLocation, targetProduct),
        allergensText: deriveProductAllergenBanner(targetProduct),
        storageLocation,
        operator: activeOp?.responsible || user?.name || 'Maria Confeiteira',
        copies: Math.min(30, Math.max(1, realPortionsQty))
      };
      state.printedLabels.unshift(autoProdLabel);
      showNotice(`Apontamento concluído! Lote ${generatedLotCode} (+${realPortionsQty} un · FC ${cookingFactor.toLocaleString('pt-BR')}) entrou no estoque e Etiqueta Térmica RDC 216 foi gerada automaticamente!`);
      pcpUiState.activeTab = 'cooking';
      activePage = 'production';
    } else if (form.id === 'production-form') {
      const recipe = state.recipes.find((item) => item.id === value('recipeId'));
      const batches = Number(value('batches'));
      if (!recipe || !Number.isInteger(batches) || batches < 1) throw new Error('Selecione uma ficha e uma quantidade de lotes válida.');
      const realOutputQty = Number(value('realOutputQty')) || (Number(recipe.yieldQty) * batches);
      if (!Number.isFinite(realOutputQty) || realOutputQty <= 0) throw new Error('Informe o rendimento real obtido na produção.');
      const theoreticalInputWeight = Number(value('theoreticalInputWeight')) || computeRecipeTheoreticalMass(recipe, batches);
      const productionDate = value('productionDate') || isoToday();

      const histStats = computeHistoricalCookingStats(recipe.id);
      const cookingFactor = theoreticalInputWeight > 0 ? Number((realOutputQty / theoreticalInputWeight).toFixed(4)) : 0.88;
      const lossPercent = Math.max(0, Number(((1 - cookingFactor) * 100).toFixed(2)));
      const lossDeviation = lossPercent - histStats.avgLossPct;
      const efficiencyStatus = lossDeviation > 5
        ? `Alerta de Eficiência: Perda saltou p/ ${number(lossPercent, 1)}% (média histórica ${number(histStats.avgLossPct, 1)}%) — verificar evaporação excessiva / fogo ou raspagem`
        : lossDeviation < -5
          ? `Acima do esperado: Perda de apenas ${number(lossPercent, 1)}% (verificar ponto de cocção / umidade)`
          : `Normal: Perda de ${number(lossPercent, 1)}% alinhada à média histórica (${number(histStats.avgLossPct, 1)}%)`;

      const requirements = new Map();
      const substitutionsUsed = [];
      recipe.items.forEach((item, idx) => {
        const preferred = currentProduct(item.productId);
        const chosenId = value(`actualIngredient_${idx}`) || item.productId;
        const chosen = currentProduct(chosenId) || preferred;
        if (!chosen) throw new Error('Insumo da ficha técnica não encontrado.');
        const eqPair = (state.equivalences || []).find((eq) => eq.primaryProductId === item.productId && eq.equivalentProductId === chosen.id);
        const eqFactor = eqPair ? (Number(eqPair.factor) || 1) : 1;
        const requiredQty = Math.round(Number(item.qty) * batches * eqFactor);
        if (chosen.movesStock !== false && Number(chosen.stock) < requiredQty) {
          throw new Error(`Estoque insuficiente de "${chosen.name}". Necessário: ${formatComfortStock(requiredQty, chosen.unit)}; disponível: ${formatComfortStock(chosen.stock, chosen.unit)}. Verifique a Matriz de Equivalências.`);
        }
        if (preferred && chosen.id !== preferred.id) {
          substitutionsUsed.push(`${preferred.name} → ${chosen.name} (fator 1:${number(eqFactor, 2)} · ${formatComfortStock(requiredQty, chosen.unit)})`);
        }
        requirements.set(chosen.id, (requirements.get(chosen.id) || 0) + requiredQty);
      });
      let totalBatchConsumedCost = 0;
      requirements.forEach((requiredQty, productId) => {
        const ing = currentProduct(productId);
        const ingBaseCost = computeBaseUnitCost(ing);
        totalBatchConsumedCost += requiredQty * ingBaseCost;
        updateProductStock(productId, -requiredQty, 'production_out', `Consumo da OP ${recipe.name} (${batches} lote[s])${substitutionsUsed.length ? ' [c/ Matriz de Equivalência]' : ''}`, {
          commercialUnit: ing?.unit || 'g',
          commercialQty: requiredQty,
          commercialUnitValue: ingBaseCost,
          factorUsed: 1,
          baseUnit: ing?.unit || 'g',
          baseQty: -requiredQty,
          baseUnitCost: ingBaseCost
        });
      });
      const targetProduct = currentProduct(recipe.productId);
      const shelfLifeDays = Number(targetProduct?.shelfLifeDays) || 5;
      const expiryDate = addDays(productionDate, shelfLifeDays);
      const unitCostAfterYield = Number((totalBatchConsumedCost / realOutputQty).toFixed(6));
      if (targetProduct) {
        const prevStock = Math.max(0, Number(targetProduct.stock) || 0);
        const prevCost = computeBaseUnitCost(targetProduct);
        const nextStock = prevStock + realOutputQty;
        targetProduct.baseUnitCost = nextStock > 0 && prevStock > 0 && prevCost > 0
          ? Number((((prevStock * prevCost) + totalBatchConsumedCost) / nextStock).toFixed(6))
          : unitCostAfterYield;
        const prevFactor = Number(targetProduct.historicalCookingFactor) || histStats.avgFactor || 0.88;
        targetProduct.historicalCookingFactor = Number(((prevFactor + cookingFactor) / 2).toFixed(4));
      }
      const subSummary = substitutionsUsed.join(' · ');
      updateProductStock(recipe.productId, realOutputQty, 'production_in', `OP ${recipe.name} · Fator Cocção: ${number(cookingFactor * 100, 1)}% (${efficiencyStatus}) · Validade Lote: ${friendlyDate(expiryDate)}`, {
        commercialUnit: `Lote (${batches}x)`,
        commercialQty: batches,
        commercialUnitValue: Number((totalBatchConsumedCost / batches).toFixed(4)),
        factorUsed: Number((realOutputQty / batches).toFixed(3)),
        baseUnit: targetProduct?.unit || 'un',
        baseQty: realOutputQty,
        baseUnitCost: unitCostAfterYield
      });
      if (!Array.isArray(state.stockLots)) state.stockLots = [];
      state.stockLots.push({
        id: makeId(),
        productId: recipe.productId,
        lotCode: `OP-${String((state.productionOrders?.length || 0) + 102)}`,
        sourceType: 'production',
        entryDate: productionDate,
        expiryDate,
        qtyBase: realOutputQty,
        baseUnit: targetProduct?.unit || 'un',
        note: `Calculada automaticamente: Data Produção (${friendlyDate(productionDate)}) + ${shelfLifeDays} dias de validade`
      });
      state.productionOrders.unshift({
        id: makeId(),
        recipeId: recipe.id,
        recipeName: recipe.name,
        batches,
        theoreticalInputWeight,
        outputQty: realOutputQty,
        cookingFactor,
        lossPercent,
        efficiencyStatus,
        productionDate,
        expiryDate,
        totalCost: totalBatchConsumedCost,
        unitCostAfterYield,
        substitutionsSummary: subSummary,
        createdAt: new Date().toISOString()
      });
      state.ledger.push({ id: makeId(), kind: 'expense', description: `Custo real da OP: ${recipe.name} (${formatComfortStock(realOutputQty, targetProduct?.unit)} · Fator Cocção ${number(cookingFactor * 100, 1)}%)`, amount: totalBatchConsumedCost, dueDate: isoToday(), paid: true, source: 'Produção' });
      activePage = 'production';
    } else if (form.id === 'loss-form') {
      const mKey = value('measureKey') || 'uep';
      const factor = mKey.startsWith('pkg:') ? Math.max(1, Number(mKey.split(':')[1]) || 1) : 1;
      const baseQty = (Number(value('inputQty')) || Number(value('qty')) || 0) * factor;
      const rMeta = getLossReasonMeta(value('reasonCode') || value('reason'));
      const response = await apiRequest('/api/kitchen/inventory/losses', {
        method: 'POST',
        body: JSON.stringify({
          idempotencyKey,
          productId: value('productId'),
          qty: baseQty,
          reason: rMeta.label
        })
      });
      if (response.loss) {
        state.ledger.push({
          id: makeId(), kind: 'expense', description: `Perda: ${productName(response.loss.productId)}`,
          amount: Number(response.loss.cost) || 0, dueDate: isoToday(), paid: true, source: 'Perda local'
        });
      }
      activePage = 'losses';
    } else if (form.id === 'pos-form') {
      const product = currentProduct(value('productId'));
      const qty = Number(value('qty'));
      const price = Number(value('price'));
      if (!product || qty < 1 || !Number.isInteger(qty) || price < 0) throw new Error('Confira o produto, a quantidade e o preço.');
      const customer = value('customer') || 'Venda balcão';
      const person = state.people.find((item) => item.name === customer);
      const total = qty * price;
      await apiRequest('/api/kitchen/inventory/sales', {
        method: 'POST',
        body: JSON.stringify({
          idempotencyKey,
          productId: product.id,
          qty
        })
      });
      state.orders.push({
        id: makeId(), customer, productId: product.id, qty, total,
        date: isoToday(), deliveryDate: isoToday(), status: 'delivered',
        channel: 'Balcão', allergy: person?.allergies || ''
      });
      state.ledger.push({
        id: makeId(), kind: 'income', description: `Venda balcão · ${product.name}`, amount: total,
        dueDate: value('payment') === 'credit' ? addDays(isoToday(), state.settings.cardSettlementDays) : isoToday(),
        paid: value('payment') !== 'credit', source: 'Venda local'
      });
      activePage = 'pos';
    }
    await refreshCloudInventory();
    return true;
  }

  async function handleSubmit(form) {
    if (notice?.dataset) notice.dataset.customSet = '';
    const formData = new FormData(form);
    const value = (key) => formData.get(key)?.toString().trim() || '';
    if (cloudInventory && await handleCloudInventorySubmit(form, value)) {
      if (saveData()) {
        showNotice('Estoque salvo no servidor. As demais telas do Kitchen continuam locais neste protótipo.');
        render(activePage);
      }
      return;
    }
    if (form.id === 'manager-pin-authorize-form') {
      const pin = value('managerPin');
      const reason = value('auditReason') || 'Autorizado com PIN do Gestor';
      if (!verifyManagerPinCode(pin)) {
        pinGuardUiState.errorMsg = '❌ PIN do Gestor incorreto! Confira a senha numérica (padrão demo: 1234).';
        render(activePage);
        throw new Error('PIN do Gestor inválido.');
      }
      const pending = pinGuardUiState.pendingOp;
      pinGuardUiState.pendingOp = null;
      pinGuardUiState.errorMsg = '';
      if (state.rbac) state.rbac.lastPinVerifiedAt = new Date().toISOString();

      if (pending?.type === 'pv_cancel_reverse') {
        const pv = (state.salesOrders || []).find((p) => p.id === pending.payload.pvId);
        if (pv && !pv.canceled) {
          assertPeriodOpenForDate(pv.dateIso || isoToday(), `Estorno do pedido ${pv.code}`);
          if (pv.linkedOpCode) {
            state.pcpQueue = (state.pcpQueue || []).filter((o) => o.code !== pv.linkedOpCode);
          } else {
            (pv.items || []).forEach((it) => {
              const prod = currentProduct(it.productId);
              if (!prod || it.typeCode === '10') return;
              if (it.typeCode === '06' && Array.isArray(prod.kitComponents)) {
                prod.kitComponents.forEach((comp) => {
                  const child = currentProduct(comp.productId);
                  if (child && child.movesStock !== false) {
                    updateProductStock(child.id, Number(comp.qty) * Number(it.qty), 'reversal_in', `Estorno ${pv.code}`);
                  }
                });
              } else if (prod.movesStock !== false) {
                updateProductStock(prod.id, Number(it.qty), 'reversal_in', `Estorno ${pv.code}`);
              }
            });
          }
          if (pv.comodato && !pv.comodato.returned) {
            const cp = currentProduct(pv.comodato.productId);
            if (cp) {
              updateProductStock(cp.id, Number(pv.comodato.qty || 1), 'loan_return', `Estorno Comodato ${pv.code}`);
              cp.loanedOutQty = Math.max(0, (Number(cp.loanedOutQty) || 0) - Number(pv.comodato.qty || 1));
            }
            pv.comodato.returned = true;
          }
          if (Number(pv.paidAmount) > 0) {
            state.ledger.push({
              id: makeId(),
              kind: 'expense',
              pvCode: pv.code,
              description: `Estorno / Devolução ao Cliente ref. ${pv.code} (${pv.customerName})`,
              amount: Number(pv.paidAmount),
              dueDate: isoToday(),
              paid: true,
              source: 'Estorno PV'
            });
          }
          pv.canceled = true;
          pv.dispatchStatus = 'canceled';
          pv.fiscalDocLabel = `Cancelado / Estornado (${pv.fiscalDocLabel})`;
          recordAuditLog('PDV / Faturamento', 'Estorno de Pedido de Venda (PV)', `${pv.code} (${pv.customerName} · ${money(pv.total)}) estornado. Motivo: ${reason}`, true);
          showNotice(`❌ Pedido ${pv.code} estornado com PIN do Gestor e registrado na Trilha Imutável de Auditoria!`);
        }
      } else if (pending?.type === 'recipe_delete') {
        const rec = (state.recipes || []).find((r) => r.id === pending.payload.recipeId);
        if (rec) {
          state.recipes = (state.recipes || []).filter((r) => r.id !== rec.id);
          recordAuditLog('Fichas Técnicas', 'Exclusão de Ficha Técnica', `Ficha ${rec.code || rec.id} ("${rec.name}") excluída. Motivo: ${reason}`, true);
          showNotice(`🗑️ Ficha Técnica "${rec.name}" excluída mediante PIN do Gestor e registrada na Auditoria!`);
        }
      } else if (pending?.type === 'period_unlock') {
        const ym = pending.payload.period;
        const cp = (state.closedPeriods || []).find((c) => c.period === ym);
        if (cp) {
          cp.locked = false;
          recordAuditLog('Fechamento Contábil', 'Reabertura Excepcional de Competência', `Competência ${ym} reaberta p/ ajuste contábil. Justificativa: ${reason}`, true);
          showNotice(`🔓 Competência ${ym} reaberta com PIN do Gestor! Lembre-se de fechar novamente após o ajuste.`);
        }
      }
      if (saveData()) render(activePage);
      return;
    } else if (form.id === 'rbac-pin-config-form') {
      const nextRole = value('activeRole') || 'manager';
      const nextPin = value('managerPin') || '1234';
      if (nextPin.length < 4) throw new Error('O PIN do Gestor deve ter no mínimo 4 dígitos.');
      if (!state.rbac) state.rbac = { activeRole: 'manager', managerPin: '1234' };
      const pinChanged = state.rbac.managerPin !== nextPin;
      state.rbac.activeRole = RBAC_ROLES_META[nextRole] ? nextRole : 'manager';
      state.rbac.managerPin = nextPin;
      if (pinChanged) {
        recordAuditLog('Governança RBAC', 'Atualização de PIN do Gestor', 'PIN numérico de alçada gerencial atualizado pelo titular.', true);
      }
      syncTopbarGovernanceChrome();
      showNotice(`Governança atualizada! Perfil ativo: ${RBAC_ROLES_META[state.rbac.activeRole].label}.`);
      activePage = isPageAllowedForCurrentRole('users') ? 'users' : 'dashboard';
    } else if (form.id === 'supplier-depara-form') {
      const supplierName = value('supplierName');
      const supplierCode = value('supplierCode');
      const productId = value('productId');
      const conversionFactor = Math.max(0.001, Number(value('conversionFactor')) || 1);
      if (!supplierName || !supplierCode || !productId) throw new Error('Preencha fornecedor, código XML (<cProd>) e SKU de 9 dígitos.');
      const supObj = (state.people || []).find((p) => p.role === 'Fornecedor' && p.name === supplierName);
      if (!Array.isArray(state.supplierSkuMappings)) state.supplierSkuMappings = [];
      const existingIdx = state.supplierSkuMappings.findIndex((m) => m.supplierName === supplierName && m.supplierCode.toUpperCase() === supplierCode.toUpperCase());
      const payload = {
        id: existingIdx >= 0 ? state.supplierSkuMappings[existingIdx].id : makeId(),
        supplierName,
        supplierCnpj: supObj?.cnpj || supObj?.cpf || '',
        supplierCode,
        supplierEan: value('supplierEan'),
        xmlUnit: (value('xmlUnit') || 'UN').toUpperCase(),
        productId,
        conversionFactor,
        note: value('note') || `Vínculo De-Para automático (${conversionFactor} UEP)`
      };
      if (existingIdx >= 0) state.supplierSkuMappings[existingIdx] = payload;
      else state.supplierSkuMappings.unshift(payload);
      const prod = currentProduct(productId);
      recordAuditLog('Suprimentos / De-Para', 'Homologação De-Para XML', `${supplierName}: cProd "${supplierCode}" -> ${prod ? formatProductCode9(ensureProductCode(prod)) : productId} (fator ${conversionFactor}).`, false);
      suppliersUiState.activeTab = 'de_para';
      showNotice(`Vínculo De-Para salvo! Código XML "${supplierCode}" agora converte automaticamente para "${prod?.name || 'SKU'}" (${conversionFactor} ${prod?.unit || 'UEP'}).`);
      activePage = 'suppliers';
    } else if (form.id === 'hardware-bridge-form') {
      state.hardwareIntegrations = {
        ...(state.hardwareIntegrations || {}),
        sefazProvider: value('sefazProvider'),
        certificateStatus: value('certificateStatus'),
        scaleModel: value('scaleModel'),
        barcodeScannerMode: value('barcodeScannerMode'),
        printer80mm: value('printer80mm'),
        printerLabels: value('printerLabels')
      };
      recordAuditLog('Infraestrutura & Hardware', 'Configuração de Periféricos / SEFAZ', `Ponte atualizada (${value('sefazProvider')} · ${value('printer80mm')}).`, false);
      settingsUiState.activeTab = 'hardware_offline';
      showNotice('Configurações de SEFAZ, balança serial, scanner e impressoras térmicas salvas!');
      activePage = 'settings';
    } else if (form.id === 'user-form') {
      if (!validateCpf(value('cpf'))) throw new Error('Informe um CPF válido para o usuário.');
      if (!value('name') || !value('email')) throw new Error('Informe o nome completo e o e-mail de acesso do usuário.');
      const titularName = user?.name || user?.email || 'Titular da conta';
      const newUser = {
        id: makeId(),
        name: value('name'),
        cpf: value('cpf'),
        email: value('email').toLowerCase(),
        phone: value('phone'),
        jobTitle: value('jobTitle') || 'Confeitaria / Produção',
        accessLevel: value('accessLevel') || 'user',
        status: 'Ativo',
        linkedOwner: titularName,
        organizationId: user?.organizationId || user?.id || 'local'
      };
      if (!demoMode && (user?.accessRole === 'master' || user?.organizationRole === 'owner' ||
          (user?.accessLevel === 'manager' && user?.subscription?.active === true))) {
        try {
          const inviteResponse = await apiRequest('/api/organization/invitations', {
            method: 'POST',
            body: JSON.stringify({
              nome: newUser.name,
              email: newUser.email,
              accessLevel: newUser.accessLevel
            })
          });
          if (inviteResponse?.invitationUrl) {
            newUser.invitationUrl = inviteResponse.invitationUrl;
            newUser.status = 'Convite ativo';
          }
        } catch (inviteError) {
          console.warn('Convite na nuvem não gerado, mantendo vínculo local:', inviteError.message);
        }
      }
      if (!Array.isArray(state.users)) state.users = [];
      state.users.push(newUser);
      activePage = 'users';
    } else if (form.id === 'client-form' || form.id === 'person-form') {
      const type = value('type');
      if (type === 'pf' && !validateCpf(value('cpf'))) throw new Error('Informe um CPF válido para o cliente.');
      if (type === 'pj') {
        if (!value('cnpj') || !validateCnpj(value('cnpj'))) throw new Error('Informe um CNPJ válido para a empresa.');
        if (!value('company')) throw new Error('Informe a razão social da empresa.');
        if (!value('repName')) throw new Error('Informe o nome completo do representante da empresa.');
        if (!value('repCpf') || !validateCpf(value('repCpf'))) throw new Error('Informe um CPF válido para o representante da empresa.');
        if (!value('repPhone')) throw new Error('Informe o telefone ou WhatsApp do representante da empresa.');
      }
      const defaultCreditLimit = type === 'pj' ? 2500 : 1000;
      const allergies = form.id === 'client-form' ? collectClientAllergies(form) : value('allergies');
      state.people.push({
        id: makeId(),
        name: value('name'),
        role: 'Cliente',
        type,
        cpf: type === 'pf' ? value('cpf') : '',
        cnpj: type === 'pj' ? value('cnpj') : '',
        company: type === 'pj' ? value('company') : '',
        email: value('email'),
        phone: value('phone'),
        birthday: type === 'pf' ? value('birthday') : value('repBirthday'),
        allergies,
        creditLimit: defaultCreditLimit,
        invoiceDays: 0,
        cep: value('cep'),
        city: value('city'),
        address: value('address'),
        representative: type === 'pj' ? {
          name: value('repName'),
          cpf: value('repCpf'),
          role: value('repRole'),
          phone: value('repPhone'),
          email: value('repEmail'),
          birthday: value('repBirthday')
        } : null
      });
      clientsUiState.activeTab = 'portfolio';
      showNotice('Cliente salvo na carteira com endereço padrão e alertas sanitários!');
      activePage = 'clients';
    } else if (form.id === 'supplier-form') {
      const type = value('type');
      if (type === 'pj' && (!value('cnpj') || !validateCnpj(value('cnpj')))) {
        throw new Error('Informe um CNPJ válido para o fornecedor.');
      }
      if (type === 'pf' && (!value('cpf') || !validateCpf(value('cpf')))) {
        throw new Error('Informe um CPF válido para o fornecedor.');
      }
      state.people.push({
        id: makeId(),
        name: value('name'),
        role: 'Fornecedor',
        type,
        cnpj: type === 'pj' ? value('cnpj') : '',
        cpf: type === 'pf' ? value('cpf') : '',
        company: value('company'),
        category: value('category'),
        repName: value('repName'),
        phone: value('phone'),
        email: value('email'),
        leadTimeDays: Number(value('leadTimeDays')) || 0,
        paymentTerms: value('paymentTerms') || 'À vista / PIX',
        cep: value('cep'),
        city: value('city'),
        address: value('address')
      });
      activePage = 'suppliers';
    } else if (form.id === 'product-form') {
      const editingId = value('editingProductId');
      const kind = value('kind') || 'raw_material';
      const genericWarning = checkGenericIngredientName(value('name'), kind);
      if (genericWarning) {
        throw new Error(genericWarning);
      }
      const meta = productKindMeta(kind);
      const typeCode = meta.code;
      const hasRestriction = Boolean(form.querySelector('#has-dietary-restriction')?.checked);
      const checkedDietary = form.querySelector('input[name="dietaryRestrictionRadio"]:checked')?.value;
      const rawFlow = hasRestriction
        ? (checkedDietary || value('flowCode') || '99')
        : '00';
      const flowCode = String(rawFlow).replace(/\D/g, '').padStart(2, '0').slice(0, 2);
      const computedSeq = nextProductSequence9(typeCode, flowCode);
      const seqDigits = String(value('seqCode') || computedSeq).replace(/\D/g, '');
      const seqCode = (seqDigits && Number(seqDigits) >= 1 && Number(seqDigits) <= 99999)
        ? seqDigits.padStart(5, '0').slice(-5)
        : computedSeq;
      const code9 = buildProductCode9(typeCode, flowCode, seqCode);
      if (state.products.some((p) => p.id !== editingId && ensureProductCode(p) === code9)) {
        throw new Error(`Já existe um produto cadastrado com o código ${formatProductCode9(code9)} (Gravação interna: ${code9}).`);
      }

      const baseUnit = (value('unit') || 'g').toLowerCase();
      const movesStock = Boolean(meta.movesStock);
      const showInMenu = Boolean(meta.showInMenu);
      const allowInRecipe = Boolean(meta.allowInRecipe);
      const controlsFefo = Boolean(meta.controlsFefo);
      const isInternalMro = kind === 'mro_consumable';
      const isVirtualKit = kind === 'virtual_kit';
      const isReturnableLoan = kind === 'comodato';
      const isByProduct = kind === 'by_product';
      const shelfLifeDays = ['semi_finished', 'by_product', 'finished_product'].includes(kind) ? 5 : 0;
      const flowMeta = productFlowMeta(flowCode);
      const autoSpec = hasRestriction
        ? `Restrição ${flowCode} (${flowMeta.label}) · ${flowMeta.impact || ''}`.trim()
        : '';

      if (editingId) {
        const existing = currentProduct(editingId);
        if (existing) {
          existing.code = code9;
          existing.typeCode = typeCode;
          existing.flowCode = flowCode;
          existing.seqCode = seqCode;
          existing.name = value('name');
          existing.shortAlias = value('shortAlias');
          existing.kind = kind;
          existing.unit = baseUnit;
          existing.showInMenu = showInMenu;
          existing.movesStock = movesStock;
          existing.allowInRecipe = allowInRecipe;
          existing.controlsFefo = controlsFefo;
          if (autoSpec) existing.technicalSpec = autoSpec;
          ensureAutoGeneratedJokerRecipe(existing);
          productsUiState.editingProductId = null;
          productsUiState.activeTab = 'catalog';
          showNotice(`Produto "${existing.name}" atualizado! Visualização: ${formatProductCode9(code9)} · BD: ${code9}.`);
        }
      } else {
        const product = {
          id: makeId(),
          code: code9,
          typeCode,
          flowCode,
          seqCode,
          name: value('name'),
          shortAlias: value('shortAlias'),
          technicalSpec: value('technicalSpec') || autoSpec,
          kind,
          unit: baseUnit,
          purchaseUnit: baseUnit.toUpperCase(),
          conversion: 1,
          stock: 0,
          baseUnitCost: 0,
          purchasePrice: 0,
          shelfLifeDays,
          showInMenu,
          movesStock,
          allowInRecipe,
          controlsFefo,
          isInternalMro,
          isVirtualKit,
          isReturnableLoan,
          isByProduct,
          custodyStatus: isReturnableLoan ? '0 Disponíveis no Acervo' : '',
          purchasePackagings: [
            {
              id: makeId(),
              unitId: '',
              label: `${baseUnit.toUpperCase()} (1:1 UEP)`,
              factor: 1,
              supplierEan: '',
              lastTotalValue: 0
            }
          ],
          salePresentations: showInMenu ? [
            {
              id: makeId(),
              label: isVirtualKit
                ? 'Kit / Combo Fechado (Baixa componentes filhos)'
                : `Unidade padrão (1 ${baseUnit.toUpperCase()})`,
              factor: 1,
              suggestedPrice: 4.5,
              mode: isVirtualKit ? 'virtual_kit' : (movesStock ? 'recipe_or_direct' : 'service')
            }
          ] : [],
          taxProfileId: ['finished_product', 'resale_finished', 'semi_finished', 'by_product', 'virtual_kit'].includes(kind)
            ? 'tax-produto-acabado'
            : (kind === 'asset' || kind === 'comodato')
              ? 'tax-ativos'
              : kind === 'service'
                ? 'tax-servicos'
                : 'tax-mp-insumo'
        };
        state.products.unshift(product);
        const autoRec = ensureAutoGeneratedJokerRecipe(product);
        productsUiState.editingProductId = null;
        const jokerMsg = autoRec ? ` + Ficha Provisória Auto-Gerada (${autoRec.code} · 1:1)` : '';
        showNotice(`Produto "${product.name}" salvo! Visualização: ${formatProductCode9(code9)} · BD: ${code9} (UEP: ${baseUnit})${jokerMsg}.`);
      }
      activePage = 'products';
    } else if (form.id === 'catalog-upsert-form') {
      const rawText = value('upsertCsvRows');
      const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) throw new Error('Informe ao menos uma linha para o Upsert.');
      let updatedCount = 0;
      let insertedCount = 0;
      lines.forEach((line) => {
        const parts = line.split(/[;,\t]/).map((p) => p.trim());
        const rawCode = String(parts[0] || '').replace(/\D/g, '');
        const itemName = parts[1];
        if (rawCode.length !== 9 || !itemName) {
          throw new Error(`Linha inválida no Upsert: "${line}". Use CODIGO_9_DIGITOS;DESCRICAO;UEP;CUSTO;SALDO.`);
        }
        const uep = ['g', 'ml', 'un'].includes((parts[2] || '').toLowerCase()) ? parts[2].toLowerCase() : 'g';
        const costVal = Number(parts[3]) || 0;
        const stockVal = Number(parts[4]) || 0;
        const tCode = rawCode.slice(0, 2);
        const fCode = rawCode.slice(2, 4);
        const sCode = rawCode.slice(4, 9);
        const kind = productKindByCode(tCode);
        const meta = productKindMeta(kind);

        const existing = state.products.find((p) => ensureProductCode(p) === rawCode);
        if (existing) {
          existing.name = itemName;
          existing.unit = uep;
          if (costVal > 0) existing.baseUnitCost = costVal;
          if (parts[4] !== undefined && parts[4] !== '') existing.stock = stockVal;
          ensureAutoGeneratedJokerRecipe(existing);
          updatedCount++;
        } else {
          const newProd = {
            id: makeId(),
            code: rawCode,
            typeCode: tCode,
            flowCode: fCode,
            seqCode: sCode,
            name: itemName,
            kind,
            unit: uep,
            purchaseUnit: uep.toUpperCase(),
            conversion: 1,
            stock: stockVal,
            baseUnitCost: costVal,
            purchasePrice: costVal,
            showInMenu: meta.showInMenu,
            movesStock: meta.movesStock,
            allowInRecipe: meta.allowInRecipe,
            controlsFefo: meta.controlsFefo
          };
          state.products.unshift(newProd);
          ensureAutoGeneratedJokerRecipe(newProd);
          insertedCount++;
        }
      });
      productsUiState.showUpsertDrawer = false;
      showNotice(`Upsert concluído com sucesso: ${updatedCount} produto(s) atualizado(s) e ${insertedCount} novo(s) inserido(s).`);
      activePage = 'products';
    } else if (form.id === 'equivalence-form') {
      const primaryProductId = value('primaryProductId');
      const equivalentProductId = value('equivalentProductId');
      if (!primaryProductId || !equivalentProductId) throw new Error('Selecione o insumo referência e o insumo substituto.');
      if (primaryProductId === equivalentProductId) throw new Error('O insumo substituto deve ser diferente do insumo referência.');
      const factor = Number(value('factor')) || 1;
      if (!Array.isArray(state.equivalences)) state.equivalences = [];
      state.equivalences.push({
        id: makeId(),
        primaryProductId,
        equivalentProductId,
        factor,
        impactType: value('impactType') || 'Neutro (Mesmo)',
        triggerRule: value('triggerRule') || 'manual',
        technicalNote: value('technicalNote') || 'Substituto homologado'
      });
      productsUiState.selectedEquivalencePrimaryId = primaryProductId;
      showNotice('Equivalência vinculada com sucesso na Matriz de Substitutos!');
      activePage = activePage === 'products' ? 'products' : 'recipes';
    } else if (form.id === 'product-packaging-form') {
      const product = currentProduct(value('productId'));
      if (!product) throw new Error('Selecione um produto válido para vincular a embalagem.');
      const factor = Number(value('factor'));
      if (!Number.isFinite(factor) || factor <= 0) throw new Error('Informe um fator de conversão maior que zero.');
      if (!Array.isArray(product.purchasePackagings)) product.purchasePackagings = ensureProductPackagings(product);
      product.purchasePackagings.push({
        id: makeId(),
        unitId: value('unitId') || '',
        label: value('label'),
        factor,
        supplierEan: value('supplierEan'),
        lastTotalValue: Number(value('lastTotalValue')) || 0
      });
      activePage = 'products';
    } else if (form.id === 'product-presentation-form') {
      const product = currentProduct(value('productId'));
      if (!product) throw new Error('Selecione um item de cardápio válido.');
      const factor = Number(value('factor'));
      if (!Number.isFinite(factor) || factor <= 0) throw new Error('Informe um fator de baixa maior que zero.');
      if (!Array.isArray(product.salePresentations)) product.salePresentations = ensureSalePresentations(product);
      product.salePresentations.push({
        id: makeId(),
        label: value('label'),
        factor,
        suggestedPrice: Number(value('suggestedPrice')) || 0,
        mode: value('mode') || 'direct'
      });
      product.showInMenu = true;
      activePage = 'products';
    } else if (form.id === 'unit-conversion-form') {
      const factor = Number(value('factor'));
      if (!Number.isFinite(factor) || factor <= 0) throw new Error('Informe um fator de conversão maior que zero.');
      if (!Array.isArray(state.units)) state.units = [];
      const uep = (value('stockUnit') || productsUiState.unitSubTab || 'g').toLowerCase();
      const nameVal = value('name');
      const purchaseVal = value('purchaseUnit') || nameVal;
      state.units.push({
        id: makeId(),
        code: value('code').toUpperCase(),
        name: nameVal,
        purchaseUnit: purchaseVal,
        stockUnit: uep,
        factor,
        active: true,
        description: value('description') || `1 ${purchaseVal} = ${number(factor, 4)} ${uep}`
      });
      productsUiState.activeTab = 'units';
      productsUiState.unitSubTab = uep;
      showNotice(`Unidade "${value('code').toUpperCase()} — ${nameVal}" salva na Matriz de Unidades (UEP: ${uep})!`);
      activePage = 'products';
    } else if (form.id === 'settings-form') {
      state.settings = {
        ...state.settings,
        taxRegime: value('taxRegime') || 'simples_nacional',
        crt: value('crt') || '1',
        uf: (value('uf') || 'SP').toUpperCase(),
        cityIbge: value('cityIbge'),
        stateRegistration: value('stateRegistration'),
        municipalRegistration: value('municipalRegistration'),
        fiscalEnvironment: value('fiscalEnvironment') || 'homologacao',
        defaultCfopPurchase: value('defaultCfopPurchase') || '1101',
        defaultCfopSale: value('defaultCfopSale') || '5101',
        defaultServiceCode: value('defaultServiceCode') || '17.11',
        taxRate: Number(value('taxRate')),
        issRate: Number(value('issRate')) || 0,
        acquirerName: value('acquirerName'),
        pixFeeRate: Number(value('pixFeeRate')) || 0,
        debitCardRate: Number(value('debitCardRate')) || 0,
        debitSettlementDays: Number(value('debitSettlementDays')) || 1,
        cardRate: Number(value('cardRate')),
        cardSettlementDays: Number(value('cardSettlementDays')),
        boletoFee: Number(value('boletoFee')) || 0,
        dailyCapacity: Number(value('dailyCapacity'))
      };
      activePage = 'settings';
    } else if (form.id === 'tax-profile-form') {
      if (!Array.isArray(state.taxProfiles)) state.taxProfiles = [];
      state.taxProfiles.push({
        id: makeId(),
        name: value('name'),
        appliesTo: value('appliesTo'),
        ncm: value('ncm'),
        cest: value('cest'),
        origin: value('origin') || '0',
        cfopEntry: value('cfopEntry') || '1101',
        cfopExit: value('cfopExit') || '5101',
        csosnCst: value('csosnCst') || '102',
        pisCofinsCst: value('pisCofinsCst') || '49',
        icmsRate: Number(value('icmsRate')) || 0,
        issRate: Number(value('issRate')) || 0,
        pisRate: Number(value('pisRate')) || 0,
        cofinsRate: Number(value('cofinsRate')) || 0,
        ipiRate: Number(value('ipiRate')) || 0,
        ibptRate: Number(value('ibptRate')) || 0
      });
      activePage = 'settings';
    } else if (form.id === 'purchase-add-item-form') {
      const lines = ensureReceiptLines();
      const prod = currentProduct(value('productId') || purchasesUiState.selectedProductId);
      if (!prod) throw new Error('Selecione um item válido do catálogo.');
      const uep = (prod.unit || 'g').toLowerCase();
      const pkgOpts = getPackagingOptionsForProduct(prod);
      const selectedPkg = pkgOpts.find((o) => o.code === value('unitCode')) || pkgOpts[0];
      const pkgFactor = Number(selectedPkg?.factor) || 1;

      const invoicedPackagesQty = Math.max(0.01, Number(value('invoicedPackagesQty')) || 1);
      const acceptedPackagesQty = Math.max(0, Number(value('acceptedPackagesQty') ?? invoicedPackagesQty));
      if (acceptedPackagesQty > invoicedPackagesQty) {
        throw new Error('A Quantidade Aceita não pode ser maior que a Quantidade Faturada na nota.');
      }
      const refusedPackagesQty = Number((invoicedPackagesQty - acceptedPackagesQty).toFixed(2));
      const invoicedLineValue = Math.max(0.01, Number(value('lineTotalValue')) || 0);
      const unitPkgPrice = invoicedLineValue / invoicedPackagesQty;
      const acceptedLineValue = Number((acceptedPackagesQty * unitPkgPrice).toFixed(2));
      const refusedValue = Number((refusedPackagesQty * unitPkgPrice).toFixed(2));
      const totalBaseQty = (uep === 'g' || uep === 'ml')
        ? Math.round(acceptedPackagesQty * pkgFactor)
        : Number((acceptedPackagesQty * pkgFactor).toFixed(2));

      const fefoRequired = requiresFefoExpiryForProduct(prod);
      const manufacturerLot = value('manufacturerLot');
      const expiryDate = value('expiryDate');
      const storageLocation = value('storageLocation') || 'Almoxarifado Seco - Prateleira B2';
      const divergenceReason = refusedPackagesQty > 0
        ? (value('divergenceReason') || purchasesUiState.divergenceReason || 'Avaria / Falta na entrega')
        : '';

      if (fefoRequired && acceptedPackagesQty > 0 && (!manufacturerLot || !expiryDate)) {
        throw new Error(`Trava Sanitária FEFO: O item "${prod.name}" exige obrigatoriamente o Número do Lote do Fabricante e a Data de Validade.`);
      }

      const shelfEval = evaluateSanitaryShelfLife(prod, purchasesUiState.receivedAt, expiryDate, storageLocation);
      if (shelfEval.isExpired && acceptedPackagesQty > 0) {
        throw new Error(`Bloqueio Sanitário: O lote informado de "${prod.name}" já está vencido! Altere a Qtd. Aceita para 0 (recusa total) ou corrija a data.`);
      }
      const shortLifeConfirmed = Boolean(form.querySelector('#purchase-accept-short-life')?.checked) || purchasesUiState.acceptShortShelfLife;
      if (shelfEval.isShortShelfLife && acceptedPackagesQty > 0 && !shortLifeConfirmed) {
        throw new Error(`Atenção: Validade curta (${shelfEval.daysRemaining} dias restantes; mínimo seguro: ${shelfEval.minSafeDays} dias). Marque a confirmação amarela se desejar aceitar este lote mesmo assim.`);
      }

      const newLine = {
        id: purchasesUiState.editingLineId || makeId(),
        productId: prod.id,
        productCode9: formatProductCode9(ensureProductCode(prod)),
        productName: prod.name,
        unitCode: selectedPkg?.code || 'UN1',
        pkgLabel: selectedPkg?.code?.startsWith('CX') ? 'caixas' : selectedPkg?.code?.startsWith('PCT') ? 'pacotes' : selectedPkg?.code?.startsWith('FL') ? 'folhas' : 'volumes',
        subUnitCountPerPkg: selectedPkg?.code === 'CX24LT395' ? 24 : selectedPkg?.code === 'PCT50PT' ? 50 : 1,
        subUnitLabel: selectedPkg?.code === 'CX24LT395' ? 'lata' : selectedPkg?.code === 'PCT50PT' ? 'pote com tampa' : uep,
        pkgFactor,
        invoicedPackagesQty,
        acceptedPackagesQty,
        packagesQty: acceptedPackagesQty,
        divergenceReason,
        uep,
        totalBaseQty,
        invoicedLineValue,
        totalLineValue: acceptedLineValue,
        refusedValue,
        controlsFefo: fefoRequired,
        manufacturerLot: fefoRequired ? manufacturerLot : '',
        expiryDate: fefoRequired ? expiryDate : '',
        shortShelfLifeAccepted: Boolean(shelfEval.isShortShelfLife && shortLifeConfirmed),
        receivedAt: purchasesUiState.receivedAt || isoToday(),
        storageLocation
      };

      if (purchasesUiState.editingLineId) {
        const idx = lines.findIndex((l) => l.id === purchasesUiState.editingLineId);
        if (idx !== -1) lines[idx] = newLine;
        else lines.push(newLine);
        purchasesUiState.editingLineId = null;
      } else {
        lines.push(newLine);
      }
      purchasesUiState.acceptShortShelfLife = false;

      const divMsg = refusedPackagesQty > 0 ? ` [Divergência registrada: ${refusedPackagesQty} recusado(s) = ${money(refusedValue)} a abater]` : '';
      showNotice(`Item "${prod.name}" conferido: +${number(totalBaseQty, 0)} ${uep} aceitos p/ estoque${divMsg}.`);
      activePage = 'purchases';
    } else if (form.id === 'purchase-finalize-receipt-form') {
      const lines = ensureReceiptLines();
      if (!lines.length) throw new Error('Adicione ao menos um item na conferência antes de concluir a entrada.');

      for (const line of lines) {
        const prod = currentProduct(line.productId);
        const accQty = Number(line.acceptedPackagesQty ?? line.packagesQty) || 0;
        if (accQty > 0 && requiresFefoExpiryForProduct(prod) && (!line.expiryDate || !line.manufacturerLot)) {
          throw new Error(`Trava Sanitária FEFO: o item "${line.productName}" exige Lote e Data de Validade preenchidos.`);
        }
      }

      // Snapshot blocked OPs BEFORE receiving stock (for Cross-Docking detection)
      const previouslyBlockedOps = (state.pcpQueue || []).filter((op) => {
        if (op.status === 'completed' || op.status === 'in_progress') return false;
        return evaluatePcpOrderMaterials(op).semaphore === 'blocked';
      });

      const supplierName = purchasesUiState.supplierName || 'Atacadão Distribuidora de Alimentos Ltda';
      const invoiceNumber = purchasesUiState.invoiceNumber || `NF-00${Math.floor(48210 + Math.random() * 900)}`;
      const receivedAt = purchasesUiState.receivedAt || isoToday();
      assertPeriodOpenForDate(receivedAt, `Entrada de Compra ${invoiceNumber}`);
      const operator = user?.name || user?.email || 'Titular da conta';
      const paymentTermsDays = Number(value('paymentTermsDays') ?? purchasesUiState.paymentTermsDays ?? 15);
      const payableDueDate = value('payableDueDate') || purchasesUiState.payableDueDate || addDays(receivedAt, paymentTermsDays);
      const financePolicy = value('divergenceFinancePolicy') || purchasesUiState.divergenceFinancePolicy || 'net_accepted';

      let totalGrossInvoiced = 0;
      let totalNetAccepted = 0;
      let totalRefusedAbatement = 0;
      let fefoLotsRegistered = 0;
      const summaryParts = [];
      const costMirrorParts = [];
      const divergentLines = [];

      if (!Array.isArray(state.printedLabels)) state.printedLabels = [];
      const defaultLayout = (state.labelLayouts || []).find((l) => l.isDefault) || (state.labelLayouts || [])[0];

      lines.forEach((line) => {
        const prod = currentProduct(line.productId);
        if (!prod) return;
        const invQty = Number(line.invoicedPackagesQty ?? line.packagesQty) || 0;
        const accQty = Number(line.acceptedPackagesQty ?? line.packagesQty) || 0;
        const invVal = Number(line.invoicedLineValue ?? line.totalLineValue) || 0;
        const unitPkgPrice = invQty > 0 ? (invVal / invQty) : 0;
        const accVal = Number((accQty * unitPkgPrice).toFixed(2));
        const refVal = Number((Math.max(0, invQty - accQty) * unitPkgPrice).toFixed(2));
        const addedBase = (line.uep === 'g' || line.uep === 'ml')
          ? Math.round(accQty * line.pkgFactor)
          : Number((accQty * line.pkgFactor).toFixed(2));

        totalGrossInvoiced += invVal;
        totalNetAccepted += accVal;
        if (invQty > accQty) {
          totalRefusedAbatement += refVal;
          divergentLines.push(line);
        }

        if (addedBase > 0) {
          const lineBaseCost = Number((accVal / addedBase).toFixed(6));
          const prevStock = Math.max(0, Number(prod.stock) || 0);
          const prevCost = computeBaseUnitCost(prod);
          const nextStock = prevStock + addedBase;
          const newCmp = (nextStock > 0 && prevStock > 0 && prevCost > 0)
            ? Number((((prevStock * prevCost) + accVal) / nextStock).toFixed(6))
            : lineBaseCost;

          prod.baseUnitCost = newCmp;
          prod.purchasePrice = Number(unitPkgPrice.toFixed(4));
          prod.conversion = line.pkgFactor;

          updateProductStock(prod.id, addedBase, 'receipt', `Entrada ${invoiceNumber} (${supplierName}) · Aceito ${accQty}/${invQty} ${line.unitCode} → +${addedBase} ${line.uep}`, {
            commercialUnit: line.unitCode,
            commercialQty: accQty,
            commercialUnitValue: unitPkgPrice,
            factorUsed: line.pkgFactor,
            baseUnit: line.uep,
            baseQty: addedBase,
            baseUnitCost: lineBaseCost,
            operator
          });

          if (line.controlsFefo && line.expiryDate) {
            if (!Array.isArray(state.stockLots)) state.stockLots = [];
            state.stockLots.unshift({
              id: makeId(),
              productId: prod.id,
              lotCode: line.manufacturerLot || `LOTE-${invoiceNumber}`,
              sourceType: 'purchase',
              entryDate: receivedAt,
              expiryDate: line.expiryDate,
              qtyBase: addedBase,
              baseUnit: line.uep,
              note: `NF ${invoiceNumber} (${supplierName}) · Local: ${line.storageLocation}${line.shortShelfLifeAccepted ? ' · [Validade Curta Aceita]' : ''}`
            });
            fefoLotsRegistered++;
          }

          // Generate compact lot label in print queue
          const secDays = Number(prod.secondaryShelfLifeDays) || (getMinimumSafeShelfLifeDays(prod, line.storageLocation) === 5 ? 3 : 5);
          state.printedLabels.unshift({
            id: makeId(),
            layoutId: defaultLayout?.id || 'layout-compact-50x30',
            sourceType: 'receipt',
            productId: prod.id,
            productCode9: line.productCode9,
            productName: prod.name,
            supplierLot: line.manufacturerLot || 'ISENTO',
            subLotCode: line.manufacturerLot || 'ISENTO',
            qtyFormatted: `${formatComfortStock(addedBase, line.uep)} (${accQty}× ${line.unitCode})`,
            receivedDate: receivedAt,
            openedDate: '',
            originalExpiryDate: line.expiryDate || '',
            secondaryExpiryDate: line.controlsFefo ? computeSecondaryAnvisaExpiry(receivedAt, secDays, line.expiryDate) : '',
            storageLocation: line.storageLocation,
            operator,
            copies: Math.max(1, Math.round(accQty))
          });

          // Cross-Docking stock feed for waiting PCP Orders
          (state.pcpQueue || []).forEach((op) => {
            if (op.overrideAvailabilities && op.overrideAvailabilities[prod.id] !== undefined) {
              op.overrideAvailabilities[prod.id] += addedBase;
            }
          });

          // Record Supplier Price Variation History automatically
          if (!Array.isArray(state.supplierPriceHistory)) state.supplierPriceHistory = [];
          const prevEntry = state.supplierPriceHistory.find((h) => h.productId === prod.id);
          const prevPrice = Number(prevEntry?.unitPrice || unitPkgPrice);
          const varPct = prevPrice > 0 ? Number((((unitPkgPrice - prevPrice) / prevPrice) * 100).toFixed(2)) : 0;
          state.supplierPriceHistory.unshift({
            id: makeId(),
            date: receivedAt,
            supplierName,
            invoiceNumber,
            productId: prod.id,
            unitLabel: `${line.unitCode} (${line.pkgFactor} ${line.uep})`,
            unitPrice: Number(unitPkgPrice.toFixed(2)),
            prevUnitPrice: Number(prevPrice.toFixed(2)),
            variationPct: varPct
          });

          summaryParts.push(`${prod.name}: +${number(addedBase, 0)} ${line.uep} (Aceito ${accQty}/${invQty} ${line.unitCode})`);
          costMirrorParts.push(`${prod.shortAlias || prod.name}: R$ ${lineBaseCost.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}/${line.uep} → CMP R$ ${newCmp.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}/${line.uep}`);
        }
      });

      if (purchasesUiState.linkedOcId && Array.isArray(state.purchaseOrders)) {
        const linkedOc = state.purchaseOrders.find((oc) => oc.id === purchasesUiState.linkedOcId);
        if (linkedOc) linkedOc.status = 'RECEBIDA';
      }

      // Evaluate Cross-Docking Unlocks!
      const unlockedMessages = [];
      previouslyBlockedOps.forEach((op) => {
        const afterEval = evaluatePcpOrderMaterials(op);
        if (afterEval.semaphore === 'ready' || afterEval.semaphore === 'substitute') {
          unlockedMessages.push(`A ${op.code} (${op.demandUnits} ${op.productName}) acaba de ter todos os seus insumos liberados e mudou para status 🟢 PRONTA PARA PRODUÇÃO.`);
        }
      });
      purchasesUiState.lastCrossDockingUnlocks = unlockedMessages;

      const anomalyNotice = buildStandardAnomalyNotice(invoiceNumber, supplierName, receivedAt, divergentLines);
      const isPaidNow = paymentTermsDays === 0;
      const payableAmount = (totalRefusedAbatement > 0 && financePolicy === 'gross_with_rebate_alert')
        ? Number(totalGrossInvoiced.toFixed(2))
        : Number(totalNetAccepted.toFixed(2));

      state.ledger.push({
        id: makeId(),
        kind: 'expense',
        description: `NF ${invoiceNumber} · ${supplierName}${totalRefusedAbatement > 0 ? ` ( Divergência: ${money(totalRefusedAbatement)})` : ''}`,
        amount: payableAmount,
        grossAmount: Number(totalGrossInvoiced.toFixed(2)),
        rebatePendingAmount: (totalRefusedAbatement > 0 && financePolicy === 'gross_with_rebate_alert') ? Number(totalRefusedAbatement.toFixed(2)) : 0,
        rebateAppliedAmount: (totalRefusedAbatement > 0 && financePolicy !== 'gross_with_rebate_alert') ? Number(totalRefusedAbatement.toFixed(2)) : 0,
        dueDate: payableDueDate,
        paid: isPaidNow,
        source: 'Compras e Recebimento'
      });

      if (!Array.isArray(state.purchases) || !state.purchases.length) state.purchases = initialData(true).purchases;
      if (!Array.isArray(state.purchaseOrders) || !state.purchaseOrders.length) state.purchaseOrders = initialData(true).purchaseOrders;
      if (!Array.isArray(state.labelLayouts) || !state.labelLayouts.length) state.labelLayouts = initialData(true).labelLayouts;
      if (!Array.isArray(state.printedLabels) || !state.printedLabels.length) state.printedLabels = initialData(true).printedLabels;
      state.purchases.unshift({
        id: makeId(),
        invoiceNumber,
        supplierName,
        receivedAt,
        receivedBy: operator,
        totalAmount: Number(totalNetAccepted.toFixed(2)),
        grossAmount: Number(totalGrossInvoiced.toFixed(2)),
        rebateAmount: Number(totalRefusedAbatement.toFixed(2)),
        anomalyNotice,
        itemsCount: lines.length,
        itemsHeadline: `${lines.length} item(ns) (${lines.map((l) => l.productName).join(', ')})`,
        fefoSummary: fefoLotsRegistered > 0 ? `${fefoLotsRegistered} lote(s) registrado(s) no FEFO` : 'Embalagens/itens isentos de validade',
        itemsSummary: summaryParts.join(' · '),
        costMirrorSummary: costMirrorParts.join(' · '),
        labelsSummary: `${lines.length} etiqueta(s) compacta(s) enviada(s) p/ Fila Térmica ANVISA`,
        dueDate: payableDueDate,
        paid: isPaidNow
      });

      purchasesUiState.receiptLines = [];
      purchasesUiState.linkedOcId = '';
      purchasesUiState.invoiceNumber = `NF-00${Math.floor(48211 + Math.random() * 800)}`;

      if (unlockedMessages.length) {
        purchasesUiState.activeTab = 'receive';
        showNotice(`🟢 CROSS-DOCKING: ${unlockedMessages[0]} | Título Contas a Pagar (${money(payableAmount)} p/ ${friendlyDate(payableDueDate)}) gerado!`);
      } else {
        purchasesUiState.activeTab = 'history';
        showNotice(`Entrada ${invoiceNumber} integrada! Estoque abastecido e Título no Contas a Pagar (${money(payableAmount)} venc. ${friendlyDate(payableDueDate)}) gerado automaticamente.`);
      }
      activePage = 'purchases';
    } else if (form.id === 'anvisa-fractioning-form') {
      const prod = currentProduct(value('productId') || labelsUiState.selectedProductId);
      if (!prod) throw new Error('Selecione um insumo válido para fracionamento.');
      const uep = (prod.unit || 'g').toLowerCase();
      const totalFractionQty = Math.max(1, Number(value('totalFractionQty')) || 1000);
      const containersCount = Math.max(1, Number(value('containersCount')) || 1);
      const perContainerQty = Number((totalFractionQty / containersCount).toFixed(2));
      const supplierLot = value('supplierLot') || 'LOTE-ORIGEM';
      const originalExpiryDate = value('originalExpiryDate') || addDays(isoToday(), 180);
      const secondaryDays = Math.max(1, Number(value('secondaryDays')) || 15);
      const secondaryExpiryDate = computeSecondaryAnvisaExpiry(isoToday(), secondaryDays, originalExpiryDate);
      const containerType = value('containerType') || 'Pote Plástico Hermético';
      const originLocation = value('originLocation') || 'Almoxarifado Seco - Prateleira A1';
      const destinationLocation = value('destinationLocation') || 'Bancada Confeitaria - Potes Herméticos';
      const layoutId = value('layoutId') || 'layout-anvisa-60x40';
      const operator = user?.name || user?.email || 'Maria Confeiteira';
      const subLotCode = `FRAC-${supplierLot.replace(/[^A-Z0-9]/gi, '').slice(-5).toUpperCase()}-${String((state.printedLabels?.length || 0) + 1).padStart(2, '0')}`;

      // Record internal movement (zero net change, full traceability from closed sack/box to fractioned containers)
      recordLocalMovement(
        prod,
        0,
        'adjustment_in',
        `Fracionamento ANVISA (${subLotCode}): ${formatComfortStock(totalFractionQty, uep)} divididos em ${containersCount}× ${containerType} [${originLocation} → ${destinationLocation}] · Validade pós-abertura: ${friendlyDate(secondaryExpiryDate)}`,
        {
          commercialUnit: `${containersCount}× ${containerType}`,
          commercialQty: containersCount,
          commercialUnitValue: 0,
          factorUsed: perContainerQty,
          baseUnit: uep,
          baseQty: totalFractionQty,
          baseUnitCost: computeBaseUnitCost(prod),
          operator
        }
      );

      if (!Array.isArray(state.stockLots)) state.stockLots = [];
      state.stockLots.unshift({
        id: makeId(),
        productId: prod.id,
        lotCode: subLotCode,
        sourceType: 'fractioning',
        entryDate: isoToday(),
        expiryDate: secondaryExpiryDate,
        qtyBase: totalFractionQty,
        baseUnit: uep,
        note: `Fracionado de ${supplierLot} em ${containersCount}× ${containerType} · Destino: ${destinationLocation} (Val. original: ${friendlyDate(originalExpiryDate)})`
      });

      if (!Array.isArray(state.printedLabels)) state.printedLabels = [];
      state.printedLabels.unshift({
        id: makeId(),
        layoutId,
        sourceType: 'fractioning',
        productId: prod.id,
        productCode9: formatProductCode9(ensureProductCode(prod)),
        productName: `${prod.name} (${containerType})`,
        supplierLot,
        subLotCode,
        qtyFormatted: `${formatComfortStock(perContainerQty, uep)} por recipiente (${containersCount}x)`,
        receivedDate: isoToday(),
        openedDate: isoToday(),
        originalExpiryDate,
        secondaryExpiryDate,
        storageLocation: destinationLocation,
        operator,
        copies: containersCount
      });

      labelsUiState.activeTab = 'queue';
      showNotice(`Fracionamento ANVISA registrado! Sub-lote ${subLotCode} criado com Validade Secundária até ${friendlyDate(secondaryExpiryDate)} e ${containersCount} etiqueta(s) enviada(s) para a Fila de Impressão!`);
      activePage = 'labels';
    } else if (form.id === 'label-layout-save-form') {
      if (!Array.isArray(state.labelLayouts)) state.labelLayouts = initialData(true).labelLayouts;
      const isNew = form.dataset.saveAsNew === '1';
      const payload = {
        name: value('name') || 'Layout Customizado Cozinha',
        dimensions: value('dimensions') || '60×40 mm',
        usage: 'Modelo configurado pela operação',
        showCode9: Boolean(form.querySelector('[name="showCode9"]')?.checked),
        showSupplierLot: Boolean(form.querySelector('[name="showSupplierLot"]')?.checked),
        showReceivedDate: Boolean(form.querySelector('[name="showReceivedDate"]')?.checked),
        showOpenedDate: Boolean(form.querySelector('[name="showOpenedDate"]')?.checked),
        showSecondaryExpiry: Boolean(form.querySelector('[name="showSecondaryExpiry"]')?.checked),
        showOriginalExpiry: Boolean(form.querySelector('[name="showOriginalExpiry"]')?.checked),
        showStorageLocation: Boolean(form.querySelector('[name="showStorageLocation"]')?.checked),
        showOperator: Boolean(form.querySelector('[name="showOperator"]')?.checked)
      };
      if (isNew) {
        const created = { id: `layout-${makeId()}`, ...payload, isDefault: false };
        state.labelLayouts.push(created);
        labelsUiState.editingLayoutId = created.id;
        showNotice(`Novo layout "${created.name}" criado!`);
      } else {
        const existing = state.labelLayouts.find((l) => l.id === value('editingLayoutId')) || state.labelLayouts[0];
        if (existing) {
          Object.assign(existing, payload);
          showNotice(`Layout "${existing.name}" atualizado!`);
        }
      }
      activePage = 'labels';
    } else if (form.id === 'purchase-ocr-form') {
      const fileInput = form.querySelector('#ocr-file');
      const file = fileInput?.files?.[0];
      if (!file) throw new Error('Selecione o arquivo da Nota Fiscal (PDF ou imagem PNG/JPG/WEBP) para leitura OCR.');
      currentOcrDraft = buildOcrDraftFromDocument({
        fileName: file.name,
        fileType: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
        fileSize: file.size,
        invoiceNumber: value('invoiceNumber'),
        supplierName: value('supplierName'),
        receivedAt: value('receivedAt'),
        receivedBy: value('receivedBy'),
        operationNote: value('operationNote'),
        paymentMethod: value('paymentMethod'),
        dueDate: value('dueDate')
      });
      showNotice(`OCR concluído para "${file.name}". Confira os itens extraídos e confirme para incorporar ao estoque e financeiro.`);
      render('purchases');
      return;
    } else if (form.id === 'purchase-confirm-form') {
      if (!currentOcrDraft) throw new Error('Nenhuma leitura OCR pendente para confirmar.');
      const confirmedItems = [];
      let invoiceTotal = 0;
      currentOcrDraft.items.forEach((draftItem, idx) => {
        const productId = value(`ocrProductId_${idx}`) || draftItem.productId;
        const product = currentProduct(productId);
        if (!product) throw new Error('Um dos produtos selecionados na revisão do OCR não foi encontrado.');
        const purchaseQty = Number(value(`ocrQty_${idx}`));
        const factorUsed = Number(value(`ocrFactor_${idx}`)) || Number(product.conversion) || 1;
        const totalItemValue = Number(value(`ocrTotal_${idx}`));
        const commercialUnit = value(`ocrCommercialUnit_${idx}`) || product.purchaseUnit || 'UN';
        if (!Number.isFinite(purchaseQty) || purchaseQty <= 0) throw new Error(`Quantidade comercial inválida para ${product.name}.`);
        if (!Number.isFinite(factorUsed) || factorUsed <= 0) throw new Error(`Fator de entrada inválido para ${product.name}.`);
        if (!Number.isFinite(totalItemValue) || totalItemValue < 0) throw new Error(`Valor total inválido para ${product.name}.`);

        const deltaStockBase = purchaseQty * factorUsed;
        const baseUnitCost = deltaStockBase > 0 ? Number((totalItemValue / deltaStockBase).toFixed(6)) : 0;
        const commercialUnitValue = Number((totalItemValue / purchaseQty).toFixed(4));

        const prevStock = Math.max(0, Number(product.stock) || 0);
        const prevBaseCost = computeBaseUnitCost(product);
        const newTotalBase = prevStock + deltaStockBase;
        product.baseUnitCost = newTotalBase > 0 && prevStock > 0 && prevBaseCost > 0
          ? Number((((prevStock * prevBaseCost) + totalItemValue) / newTotalBase).toFixed(6))
          : baseUnitCost;
        product.purchasePrice = commercialUnitValue;
        product.conversion = factorUsed;

        updateProductStock(
          product.id,
          deltaStockBase,
          'receipt',
          `OCR ${currentOcrDraft.invoiceNumber} (${currentOcrDraft.fileName}) · ${currentOcrDraft.operationNote}`,
          {
            commercialUnit,
            commercialQty: purchaseQty,
            commercialUnitValue,
            factorUsed,
            baseUnit: product.unit,
            baseQty: deltaStockBase,
            baseUnitCost,
            operator: currentOcrDraft.receivedBy
          }
        );
        invoiceTotal += totalItemValue;
        confirmedItems.push(`${number(purchaseQty, 2)} ${commercialUnit} [fator ${number(factorUsed, 2)}] → +${formatComfortStock(deltaStockBase, product.unit)} (${formatBaseCost6(baseUnitCost, product.unit)})`);
      });
      const isPaid = value('paidStatus') === 'paid';
      const dueDate = value('dueDate') || currentOcrDraft.dueDate || isoToday();
      state.ledger.push({
        id: makeId(),
        kind: 'expense',
        description: `Compra NF ${currentOcrDraft.invoiceNumber} · ${currentOcrDraft.supplierName} (OCR por ${currentOcrDraft.receivedBy})`,
        amount: invoiceTotal,
        dueDate,
        paid: isPaid,
        source: 'Compra OCR NF'
      });
      if (!Array.isArray(state.equivalences) || !state.equivalences.length) state.equivalences = initialData(true).equivalences;
      if (!Array.isArray(state.stockLots) || !state.stockLots.length) state.stockLots = initialData(true).stockLots;
      if (!Array.isArray(state.mroBulletins) || !state.mroBulletins.length) state.mroBulletins = initialData(true).mroBulletins;
      if (!Array.isArray(state.purchases) || !state.purchases.length) state.purchases = initialData(true).purchases;
      if (!Array.isArray(state.purchaseOrders) || !state.purchaseOrders.length) state.purchaseOrders = initialData(true).purchaseOrders;
      state.purchases.unshift({
        id: currentOcrDraft.id,
        invoiceNumber: currentOcrDraft.invoiceNumber,
        fileName: currentOcrDraft.fileName,
        supplierName: currentOcrDraft.supplierName,
        receivedAt: currentOcrDraft.receivedAt,
        receivedBy: currentOcrDraft.receivedBy,
        operationNote: currentOcrDraft.operationNote,
        itemsCount: confirmedItems.length,
        itemsSummary: confirmedItems.join(' · '),
        totalAmount: invoiceTotal,
        dueDate,
        paid: isPaid
      });
      currentOcrDraft = null;
      activePage = 'purchases';
    } else if (form.id === 'recipe-form') {
      const draft = ensureDraftRecipe();
      const saveMode = recipesUiState.pendingSaveMode === 'draft' ? 'draft' : 'ok';
      recipesUiState.pendingSaveMode = 'ok';

      const productId = value('productId') || draft.productId;
      const targetProduct = currentProduct(productId);
      const yieldQty = Math.max(1, Number(value('yieldQty')) || Number(draft.yieldQty) || 1);
      const yieldUnit = targetProduct?.unit || draft.yieldUnit || 'un';
      const cookedExpectedWeightG = Math.max(1, Number(value('cookedExpectedWeightG')) || Number(draft.cookedExpectedWeightG) || 200);
      const cookingTimeMinutes = Math.max(0, Number(value('cookingTimeMinutes') ?? draft.cookingTimeMinutes ?? 15));
      const prepTimeMinutes = Math.max(1, Number(draft.prepTimeMinutes || (cookingTimeMinutes + 10)));
      const equipment = draft.equipment || 'Fogão Industrial Boca 2';

      const massItems = draft.massItems.map((m, idx) => {
        const resolvedProdId = value(`massItemProductId_${idx}`) || m.productId || 'ingredient-milk';
        const inputQty = Math.max(0.001, Number(value(`massItemInputQty_${idx}`)) || Number(m.inputQty) || 1);
        const inputMeasure = value(`massItemMeasure_${idx}`) || m.inputMeasure || 'base_g';
        const measureMeta = getRecipeMeasureMeta(inputMeasure);
        const convertedQty = Number((inputQty * measureMeta.factor).toFixed(2));
        const equivs = findEquivalencesForIngredient(resolvedProdId);
        return {
          productId: resolvedProdId,
          inputQty,
          inputMeasure,
          measureLabel: measureMeta.label,
          qty: convertedQty,
          isPackaging: false,
          allowSubstitute: equivs.length > 0,
          substituteProductId: equivs[0]?.equivalentProductId || ''
        };
      });

      const pkgItems = draft.packagingItems.map((pk, idx) => {
        const pkgProdId = value(`pkgItemProductId_${idx}`) || pk.productId;
        const pkgQty = Math.max(0.01, Number(value(`pkgItemQty_${idx}`)) || Number(pk.qty) || 1);
        return {
          productId: pkgProdId,
          inputQty: pkgQty,
          inputMeasure: 'base_un',
          measureLabel: 'un',
          qty: pkgQty,
          isPackaging: true
        };
      });

      const combinedItems = [...massItems, ...pkgItems];
      if (!massItems.length) throw new Error('Adicione ao menos um insumo de produção (panela) na ficha técnica.');
      const rawInputQty = massItems.reduce((s, it) => s + Number(it.qty || 0), 0);
      const cookingFactor = rawInputQty > 0 ? Number((cookedExpectedWeightG / rawInputQty).toFixed(4)) : 1;
      const cookingLossPercent = Number(Math.max(0, (1 - cookingFactor) * 100).toFixed(2));
      const portionNetWeightG = Number((cookedExpectedWeightG / yieldQty).toFixed(1));

      const existingId = value('editingRecipeId') || draft.id;
      const existingById = existingId ? state.recipes.find((r) => r.id === existingId) : null;
      const existingAutoForProduct = state.recipes.find((r) => r.productId === productId && (r.isAutoGenerated || r.status === 'provisional'));
      const targetRec = existingById || existingAutoForProduct;

      if (targetRec) {
        targetRec.name = value('name') || draft.name;
        targetRec.productId = productId;
        targetRec.status = saveMode;
        targetRec.isAutoGenerated = false;
        targetRec.rawInputQty = rawInputQty;
        targetRec.cookedExpectedWeightG = cookedExpectedWeightG;
        targetRec.yieldQty = yieldQty;
        targetRec.yieldUnit = yieldUnit;
        targetRec.portionNetWeightG = portionNetWeightG;
        targetRec.prepTimeMinutes = prepTimeMinutes;
        targetRec.cookingTimeMinutes = cookingTimeMinutes;
        targetRec.cookingLossPercent = cookingLossPercent;
        targetRec.equipment = equipment;
        targetRec.items = combinedItems;
        const unitCost = recipeCost(targetRec) / yieldQty;
        if (targetProduct && yieldQty > 0 && saveMode === 'ok') {
          targetProduct.baseUnitCost = Number(unitCost.toFixed(6));
        }
        showNotice(`Ficha Técnica ${targetRec.code || 'RT'} ${saveMode === 'draft' ? 'salva como rascunho' : 'homologada'}! Massa crua: ${number(rawInputQty, 2)} g → Cozida: ${number(cookedExpectedWeightG, 2)} g (FC ${cookingFactor.toLocaleString('pt-BR', { minimumFractionDigits: 4 })}) · Custo unitário: ${money(unitCost)}.`);
      } else {
        const newRecipe = {
          id: makeId(),
          code: value('recipeCode') || nextRecipeCode(),
          name: value('name') || draft.name,
          productId,
          status: saveMode,
          isAutoGenerated: false,
          rawInputQty,
          cookedExpectedWeightG,
          yieldQty,
          yieldUnit,
          portionNetWeightG,
          prepTimeMinutes,
          cookingTimeMinutes,
          cookingLossPercent,
          equipment,
          items: combinedItems
        };
        state.recipes.unshift(newRecipe);
        const unitCost = recipeCost(newRecipe) / yieldQty;
        if (targetProduct && yieldQty > 0 && saveMode === 'ok') {
          targetProduct.baseUnitCost = Number(unitCost.toFixed(6));
        }
        showNotice(`Nova Ficha Técnica ${newRecipe.code} ${saveMode === 'draft' ? 'salva como rascunho' : 'homologada'}! Massa crua: ${number(rawInputQty, 2)} g → Cozida: ${number(cookedExpectedWeightG, 2)} g (FC ${cookingFactor.toLocaleString('pt-BR', { minimumFractionDigits: 4 })}) · Custo unitário: ${money(unitCost)}.`);
      }
      recordAuditLog('Fichas Técnicas', targetRec ? 'Edição / Homologação de Ficha Técnica' : 'Criação de Ficha Técnica', `Ficha "${value('name') || draft.name}" salva (${saveMode === 'draft' ? 'Rascunho' : 'Homologada'} · Massa crua ${rawInputQty}g -> cozida ${cookedExpectedWeightG}g).`, false);
      recipesUiState.editingRecipeId = null;
      recipesUiState.draftRecipe = null;
      recipesUiState.expandedSubstitutesIdx = null;
      recipesUiState.activeTab = 'catalog';
      activePage = 'recipes';
    } else if (form.id === 'production-form') {
      const recipe = state.recipes.find((item) => item.id === value('recipeId'));
      const batches = Number(value('batches'));
      if (!recipe || !Number.isInteger(batches) || batches < 1) throw new Error('Selecione uma ficha e uma quantidade de lotes válida.');
      const realOutputQty = Number(value('realOutputQty')) || (Number(recipe.yieldQty) * batches);
      if (!Number.isFinite(realOutputQty) || realOutputQty <= 0) throw new Error('Informe o rendimento real obtido na produção.');
      const requirements = new Map();
      const substitutionsUsed = [];
      recipe.items.forEach((item, idx) => {
        const preferred = currentProduct(item.productId);
        const chosenId = item.allowSubstitute ? (value(`actualIngredient_${idx}`) || item.productId) : item.productId;
        const chosen = currentProduct(chosenId) || preferred;
        const requiredQty = Number(item.qty) * batches;
        if (!chosen) throw new Error('Insumo da ficha técnica não encontrado.');
        if (chosen.movesStock !== false && Number(chosen.stock) < requiredQty) {
          if (!item.allowSubstitute) {
            throw new Error(`Produção bloqueada (Regra Rígida): estoque insuficiente do insumo exato "${chosen.name}". Necessário: ${formatComfortStock(requiredQty, chosen.unit)}; disponível: ${formatComfortStock(chosen.stock, chosen.unit)}. Este item não permite substituto.`);
          }
          throw new Error(`Estoque insuficiente em "${chosen.name}" (${formatComfortStock(chosen.stock, chosen.unit)} disponíveis para ${formatComfortStock(requiredQty, chosen.unit)} exigidos). Selecione na tabela da OP um tipo substituto com saldo disponível.`);
        }
        if (preferred && chosen.id !== preferred.id) {
          substitutionsUsed.push(`${preferred.name} → ${chosen.name} (${formatComfortStock(requiredQty, chosen.unit)})`);
        }
        requirements.set(chosen.id, (requirements.get(chosen.id) || 0) + requiredQty);
      });
      requirements.forEach((requiredQty, productId) => {
        const product = currentProduct(productId);
        if (!product || (product.movesStock !== false && Number(product.stock) < requiredQty)) {
          throw new Error(`Estoque acumulado insuficiente de ${product?.name || 'insumo'}. Necessário: ${formatComfortStock(requiredQty, product?.unit)}; disponível: ${formatComfortStock(product?.stock || 0, product?.unit)}.`);
        }
      });
      let totalBatchConsumedCost = 0;
      requirements.forEach((requiredQty, productId) => {
        const ing = currentProduct(productId);
        const ingBaseCost = computeBaseUnitCost(ing);
        totalBatchConsumedCost += requiredQty * ingBaseCost;
        updateProductStock(productId, -requiredQty, 'production_out', `Consumo da OP ${recipe.name} (${batches} lote[s])${substitutionsUsed.length ? ' [c/ substituição assistida]' : ''}`, {
          commercialUnit: ing?.unit || 'g',
          commercialQty: requiredQty,
          commercialUnitValue: ingBaseCost,
          factorUsed: 1,
          baseUnit: ing?.unit || 'g',
          baseQty: -requiredQty,
          baseUnitCost: ingBaseCost
        });
      });
      const targetProduct = currentProduct(recipe.productId);
      const unitCostAfterYield = Number((totalBatchConsumedCost / realOutputQty).toFixed(6));
      if (targetProduct) {
        const prevStock = Math.max(0, Number(targetProduct.stock) || 0);
        const prevCost = computeBaseUnitCost(targetProduct);
        const nextStock = prevStock + realOutputQty;
        targetProduct.baseUnitCost = nextStock > 0 && prevStock > 0 && prevCost > 0
          ? Number((((prevStock * prevCost) + totalBatchConsumedCost) / nextStock).toFixed(6))
          : unitCostAfterYield;
      }
      const subSummary = substitutionsUsed.join(' · ');
      updateProductStock(recipe.productId, realOutputQty, 'production_in', `Produção da OP ${recipe.name} (rendimento real: ${formatComfortStock(realOutputQty, targetProduct?.unit)}${subSummary ? ` · Subst.: ${subSummary}` : ''})`, {
        commercialUnit: `Lote (${batches}x)`,
        commercialQty: batches,
        commercialUnitValue: Number((totalBatchConsumedCost / batches).toFixed(4)),
        factorUsed: Number((realOutputQty / batches).toFixed(3)),
        baseUnit: targetProduct?.unit || 'un',
        baseQty: realOutputQty,
        baseUnitCost: unitCostAfterYield
      });
      state.productionOrders.unshift({
        id: makeId(),
        recipeId: recipe.id,
        recipeName: recipe.name,
        batches,
        outputQty: realOutputQty,
        totalCost: totalBatchConsumedCost,
        unitCostAfterYield,
        substitutionsSummary: subSummary,
        createdAt: new Date().toISOString()
      });
      state.ledger.push({ id: makeId(), kind: 'expense', description: `Custo real da OP: ${recipe.name} (${formatComfortStock(realOutputQty, targetProduct?.unit)}${subSummary ? ` · Subst.: ${subSummary}` : ''})`, amount: totalBatchConsumedCost, dueDate: isoToday(), paid: true, source: 'Produção' });
      activePage = 'production';
    } else if (form.id === 'loss-form') {
      assertPeriodOpenForDate(value('lossDate') || isoToday(), 'Baixa de Perda / Descarte');
      const product = currentProduct(value('productId'));
      const mKey = value('measureKey') || 'uep';
      const factor = mKey.startsWith('pkg:') ? Math.max(1, Number(mKey.split(':')[1]) || 1) : 1;
      const inputQty = Number(value('inputQty')) || Number(value('qty')) || 0;
      const qty = Number((inputQty * factor).toFixed(3));
      if (!product || qty <= 0) throw new Error('Selecione o item e informe uma quantidade válida.');
      const rMeta = getLossReasonMeta(value('reasonCode') || value('reason'));
      const lotCode = value('lotCode') || 'FEFO';
      const notes = value('notes') || '';
      const baseCost = costPerUnit(product.id) || computeBaseUnitCost(product);

      updateProductStock(product.id, -qty, rMeta.code === '06' ? 'tasting_out' : 'loss', `${rMeta.label} · Lote ${lotCode}${notes ? ` (${notes})` : ''}`, {
        commercialUnit: mKey.startsWith('pkg:') ? mKey.split(':')[2] : product.unit,
        commercialQty: inputQty,
        commercialUnitValue: baseCost * factor,
        factorUsed: factor,
        baseUnit: product.unit,
        baseQty: -qty,
        baseUnitCost: baseCost,
        operator: user?.name || 'Bancada'
      });

      const activeLot = (state.stockLots || []).find((l) => l.productId === product.id && l.lotCode === lotCode);
      if (activeLot) {
        activeLot.qtyBase = Math.max(0, Number(activeLot.qtyBase || 0) - qty);
      }

      const cost = Number((baseCost * qty).toFixed(2));
      state.losses.push({
        id: makeId(),
        productId: product.id,
        lotCode,
        qty,
        reasonCode: rMeta.code,
        reason: rMeta.label,
        notes,
        operator: user?.name || 'Maria Confeiteira',
        cost,
        date: isoToday()
      });
      state.ledger.push({
        id: makeId(),
        kind: 'expense',
        description: `${rMeta.short}: ${product.name} (-${formatComfortStock(qty, product.unit)} · Lote ${lotCode})`,
        amount: cost,
        dueDate: isoToday(),
        paid: true,
        source: 'Perda'
      });
      recordAuditLog('Inventário & Perdas', 'Baixa Rápida de Perda / Descarte', `${product.name}: -${formatComfortStock(qty, product.unit)} (Lote ${lotCode} · ${rMeta.short} · ${money(cost)}).`, false);
      showNotice(`Baixa registrada! -${formatComfortStock(qty, product.unit)} de "${product.name}" (Lote ${lotCode}) lançada em "${rMeta.short}" (${money(cost)} no DRE).`);
      inventoryUiState.activeTab = 'quick_loss';
      activePage = 'losses';
    } else if (form.id === 'inv-add-extra-item-form') {
      const prod = currentProduct(value('productId'));
      if (!prod) throw new Error('Selecione um produto válido.');
      const lines = ensureBlindSectorLines(inventoryUiState.selectedSectorId);
      if (!lines.some((l) => l.productId === prod.id)) {
        lines.push(buildBlindLineForProduct(prod, inventoryUiState.selectedSectorId));
      }
      inventoryUiState.showAddExtraModal = false;
      showNotice(`Item "${prod.name}" adicionado à Folha de Contagem Cega do setor!`);
      activePage = 'losses';
    } else if (form.id === 'inv-homologate-adjustment-form') {
      assertPeriodOpenForDate(isoToday(), 'Homologação de Ajuste de Inventário');
      if (!verifyManagerPinCode(value('managerPin'))) {
        throw new Error('🔐 PIN do Gestor inválido! Ajustes de inventário que impactam o Kardex e o DRE exigem autorização do Gestor (padrão demo: 1234).');
      }
      const session = (state.inventorySessions || []).find((s) => s.id === (value('sessionId') || inventoryUiState.selectedSessionId)) || (state.inventorySessions || [])[0];
      const line = session?.lines?.find((l) => l.id === (value('lineId') || inventoryUiState.adjustingLineId)) || session?.lines?.find((l) => !l.adjusted && Math.abs(l.diffQty) > 0.001);
      if (!session || !line) throw new Error('Linha de conciliação não encontrada.');
      const prod = currentProduct(line.productId);
      const rMeta = getLossReasonMeta(value('reasonCode') || '02');

      if (prod && Math.abs(line.diffQty) > 0.001) {
        prod.stock = Math.max(0, Number(line.countedQty) || 0);
        recordLocalMovement(prod, Number(line.diffQty), 'inventory_adjustment', `Conciliação ${session.code} · ${rMeta.label}`, {
          commercialUnit: 'Contagem Cega Homologada',
          commercialQty: 1,
          commercialUnitValue: Math.abs(line.financialImpact),
          factorUsed: Math.abs(line.diffQty),
          baseUnit: prod.unit,
          baseQty: line.diffQty,
          baseUnitCost: line.unitCost || computeBaseUnitCost(prod),
          operator: user?.name || 'Gestor Auditor'
        });
      }

      if (line.diffQty < 0) {
        const lossAmount = Math.abs(Number(line.financialImpact) || 0);
        state.losses.push({
          id: makeId(),
          productId: line.productId,
          lotCode: line.lotCode || 'INV',
          qty: Math.abs(line.diffQty),
          reasonCode: rMeta.code,
          reason: rMeta.label,
          notes: `Ajuste homologado na sessão ${session.code} (${line.diffCommercialHint || 'Contagem Cega'})`,
          operator: session.operator || 'Auditoria',
          cost: lossAmount,
          date: isoToday()
        });
        state.ledger.push({
          id: makeId(),
          kind: 'expense',
          description: `Ajuste Inventário ${session.code} · ${prod?.name || 'Item'} (${rMeta.short})`,
          amount: lossAmount,
          dueDate: isoToday(),
          paid: true,
          source: 'Ajuste Inventário'
        });
      }

      line.adjusted = true;
      line.reasonCode = rMeta.code;
      line.reasonLabel = rMeta.label;
      if (session.lines.every((l) => l.adjusted || Math.abs(l.diffQty) <= 0.001)) {
        session.status = 'homologated';
      }
      recordAuditLog('Inventário Cego', 'Homologação de Ajuste de Estoque', `Sessão ${session.code}: "${prod?.name || 'Item'}" ajustado (${line.diffQty > 0 ? '+' : ''}${line.diffQty} ${line.uep} · Impacto ${money(line.financialImpact)} · ${rMeta.short}).`, true);
      inventoryUiState.adjustingLineId = '';
      showNotice(`Ajuste de estoque homologado com PIN do Gestor! Saldo de "${prod?.name || 'Item'}" atualizado para ${number(line.countedQty, 0)} ${line.uep} e gravado na Auditoria.`);
      inventoryUiState.activeTab = 'conciliation';
      activePage = 'losses';
    } else if (form.id === 'kitchen-express-form') {
      const op = value('operation') || expressUiState.operation || 'finish_pan';
      const prod = currentProduct(value('productId') || expressUiState.productId);
      if (!prod) throw new Error('Selecione o item da operação rápida.');
      const uKey = value('unitKey') || expressUiState.unitKey || 'uep';
      const factor = uKey.startsWith('pkg:') ? Math.max(1, Number(uKey.split(':')[1]) || 1) : 1;
      const inputQty = Math.max(0.01, Number(value('qty')) || Number(expressUiState.qty) || 1);
      const baseQty = Number((inputQty * factor).toFixed(2));
      const destOrReason = value('destOrReason') || expressUiState.destOrReason || 'Câmara Fria A';
      const yymmdd = isoToday().replace(/-/g, '').slice(2);

      if (op === 'quick_loss') {
        const rMeta = getLossReasonMeta(destOrReason);
        const baseCost = costPerUnit(prod.id) || computeBaseUnitCost(prod);
        const cost = Number((baseCost * baseQty).toFixed(2));
        updateProductStock(prod.id, -baseQty, rMeta.code === '06' ? 'tasting_out' : 'loss', `Kitchen Express · ${rMeta.label}`, {
          commercialUnit: prod.unit,
          commercialQty: baseQty,
          commercialUnitValue: baseCost,
          factorUsed: 1,
          baseUnit: prod.unit,
          baseQty: -baseQty,
          baseUnitCost: baseCost,
          operator: expressUiState.operator
        });
        state.losses.push({
          id: makeId(),
          productId: prod.id,
          lotCode: `EXP-${yymmdd}`,
          qty: baseQty,
          reasonCode: rMeta.code,
          reason: rMeta.label,
          notes: 'Lançamento rápido via Kitchen Express (Modo Bancada)',
          operator: expressUiState.operator,
          cost,
          date: isoToday()
        });
        state.ledger.push({
          id: makeId(),
          kind: 'expense',
          description: `Express Perda (${rMeta.short}): ${prod.name}`,
          amount: cost,
          dueDate: isoToday(),
          paid: true,
          source: 'Perda'
        });
        showNotice(`⚡ Baixa Express concluída! -${formatComfortStock(baseQty, prod.unit)} de "${prod.name}" lançada no DRE (${rMeta.short} · ${money(cost)}).`);
      } else if (op === 'finish_pan') {
        const lotCode = `L-${yymmdd}-${String((state.printedLabels?.length || 0) + 1).padStart(2, '0')}`;
        const shelfDays = destOrReason.includes('Freezer') ? 30 : destOrReason.includes('Bancada') ? 3 : (Number(prod.shelfLifeDays) || 5);
        const expIso = addDays(isoToday(), shelfDays);
        const baseCost = costPerUnit(prod.id) || computeBaseUnitCost(prod);

        updateProductStock(prod.id, baseQty, 'production_in', `Kitchen Express Panela · Lote ${lotCode} (${destOrReason})`, {
          commercialUnit: 'Panela / Batelada Express',
          commercialQty: inputQty,
          commercialUnitValue: baseCost * factor,
          factorUsed: factor,
          baseUnit: prod.unit,
          baseQty,
          baseUnitCost: baseCost,
          operator: expressUiState.operator
        });
        if (!Array.isArray(state.stockLots)) state.stockLots = [];
        state.stockLots.unshift({
          id: makeId(),
          productId: prod.id,
          lotCode,
          sourceType: 'production',
          entryDate: isoToday(),
          expiryDate: expIso,
          qtyBase: baseQty,
          baseUnit: prod.unit,
          note: `Kitchen Express · Destino: ${destOrReason}`
        });

        const newLbl = {
          id: makeId(),
          layoutId: 'layout-anvisa-60x40',
          sourceType: 'production',
          productId: prod.id,
          productCode9: formatProductCode9(ensureProductCode(prod)),
          productName: prod.name,
          supplierLot: lotCode,
          subLotCode: lotCode,
          qtyFormatted: formatComfortStock(baseQty, prod.unit),
          receivedDate: isoToday(),
          openedDate: isoToday(),
          originalExpiryDate: expIso,
          secondaryExpiryDate: expIso,
          temperatureBand: deriveTemperatureBand(destOrReason, prod),
          allergensText: deriveProductAllergenBanner(prod),
          storageLocation: destOrReason,
          operator: expressUiState.operator,
          copies: 1
        };
        if (!Array.isArray(state.printedLabels)) state.printedLabels = [];
        state.printedLabels.unshift(newLbl);
        expressUiState.lastGeneratedLabelId = newLbl.id;
        openPrintWindowForLabels([newLbl]);
        showNotice(`⚡ Panela finalizada! +${formatComfortStock(baseQty, prod.unit)} de "${prod.name}" (Lote ${lotCode} · Validade ${friendlyDate(expIso)}) entrou no estoque e etiqueta RDC 216 enviada p/ impressão!`);
      } else {
        const secDays = destOrReason.includes('+30d') ? 30 : destOrReason.includes('+15d') ? 15 : 5;
        const activeLot = (state.stockLots || []).find((l) => l.productId === prod.id);
        const origExp = activeLot?.expiryDate || addDays(isoToday(), 180);
        const secExp = computeSecondaryAnvisaExpiry(isoToday(), secDays, origExp);
        const subLotCode = `FRAC-${yymmdd}-${String((state.printedLabels?.length || 0) + 1).padStart(2, '0')}`;

        recordLocalMovement(prod, 0, 'internal_fractioning', `Kitchen Express Abertura Pacote · Sub-lote ${subLotCode} (${destOrReason})`, {
          commercialUnit: 'Abertura / Fracionamento ANVISA',
          commercialQty: 1,
          commercialUnitValue: 0,
          factorUsed: baseQty,
          baseUnit: prod.unit,
          baseQty,
          baseUnitCost: computeBaseUnitCost(prod),
          operator: expressUiState.operator
        });

        const newLbl = {
          id: makeId(),
          layoutId: 'layout-anvisa-60x40',
          sourceType: 'fractioning',
          productId: prod.id,
          productCode9: formatProductCode9(ensureProductCode(prod)),
          productName: prod.name,
          supplierLot: activeLot?.lotCode || `FORN-${yymmdd}`,
          subLotCode,
          qtyFormatted: formatComfortStock(baseQty, prod.unit),
          receivedDate: activeLot?.entryDate || isoToday(),
          openedDate: isoToday(),
          originalExpiryDate: origExp,
          secondaryExpiryDate: secExp,
          temperatureBand: deriveTemperatureBand(destOrReason, prod),
          allergensText: deriveProductAllergenBanner(prod),
          storageLocation: destOrReason,
          operator: expressUiState.operator,
          copies: 1
        };
        if (!Array.isArray(state.printedLabels)) state.printedLabels = [];
        state.printedLabels.unshift(newLbl);
        expressUiState.lastGeneratedLabelId = newLbl.id;
        openPrintWindowForLabels([newLbl]);
        showNotice(`⚡ Pacote aberto e rastreado! Sub-lote ${subLotCode} (Validade ANVISA pós-abertura: ${friendlyDate(secExp)}) gerado e etiqueta enviada p/ impressão!`);
      }
      if (op === 'quick_loss') {
        recordAuditLog('Kitchen Express', 'Baixa Rápida de Bancada', `${prod.name}: -${formatComfortStock(baseQty, prod.unit)} (${destOrReason}).`, false);
      }
      if (isOfflineActive()) {
        enqueueOfflineOperation('Kitchen Express (Bancada)', `EXP-${yymmdd}-${String((state.offlineSyncQueue?.length || 0) + 1).padStart(2, '0')}`, `${op === 'finish_pan' ? 'Panela finalizada' : op === 'quick_loss' ? 'Perda registrada' : 'Pacote aberto'}: ${prod.name} (${formatComfortStock(baseQty, prod.unit)})`);
      }
      activePage = 'express';
    } else if (form.id === 'pos-checkout-form') {
      assertPeriodOpenForDate(isoToday(), 'Faturamento de Pedido de Venda (PV)');
      if (!posUiState.cart.length) throw new Error('Adicione ao menos um item do cardápio (04, 05, 06 ou 10) ao carrinho.');
      const channel = value('posChannel') || posUiState.channel || 'Balcão';
      const isFuture = channel === 'Encomenda Futura';
      const saleProfile = value('saleProfile') || posUiState.saleProfile || 'standard';
      const customerName = value('customerName') || posUiState.customerName || (isFuture ? '' : 'Consumidor Final');
      const customerDoc = value('customerDoc') || posUiState.customerDoc || '';
      const fiscalChoice = saleProfile === 'direct_no_nf' ? 'receipt_only' : (value('posFiscalChoice') || posUiState.fiscalChoice || 'receipt_only');

      if ((isFuture || posUiState.attachedComodato || fiscalChoice === 'pending_nfe') && (!customerName || customerName === 'Consumidor Final')) {
        throw new Error('Selecione um cliente cadastrado para Encomenda Futura, Comodato (11) ou Faturamento NF-e.');
      }

      const totals = computeCartTotals();
      if (posUiState.paymentCondition !== 'term_b2b' && totals.paidNow + 0.01 < totals.dueNow) {
        throw new Error(`O valor informado nos meios de pagamento (${money(totals.paidNow)}) é menor que o exigido agora (${money(totals.dueNow)}).`);
      }

      // Validate immediate stock for 05 (Revenda) and 04/06 when NOT future order
      if (!isFuture) {
        for (const cLine of posUiState.cart) {
          const prod = currentProduct(cLine.productId);
          if (!prod) continue;
          const tCode = String(prod.typeCode || productKindMeta(prod.kind).code || '04').padStart(2, '0');
          if (tCode === '05' && Number(prod.stock) < Number(cLine.qty)) {
            throw new Error(`Saldo insuficiente para revenda 1:1 de "${prod.name}". Disponível: ${formatComfortStock(prod.stock, prod.unit)}.`);
          }
          if (tCode === '06' && Array.isArray(prod.kitComponents)) {
            for (const comp of prod.kitComponents) {
              const child = currentProduct(comp.productId);
              const req = Number(comp.qty) * Number(cLine.qty);
              if (child && child.movesStock !== false && Number(child.stock) < req) {
                throw new Error(`Saldo insuficiente do componente "${child.name}" p/ montar o Kit "${prod.name}". Necessário: ${req} ${child.unit}.`);
              }
            }
          }
        }
      }

      const codes = nextPvSequenceCodes();
      const pvItems = [];
      const stockNotes = [];
      let linkedOpCode = '';

      // Track 1: Stock FEFO / Kit Explosion / PCP Queue
      posUiState.cart.forEach((cLine) => {
        const prod = currentProduct(cLine.productId);
        if (!prod) return;
        const code9 = formatProductCode9(ensureProductCode(prod));
        const tCode = String(prod.typeCode || productKindMeta(prod.kind).code || '04').padStart(2, '0');
        const qty = Number(cLine.qty) || 1;
        const unitPrice = Number(cLine.unitPrice) || Number(prod.suggestedPrice) || 0;
        const fefoLot = suggestFefoLotLabelForProduct(prod);

        pvItems.push({
          productId: prod.id,
          code9,
          name: prod.shortAlias || prod.name,
          typeCode: tCode,
          qty,
          unitPrice,
          subtotal: Number((qty * unitPrice).toFixed(2)),
          fefoLot
        });

        if (tCode === '10') return; // Service: zero stock impact

        if (isFuture && (tCode === '04' || tCode === '06') && Number(prod.stock || 0) < qty) {
          if (!Array.isArray(state.pcpQueue)) state.pcpQueue = [];
          const rec = (state.recipes || []).find((r) => r.productId === prod.id) || state.recipes[0];
          const opCode = `OP-${String(135 + state.pcpQueue.length).padStart(5, '0')}`;
          linkedOpCode = linkedOpCode || opCode;
          state.pcpQueue.unshift({
            id: makeId(),
            code: opCode,
            recipeId: rec?.id || '',
            productId: prod.id,
            productName: `${prod.name} — Encomenda ${codes.pvCode} (${customerName})`,
            demandUnits: tCode === '06' ? qty * 50 : qty,
            originLabel: `Encomenda ${codes.pvCode}`,
            deliveryLabel: `${friendlyDate(posUiState.deliveryDateIso || addDays(isoToday(), 2))} às ${posUiState.deliveryTimeStr || '14:00'}`,
            responsible: 'Equipe Confeitaria',
            lotCode: `L-ENC-${codes.seqNum}`,
            status: 'open'
          });
          stockNotes.push(`${opCode} aberta no PCP`);
        } else if (tCode === '06' && Array.isArray(prod.kitComponents) && prod.kitComponents.length) {
          prod.kitComponents.forEach((comp) => {
            const child = currentProduct(comp.productId);
            if (!child || child.movesStock === false) return;
            const needed = Number(comp.qty) * qty;
            updateProductStock(child.id, -needed, 'sale', `Explosão Kit ${prod.name} (${codes.pvCode})`, {
              commercialUnit: 'Kit Virtual (06)',
              commercialQty: qty,
              commercialUnitValue: unitPrice,
              factorUsed: Number(comp.qty),
              baseUnit: child.unit,
              baseQty: -needed,
              baseUnitCost: computeBaseUnitCost(child),
              operator: state.cashShift?.operator || 'Caixa'
            });
          });
          stockNotes.push(`Kit ${prod.shortAlias || prod.name} explodido`);
        } else if (prod.movesStock !== false) {
          const deductQty = Math.min(Number(prod.stock) || qty, qty);
          if (Number(prod.stock) >= deductQty && deductQty > 0) {
            updateProductStock(prod.id, -deductQty, 'sale', `Venda ${codes.pvCode} · Lote ${fefoLot}`, {
              commercialUnit: prod.unit,
              commercialQty: deductQty,
              commercialUnitValue: unitPrice,
              factorUsed: 1,
              baseUnit: prod.unit,
              baseQty: -deductQty,
              baseUnitCost: computeBaseUnitCost(prod),
              operator: state.cashShift?.operator || 'Caixa'
            });
            const activeLot = (state.stockLots || []).find((l) => l.productId === prod.id && Number(l.qtyBase) > 0);
            if (activeLot) activeLot.qtyBase = Math.max(0, Number(activeLot.qtyBase) - deductQty);
            stockNotes.push(`${deductQty}× ${prod.shortAlias || prod.name} baixado FEFO`);
          } else if (!isFuture) {
            // Auto-open OP if finished product had 0 ready stock
            if (!Array.isArray(state.pcpQueue)) state.pcpQueue = [];
            const opCode = `OP-${String(135 + state.pcpQueue.length).padStart(5, '0')}`;
            linkedOpCode = linkedOpCode || opCode;
            state.pcpQueue.unshift({
              id: makeId(),
              code: opCode,
              recipeId: (state.recipes || []).find((r) => r.productId === prod.id)?.id || '',
              productId: prod.id,
              productName: `${prod.name} — Demanda ${codes.pvCode}`,
              demandUnits: qty,
              originLabel: codes.pvCode,
              deliveryLabel: 'Hoje (Urgente PDV)',
              responsible: 'Equipe Confeitaria',
              lotCode: `L-PDV-${codes.seqNum}`,
              status: 'open'
            });
            stockNotes.push(`Sem saldo pronto → ${opCode} enviada ao PCP`);
          }
        }
      });

      // Comodato (11) Custody Outbound
      let comodatoRecord = null;
      if (posUiState.attachedComodato) {
        const cp = currentProduct(posUiState.attachedComodato.productId);
        if (cp) {
          const cQty = Math.max(1, Number(posUiState.attachedComodato.qty) || 1);
          updateProductStock(cp.id, -cQty, 'loan_out', `Saída Comodato (11) vinculada ao ${codes.pvCode}`, {
            commercialUnit: 'Comodato Retornável',
            commercialQty: cQty,
            commercialUnitValue: 0,
            factorUsed: 1,
            baseUnit: cp.unit || 'un',
            baseQty: -cQty,
            baseUnitCost: computeBaseUnitCost(cp),
            operator: state.cashShift?.operator || 'Caixa'
          });
          cp.loanedOutQty = (Number(cp.loanedOutQty) || 0) + cQty;
          comodatoRecord = {
            productId: cp.id,
            code9: formatProductCode9(ensureProductCode(cp)),
            name: cp.name,
            qty: cQty,
            returnDueDate: posUiState.attachedComodato.returnDueDate || addDays(isoToday(), 2),
            returned: false
          };
          stockNotes.push(`1 Comodato (${cp.shortAlias || cp.name}) em aberto`);
        }
      }

      // Track 2: Financial Split & Accounts Receivable
      const recordedPayments = posUiState.paymentCondition === 'term_b2b'
        ? []
        : posUiState.splitPayments.map((sp) => {
          const meta = getPosPaymentMeta(sp.method);
          const rawAmt = Math.max(0, Number(sp.amount) || 0);
          const effectiveAmt = sp.method === 'cash' && totals.changeAmount > 0
            ? Math.max(0, Number((rawAmt - totals.changeAmount).toFixed(2)))
            : rawAmt;
          const feeAmount = Number(((effectiveAmt * meta.feeRate) / 100).toFixed(2));
          return {
            method: sp.method,
            label: meta.label,
            amount: effectiveAmt,
            feeRate: meta.feeRate,
            feeAmount,
            netAmount: Number((effectiveAmt - feeAmount).toFixed(2)),
            settlement: meta.settlement
          };
        }).filter((p) => p.amount > 0);

      if (totals.netNow > 0) {
        state.ledger.push({
          id: makeId(),
          kind: 'income',
          pvCode: codes.pvCode,
          description: `Recebimento ${codes.pvCode} (${customerName} · ${recordedPayments.map((p) => p.label.split(' ')[0]).join('+')} · Bruto ${money(totals.effectivePaidTowardsOrder)})`,
          amount: totals.netNow,
          dueDate: isoToday(),
          paid: true,
          source: 'Venda'
        });
      }
      if (totals.remainingAmount > 0.01) {
        state.ledger.push({
          id: makeId(),
          kind: 'income',
          pvCode: codes.pvCode,
          description: `Saldo a Receber ${codes.pvCode} (${customerName} · ${posUiState.paymentCondition === 'deposit_50' ? '50% na Entrega' : 'Faturado a Prazo'})`,
          amount: totals.remainingAmount,
          dueDate: isFuture ? (posUiState.deliveryDateIso || addDays(isoToday(), 2)) : addDays(isoToday(), 15),
          paid: false,
          source: 'Contas a Receber PV'
        });
      }

      // Track 3: Fiscal Document Status
      const fiscalKey = fiscalChoice === 'nfce_now'
        ? `3526 1214 5585 0001 9065 0010 0000 ${codes.seqNum} 1928 3746 10`
        : '';
      const fiscalDocLabel = fiscalChoice === 'nfce_now'
        ? `NFC-e #00${codes.seqNum} Autorizada SEFAZ${customerDoc ? ` (Doc: ${customerDoc})` : ''}`
        : fiscalChoice === 'pending_nfe'
          ? 'Aguardando Faturamento NF-e Posterior (Puxar pelo código PV)'
          : `Recibo #${codes.receiptNumber} gerado — Sem documento SEFAZ vinculado`;

      const newPv = {
        id: makeId(),
        code: codes.pvCode,
        receiptNumber: codes.receiptNumber,
        createdAt: `${friendlyDate(isoToday())} - Agora`,
        dateIso: isoToday(),
        channel,
        saleProfile,
        isFutureOrder: isFuture,
        deliveryDateIso: isFuture ? (posUiState.deliveryDateIso || addDays(isoToday(), 2)) : isoToday(),
        deliveryDateTime: isFuture ? `${friendlyDate(posUiState.deliveryDateIso || addDays(isoToday(), 2))} às ${posUiState.deliveryTimeStr || '14:00'}` : 'Imediata',
        customerName,
        customerDoc,
        items: pvItems,
        comodato: comodatoRecord,
        subtotal: totals.subtotal,
        discount: totals.discount,
        total: totals.total,
        paymentCondition: posUiState.paymentCondition,
        paidAmount: totals.effectivePaidTowardsOrder,
        remainingAmount: totals.remainingAmount,
        feeTotal: totals.feeTotal,
        netAmount: totals.netNow,
        payments: recordedPayments,
        stockProcessed: true,
        financeProcessed: true,
        stockTrackStatus: linkedOpCode ? 'pcp_queued' : 'fefo_deducted',
        stockTrackSummary: stockNotes.join('; ') || 'Serviço faturado (sem estoque físico)',
        linkedOpCode,
        dispatchStatus: isFuture ? 'scheduled' : 'separating',
        dispatchPackProductId: 'packaging-sacola-kraft',
        dispatchPackLabel: '1x Sacola Kraft M (07.00.00050)',
        fiscalStatus: fiscalChoice === 'nfce_now' ? 'nfce_issued' : fiscalChoice,
        fiscalKey,
        fiscalDocLabel,
        canceled: false
      };

      if (!Array.isArray(state.salesOrders)) state.salesOrders = [];
      state.salesOrders.unshift(newPv);

      // Sync summary entry in state.orders for Dashboard KPIs
      state.orders.unshift({
        id: makeId(),
        pvCode: newPv.code,
        customer: customerName,
        productId: pvItems[0]?.productId || 'finished-brigadeiro-pote-3un',
        qty: pvItems.reduce((s, i) => s + i.qty, 0),
        total: newPv.total,
        date: isoToday(),
        deliveryDate: newPv.deliveryDateIso,
        status: isFuture ? 'kitchen' : 'ready',
        channel,
        allergy: ''
      });

      if (isOfflineActive()) {
        if (newPv.fiscalStatus === 'nfce_issued') {
          newPv.fiscalDocLabel = 'Contingência Offline NFC-e (tpEmis=9) — Aguardando Transmissão SEFAZ';
        }
        enqueueOfflineOperation('Venda PDV (Contingência)', newPv.code, `${newPv.customerName} · Total ${money(newPv.total)} (${newPv.fiscalStatus === 'nfce_issued' ? 'NFC-e em Contingência' : 'Recibo Local'})`);
      }
      posUiState.attachedComodato = null;
      posUiState.discount = 0;
      posUiState.inspectingReceiptPvId = newPv.id;
      posUiState.activeTab = 'pv_center';
      showNotice(`Pedido ${newPv.code} concluído${isOfflineActive() ? ' [GRAVADO NA FILA OFFLINE PWA]' : ''}! Estoque/PCP processado, líquido ${money(newPv.netAmount)} registrado no caixa e ${isFuture ? 'encomenda agendada' : 'enviado p/ Expedição KDS'}!`);
      activePage = 'pos';
    } else if (form.id === 'pos-drawer-movement-form') {
      const mType = value('movementType') === 'bleed' ? 'bleed' : 'supply';
      const amt = Math.max(0.01, Number(value('amount')) || 0);
      const noteText = value('note') || (mType === 'supply' ? 'Suprimento de troco' : 'Sangria p/ cofre');
      if (!state.cashShift) state.cashShift = initialData(true).cashShift;
      if (!Array.isArray(state.cashShift.drawerMovements)) state.cashShift.drawerMovements = [];
      state.cashShift.drawerMovements.push({
        id: makeId(),
        type: mType,
        amount: amt,
        note: noteText,
        time: 'Agora',
        operator: state.cashShift.operator || user?.name || 'Ana Caixa'
      });
      posUiState.showDrawerModal = '';
      showNotice(`${mType === 'supply' ? 'Suprimento' : 'Sangria'} de ${money(amt)} registrado na gaveta do Turno #${state.cashShift.shiftNumber}!`);
      posUiState.activeTab = 'treasury';
      activePage = 'pos';
    } else if (form.id === 'pos-close-shift-form') {
      const counted = Math.max(0, Number(value('countedCash')) || 0);
      const summary = computeShiftSummaryMatrix();
      const diff = Number((counted - summary.expectedCashInDrawer).toFixed(2));
      const oldNum = state.cashShift?.shiftNumber || 18;
      if (!Array.isArray(state.cashShift.closedHistory)) state.cashShift.closedHistory = [];
      state.cashShift.closedHistory.unshift({
        shiftNumber: oldNum,
        closedAt: friendlyDate(isoToday()),
        expectedCash: summary.expectedCashInDrawer,
        countedCash: counted,
        diff,
        grossTotal: summary.totals.gross,
        netTotal: summary.totals.net
      });
      state.cashShift.shiftNumber = oldNum + 1;
      state.cashShift.openedAt = `${friendlyDate(isoToday())} - Novo Turno`;
      state.cashShift.baselineSales = [];
      state.cashShift.drawerMovements = [
        { id: makeId(), type: 'opening', amount: state.cashShift.openingFloat || 150, note: `Abertura automática do Turno #${oldNum + 1}`, time: 'Agora', operator: state.cashShift.operator }
      ];
      posUiState.showDrawerModal = '';
      showNotice(`Turno #${oldNum} encerrado e conferido (Gaveta contada: ${money(counted)} · Diferença: ${money(diff)})! Turno #${oldNum + 1} iniciado.`);
      posUiState.activeTab = 'treasury';
      activePage = 'pos';
    } else if (form.id === 'pos-form') {
      const product = currentProduct(value('productId'));
      const qty = Number(value('qty'));
      const price = Number(value('price'));
      if (!product || qty <= 0 || price < 0) throw new Error('Confira o produto, a quantidade e o preço.');
      const presentations = ensureSalePresentations(product);
      const pres = presentations.find((p) => p.id === value('presentationId')) || presentations[0] || { label: product.unit, factor: 1, mode: 'direct' };
      const factorUsed = Number(pres.factor) > 0 ? Number(pres.factor) : 1;
      const totalBaseNeeded = qty * factorUsed;
      const deductionMode = value('deductionMode') || 'auto';
      const isTasting = deductionMode === 'tasting';
      const recipe = state.recipes.find((r) => r.productId === product.id);

      if ((product.kind === 'virtual_kit' || product.isVirtualKit || pres.mode === 'virtual_kit') && Array.isArray(product.kitComponents) && product.kitComponents.length) {
        product.kitComponents.forEach((comp) => {
          const child = currentProduct(comp.productId);
          const neededChild = Number(comp.qty) * qty;
          if (!child || (child.movesStock !== false && Number(child.stock) < neededChild)) {
            throw new Error(`Estoque insuficiente do componente "${child?.name || 'item'}" para montar o Kit/Combo "${product.name}". Necessário: ${formatComfortStock(neededChild, child?.unit)}.`);
          }
        });
        product.kitComponents.forEach((comp) => {
          const child = currentProduct(comp.productId);
          const neededChild = Number(comp.qty) * qty;
          const childCost = computeBaseUnitCost(child);
          updateProductStock(child.id, -neededChild, isTasting ? 'tasting_out' : 'sale', `${isTasting ? 'Degustação/Cortesia' : 'Venda Kit/Combo'} (${product.name} · ${qty}× ${pres.label})`, {
            commercialUnit: pres.label,
            commercialQty: qty,
            commercialUnitValue: isTasting ? 0 : price,
            factorUsed: Number(comp.qty),
            baseUnit: child.unit,
            baseQty: -neededChild,
            baseUnitCost: childCost
          });
        });
      } else if (product.isReturnableLoan || product.flowCode === '08' || pres.mode === 'loan_return') {
        const baseCost = computeBaseUnitCost(product);
        updateProductStock(product.id, -totalBaseNeeded, 'loan_out', `Saída em Locação/Comodato (${qty}× ${pres.label} c/ retorno previsto)`, {
          commercialUnit: pres.label,
          commercialQty: qty,
          commercialUnitValue: price,
          factorUsed,
          baseUnit: product.unit,
          baseQty: -totalBaseNeeded,
          baseUnitCost: baseCost
        });
        product.loanedOutQty = (Number(product.loanedOutQty) || 0) + totalBaseNeeded;
        product.custodyStatus = `${Math.max(0, Number(product.stock) || 0)} Disponíveis · ${product.loanedOutQty} Com Cliente (Em Evento)`;
      } else if (product.movesStock !== false) {
        const shouldExplodeRecipe = (deductionMode === 'recipe' && recipe) ||
          (deductionMode === 'auto' && Number(product.stock) < totalBaseNeeded && recipe);
        if (shouldExplodeRecipe) {
          const recipeYield = Number(recipe.yieldQty) || 1;
          const multiplier = totalBaseNeeded / recipeYield;
          recipe.items.forEach((item) => {
            const ing = currentProduct(item.productId);
            const neededIngBase = Number(item.qty) * multiplier;
            if (!ing || (ing.movesStock !== false && Number(ing.stock) < neededIngBase)) {
              throw new Error(`Estoque insuficiente do insumo ${ing?.name || 'item'} para explosão da ficha técnica. Necessário: ${formatComfortStock(neededIngBase, ing?.unit)}.`);
            }
          });
          recipe.items.forEach((item) => {
            const ing = currentProduct(item.productId);
            const neededIngBase = Number(item.qty) * multiplier;
            const ingCost = computeBaseUnitCost(ing);
            updateProductStock(ing.id, -neededIngBase, isTasting ? 'tasting_out' : 'sale', `${isTasting ? 'Degustação/Cortesia' : 'Venda PDV'} (Explosão Receita ${product.name} · ${qty}× ${pres.label})`, {
              commercialUnit: pres.label,
              commercialQty: qty,
              commercialUnitValue: isTasting ? 0 : price,
              factorUsed: Number((neededIngBase / qty).toFixed(3)),
              baseUnit: ing.unit,
              baseQty: -neededIngBase,
              baseUnitCost: ingCost
            });
          });
        } else {
          const baseCost = costPerUnit(product.id) || computeBaseUnitCost(product);
          updateProductStock(product.id, -totalBaseNeeded, isTasting ? 'tasting_out' : 'sale', `${isTasting ? 'Degustação / Cortesia (Marketing)' : 'Venda no PDV'} (${qty}× ${pres.label})`, {
            commercialUnit: pres.label,
            commercialQty: qty,
            commercialUnitValue: isTasting ? 0 : price,
            factorUsed,
            baseUnit: product.unit,
            baseQty: -totalBaseNeeded,
            baseUnitCost: baseCost
          });
        }
      }
      const customer = value('customer') || 'Venda balcão';
      const person = state.people.find((item) => item.name === customer);
      const total = isTasting ? 0 : (qty * price);
      const itemCostTotal = (costPerUnit(product.id) || computeBaseUnitCost(product)) * totalBaseNeeded;
      state.orders.push({ id: makeId(), customer, productId: product.id, qty, total, date: isoToday(), deliveryDate: isoToday(), status: 'delivered', channel: isTasting ? 'Degustação / Cortesia' : 'Balcão', allergy: person?.allergies || '' });
      if (isTasting) {
        state.ledger.push({ id: makeId(), kind: 'expense', description: `Custo Marketing (Degustação/Cortesia) · ${qty}× ${product.name} (${pres.label})`, amount: Number(itemCostTotal.toFixed(2)) || 1, dueDate: isoToday(), paid: true, source: 'Marketing / Degustação' });
      } else {
        state.ledger.push({ id: makeId(), kind: 'income', description: `Venda balcão · ${qty}× ${product.name} (${pres.label})`, amount: total, dueDate: value('payment') === 'credit' ? addDays(isoToday(), state.settings.cardSettlementDays) : isoToday(), paid: value('payment') !== 'credit', source: 'Venda' });
      }
      activePage = 'pos';
    } else if (form.id === 'movement-form') {
      const product = currentProduct(value('productId'));
      if (!product) throw new Error('Produto não encontrado.');
      const type = value('type');
      let delta;
      let movementType;
      let snapshot;
      if (type === 'receipt') {
        const purchaseQuantity = Number(value('purchaseQuantity'));
        const factorUsed = Number(value('factorUsed')) || Number(product.conversion) || 1;
        const totalItemValue = Number(value('totalItemValue'));
        const commercialUnit = value('commercialUnit') || product.purchaseUnit || product.unit;
        if (!Number.isFinite(purchaseQuantity) || purchaseQuantity <= 0) throw new Error('Informe uma quantidade comercial comprada válida.');
        if (!Number.isFinite(factorUsed) || factorUsed <= 0) throw new Error('Informe um fator de entrada válido.');
        if (!Number.isFinite(totalItemValue) || totalItemValue < 0) throw new Error('Informe o Valor Total do item na NF.');

        delta = purchaseQuantity * factorUsed;
        const baseUnitCost = delta > 0 ? Number((totalItemValue / delta).toFixed(6)) : 0;
        const commercialUnitValue = Number((totalItemValue / purchaseQuantity).toFixed(4));

        const prevStock = Math.max(0, Number(product.stock) || 0);
        const prevBaseCost = computeBaseUnitCost(product);
        const newTotalBase = prevStock + delta;
        product.baseUnitCost = newTotalBase > 0 && prevStock > 0 && prevBaseCost > 0
          ? Number((((prevStock * prevBaseCost) + totalItemValue) / newTotalBase).toFixed(6))
          : baseUnitCost;
        product.purchasePrice = commercialUnitValue;
        product.conversion = factorUsed;
        movementType = 'receipt';
        const supplierExpiryDate = value('expiryDate');
        if (supplierExpiryDate && product.controlsFefo !== false) {
          if (!Array.isArray(state.stockLots)) state.stockLots = [];
          state.stockLots.push({
            id: makeId(),
            productId: product.id,
            lotCode: value('lotCode') || `FORN-${isoToday().replace(/-/g, '')}`,
            sourceType: 'purchase',
            entryDate: isoToday(),
            expiryDate: supplierExpiryDate,
            qtyBase: delta,
            baseUnit: product.unit,
            note: `Validade do fabricante informada na entrada (${purchaseQuantity}× ${commercialUnit})`
          });
        }
        snapshot = {
          commercialUnit,
          commercialQty: purchaseQuantity,
          commercialUnitValue,
          factorUsed,
          baseUnit: product.unit,
          baseQty: delta,
          baseUnitCost,
          operator: value('operator')
        };
        if (totalItemValue > 0) {
          state.ledger.push({
            id: makeId(),
            kind: 'expense',
            description: `Recebimento de estoque · ${purchaseQuantity}× ${commercialUnit} de ${product.name} (${value('reason')})`,
            amount: totalItemValue,
            dueDate: isoToday(),
            paid: true,
            source: 'Entrada Estoque'
          });
        }
      } else {
        const qty = Number(value('qty'));
        const baseCost = computeBaseUnitCost(product);
        if (type === 'mro_requisition') {
          delta = -qty;
          movementType = 'mro_out';
          state.ledger.push({
            id: makeId(),
            kind: 'expense',
            description: `Despesa Operacional / CIF (Requisição MRO) · ${formatComfortStock(qty, product.unit)} de ${product.name} (${value('reason')})`,
            amount: Number((qty * baseCost).toFixed(2)) || 1,
            dueDate: isoToday(),
            paid: true,
            source: 'Consumo Operacional MRO / CIF'
          });
        } else if (type === 'tasting_sample') {
          delta = -qty;
          movementType = 'tasting_out';
          state.ledger.push({
            id: makeId(),
            kind: 'expense',
            description: `Despesa Comercial / Marketing (Degustação/Cortesia) · ${formatComfortStock(qty, product.unit)} de ${product.name} (${value('reason')})`,
            amount: Number((qty * baseCost).toFixed(2)) || 1,
            dueDate: isoToday(),
            paid: true,
            source: 'Marketing / Degustação'
          });
        } else if (type === 'byproduct_entry') {
          delta = qty;
          movementType = 'byproduct_in';
        } else if (type === 'loan_return') {
          delta = qty;
          movementType = 'loan_return';
          product.loanedOutQty = Math.max(0, (Number(product.loanedOutQty) || 0) - qty);
          product.custodyStatus = `${(Number(product.stock) || 0) + qty} Disponíveis · ${product.loanedOutQty} Com Cliente`;
        } else {
          delta = value('direction') === 'out' ? -qty : qty;
          movementType = delta < 0 ? 'adjustment_out' : 'adjustment_in';
        }
        snapshot = {
          commercialUnit: product.unit,
          commercialQty: qty,
          commercialUnitValue: baseCost,
          factorUsed: 1,
          baseUnit: product.unit,
          baseQty: delta,
          baseUnitCost: baseCost,
          operator: value('operator')
        };
      }
      updateProductStock(product.id, delta, movementType, value('reason'), snapshot);
      activePage = 'movements';
    } else if (form.id === 'order-form') {
      const deliveryDate = value('deliveryDate');
      const dateCount = state.orders.filter((order) => order.deliveryDate === deliveryDate && order.channel === 'Encomenda').length;
      if (dateCount >= Number(state.settings.dailyCapacity)) throw new Error('Capacidade da cozinha atingida para essa data.');
      const qty = Number(value('qty'));
      if (!Number.isInteger(qty) || qty < 1) throw new Error('Informe uma quantidade válida.');
      const customer = value('customer');
      const person = state.people.find((item) => item.name === customer);
      state.orders.push({
        id: makeId(), customer, productId: value('productId'), qty, total: Number(value('total')),
        date: isoToday(), deliveryDate, status: 'kitchen', channel: 'Encomenda', allergy: person?.allergies || ''
      });
      activePage = 'orders';
    } else if (form.id === 'quote-form') {
      const productId = value('productId');
      const qty = Number(value('qty'));
      const cost = costPerUnit(productId) * qty;
      const price = Number(value('price'));
      state.quotes.push({ id: makeId(), event: value('event'), customer: value('customer'), productId, qty, cost, price, margin: price > 0 ? ((price - cost) / price) * 100 : 0 });
      activePage = 'quotes';
    } else if (form.id === 'pricing-form') {
      const productId = value('productId') || pricingUiState.selectedProductId;
      const product = currentProduct(productId);
      const cost = costPerUnit(productId) || computeBaseUnitCost(product);
      const taxPct = Number(value('tax') ?? pricingUiState.taxRatePct ?? 6);
      const cardPct = Number(value('card') ?? pricingUiState.cardFeePct ?? 3.2);
      const marginPct = Number(value('margin') ?? pricingUiState.targetMarginPct ?? 35);
      const packCost = Number(value('packCost') ?? pricingUiState.dispatchPackCost ?? 0.95);
      const denominator = 1 - (taxPct + cardPct + marginPct) / 100;
      if (cost <= 0) throw new Error('Cadastre uma ficha técnica ou custo base antes de calcular o preço.');
      if (denominator <= 0.02) throw new Error('A soma de impostos, taxa de cartão e margem desejada deve ser menor que 98%.');
      const suggestedPrice = Number(((cost + packCost) / denominator).toFixed(2));
      if (product) {
        const oldPrice = Number(product.suggestedPrice || 0);
        product.suggestedPrice = suggestedPrice;
        recordAuditLog('Precificação & PDV', 'Alteração de Preço de Cardápio', `${product.name}: de ${money(oldPrice)} para ${money(suggestedPrice)} (Margem alvo ${marginPct}%).`, false);
      }
      pricingUiState.selectedProductId = productId;
      pricingUiState.targetMarginPct = marginPct;
      pricingUiState.taxRatePct = taxPct;
      pricingUiState.cardFeePct = cardPct;
      pricingUiState.deliveryAppFeePct = Number(value('appFee') ?? pricingUiState.deliveryAppFeePct ?? 18);
      pricingUiState.dispatchPackCost = packCost;
      showNotice(`Preço sugerido de ${money(suggestedPrice)} aplicado ao produto "${product?.name || 'Item'}" no cardápio do PDV!`);
      activePage = 'pricing';
    } else if (form.id === 'fixed-cost-add-form') {
      const nameVal = value('name');
      const amt = Math.max(1, Number(value('monthlyAmount')) || 0);
      if (!nameVal) throw new Error('Informe a descrição do custo fixo.');
      if (!Array.isArray(state.fixedCosts)) state.fixedCosts = [];
      state.fixedCosts.push({ id: makeId(), name: nameVal, monthlyAmount: amt });
      showNotice(`Custo fixo "${nameVal}" (${money(amt)}/mês) incluído no cálculo do Ponto de Equilíbrio!`);
      pricingUiState.activeTab = 'breakeven';
      activePage = 'pricing';
    } else if (form.id === 'ledger-form') {
      const due = value('dueDate') || isoToday();
      assertPeriodOpenForDate(due, 'Lançamento de Título Financeiro');
      const settleDays = Math.max(0, Number(value('settlement')) || 0);
      const settlementDate = settleDays > 0 ? addDays(due, settleDays) : due;
      const kind = value('kind') || 'expense';
      const dreCat = value('dreCategory') || (kind === 'income' ? 'revenue' : 'fixed_expense');
      const amt = Math.max(0.01, Number(value('amount')) || 0);
      state.ledger.push({
        id: makeId(),
        kind,
        dreCategory: dreCat,
        description: value('description') || 'Título Financeiro',
        amount: amt,
        dueDate: due,
        settlementDate,
        paid: false,
        source: kind === 'income' && settleDays > 0 ? `Cartão D+${settleDays}` : 'Manual'
      });
      showNotice(`Título de ${money(amt)} registrado! Provisão de liquidação em ${friendlyDate(settlementDate)} atualizada no DFC Projetado.`);
      activePage = 'payables';
    } else if (form.id === 'partner-payout-form') {
      assertPeriodOpenForDate(isoToday(), 'Remuneração / Retirada de Sócios');
      const dreCat = value('dreCategory') === 'pro_labore' ? 'pro_labore' : 'profit_distribution';
      const amt = Math.max(1, Number(value('amount')) || 0);
      const desc = value('description') || (dreCat === 'pro_labore' ? 'Pró-Labore Sócio' : 'Distribuição de Lucro');
      state.ledger.push({
        id: makeId(),
        kind: 'expense',
        dreCategory: dreCat,
        description: desc,
        amount: amt,
        dueDate: isoToday(),
        settlementDate: isoToday(),
        paid: true,
        source: dreCat === 'pro_labore' ? 'Pró-Labore Sócios' : 'Retirada de Lucro'
      });
      showNotice(`${dreCat === 'pro_labore' ? 'Pró-Labore Operacional (Custo no DRE)' : 'Distribuição de Lucro (Abaixo da linha do DRE)'} de ${money(amt)} registrado!`);
      reportsUiState.activeTab = 'tax_partners';
      activePage = 'reports';
    } else if (form.id === 'partnership-form') {
      state.partnerships.push({ id: makeId(), company: value('company'), contact: value('contact'), type: value('type'), followUp: value('followUp'), stage: 'Lead' });
      activePage = 'partnerships';
    } else {
      return;
    }
    if (saveData()) {
      if (notice?.dataset?.customSet !== '1') {
        showNotice('Alterações salvas somente neste navegador.');
      }
      render(activePage);
    }
  }

  function addDays(date, days) {
    const result = new Date(`${date}T12:00:00`);
    result.setDate(result.getDate() + Number(days || 0));
    return result.toISOString().slice(0, 10);
  }

  function handleChange(target) {
    if (target.id === 'client-type' || target.id === 'person-type') {
      const isCompany = target.value === 'pj';
      const pfBox = document.getElementById('client-pf') || document.getElementById('person-pf');
      const pjBox = document.getElementById('client-pj') || document.getElementById('person-pj');
      const repBox = document.getElementById('client-pj-rep');
      if (pfBox) pfBox.hidden = isCompany;
      if (pjBox) pjBox.hidden = !isCompany;
      if (repBox) repBox.hidden = !isCompany;
      const cpfInput = document.getElementById('cpf');
      const cnpjInput = document.getElementById('cnpj');
      const companyInput = document.getElementById('client-company');
      const repNameInput = document.getElementById('rep-name');
      const repCpfInput = document.getElementById('rep-cpf');
      const repPhoneInput = document.getElementById('rep-phone');
      if (cpfInput) cpfInput.required = !isCompany;
      if (cnpjInput) cnpjInput.required = isCompany;
      if (companyInput) companyInput.required = isCompany;
      if (repNameInput) repNameInput.required = isCompany;
      if (repCpfInput) repCpfInput.required = isCompany;
      if (repPhoneInput) repPhoneInput.required = isCompany;
      const creditLimitInput = document.getElementById('credit-limit');
      const invoiceDaysInput = document.getElementById('invoice-days');
      if (creditLimitInput) creditLimitInput.value = isCompany ? '2500.00' : '1000.00';
      if (invoiceDaysInput) invoiceDaysInput.value = '0';
    } else if (target.id === 'supplier-type') {
      const isCompany = target.value === 'pj';
      const pjBox = document.getElementById('supplier-pj');
      const pfBox = document.getElementById('supplier-pf');
      const cnpjInput = document.getElementById('supplier-cnpj');
      const cpfInput = document.getElementById('supplier-cpf');
      if (pjBox) pjBox.hidden = !isCompany;
      if (pfBox) pfBox.hidden = isCompany;
      if (cnpjInput) cnpjInput.required = isCompany;
      if (cpfInput) cpfInput.required = !isCompany;
    } else if (target.matches('[data-user-access]')) {
      if (!Array.isArray(state.users)) state.users = [];
      const member = state.users.find((item) => item.id === target.dataset.userAccess);
      if (!member) throw new Error('Usuário não encontrado.');
      member.accessLevel = target.value;
      if (saveData()) {
        showNotice('Nível de acesso do usuário atualizado.');
        render('users');
      }
    } else if (
      target.matches('input[name="kind"]') ||
      target.id === 'has-dietary-restriction' ||
      target.matches('input[name="dietaryRestrictionRadio"]') ||
      target.matches('input[name="unit"]') ||
      target.id === 'catalog-search-input' ||
      target.id === 'catalog-type-filter' ||
      target.id === 'eq-primary-selector' ||
      target.id === 'eq-equivalent'
    ) {
      if (target.id === 'catalog-search-input') {
        productsUiState.catalogSearch = target.value;
        productsUiState.catalogPage = 1;
        render('products');
        return;
      }
      if (target.id === 'catalog-type-filter') {
        productsUiState.catalogTypeFilter = target.value;
        productsUiState.catalogPage = 1;
        render('products');
        return;
      }
      if (target.id === 'eq-primary-selector') {
        productsUiState.selectedEquivalencePrimaryId = target.value;
        render('products');
        return;
      }
      if (target.id === 'eq-equivalent') {
        const subProd = currentProduct(target.value);
        const impactSelect = document.getElementById('eq-impact-type');
        if (subProd && impactSelect) {
          const fCode = String(subProd.flowCode || '00').padStart(2, '0');
          if (fCode === '99') impactSelect.value = 'Converte p/ 99';
          else if (fCode === '98') impactSelect.value = 'Converte p/ 98';
          else if (fCode === '83') impactSelect.value = 'Converte p/ 83';
        }
        return;
      }

      const form = target.closest('#product-form');
      if (!form) return;
      const checkedKindRadio = form.querySelector('input[name="kind"]:checked');
      const selectedKind = checkedKindRadio?.value || 'raw_material';
      const meta = productKindMeta(selectedKind);
      const rowSpec = PRODUCT_MATRIX_11_ROWS.find((r) => r.kind === selectedKind) || PRODUCT_MATRIX_11_ROWS[0];

      form.querySelectorAll('[data-matrix-row]').forEach((tr) => {
        tr.classList.toggle('is-selected', tr.dataset.matrixRow === selectedKind);
      });
      const diagEl = document.getElementById('product-matrix-diagnosis');
      if (diagEl) {
        diagEl.textContent = `Selecionado: ${rowSpec.label}`;
      }

      if (target.matches('input[name="kind"]')) {
        const defaultUnit = rowSpec.defaultUnit || 'g';
        const unitRadio = form.querySelector(`input[name="unit"][value="${defaultUnit}"]`);
        if (unitRadio) unitRadio.checked = true;
      }

      const restrictionCheckbox = document.getElementById('has-dietary-restriction');
      const isRestriction = Boolean(restrictionCheckbox?.checked);
      const dietaryContainer = document.getElementById('dietary-options-container');
      const dietaryRadios = [...form.querySelectorAll('input[name="dietaryRestrictionRadio"]')];
      dietaryRadios.forEach((r) => { r.disabled = !isRestriction; });
      if (dietaryContainer) {
        dietaryContainer.style.opacity = isRestriction ? '1' : '0.58';
      }

      let activeFlowCode = '00';
      let nextSeq = '00001';
      const activeBadgeEl = document.getElementById('second-block-active-badge');
      const lockHintEl = document.getElementById('dietary-lock-hint');
      if (isRestriction) {
        const checkedDietary = form.querySelector('input[name="dietaryRestrictionRadio"]:checked') || dietaryRadios[0];
        if (checkedDietary && !checkedDietary.checked) checkedDietary.checked = true;
        activeFlowCode = String(checkedDietary?.value || '99').padStart(2, '0');
        nextSeq = nextProductSequence9(meta.code, activeFlowCode);
        const dMeta = DIETARY_RESTRICTION_CODES.find((d) => d.code === activeFlowCode);
        if (activeBadgeEl) {
          activeBadgeEl.className = 'tag red';
          activeBadgeEl.textContent = `Código Sanitário: [ ${activeFlowCode} ] · ${dMeta ? dMeta.label.replace(/^\d+\s*·\s*/, '') : 'Restrição'}`;
        }
        if (lockHintEl) {
          lockHintEl.textContent = '--> [Marcado = True]: Gaveta seletora ativa (ordenada por prevalência de mercado).';
        }
      } else {
        const convAlloc = nextConventionalBlockAndSequence9(meta.code, '00');
        activeFlowCode = convAlloc.flowCode;
        nextSeq = convAlloc.seqCode;
        if (activeBadgeEl) {
          activeBadgeEl.className = 'tag green';
          activeBadgeEl.textContent = `Código Sanitário Travado: [ ${activeFlowCode} ]`;
        }
        if (lockHintEl) {
          lockHintEl.textContent = '--> [Desmarcado = False]: O sistema trava o código sanitário no padrão [ 00 ].';
        }
      }

      const flowInput = document.getElementById('product-flow-code');
      const seqInput = document.getElementById('product-seq');
      const codeInput = document.getElementById('product-code-preview');
      const screenDisplay = document.getElementById('product-code-screen-display');
      const dbDisplay = document.getElementById('product-code-db-display');

      if (flowInput) flowInput.value = activeFlowCode;
      if (seqInput) seqInput.value = nextSeq;
      const code9 = buildProductCode9(meta.code, activeFlowCode, nextSeq);
      if (codeInput) codeInput.value = code9;
      if (screenDisplay) screenDisplay.textContent = formatProductCode9(code9).replace(/\./g, ' . ');
      if (dbDisplay) dbDisplay.textContent = code9;
    } else if (
      target.id === 'recipe-catalog-search' ||
      target.id === 'recipe-status-select' ||
      target.matches('[data-recipe-draft-mass]') ||
      target.matches('[data-recipe-draft-pkg]') ||
      target.id === 'recipe-product' ||
      target.id === 'recipe-name' ||
      target.id === 'recipe-cooked-weight' ||
      target.id === 'recipe-cooking-time' ||
      target.id === 'recipe-yield'
    ) {
      if (target.id === 'recipe-catalog-search') {
        recipesUiState.catalogSearch = target.value;
        render('recipes');
        return;
      }
      if (target.id === 'recipe-status-select') {
        recipesUiState.catalogStatusFilter = target.value;
        render('recipes');
        return;
      }

      const draft = ensureDraftRecipe();
      if (target.id === 'recipe-product') {
        draft.productId = target.value;
        const p = currentProduct(target.value);
        if (p) draft.yieldUnit = p.unit || 'un';
        render('recipes');
        return;
      }
      if (target.id === 'recipe-name') {
        draft.name = target.value;
        return;
      }
      if (target.id === 'recipe-cooked-weight') {
        draft.cookedExpectedWeightG = Math.max(0.01, Number(target.value) || 0.01);
        updateRecipeEditorLiveDom();
        return;
      }
      if (target.id === 'recipe-cooking-time') {
        draft.cookingTimeMinutes = Math.max(0, Number(target.value) || 0);
        return;
      }
      if (target.id === 'recipe-yield') {
        draft.yieldQty = Math.max(1, Number(target.value) || 1);
        updateRecipeEditorLiveDom();
        return;
      }
      if (target.matches('[data-recipe-draft-mass]')) {
        const idx = Number(target.dataset.recipeDraftMass);
        const item = draft.massItems[idx];
        if (item) {
          const fieldName = target.dataset.field;
          if (fieldName === 'productId') {
            item.productId = target.value;
            const prod = currentProduct(target.value);
            if (prod && (prod.unit || '').toLowerCase() === 'ml' && getRecipeMeasureMeta(item.inputMeasure).uep === 'g') {
              item.inputMeasure = 'base_ml';
            }
            render('recipes');
            return;
          }
          if (fieldName === 'inputMeasure') {
            item.inputMeasure = target.value;
            render('recipes');
            return;
          }
          if (fieldName === 'inputQty') {
            item.inputQty = Math.max(0, Number(target.value) || 0);
            updateRecipeEditorLiveDom();
            return;
          }
        }
      }
      if (target.matches('[data-recipe-draft-pkg]')) {
        const idx = Number(target.dataset.recipeDraftPkg);
        const pkg = draft.packagingItems[idx];
        if (pkg) {
          const fieldName = target.dataset.field;
          if (fieldName === 'productId') {
            pkg.productId = target.value;
            render('recipes');
            return;
          }
          if (fieldName === 'qty') {
            pkg.qty = Math.max(0, Number(target.value) || 0);
            updateRecipeEditorLiveDom();
            return;
          }
        }
      }
    } else if (target.id === 'product-unit-preset' || target.id === 'conversion' || target.id === 'purchase-total-value' || target.id === 'initial-purchase-qty' || target.id === 'product-unit') {
      const unitsList = Array.isArray(state.units) ? state.units : [];
      const unitEl = document.getElementById('product-unit');
      const purchaseUnitEl = document.getElementById('purchase-unit');
      const conversionEl = document.getElementById('conversion');
      const qtyEl = document.getElementById('initial-purchase-qty');
      const totalEl = document.getElementById('purchase-total-value');
      const previewCostEl = document.getElementById('base-cost-preview');
      if (target.id === 'product-unit-preset') {
        const preset = unitsList.find((u) => u.id === target.value);
        if (preset) {
          if (unitEl) unitEl.value = preset.stockUnit;
          if (purchaseUnitEl) purchaseUnitEl.value = preset.purchaseUnit;
          if (conversionEl) conversionEl.value = String(preset.factor);
        }
      }
      if (previewCostEl && conversionEl && totalEl) {
        const factor = Number(conversionEl.value) || 1;
        const qty = Number(qtyEl?.value) || 1;
        const effQty = qty > 0 ? qty : 1;
        const totalVal = Number(totalEl.value) || 0;
        const baseDenom = effQty * factor;
        const baseUnit = unitEl?.value || 'g';
        const unitCost6 = baseDenom > 0 ? totalVal / baseDenom : 0;
        previewCostEl.textContent = `Custo base: ${formatBaseCost6(unitCost6, baseUnit)} (${money(totalVal)} ÷ ${number(baseDenom, 2)} ${baseUnit})`;
      }
    } else if (target.id === 'pkg-unit-preset') {
      const unitsList = Array.isArray(state.units) ? state.units : [];
      const preset = unitsList.find((u) => u.id === target.value);
      if (!preset) return;
      const labelEl = document.getElementById('pkg-label');
      const factorEl = document.getElementById('pkg-factor');
      if (labelEl) labelEl.value = `${preset.purchaseUnit} (${number(preset.factor, 3)} ${preset.stockUnit})`;
      if (factorEl) factorEl.value = String(preset.factor);
    } else if (target.id === 'movement-product') {
      const prod = currentProduct(target.value);
      if (!prod) return;
      const pkgs = ensureProductPackagings(prod);
      const pkgSelect = document.getElementById('movement-packaging');
      const commUnitEl = document.getElementById('movement-commercial-unit');
      const factorEl = document.getElementById('movement-factor');
      if (pkgSelect) {
        pkgSelect.innerHTML = `${pkgs.map((pk) => `<option value="${escapeHtml(pk.id)}" data-factor="${Number(pk.factor)}" data-label="${escapeHtml(pk.label)}">${escapeHtml(pk.label)} (fator ${number(pk.factor, 3)})</option>`).join('')}<option value="custom">Outra embalagem / Reduflação (informar ao lado)</option>`;
      }
      if (commUnitEl) commUnitEl.value = pkgs[0]?.label || prod.purchaseUnit || prod.unit;
      if (factorEl) factorEl.value = String(pkgs[0]?.factor || prod.conversion || 1);
    } else if (target.id === 'movement-packaging') {
      const selectedOpt = target.selectedOptions?.[0];
      if (!selectedOpt || target.value === 'custom') return;
      const commUnitEl = document.getElementById('movement-commercial-unit');
      const factorEl = document.getElementById('movement-factor');
      if (commUnitEl && selectedOpt.dataset.label) commUnitEl.value = selectedOpt.dataset.label;
      if (factorEl && selectedOpt.dataset.factor) factorEl.value = selectedOpt.dataset.factor;
    } else if (target.id === 'movement-factor' || target.id === 'purchase-quantity' || target.id === 'movement-total-value') {
      const prod = currentProduct(document.getElementById('movement-product')?.value);
      const factor = Number(document.getElementById('movement-factor')?.value) || 1;
      const qty = Number(document.getElementById('purchase-quantity')?.value) || 0;
      const totalVal = Number(document.getElementById('movement-total-value')?.value) || 0;
      const previewEl = document.getElementById('movement-cost-preview');
      if (previewEl) {
        const baseQty = qty * factor;
        const baseUnit = prod?.unit || 'g';
        const cost6 = baseQty > 0 ? totalVal / baseQty : 0;
        previewEl.textContent = `Entrada Base: +${formatComfortStock(baseQty, baseUnit)} · Custo Base: ${formatBaseCost6(cost6, baseUnit)}`;
      }
    } else if (target.matches('[data-ocr-product]')) {
      const idx = target.dataset.ocrProduct;
      const prod = currentProduct(target.value);
      if (!prod) return;
      const pkgs = ensureProductPackagings(prod);
      const pkgSelect = document.querySelector(`[name="ocrPackagingId_${idx}"]`);
      const factorEl = document.getElementById(`ocr-factor-${idx}`);
      const commUnitEl = document.getElementById(`ocr-comm-unit-${idx}`);
      const unitLblEl = document.getElementById(`ocr-unit-label-${idx}`);
      if (pkgSelect) {
        pkgSelect.innerHTML = `${pkgs.map((pk) => `<option value="${escapeHtml(pk.id)}" data-factor="${Number(pk.factor)}" data-label="${escapeHtml(pk.label)}">Embalagem: ${escapeHtml(pk.label)} (fator ${number(pk.factor, 3)})</option>`).join('')}<option value="custom">Outra embalagem / Reduflação (ajustar fator ao lado)</option>`;
      }
      if (factorEl) factorEl.value = String(pkgs[0]?.factor || prod.conversion || 1);
      if (commUnitEl) commUnitEl.value = pkgs[0]?.label || prod.purchaseUnit || 'UN';
      if (unitLblEl) unitLblEl.textContent = pkgs[0]?.label || prod.purchaseUnit || 'UN';
    } else if (target.matches('[data-ocr-packaging]')) {
      const idx = target.dataset.ocrPackaging;
      const opt = target.selectedOptions?.[0];
      if (!opt || target.value === 'custom') return;
      const factorEl = document.getElementById(`ocr-factor-${idx}`);
      const commUnitEl = document.getElementById(`ocr-comm-unit-${idx}`);
      const unitLblEl = document.getElementById(`ocr-unit-label-${idx}`);
      if (factorEl && opt.dataset.factor) factorEl.value = opt.dataset.factor;
      if (commUnitEl && opt.dataset.label) commUnitEl.value = opt.dataset.label;
      if (unitLblEl && opt.dataset.label) unitLblEl.textContent = opt.dataset.label;
    } else if (target.matches('[data-ocr-calc]')) {
      const idx = target.dataset.ocrCalc;
      const prodId = document.querySelector(`[name="ocrProductId_${idx}"]`)?.value;
      const prod = currentProduct(prodId);
      const baseUnit = prod?.unit || 'g';
      const qty = Number(document.getElementById(`ocr-qty-${idx}`)?.value) || 0;
      const factor = Number(document.getElementById(`ocr-factor-${idx}`)?.value) || 1;
      const totalVal = Number(document.getElementById(`ocr-total-${idx}`)?.value) || 0;
      const baseQty = qty * factor;
      const baseCost = baseQty > 0 ? totalVal / baseQty : 0;
      const previewCell = document.getElementById(`ocr-preview-${idx}`);
      if (previewCell) {
        previewCell.innerHTML = `<strong>+${escapeHtml(formatComfortStock(baseQty, baseUnit))}</strong><br><span class="row-meta">Custo base: <strong>${escapeHtml(formatBaseCost6(baseCost, baseUnit))}</strong></span>`;
      }
    } else if (
      target.id === 'purchase-nfe-xml-file' ||
      target.id === 'purchase-ocr-slip-file' ||
      target.id === 'purchase-rec-supplier' ||
      target.id === 'purchase-rec-nf' ||
      target.id === 'purchase-rec-date' ||
      target.id === 'purchase-rec-oc' ||
      target.id === 'purchase-item-search' ||
      target.id === 'purchase-item-product' ||
      target.id === 'purchase-item-pkg' ||
      target.id === 'purchase-item-invoiced-qty' ||
      target.id === 'purchase-item-qty' ||
      target.id === 'purchase-item-divergence-reason' ||
      target.id === 'purchase-item-total' ||
      target.id === 'purchase-item-lot' ||
      target.id === 'purchase-item-expiry' ||
      target.id === 'purchase-accept-short-life' ||
      target.id === 'purchase-item-location' ||
      target.id === 'purchase-fin-terms' ||
      target.id === 'purchase-fin-due' ||
      target.matches('input[name="divergenceFinancePolicy"]') ||
      target.id === 'purchase-history-search' ||
      target.id === 'purchase-history-filter'
    ) {
      if (target.id === 'purchase-nfe-xml-file') {
        const file = target.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const parsed = parseNfeXmlToReceiptLines(String(reader.result || ''));
              purchasesUiState.supplierName = parsed.supplierName;
              purchasesUiState.invoiceNumber = parsed.invoiceNumber;
              purchasesUiState.payableDueDate = parsed.dueDate;
              purchasesUiState.receiptLines = parsed.lines;
              showNotice(`XML "${file.name}" importado com sucesso (${parsed.lines.length} itens carregados para conferência física)!`);
              render('purchases');
            } catch (err) {
              showNotice(err.message || 'Falha ao interpretar XML da NF-e.', true);
            }
          };
          reader.readAsText(file);
        }
        return;
      }
      if (target.id === 'purchase-ocr-slip-file') {
        const file = target.files?.[0];
        if (file) {
          purchasesUiState.invoiceNumber = `ROM-${Math.floor(1000 + Math.random() * 8999)}`;
          showNotice(`Foto/Romaneio "${file.name}" processado por OCR! Confira as quantidades aceitas nos cards abaixo.`);
          render('purchases');
        }
        return;
      }
      if (target.id === 'purchase-rec-supplier') { purchasesUiState.supplierName = target.value; return; }
      if (target.id === 'purchase-rec-nf') { purchasesUiState.invoiceNumber = target.value; return; }
      if (target.id === 'purchase-rec-date') {
        purchasesUiState.receivedAt = target.value;
        purchasesUiState.payableDueDate = addDays(target.value, Number(purchasesUiState.paymentTermsDays ?? 15));
        render('purchases');
        return;
      }
      if (target.id === 'purchase-rec-oc') {
        purchasesUiState.linkedOcId = target.value;
        const oc = (state.purchaseOrders || []).find((o) => o.id === target.value);
        if (oc && Array.isArray(oc.items)) {
          purchasesUiState.supplierName = oc.supplierName || purchasesUiState.supplierName;
          purchasesUiState.receiptLines = oc.items.map((it) => {
            const p = currentProduct(it.productId);
            const qty = Number(it.packagesQty) || 1;
            const val = Number(it.totalLineValue) || 21.0;
            return {
              id: makeId(),
              productId: it.productId,
              productCode9: p ? formatProductCode9(ensureProductCode(p)) : '07.00.00012',
              productName: it.productName || p?.name || 'Item OC',
              unitCode: it.unitCode || 'PCT50PT',
              pkgLabel: it.unitCode?.startsWith('CX') ? 'caixas' : it.unitCode?.startsWith('FL') ? 'folhas' : 'pacotes',
              subUnitCountPerPkg: it.pkgFactor || 50,
              subUnitLabel: 'un',
              pkgFactor: Number(it.pkgFactor) || 50,
              invoicedPackagesQty: qty,
              acceptedPackagesQty: qty,
              packagesQty: qty,
              divergenceReason: '',
              uep: it.uep || p?.unit || 'un',
              totalBaseQty: Number(it.totalBaseQty) || 50,
              invoicedLineValue: val,
              totalLineValue: val,
              refusedValue: 0,
              controlsFefo: Boolean(it.controlsFefo),
              manufacturerLot: it.manufacturerLot || '',
              expiryDate: it.expiryDate || '',
              shortShelfLifeAccepted: false,
              receivedAt: purchasesUiState.receivedAt,
              storageLocation: it.storageLocation || 'Gaveteiro Descartáveis'
            };
          });
          showNotice(`Itens da ${oc.code} pré-carregados na conferência física!`);
        }
        render('purchases');
        return;
      }
      if (target.id === 'purchase-item-search') {
        purchasesUiState.searchQuery = target.value;
        const q = target.value.trim().toLowerCase();
        if (q) {
          const match = (state.products || []).find((p) => {
            const c9 = ensureProductCode(p);
            return c9.includes(q) || formatProductCode9(c9).toLowerCase().includes(q) || String(p.name || '').toLowerCase().includes(q);
          });
          if (match) {
            purchasesUiState.selectedProductId = match.id;
            const pkgs = getPackagingOptionsForProduct(match);
            purchasesUiState.selectedUnitCode = pkgs[0]?.code || 'UN1';
          }
        }
        render('purchases');
        return;
      }
      if (target.id === 'purchase-item-product') {
        purchasesUiState.selectedProductId = target.value;
        const prod = currentProduct(target.value);
        const pkgs = getPackagingOptionsForProduct(prod);
        purchasesUiState.selectedUnitCode = pkgs[0]?.code || 'UN1';
        purchasesUiState.acceptShortShelfLife = false;
        if (prod?.id === 'ingredient-milk') {
          purchasesUiState.selectedUnitCode = 'CX24LT395';
          purchasesUiState.invoicedPackagesQty = 2;
          purchasesUiState.acceptedPackagesQty = 2;
          purchasesUiState.lineTotalValue = 380.0;
          purchasesUiState.storageLocation = 'Almoxarifado Seco - Prateleira B2';
        } else if (prod?.id === 'packaging-pote-100ml') {
          purchasesUiState.selectedUnitCode = 'PCT50PT';
          purchasesUiState.invoicedPackagesQty = 2;
          purchasesUiState.acceptedPackagesQty = 2;
          purchasesUiState.lineTotalValue = 42.0;
          purchasesUiState.storageLocation = 'Gaveteiro Descartáveis';
        }
        render('purchases');
        return;
      }
      if (target.id === 'purchase-item-pkg') { purchasesUiState.selectedUnitCode = target.value; render('purchases'); return; }
      if (target.id === 'purchase-item-invoiced-qty') {
        const v = Math.max(0.01, Number(target.value) || 1);
        purchasesUiState.invoicedPackagesQty = v;
        if (purchasesUiState.acceptedPackagesQty > v) purchasesUiState.acceptedPackagesQty = v;
        render('purchases');
        return;
      }
      if (target.id === 'purchase-item-qty') {
        purchasesUiState.acceptedPackagesQty = Math.max(0, Number(target.value) || 0);
        render('purchases');
        return;
      }
      if (target.id === 'purchase-item-divergence-reason') { purchasesUiState.divergenceReason = target.value; return; }
      if (target.id === 'purchase-item-total') { purchasesUiState.lineTotalValue = Math.max(0, Number(target.value) || 0); render('purchases'); return; }
      if (target.id === 'purchase-item-lot') { purchasesUiState.manufacturerLot = target.value; return; }
      if (target.id === 'purchase-item-expiry') {
        purchasesUiState.expiryDate = target.value;
        purchasesUiState.acceptShortShelfLife = false;
        render('purchases');
        return;
      }
      if (target.id === 'purchase-accept-short-life') { purchasesUiState.acceptShortShelfLife = target.checked; return; }
      if (target.id === 'purchase-item-location') { purchasesUiState.storageLocation = target.value; render('purchases'); return; }
      if (target.id === 'purchase-fin-terms') {
        const days = Number(target.value) || 0;
        purchasesUiState.paymentTermsDays = days;
        purchasesUiState.payableDueDate = addDays(purchasesUiState.receivedAt || isoToday(), days);
        render('purchases');
        return;
      }
      if (target.id === 'purchase-fin-due') { purchasesUiState.payableDueDate = target.value; render('purchases'); return; }
      if (target.matches('input[name="divergenceFinancePolicy"]')) { purchasesUiState.divergenceFinancePolicy = target.value; return; }
      if (target.id === 'purchase-history-search') { purchasesUiState.historySearch = target.value; render('purchases'); return; }
      if (target.id === 'purchase-history-filter') { purchasesUiState.historyFilter = target.value; render('purchases'); return; }
    } else if (
      target.id === 'frac-product' ||
      target.id === 'frac-op-type' ||
      target.id === 'frac-total-qty' ||
      target.id === 'frac-containers-count' ||
      target.id === 'frac-container-type' ||
      target.id === 'frac-layout-select' ||
      target.id === 'frac-conservation-preset' ||
      target.id === 'frac-secondary-days' ||
      target.id === 'frac-origin-loc' ||
      target.id === 'frac-dest-loc' ||
      target.matches('[data-layout-toggle]') ||
      target.id === 'lbl-layout-dim'
    ) {
      if (target.id === 'frac-product') {
        labelsUiState.selectedProductId = target.value;
        const p = currentProduct(target.value);
        if (p?.id === 'ingredient-sugar-25kg') {
          labelsUiState.totalFractionQty = 25000;
          labelsUiState.containersCount = 5;
          labelsUiState.conservationPreset = 'dry_hermetic_30';
          labelsUiState.secondaryDays = 30;
        } else if (p?.id === 'ingredient-chocolate-nobre') {
          labelsUiState.totalFractionQty = 2100;
          labelsUiState.containersCount = 3;
          labelsUiState.conservationPreset = 'choc_15d';
          labelsUiState.secondaryDays = 15;
        } else if (p?.id === 'ingredient-milk') {
          labelsUiState.totalFractionQty = 1185;
          labelsUiState.containersCount = 3;
          labelsUiState.conservationPreset = 'fridge_5d';
          labelsUiState.secondaryDays = 5;
        }
      } else if (target.id === 'frac-op-type') labelsUiState.operationType = target.value;
      else if (target.id === 'frac-total-qty') labelsUiState.totalFractionQty = Math.max(1, Number(target.value) || 1);
      else if (target.id === 'frac-containers-count') labelsUiState.containersCount = Math.max(1, Number(target.value) || 1);
      else if (target.id === 'frac-container-type') labelsUiState.containerType = target.value;
      else if (target.id === 'frac-layout-select') labelsUiState.selectedLayoutId = target.value;
      else if (target.id === 'frac-conservation-preset') {
        labelsUiState.conservationPreset = target.value;
        const pr = ANVISA_CONSERVATION_PRESETS.find((x) => x.id === target.value);
        if (pr) labelsUiState.secondaryDays = pr.days;
      } else if (target.id === 'frac-secondary-days') labelsUiState.secondaryDays = Math.max(1, Number(target.value) || 1);
      else if (target.id === 'frac-origin-loc') labelsUiState.originLocation = target.value;
      else if (target.id === 'frac-dest-loc') labelsUiState.destinationLocation = target.value;
      else if (target.matches('[data-layout-toggle]')) {
        const ly = (state.labelLayouts || []).find((l) => l.id === labelsUiState.editingLayoutId);
        if (ly) ly[target.dataset.layoutToggle] = target.checked;
      } else if (target.id === 'lbl-layout-dim') {
        const ly = (state.labelLayouts || []).find((l) => l.id === labelsUiState.editingLayoutId);
        if (ly) ly.dimensions = target.value;
      }
      render('labels');
      return;
    } else if (
      target.id === 'pcp-queue-filter-select' ||
      target.id === 'pcp-simulator-product' ||
      target.id === 'pcp-cooking-op-select' ||
      target.id === 'pcp-real-cooked-weight' ||
      target.id === 'pcp-real-portions' ||
      target.id === 'pcp-discard-weight' ||
      target.id === 'pcp-storage-location' ||
      target.matches('#pcp-cooking-form input[name="deviationReason"]')
    ) {
      if (target.id === 'pcp-queue-filter-select') {
        pcpUiState.queueFilter = target.value;
      } else if (target.id === 'pcp-simulator-product') {
        pcpUiState.simulatorProductId = target.value;
      } else if (target.id === 'pcp-cooking-op-select') {
        pcpUiState.selectedCookingOpId = target.value;
      } else if (target.id === 'pcp-real-cooked-weight') {
        pcpUiState.cookingRealWeightG = Math.max(1, Number(target.value) || 4210);
      } else if (target.id === 'pcp-real-portions') {
        pcpUiState.cookingPortionsQty = Math.max(1, Number(target.value) || 29);
      } else if (target.id === 'pcp-discard-weight') {
        pcpUiState.cookingDiscardG = Math.max(0, Number(target.value) || 0);
      } else if (target.id === 'pcp-storage-location') {
        pcpUiState.cookingStorageLocation = target.value;
        return;
      } else if (target.matches('#pcp-cooking-form input[name="deviationReason"]')) {
        pcpUiState.cookingDeviationReason = target.value;
        return;
      }
      render('production');
    } else if (target.id === 'production-recipe' || target.id === 'production-batches') {
      const recipeEl = document.getElementById('production-recipe');
      const batchesEl = document.getElementById('production-batches');
      const realOutputEl = document.getElementById('production-real-output');
      const reqBoxEl = document.getElementById('production-requisition-box');
      const recipe = state.recipes.find((r) => r.id === recipeEl?.value);
      const batches = Math.max(1, Number(batchesEl?.value) || 1);
      if (recipe && realOutputEl && target.id === 'production-recipe') {
        realOutputEl.value = String(Number(recipe.yieldQty || 1) * batches);
      } else if (recipe && realOutputEl && target.id === 'production-batches') {
        realOutputEl.value = String(Number(recipe.yieldQty || 1) * batches);
      }
      if (recipe && reqBoxEl) {
        reqBoxEl.innerHTML = buildProductionRequisitionTable(recipe, batches);
      }
    } else if (target.matches('[data-op-line]')) {
      const idx = Number(target.dataset.opLine);
      const recipeEl = document.getElementById('production-recipe');
      const batchesEl = document.getElementById('production-batches');
      const recipe = state.recipes.find((r) => r.id === recipeEl?.value);
      const batches = Math.max(1, Number(batchesEl?.value) || 1);
      const item = recipe?.items?.[idx];
      const chosen = currentProduct(target.value);
      const costCell = document.getElementById(`op-line-cost-${idx}`);
      if (item && chosen && costCell) {
        const reqQty = Number(item.qty) * batches;
        const c = reqQty * computeBaseUnitCost(chosen);
        costCell.innerHTML = `<strong>${money(c)}</strong><br><span class="row-meta">${escapeHtml(formatBaseCost6(computeBaseUnitCost(chosen), chosen.unit))}</span>`;
      }
    } else if (target.id === 'product-name') {
      const kindEl = document.getElementById('product-kind');
      const hintEl = document.getElementById('product-name-hint');
      const warn = checkGenericIngredientName(target.value, kindEl?.value || 'raw_material');
      if (hintEl) {
        hintEl.textContent = warn || 'Regra A atendida: nome específico com propriedade técnica.';
        hintEl.style.color = warn ? 'var(--red, #b91c1c)' : '';
      }
    } else if (
      target.matches('#pos-checkout-form input[name="posChannel"]') ||
      target.id === 'pos-sale-profile' ||
      target.id === 'pos-customer-select' ||
      target.id === 'pos-customer-doc' ||
      target.id === 'pos-delivery-date' ||
      target.id === 'pos-delivery-time' ||
      target.id === 'pos-menu-search' ||
      target.id === 'pos-discount-input' ||
      target.matches('#pos-checkout-form input[name="posPaymentCondition"]') ||
      target.matches('[data-pos-split]') ||
      target.matches('#pos-checkout-form input[name="posFiscalChoice"]') ||
      target.id === 'pv-center-search' ||
      target.id === 'pv-center-filter' ||
      target.id === 'shift-counted-cash' ||
      target.matches('[data-kds-pick]')
    ) {
      if (target.matches('#pos-checkout-form input[name="posChannel"]')) {
        posUiState.channel = target.value;
        if (target.value === 'Encomenda Futura' && !posUiState.deliveryDateIso) {
          posUiState.deliveryDateIso = addDays(isoToday(), 2);
        }
        render('pos');
        return;
      }
      if (target.id === 'pos-sale-profile') {
        posUiState.saleProfile = target.value;
        if (target.value === 'direct_no_nf') posUiState.fiscalChoice = 'receipt_only';
        render('pos');
        return;
      }
      if (target.id === 'pos-customer-select') {
        posUiState.customerName = target.value;
        render('pos');
        return;
      }
      if (target.id === 'pos-customer-doc') {
        posUiState.customerDoc = target.value;
        return;
      }
      if (target.id === 'pos-delivery-date') {
        posUiState.deliveryDateIso = target.value;
        return;
      }
      if (target.id === 'pos-delivery-time') {
        posUiState.deliveryTimeStr = target.value;
        return;
      }
      if (target.id === 'pos-menu-search') {
        posUiState.menuSearch = target.value;
        render('pos');
        return;
      }
      if (target.id === 'pos-discount-input') {
        posUiState.discount = Math.max(0, Number(target.value) || 0);
        syncFirstSplitPaymentWithDueNow();
        render('pos');
        return;
      }
      if (target.matches('#pos-checkout-form input[name="posPaymentCondition"]')) {
        posUiState.paymentCondition = target.value;
        syncFirstSplitPaymentWithDueNow();
        render('pos');
        return;
      }
      if (target.matches('[data-pos-split]')) {
        const idx = Number(target.dataset.posSplit);
        const sp = posUiState.splitPayments[idx];
        if (sp) {
          if (target.dataset.splitField === 'method') {
            sp.method = target.value;
            render('pos');
            return;
          }
          if (target.dataset.splitField === 'amount') {
            sp.amount = Math.max(0, Number(target.value) || 0);
            const t = computeCartTotals();
            const chip = document.getElementById('pos-payment-summary-chip');
            if (chip) {
              chip.innerHTML = `--&gt; Pago Agora: <strong>${money(t.paidNow)}</strong> | Líquido Real: <strong>${money(t.netNow)}</strong> | Troco: <strong>${money(t.changeAmount)}</strong> | Saldo Restante: <strong>${money(t.remainingAmount)}</strong>`;
            }
            return;
          }
        }
      }
      if (target.matches('#pos-checkout-form input[name="posFiscalChoice"]')) {
        posUiState.fiscalChoice = target.value;
        return;
      }
      if (target.id === 'pv-center-search') {
        posUiState.pvSearchQuery = target.value;
        render('pos');
        return;
      }
      if (target.id === 'pv-center-filter') {
        posUiState.pvFiscalFilter = target.value;
        render('pos');
        return;
      }
      if (target.id === 'shift-counted-cash') {
        posUiState.physicalCashCounted = Math.max(0, Number(target.value) || 0);
        return;
      }
      if (target.matches('[data-kds-pick]')) {
        ordersUiState.checkedPickItems[target.dataset.kdsPick] = Boolean(target.checked);
        return;
      }
    } else if (target.id === 'pos-product') {
      const prod = currentProduct(target.value);
      if (!prod) return;
      const presList = ensureSalePresentations(prod);
      const presSelect = document.getElementById('pos-presentation');
      const priceInput = document.getElementById('pos-price');
      if (presSelect) {
        presSelect.innerHTML = presList.map((pr) => `<option value="${escapeHtml(pr.id)}" data-factor="${Number(pr.factor)}" data-price="${Number(pr.suggestedPrice || 0)}" data-mode="${escapeHtml(pr.mode || 'direct')}" data-label="${escapeHtml(pr.label)}">${escapeHtml(pr.label)} — baixa fator ${number(pr.factor, 2)} ${(prod.unit || 'un').toUpperCase()}</option>`).join('');
      }
      if (priceInput && presList[0]) {
        priceInput.value = Number(presList[0].suggestedPrice || prod.suggestedPrice || 0).toFixed(2);
      }
    } else if (target.id === 'pos-presentation') {
      const opt = target.selectedOptions?.[0];
      const priceInput = document.getElementById('pos-price');
      if (opt && priceInput && Number(opt.dataset.price) > 0) {
        priceInput.value = Number(opt.dataset.price).toFixed(2);
      }
    } else if (
      target.id === 'inv-sector-select' ||
      target.id === 'inv-operator-input' ||
      target.id === 'inv-blind-search' ||
      target.id === 'inv-session-select' ||
      target.matches('[data-blind-line]') ||
      target.id === 'loss-product' ||
      target.id === 'loss-lot' ||
      target.id === 'loss-input-qty' ||
      target.id === 'loss-measure' ||
      target.id === 'loss-notes' ||
      target.matches('#loss-form input[name="reasonCode"]') ||
      target.matches('#inv-homologate-adjustment-form input[name="reasonCode"]')
    ) {
      if (target.id === 'inv-sector-select') {
        inventoryUiState.selectedSectorId = target.value;
        render('losses');
        return;
      }
      if (target.id === 'inv-operator-input') {
        inventoryUiState.operatorName = target.value;
        return;
      }
      if (target.id === 'inv-blind-search') {
        inventoryUiState.searchBarcodeQuery = target.value;
        render('losses');
        return;
      }
      if (target.id === 'inv-session-select') {
        inventoryUiState.selectedSessionId = target.value;
        inventoryUiState.adjustingLineId = '';
        render('losses');
        return;
      }
      if (target.matches('[data-blind-line]')) {
        const idx = Number(target.dataset.blindLine);
        const lines = ensureBlindSectorLines(inventoryUiState.selectedSectorId);
        const line = lines[idx];
        if (line) {
          const fld = target.dataset.blindField;
          if (fld === 'closedQty') {
            line.closedQty = Math.max(0, Number(target.value) || 0);
            updateBlindCountLiveDom(idx);
            return;
          }
          if (fld === 'looseQty') {
            line.looseQty = Math.max(0, Number(target.value) || 0);
            updateBlindCountLiveDom(idx);
            return;
          }
          if (fld === 'closedFactor') {
            line.closedFactor = Math.max(1, Number(target.value) || 1);
            const opt = target.selectedOptions?.[0];
            if (opt?.dataset?.label) line.closedLabel = opt.dataset.label;
            updateBlindCountLiveDom(idx);
            return;
          }
          if (fld === 'looseFactor') {
            line.looseFactor = Math.max(0.001, Number(target.value) || 1);
            const opt = target.selectedOptions?.[0];
            if (opt?.dataset?.label) line.looseLabel = opt.dataset.label;
            updateBlindCountLiveDom(idx);
            return;
          }
        }
      }
      if (target.id === 'loss-product') {
        inventoryUiState.quickLossProductId = target.value;
        inventoryUiState.quickLossMeasureKey = 'uep';
        render('losses');
        return;
      }
      if (target.id === 'loss-lot') {
        inventoryUiState.quickLossLotCode = target.value;
        return;
      }
      if (target.id === 'loss-input-qty') {
        inventoryUiState.quickLossInputQty = Math.max(0, Number(target.value) || 0);
        return;
      }
      if (target.id === 'loss-measure') {
        inventoryUiState.quickLossMeasureKey = target.value;
        render('losses');
        return;
      }
      if (target.id === 'loss-notes') {
        inventoryUiState.quickLossNotes = target.value;
        return;
      }
      if (target.matches('#loss-form input[name="reasonCode"]')) {
        inventoryUiState.quickLossReasonCode = target.value;
        return;
      }
      if (target.matches('#inv-homologate-adjustment-form input[name="reasonCode"]')) {
        inventoryUiState.adjustingReasonCode = target.value;
        return;
      }
    } else if (
      target.id === 'express-product' ||
      target.id === 'express-qty' ||
      target.id === 'express-unit' ||
      target.id === 'express-dest-reason'
    ) {
      if (target.id === 'express-product') {
        expressUiState.productId = target.value;
        expressUiState.unitKey = 'uep';
        render('express');
        return;
      }
      if (target.id === 'express-qty') {
        expressUiState.qty = Math.max(0, Number(target.value) || 0);
        return;
      }
      if (target.id === 'express-unit') {
        expressUiState.unitKey = target.value;
        return;
      }
      if (target.id === 'express-dest-reason') {
        expressUiState.destOrReason = target.value;
        return;
      }
    } else if (
      target.id === 'pricing-product' ||
      target.id === 'pricing-margin' ||
      target.id === 'pricing-tax' ||
      target.id === 'pricing-card' ||
      target.id === 'pricing-app-fee' ||
      target.id === 'pricing-pack-cost'
    ) {
      if (target.id === 'pricing-product') {
        pricingUiState.selectedProductId = target.value;
        pricingUiState.simulatedPriceOverride = 0;
        render('pricing');
        return;
      }
      if (target.id === 'pricing-margin') pricingUiState.targetMarginPct = Number(target.value) || 0;
      if (target.id === 'pricing-tax') pricingUiState.taxRatePct = Number(target.value) || 0;
      if (target.id === 'pricing-card') pricingUiState.cardFeePct = Number(target.value) || 0;
      if (target.id === 'pricing-app-fee') pricingUiState.deliveryAppFeePct = Number(target.value) || 0;
      if (target.id === 'pricing-pack-cost') pricingUiState.dispatchPackCost = Number(target.value) || 0;
      render('pricing');
      return;
    } else if (target.id === 'dfc-bank-balance') {
      payablesUiState.availableBankBalance = Math.max(0, Number(target.value) || 0);
      render('payables');
      return;
    } else if (target.id === 'rbac-role-switcher') {
      const nextRole = target.value;
      if (!state.rbac) state.rbac = { activeRole: 'manager', managerPin: '1234' };
      state.rbac.activeRole = RBAC_ROLES_META[nextRole] ? nextRole : 'manager';
      saveData();
      syncTopbarGovernanceChrome();
      const targetPage = isPageAllowedForCurrentRole(activePage) ? activePage : 'dashboard';
      showNotice(`Perfil RBAC alterado para: ${RBAC_ROLES_META[state.rbac.activeRole].label}.`);
      render(targetPage);
      return;
    } else if (target.matches('[data-user-access]')) {
      const member = (state.users || []).find((u) => u.id === target.dataset.userAccess);
      if (member) {
        const oldLevel = member.accessLevel;
        member.accessLevel = target.value;
        recordAuditLog('Governança RBAC', 'Alteração de Perfil de Usuário', `${member.name}: perfil alterado de "${oldLevel}" para "${target.value}".`, false);
        saveData();
        showNotice(`Perfil de acesso de ${member.name} atualizado!`);
        render('users');
      }
      return;
    } else if (target.id === 'audit-module-filter') {
      usersUiState.auditModuleFilter = target.value;
      render('users');
      return;
    } else if (target.id === 'clients-portfolio-search') {
      clientsUiState.search = target.value;
      render('clients');
      return;
    } else if (target.id === 'acc-period-select') {
      settingsUiState.selectedPeriod = target.value;
      render('settings');
      return;
    } else if (target.id === 'reports-sim-convert-nf') {
      reportsUiState.convertReceiptsSim = Boolean(target.checked);
      render('reports');
      return;
    } else if (target.id === 'inverse-recipe-select') {
      selectedInverseRecipeId = target.value;
      render('mrp');
    } else if (target.id === 'mrp-strategy') {
      mrpUiSettings.strategy = target.value;
      render('mrp');
    } else if (target.id === 'mrp-safety') {
      mrpUiSettings.safetyPercent = Number(target.value) || 0;
      render('mrp');
    } else if (target.matches('[data-mrp-pkg-product]')) {
      const prod = currentProduct(target.dataset.mrpPkgProduct);
      if (prod) {
        prod.preferredPackagingId = target.value;
        saveData();
        render('mrp');
      }
    } else if (target.id === 'ocr-payment') {
      const dueEl = document.getElementById('ocr-due');
      const dateEl = document.getElementById('ocr-date');
      const baseDate = dateEl?.value || isoToday();
      if (!dueEl) return;
      const mapDays = { pix_avista: 0, boleto_7: 7, boleto_14: 14, boleto_28: 28, cartao: 30 };
      dueEl.value = addDays(baseDate, mapDays[target.value] ?? 14);
    } else if (target.id === 'movement-type') {
      const isReceipt = target.value === 'receipt';
      document.getElementById('receipt-fields').hidden = !isReceipt;
      document.getElementById('adjustment-fields').hidden = isReceipt;
      document.querySelector('#receipt-fields [name="purchaseQuantity"]').required = isReceipt;
      document.querySelector('#adjustment-fields [name="qty"]').required = !isReceipt;
    } else if (target.id === 'pos-customer-select') {
      posUiState.customerName = target.value;
      const clientObj = (state.people || []).find((p) => p.role === 'Cliente' && p.name === target.value);
      if (clientObj) {
        posUiState.customerDoc = clientObj.type === 'pj' ? (clientObj.cnpj || '') : (clientObj.cpf || '');
      }
      render('pos');
      return;
    } else if (target.matches('#pos-form [name="customer"]')) {
      const person = state.people.find((item) => item.name === target.value);
      const warning = document.getElementById('allergy-warning');
      warning.hidden = !person?.allergies;
      warning.textContent = person?.allergies ? `Atenção: observação registrada para este cliente: ${person.allergies}. Confirme diretamente antes do pedido.` : '';
    } else if (target.matches('[data-order-status]')) {
      const order = state.orders.find((item) => item.id === target.dataset.orderStatus);
      if (!order) throw new Error('Pedido não encontrado.');
      order.status = target.value;
      if (saveData()) render('orders');
    } else if (target.matches('[data-partnership-stage]')) {
      const partner = state.partnerships.find((item) => item.id === target.dataset.partnershipStage);
      if (!partner) throw new Error('Oportunidade não encontrada.');
      partner.stage = target.value;
      if (saveData()) render('partnerships');
    }
  }

  function closeInfoPopovers(exceptId = '') {
    document.querySelectorAll('.excel-comment-box').forEach((box) => {
      if (exceptId && box.id === `comment-${exceptId}`) return;
      box.hidden = true;
    });
    document.querySelectorAll('[data-info-toggle]').forEach((btn) => {
      if (exceptId && btn.dataset.infoToggle === exceptId) return;
      btn.setAttribute('aria-expanded', 'false');
    });
  }

  function handleClick(target) {
    const infoToggle = target.closest('[data-info-toggle]');
    if (infoToggle) {
      const id = infoToggle.dataset.infoToggle;
      const box = document.getElementById(`comment-${id}`);
      if (box) {
        const willOpen = box.hidden;
        closeInfoPopovers(id);
        box.hidden = !willOpen;
        infoToggle.setAttribute('aria-expanded', String(willOpen));
      }
      return;
    }
    const infoClose = target.closest('[data-info-close]');
    if (infoClose) {
      closeInfoPopovers();
      return;
    }
    if (!target.closest('.info-popover-wrap')) {
      closeInfoPopovers();
    }
    const toggle = target.closest('.module-toggle');
    if (toggle) {
      const menu = toggle.closest('.module-menu');
      const dropdown = menu.querySelector('.dropdown');
      const shouldOpen = toggle.getAttribute('aria-expanded') !== 'true';
      closeMenus(menu);
      toggle.setAttribute('aria-expanded', String(shouldOpen));
      dropdown.hidden = !shouldOpen;
      return;
    }
    const pageButton = target.closest('[data-page]');
    if (pageButton) {
      render(pageButton.dataset.page);
      closeMenus();
      return;
    }
    const action = target.closest('[data-action]');
    if (!action) return;
    if (action.dataset.action === 'switch-products-tab') {
      productsUiState.activeTab = action.dataset.tab || 'new';
      if (productsUiState.activeTab !== 'new') {
        productsUiState.editingProductId = null;
      }
      render('products');
    } else if (action.dataset.action === 'switch-unit-subtab') {
      productsUiState.unitSubTab = action.dataset.uep || 'g';
      render('products');
    } else if (action.dataset.action === 'focus-quick-unit-modal') {
      document.getElementById('unit-code')?.focus();
    } else if (action.dataset.action === 'toggle-unit-active') {
      const unitItem = (state.units || []).find((u) => u.id === action.dataset.id);
      if (unitItem) {
        unitItem.active = unitItem.active === false;
        if (saveData()) render('products');
      }
    } else if (action.dataset.action === 'toggle-upsert-drawer') {
      productsUiState.showUpsertDrawer = !productsUiState.showUpsertDrawer;
      render('products');
    } else if (action.dataset.action === 'toggle-catalog-audit') {
      productsUiState.showAuditPanel = !productsUiState.showAuditPanel;
      render('products');
    } else if (action.dataset.action === 'export-catalog-csv') {
      const csvRows = [
        'CODIGO_9_DIGITOS;CODIGO_FORMATADO;DESCRICAO;TIPO;RESTRICAO_XX;UEP;SALDO_ATUAL;CUSTO_BASE_UEP',
        ...(state.products || []).map((p, i) => {
          const c9 = ensureProductCode(p, i + 1);
          return [
            c9,
            formatProductCode9(c9),
            (p.name || '').replace(/;/g, ','),
            p.typeCode || '01',
            p.flowCode || '00',
            p.unit || 'g',
            Number(p.stock || 0),
            Number(computeBaseUnitCost(p) || 0).toFixed(6)
          ].join(';');
        })
      ].join('\n');
      const blob = new Blob([csvRows], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `catalogo_kitchen_9digitos_${isoToday()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotice('Catálogo exportado em CSV com códigos de 9 dígitos!');
    } else if (action.dataset.action === 'catalog-page-prev') {
      productsUiState.catalogPage = Math.max(1, (productsUiState.catalogPage || 1) - 1);
      render('products');
    } else if (action.dataset.action === 'catalog-page-next') {
      productsUiState.catalogPage = (productsUiState.catalogPage || 1) + 1;
      render('products');
    } else if (action.dataset.action === 'catalog-edit-product') {
      productsUiState.editingProductId = action.dataset.id;
      productsUiState.activeTab = 'new';
      render('products');
    } else if (action.dataset.action === 'catalog-duplicate-product') {
      const orig = currentProduct(action.dataset.id);
      if (orig) {
        const meta = productKindMeta(orig.kind);
        const fCode = String(orig.flowCode || '00').padStart(2, '0');
        const nextSeq = nextProductSequence9(meta.code, fCode);
        const newCode9 = buildProductCode9(meta.code, fCode, nextSeq);
        const copy = {
          ...JSON.parse(JSON.stringify(orig)),
          id: makeId(),
          code: newCode9,
          seqCode: nextSeq,
          name: `${orig.name} (Cópia)`
        };
        state.products.unshift(copy);
        ensureAutoGeneratedJokerRecipe(copy);
        if (saveData()) {
          showNotice(`Produto duplicado com novo código ${formatProductCode9(newCode9)} (BD: ${newCode9}).`);
          render('products');
        }
      }
    } else if (action.dataset.action === 'catalog-lot-history') {
      render('movements');
    } else if (action.dataset.action === 'catalog-view-recipe') {
      const prodId = action.dataset.id;
      const rec = (state.recipes || []).find((r) => r.productId === prodId);
      if (rec) {
        recipesUiState.editingRecipeId = rec.id;
        recipesUiState.draftRecipe = buildDefaultRecipeDraft(rec);
        recipesUiState.activeTab = 'editor';
      } else {
        recipesUiState.activeTab = 'catalog';
      }
      render('recipes');
    } else if (action.dataset.action === 'catalog-cost-sheet') {
      render('pricing');
    } else if (action.dataset.action === 'catalog-toggle-active') {
      const prod = currentProduct(action.dataset.id);
      if (prod) {
        prod.status = prod.status === 'Inativo' ? 'Ativo' : 'Inativo';
        if (saveData()) {
          showNotice(`Produto "${prod.name}" marcado como ${prod.status}.`);
          render('products');
        }
      }
    } else if (action.dataset.action === 'remove-equivalence') {
      if (Array.isArray(state.equivalences)) {
        state.equivalences = state.equivalences.filter((eq) => eq.id !== action.dataset.id);
        if (saveData()) {
          showNotice('Vínculo de equivalência removido.');
          render('products');
        }
      }
    } else if (action.dataset.action === 'toggle-more-dietary') {
      const moreBox = document.getElementById('more-dietary-options-89-80');
      if (moreBox) {
        const willShow = moreBox.hidden;
        moreBox.hidden = !willShow;
        action.setAttribute('aria-expanded', String(willShow));
        action.textContent = willShow ? 'Ocultar demais opções de 89 a 80 ▴' : 'Exibir demais opções de 89 a 80 ▾';
      }
    } else if (action.dataset.action === 'reset-product-form') {
      productsUiState.editingProductId = null;
      render('products');
    } else if (action.dataset.action === 'switch-recipes-tab') {
      recipesUiState.activeTab = action.dataset.tab === 'editor' ? 'editor' : 'catalog';
      recipesUiState.expandedSubstitutesIdx = null;
      if (recipesUiState.activeTab === 'editor' && !recipesUiState.draftRecipe) {
        recipesUiState.draftRecipe = buildDefaultRecipeDraft(null);
      }
      render('recipes');
    } else if (action.dataset.action === 'recipe-back-to-list') {
      recipesUiState.editingRecipeId = null;
      recipesUiState.draftRecipe = null;
      recipesUiState.expandedSubstitutesIdx = null;
      recipesUiState.activeTab = 'catalog';
      render('recipes');
    } else if (action.dataset.action === 'recipe-filter-status') {
      recipesUiState.catalogStatusFilter = action.dataset.status || 'all';
      render('recipes');
    } else if (action.dataset.action === 'recipe-new-blank') {
      recipesUiState.editingRecipeId = null;
      recipesUiState.draftRecipe = buildDefaultRecipeDraft(null);
      recipesUiState.expandedSubstitutesIdx = null;
      recipesUiState.activeTab = 'editor';
      render('recipes');
    } else if (action.dataset.action === 'recipe-edit' || action.dataset.action === 'recipe-detail-now') {
      const rec = (state.recipes || []).find((r) => r.id === action.dataset.id);
      if (rec) {
        recipesUiState.editingRecipeId = rec.id;
        recipesUiState.draftRecipe = buildDefaultRecipeDraft(rec);
        recipesUiState.expandedSubstitutesIdx = null;
        recipesUiState.activeTab = 'editor';
        render('recipes');
      }
    } else if (action.dataset.action === 'recipe-set-save-mode') {
      recipesUiState.pendingSaveMode = action.dataset.saveMode === 'draft' ? 'draft' : 'ok';
    } else if (action.dataset.action === 'recipe-delete') {
      const recId = action.dataset.id;
      if (recId && Array.isArray(state.recipes)) {
        const targetRec = state.recipes.find((r) => r.id === recId);
        state.recipes = state.recipes.filter((r) => r.id !== recId);
        recipesUiState.editingRecipeId = null;
        recipesUiState.draftRecipe = null;
        recipesUiState.expandedSubstitutesIdx = null;
        recipesUiState.activeTab = 'catalog';
        if (saveData()) {
          showNotice(`Ficha Técnica ${targetRec?.code || ''} excluída do catálogo.`);
          render('recipes');
        }
      }
    } else if (action.dataset.action === 'recipe-toggle-substitutes') {
      const idx = Number(action.dataset.index);
      recipesUiState.expandedSubstitutesIdx = recipesUiState.expandedSubstitutesIdx === idx ? null : idx;
      render('recipes');
    } else if (action.dataset.action === 'recipe-open-product-equivalences') {
      if (action.dataset.productId) {
        productsUiState.selectedEquivalencePrimaryId = action.dataset.productId;
      }
      productsUiState.activeTab = 'equivalences';
      render('products');
    } else if (action.dataset.action === 'recipe-simulate-mrp') {
      const rec = (state.recipes || []).find((r) => r.id === action.dataset.id);
      if (rec && rec.productId) {
        pcpUiState.simulatorProductId = rec.productId;
      }
      pcpUiState.activeTab = 'simulator';
      render('production');
    } else if (action.dataset.action === 'switch-pcp-tab') {
      pcpUiState.activeTab = action.dataset.tab || 'queue';
      render('production');
    } else if (action.dataset.action === 'pcp-toggle-new-op-modal') {
      pcpUiState.showNewOpModal = !pcpUiState.showNewOpModal;
      render('production');
    } else if (action.dataset.action === 'pcp-toggle-global-purchase') {
      pcpUiState.showGlobalPurchaseDrawer = !pcpUiState.showGlobalPurchaseDrawer;
      render('production');
    } else if (action.dataset.action === 'pcp-reset-demo-queue') {
      state.pcpQueue = initialData(true).pcpQueue;
      pcpUiState.simulatorUseBenchDemoStock = true;
      pcpUiState.queueFilter = 'all';
      if (saveData()) {
        showNotice('Fila do PCP restaurada com o cenário OP-00128 (20 un Brigadeiro no Pote · Gargalo de 18 potes e 15 adesivos) e OP-00129!');
        render('production');
      }
    } else if (action.dataset.action === 'pcp-send-op-to-purchase') {
      const op = (state.pcpQueue || []).find((o) => o.id === action.dataset.id);
      if (op) {
        const evalRes = evaluatePcpOrderMaterials(op);
        if (!Array.isArray(state.purchaseOrders)) state.purchaseOrders = [];
        let existingOc = state.purchaseOrders.find((oc) => oc.linkedOpCode === op.code);
        if (!existingOc) {
          existingOc = {
            id: `oc-${makeId()}`,
            code: `OC-000${42 + state.purchaseOrders.length}`,
            title: `Demanda da Produção - ${op.code} (${op.productName})`,
            linkedOpId: op.id,
            linkedOpCode: op.code,
            supplierName: 'Atacadão Distribuidora de Alimentos Ltda',
            issuedAtLabel: 'Agora mesmo',
            expectedDeliveryLabel: 'Hoje até 14:00',
            status: 'AGUARDANDO',
            items: evalRes.purchaseSuggestions.map((s) => ({
              productId: s.productId,
              productName: s.productName,
              unitCode: s.unitCode,
              pkgLabel: `${s.unitCode} - ${s.friendlyPkgName}`,
              pkgFactor: s.pkgFactor,
              packagesQty: s.packagesToBuy,
              uep: s.uep,
              totalBaseQty: s.totalPurchasedBase,
              totalLineValue: Math.max(18, Number(s.estimatedCost) || 21),
              controlsFefo: requiresFefoExpiryForProduct(currentProduct(s.productId)),
              storageLocation: 'Gaveteiro Descartáveis',
              summaryText: `Comprar ${s.friendlyPkgName}`
            }))
          };
          state.purchaseOrders.unshift(existingOc);
        } else {
          existingOc.status = 'AGUARDANDO';
        }
        purchasesUiState.activeTab = 'pending_ocs';
        if (saveData()) {
          showNotice(`Ordem de Compra ${existingOc.code} enviada para Compras e Recebimento (Aba 2: Ordens Pendentes PCP)!`);
          render('purchases');
        }
      }
    } else if (action.dataset.action === 'pcp-receive-global-purchases') {
      (state.pcpQueue || []).forEach((op) => {
        if (op.overrideAvailabilities) {
          delete op.overrideAvailabilities;
        }
      });
      pcpUiState.showGlobalPurchaseDrawer = false;
      if (saveData()) {
        showNotice('Sugestão de Compras Global recebida! Todas as Ordens de Produção bloqueadas foram liberadas para 🟢 PRONTA.');
        render('production');
      }
    } else if (action.dataset.action === 'pcp-apply-alt-packaging') {
      const op = (state.pcpQueue || []).find((o) => o.id === action.dataset.id);
      if (op) {
        delete op.overrideAvailabilities;
        op.forceSubstituteWarning = true;
        if (saveData()) {
          showNotice(`Embalagem alternativa homologada aplicada na ${op.code}! Status atualizado para 🟡 PRONTA COM SUBSTITUTO.`);
          render('production');
        }
      }
    } else if (action.dataset.action === 'pcp-start-op-now') {
      const op = (state.pcpQueue || []).find((o) => o.id === action.dataset.id);
      if (op) {
        op.status = 'in_progress';
        op.theoreticalInputWeightG = Math.round((Number(op.demandUnits) || 10) * 171.67);
        op.expectedPortions = (Number(op.demandUnits) || 10) * 3;
        pcpUiState.selectedCookingOpId = op.id;
        if (saveData()) {
          showNotice(`Produção da ${op.code} iniciada! Estoque físico reservado. Quando finalizar a panela, registre o peso na Aba 3 (Apontamento & Cocção).`);
          render('production');
        }
      }
    } else if (action.dataset.action === 'pcp-go-to-cooking') {
      pcpUiState.selectedCookingOpId = action.dataset.id;
      pcpUiState.activeTab = 'cooking';
      render('production');
    } else if (action.dataset.action === 'pcp-simulate-bottleneck-replenish') {
      pcpUiState.simulatorUseBenchDemoStock = !pcpUiState.simulatorUseBenchDemoStock;
      const poteProd = currentProduct('packaging-pote-100ml');
      const adesivoProd = currentProduct('packaging-adesivo-logo');
      if (!pcpUiState.simulatorUseBenchDemoStock) {
        if (poteProd) poteProd.stock = 68; // 18 + 50 (1 pacote PCT50PT)
        if (adesivoProd) adesivoProd.stock = 50; // 20 + 30 (1 folha FL30AD)
        showNotice('Simulação aplicada: +1 Pacote de 50 potes (68 un) e +1 Folha de 30 adesivos (50 un). Capacidade saltou de 6 para 16~22 unidades!');
      } else {
        showNotice('Simulador restaurado para o saldo inicial da bancada (18 potes e 20 adesivos → Limite Crítico: 6 unidades).');
      }
      render('production');
    } else if (action.dataset.action === 'pcp-create-op-at-max-limit') {
      const maxUnits = Math.max(1, Number(action.dataset.maxUnits) || 6);
      const prod = currentProduct(action.dataset.productId) || currentProduct('finished-brigadeiro-pote-3un');
      const rec = (state.recipes || []).find((r) => r.productId === prod?.id) || state.recipes[0];
      if (!Array.isArray(state.pcpQueue)) state.pcpQueue = [];
      const newOp = {
        id: makeId(),
        code: `OP-${String(130 + state.pcpQueue.length).padStart(5, '0')}`,
        recipeId: rec?.id || '',
        productId: prod?.id || '',
        productName: `${prod?.name || 'Brigadeiro no Pote'} (${maxUnits * 3} Potes Prontos)`,
        demandUnits: maxUnits,
        originLabel: 'Lote Máximo s/ Ruptura (Via Inversa TOC)',
        deliveryLabel: 'Imediato (Bancada)',
        responsible: 'Equipe Confeitaria',
        lotCode: `L-TOC-${isoToday().slice(5).replace('-', '')}`,
        status: 'open'
      };
      state.pcpQueue.unshift(newOp);
      pcpUiState.activeTab = 'queue';
      if (saveData()) {
        showNotice(`Ordem ${newOp.code} criada no limite máximo imediato (${maxUnits} unidades de venda / ${maxUnits * 3} potes) com 100% de cobertura de estoque!`);
        render('production');
      }
    } else if (action.dataset.action === 'pcp-cancel-cooking') {
      pcpUiState.activeTab = 'queue';
      render('production');
    } else if (action.dataset.action === 'pcp-print-batch-label' || action.dataset.action === 'pcp-preview-print-current-label') {
      const isCurrent = action.dataset.action === 'pcp-preview-print-current-label';
      const queue = Array.isArray(state.pcpQueue) ? state.pcpQueue : [];
      const activeOp = queue.find((o) => o.id === pcpUiState.selectedCookingOpId) || queue[0];
      const rec = (state.recipes || []).find((r) => r.id === (action.dataset.recipe || activeOp?.recipeId)) || state.recipes[0];
      const prod = currentProduct(rec?.productId || activeOp?.productId) || currentProduct('semi-brigadeiro-mass');
      const lotCode = isCurrent
        ? `L-${prod ? ensureProductCode(prod) : '040000015'}-${isoToday().replace(/-/g, '').slice(2)}`
        : (action.dataset.lot || 'L-261201-04');
      const weightG = isCurrent ? (Number(pcpUiState.cookingRealWeightG) || 4210) : (Number(action.dataset.weight) || 4210);
      const loc = isCurrent ? (pcpUiState.cookingStorageLocation || 'Câmara Fria A') : (action.dataset.loc || 'Câmara Fria A');
      const exp = isCurrent ? addDays(isoToday(), Number(prod?.shelfLifeDays) || 5) : (action.dataset.exp || addDays(isoToday(), 5));

      const lblObj = {
        id: makeId(),
        layoutId: 'layout-anvisa-60x40',
        sourceType: 'production',
        productId: prod?.id || 'semi-brigadeiro-mass',
        productCode9: prod ? formatProductCode9(ensureProductCode(prod)) : '02.00.00001',
        productName: prod?.name || rec?.name || 'Batelada de Produção',
        supplierLot: lotCode,
        subLotCode: lotCode,
        qtyFormatted: `${number(weightG, 0)} g`,
        receivedDate: isoToday(),
        openedDate: isoToday(),
        originalExpiryDate: exp,
        secondaryExpiryDate: exp,
        temperatureBand: deriveTemperatureBand(loc, prod),
        allergensText: deriveProductAllergenBanner(prod),
        storageLocation: loc,
        operator: activeOp?.responsible || user?.name || 'Maria Confeiteira',
        copies: 1
      };
      if (!Array.isArray(state.printedLabels)) state.printedLabels = [];
      state.printedLabels.unshift(lblObj);
      saveData();
      openPrintWindowForLabels([lblObj]);
      showNotice(`Etiqueta térmica RDC 216 do lote ${lotCode} enviada para impressão!`);
    } else if (action.dataset.action === 'switch-inventory-tab') {
      inventoryUiState.activeTab = action.dataset.tab || 'blind_count';
      render('losses');
    } else if (action.dataset.action === 'inv-print-blind-sheet') {
      openPrintWindowForBlindSheet(inventoryUiState.selectedSectorId);
      showNotice('Folha padronizada de Contagem Cega (prancheta física sem saldo teórico) aberta para impressão!');
    } else if (action.dataset.action === 'inv-toggle-add-extra') {
      inventoryUiState.showAddExtraModal = !inventoryUiState.showAddExtraModal;
      render('losses');
    } else if (action.dataset.action === 'inv-save-blind-line') {
      const lines = ensureBlindSectorLines(inventoryUiState.selectedSectorId);
      const line = lines[Number(action.dataset.index)];
      if (line) {
        line.counted = true;
        const prod = currentProduct(line.productId);
        showNotice(`Contagem física de "${prod?.name || 'Item'}" salva (${number(computeBlindLineTotalUep(line), line.uep === 'un' ? 0 : 2)} ${line.uep}).`);
        render('losses');
      }
    } else if (action.dataset.action === 'inv-recount-line') {
      const lines = ensureBlindSectorLines(inventoryUiState.selectedSectorId);
      const line = lines[Number(action.dataset.index)];
      if (line) {
        line.closedQty = 0;
        line.looseQty = 0;
        line.counted = false;
        render('losses');
      }
    } else if (action.dataset.action === 'inv-finalize-blind-count') {
      const sectorId = inventoryUiState.selectedSectorId;
      const sectorMeta = KITCHEN_PHYSICAL_SECTORS.find((s) => s.id === sectorId) || KITCHEN_PHYSICAL_SECTORS[0];
      const blindLines = ensureBlindSectorLines(sectorId);
      if (!Array.isArray(state.inventorySessions)) state.inventorySessions = [];

      const sessionCode = `INV-${isoToday().replace(/-/g, '')}-0${state.inventorySessions.length + 1}`;
      const evaluatedLines = blindLines.map((bl) => {
        const prod = currentProduct(bl.productId);
        const countedQty = computeBlindLineTotalUep(bl);
        const theoreticalQty = Number(prod?.stock) || 0;
        const diffQty = Number((countedQty - theoreticalQty).toFixed(2));
        const unitCostVal = prod ? (costPerUnit(prod.id) || computeBaseUnitCost(prod)) : 0;
        const financialImpact = Number((diffQty * unitCostVal).toFixed(2));
        let diffHint = '100% conforme';
        if (Math.abs(diffQty) > 0.001) {
          if (bl.looseFactor > 1 && Math.abs(diffQty) >= bl.looseFactor) {
            diffHint = `~${(Math.abs(diffQty) / bl.looseFactor).toFixed(1)} unid. avulsas`;
          } else {
            diffHint = diffQty < 0 ? 'Falta física' : 'Sobra física';
          }
        }
        return {
          id: makeId(),
          productId: bl.productId,
          lotCode: bl.lotCode,
          location: bl.location,
          theoreticalQty,
          countedQty,
          closedQty: bl.closedQty,
          closedLabel: bl.closedLabel,
          closedFactor: bl.closedFactor,
          looseQty: bl.looseQty,
          looseLabel: bl.looseLabel,
          looseFactor: bl.looseFactor,
          uep: bl.uep,
          unitCost: unitCostVal,
          diffQty,
          diffCommercialHint: diffHint,
          financialImpact,
          adjusted: Math.abs(diffQty) <= 0.001,
          reasonCode: '05',
          reasonLabel: ''
        };
      });

      const newSession = {
        id: makeId(),
        code: sessionCode,
        sectorId,
        sectorLabel: sectorMeta.label,
        operator: inventoryUiState.operatorName || 'Maria Confeiteira',
        finishedAt: `${friendlyDate(isoToday())} - Agora`,
        status: evaluatedLines.every((l) => l.adjusted) ? 'homologated' : 'pending_review',
        lines: evaluatedLines,
        extraConformCount: 0
      };
      state.inventorySessions.unshift(newSession);
      inventoryUiState.selectedSessionId = newSession.id;
      const firstDiv = evaluatedLines.find((l) => !l.adjusted);
      inventoryUiState.adjustingLineId = firstDiv ? firstDiv.id : '';
      inventoryUiState.activeTab = 'conciliation';
      if (saveData()) {
        showNotice(`Contagem cega finalizada! Sessão ${sessionCode} enviada para Conciliação Gerencial (Aba 2).`);
        render('losses');
      }
    } else if (action.dataset.action === 'inv-open-adjust-modal') {
      inventoryUiState.adjustingLineId = action.dataset.lineId || '';
      render('losses');
    } else if (action.dataset.action === 'inv-reject-recount') {
      const sess = (state.inventorySessions || []).find((s) => s.id === action.dataset.sessionId);
      if (sess) {
        sess.status = 'recount_requested';
        const blindLines = ensureBlindSectorLines(sess.sectorId || 'seco');
        blindLines.forEach((bl) => { bl.counted = false; });
        inventoryUiState.selectedSectorId = sess.sectorId || 'seco';
        if (saveData()) {
          showNotice(`Contagem ${sess.code} rejeitada! 2ª Contagem Cega obrigatória solicitada para o setor.`);
          render('losses');
        }
      }
    } else if (action.dataset.action === 'loss-reset-quick-form') {
      inventoryUiState.quickLossInputQty = 100;
      inventoryUiState.quickLossNotes = '';
      render('losses');
    } else if (action.dataset.action === 'express-select-op') {
      const nextOp = action.dataset.op || 'finish_pan';
      expressUiState.operation = nextOp;
      if (nextOp === 'finish_pan') {
        expressUiState.productId = 'semi-brigadeiro-mass';
        expressUiState.qty = 450;
        expressUiState.unitKey = 'uep';
        expressUiState.destOrReason = 'Câmara Fria A';
      } else if (nextOp === 'quick_loss') {
        expressUiState.productId = 'semi-brigadeiro-mass';
        expressUiState.qty = 250;
        expressUiState.unitKey = 'uep';
        expressUiState.destOrReason = '04';
      } else {
        expressUiState.productId = 'ingredient-sugar-25kg';
        expressUiState.qty = 5000;
        expressUiState.unitKey = 'uep';
        expressUiState.destOrReason = 'Pote Hermético Seco (+30d)';
      }
      render('express');
    } else if (action.dataset.action === 'recipe-add-mass-line') {
      const draft = ensureDraftRecipe();
      draft.massItems.push({
        id: makeId(),
        productId: 'ingredient-milk',
        inputQty: 100,
        inputMeasure: 'base_g',
        qty: 100
      });
      render('recipes');
    } else if (action.dataset.action === 'recipe-remove-mass-line') {
      const draft = ensureDraftRecipe();
      const idx = Number(action.dataset.index);
      if (draft.massItems.length > 1) {
        draft.massItems.splice(idx, 1);
        recipesUiState.expandedSubstitutesIdx = null;
        render('recipes');
      } else {
        showNotice('A ficha técnica precisa ter ao menos um insumo de produção na panela.', true);
      }
    } else if (action.dataset.action === 'recipe-add-pkg-line') {
      const draft = ensureDraftRecipe();
      draft.packagingItems.push({
        id: makeId(),
        productId: 'packaging-pote-100ml',
        qty: Math.max(1, Number(draft.yieldQty) || 1)
      });
      render('recipes');
    } else if (action.dataset.action === 'recipe-remove-pkg-line') {
      const draft = ensureDraftRecipe();
      const idx = Number(action.dataset.index);
      draft.packagingItems.splice(idx, 1);
      render('recipes');
    } else if (action.dataset.action === 'switch-pos-tab') {
      posUiState.activeTab = action.dataset.tab || 'checkout';
      render('pos');
    } else if (action.dataset.action === 'pos-filter-menu-type') {
      posUiState.menuTypeFilter = action.dataset.type || 'all';
      render('pos');
    } else if (action.dataset.action === 'pos-cart-add') {
      const prod = currentProduct(action.dataset.productId);
      if (prod) {
        const existing = posUiState.cart.find((c) => c.productId === prod.id);
        if (existing) {
          existing.qty += 1;
        } else {
          posUiState.cart.push({
            id: makeId(),
            productId: prod.id,
            qty: 1,
            unitPrice: Number(prod.suggestedPrice || ensureSalePresentations(prod)[0]?.suggestedPrice || 10)
          });
        }
        syncFirstSplitPaymentWithDueNow();
        render('pos');
      }
    } else if (action.dataset.action === 'pos-cart-step') {
      const idx = Number(action.dataset.index);
      const delta = Number(action.dataset.delta) || 0;
      const item = posUiState.cart[idx];
      if (item) {
        item.qty += delta;
        if (item.qty <= 0) posUiState.cart.splice(idx, 1);
        syncFirstSplitPaymentWithDueNow();
        render('pos');
      }
    } else if (action.dataset.action === 'pos-cart-remove') {
      posUiState.cart.splice(Number(action.dataset.index), 1);
      syncFirstSplitPaymentWithDueNow();
      render('pos');
    } else if (action.dataset.action === 'pos-toggle-comodato-picker') {
      posUiState.showComodatoPicker = !posUiState.showComodatoPicker;
      render('pos');
    } else if (action.dataset.action === 'pos-confirm-attach-comodato') {
      const prodEl = document.getElementById('pos-comodato-prod');
      const qtyEl = document.getElementById('pos-comodato-qty');
      const retEl = document.getElementById('pos-comodato-return');
      posUiState.attachedComodato = {
        productId: prodEl?.value || 'comodato-bandeja-espelhada',
        qty: Math.max(1, Number(qtyEl?.value) || 1),
        returnDueDate: retEl?.value || addDays(isoToday(), 2)
      };
      posUiState.showComodatoPicker = false;
      render('pos');
    } else if (action.dataset.action === 'pos-remove-comodato') {
      posUiState.attachedComodato = null;
      render('pos');
    } else if (action.dataset.action === 'pos-add-split-line') {
      const t = computeCartTotals();
      posUiState.splitPayments.push({
        id: makeId(),
        method: 'credit_1x',
        amount: Math.max(0, Number((t.dueNow - t.paidNow).toFixed(2)))
      });
      render('pos');
    } else if (action.dataset.action === 'pos-remove-split') {
      if (posUiState.splitPayments.length > 1) {
        posUiState.splitPayments.splice(Number(action.dataset.index), 1);
        render('pos');
      }
    } else if (action.dataset.action === 'pos-save-as-quote') {
      const totals = computeCartTotals();
      const firstItem = posUiState.cart[0];
      const costEst = posUiState.cart.reduce((s, c) => s + costPerUnit(c.productId) * Number(c.qty || 1), 0);
      state.quotes.push({
        id: makeId(),
        event: `Orçamento PDV (${posUiState.channel})`,
        customer: posUiState.customerName || 'Consumidor Final',
        productId: firstItem?.productId || 'finished-brigadeiro-pote-3un',
        qty: posUiState.cart.reduce((s, c) => s + Number(c.qty || 0), 0) || 1,
        cost: costEst,
        price: totals.total,
        margin: totals.total > 0 ? ((totals.total - costEst) / totals.total) * 100 : 0
      });
      if (saveData()) {
        showNotice(`Orçamento salvo com sucesso (${money(totals.total)}) sem movimentar estoque nem caixa!`);
        render('quotes');
      }
    } else if (action.dataset.action === 'pv-toggle-receipt-preview') {
      const id = action.dataset.id;
      posUiState.inspectingReceiptPvId = posUiState.inspectingReceiptPvId === id ? '' : id;
      render('pos');
    } else if (action.dataset.action === 'pv-print-receipt') {
      const pv = (state.salesOrders || []).find((p) => p.id === action.dataset.id);
      if (pv) {
        openPrintWindowForReceiptOrOrder(pv, 'receipt');
        showNotice(`Recibo #${pv.receiptNumber} (${pv.code}) aberto para impressão 80mm / PDF!`);
      }
    } else if (action.dataset.action === 'pv-copy-whatsapp') {
      const pv = (state.salesOrders || []).find((p) => p.id === action.dataset.id);
      if (pv) {
        const txt = formatOperationalReceiptText(pv);
        navigator.clipboard?.writeText?.(txt).catch(() => {});
        showNotice(`Recibo #${pv.receiptNumber} copiado e pronto para colar no WhatsApp do cliente!`);
      }
    } else if (action.dataset.action === 'pv-convert-fiscal-now') {
      // IDEMPOTENT FISCAL CONVERSION: emits NFC-e / NF-e WITHOUT deducting stock or adding cash twice!
      const pv = (state.salesOrders || []).find((p) => p.id === action.dataset.id);
      if (pv && !pv.canceled) {
        const isPjOrB2b = String(pv.customerDoc || '').replace(/\D/g, '').length === 14 || pv.fiscalStatus === 'pending_nfe';
        const seqTail = String(pv.code || '0489').slice(-4);
        pv.fiscalStatus = isPjOrB2b ? 'nfe_issued' : 'nfce_issued';
        pv.fiscalKey = `3526 1214 5585 0001 90${isPjOrB2b ? '55' : '65'} 0010 0000 ${seqTail} 1928 3746 10`;
        pv.fiscalDocLabel = isPjOrB2b
          ? `NF-e DANFE #00${seqTail} Emitida (Idempotente — Estoque e Caixa preservados s/ duplicidade)`
          : `NFC-e #00${seqTail} Autorizada SEFAZ (Idempotente — Estoque e Caixa preservados s/ duplicidade)`;
        if (saveData()) {
          showNotice(`🧾 Documento fiscal emitido para ${pv.code}! Regra de Ouro respeitada: zero baixa duplicada no estoque e zero duplicidade no caixa!`);
          render(activePage);
        }
      }
    } else if (action.dataset.action === 'pv-settle-remaining') {
      const pv = (state.salesOrders || []).find((p) => p.id === action.dataset.id);
      if (pv && !pv.canceled && Number(pv.remainingAmount) > 0) {
        const paidRest = Number(pv.remainingAmount);
        pv.paidAmount = Number((Number(pv.paidAmount || 0) + paidRest).toFixed(2));
        pv.netAmount = Number((Number(pv.netAmount || 0) + paidRest).toFixed(2));
        pv.remainingAmount = 0;
        if (!Array.isArray(pv.payments)) pv.payments = [];
        pv.payments.push({
          method: 'pix',
          label: 'Quitação Saldo Restante (Pix)',
          amount: paidRest,
          feeRate: 0,
          feeAmount: 0,
          netAmount: paidRest,
          settlement: 'D+0'
        });
        const openLedger = (state.ledger || []).find((l) => !l.paid && (l.pvCode === pv.code || String(l.description || '').includes(pv.code)));
        if (openLedger) {
          openLedger.paid = true;
        } else {
          state.ledger.push({
            id: makeId(),
            kind: 'income',
            pvCode: pv.code,
            description: `Quitação Saldo Restante ${pv.code} (${pv.customerName})`,
            amount: paidRest,
            dueDate: isoToday(),
            paid: true,
            source: 'Venda'
          });
        }
        if (saveData()) {
          showNotice(`💰 Saldo restante de ${money(paidRest)} do pedido ${pv.code} recebido e quitado no turno atual (sem alterar estoque)!`);
          render(activePage);
        }
      }
    } else if (action.dataset.action === 'pv-return-comodato') {
      const pv = (state.salesOrders || []).find((p) => p.id === action.dataset.id);
      if (pv?.comodato && !pv.comodato.returned) {
        const cp = currentProduct(pv.comodato.productId);
        const rQty = Math.max(1, Number(pv.comodato.qty) || 1);
        if (cp) {
          updateProductStock(cp.id, rQty, 'loan_return', `Retorno de Comodato (11) do pedido ${pv.code} (${pv.customerName})`, {
            commercialUnit: 'Retorno Comodato',
            commercialQty: rQty,
            commercialUnitValue: 0,
            factorUsed: 1,
            baseUnit: cp.unit || 'un',
            baseQty: rQty,
            baseUnitCost: computeBaseUnitCost(cp),
            operator: state.cashShift?.operator || 'Recepção'
          });
          cp.loanedOutQty = Math.max(0, (Number(cp.loanedOutQty) || 0) - rQty);
        }
        pv.comodato.returned = true;
        if (saveData()) {
          showNotice(`↩️ Devolução registrada! ${rQty}x "${pv.comodato.name}" retornou ao estoque físico disponível.`);
          render(activePage);
        }
      }
    } else if (action.dataset.action === 'pv-cancel-reverse') {
      const pv = (state.salesOrders || []).find((p) => p.id === action.dataset.id);
      if (pv && !pv.canceled) {
        assertPeriodOpenForDate(pv.dateIso || isoToday(), `Estorno do pedido ${pv.code}`);
        requestManagerPinGuard('pv_cancel_reverse', `Estorno / Cancelamento do Pedido ${pv.code} (${pv.customerName} · ${money(pv.total)})`, {
          pvId: pv.id,
          defaultReason: `Solicitação de cancelamento/estorno do pedido ${pv.code}`
        });
        return;
      }
      if (false) {
        // Reverse stock or cancel unstarted OP
        if (pv.linkedOpCode) {
          state.pcpQueue = (state.pcpQueue || []).filter((o) => o.code !== pv.linkedOpCode);
        } else {
          (pv.items || []).forEach((it) => {
            const prod = currentProduct(it.productId);
            if (!prod || it.typeCode === '10') return;
            if (it.typeCode === '06' && Array.isArray(prod.kitComponents)) {
              prod.kitComponents.forEach((comp) => {
                const child = currentProduct(comp.productId);
                if (child && child.movesStock !== false) {
                  updateProductStock(child.id, Number(comp.qty) * Number(it.qty), 'reversal_in', `Estorno ${pv.code}`);
                }
              });
            } else if (prod.movesStock !== false) {
              updateProductStock(prod.id, Number(it.qty), 'reversal_in', `Estorno ${pv.code}`);
            }
          });
        }
        if (pv.comodato && !pv.comodato.returned) {
          const cp = currentProduct(pv.comodato.productId);
          if (cp) {
            updateProductStock(cp.id, Number(pv.comodato.qty || 1), 'loan_return', `Estorno Comodato ${pv.code}`);
            cp.loanedOutQty = Math.max(0, (Number(cp.loanedOutQty) || 0) - Number(pv.comodato.qty || 1));
          }
          pv.comodato.returned = true;
        }
        if (Number(pv.paidAmount) > 0) {
          state.ledger.push({
            id: makeId(),
            kind: 'expense',
            pvCode: pv.code,
            description: `Estorno / Devolução ao Cliente ref. ${pv.code} (${pv.customerName})`,
            amount: Number(pv.paidAmount),
            dueDate: isoToday(),
            paid: true,
            source: 'Estorno PV'
          });
        }
        pv.canceled = true;
        pv.dispatchStatus = 'canceled';
        pv.fiscalDocLabel = `Cancelado / Estornado (${pv.fiscalDocLabel})`;
        if (saveData()) {
          showNotice(`❌ Pedido ${pv.code} estornado com segurança: saldo devolvido ao estoque/PCP e lançamento de estorno gravado no caixa!`);
          render(activePage);
        }
      }
    } else if (action.dataset.action === 'pos-open-drawer-modal') {
      posUiState.showDrawerModal = action.dataset.mode || '';
      render('pos');
    } else if (action.dataset.action === 'switch-orders-tab') {
      ordersUiState.activeTab = action.dataset.tab || 'expedition';
      render('orders');
    } else if (action.dataset.action === 'kds-print-ticket') {
      const pv = (state.salesOrders || []).find((p) => p.id === action.dataset.id);
      if (pv) {
        openPrintWindowForReceiptOrOrder(pv, 'kds');
        showNotice(`Comanda de separação KDS do pedido ${pv.code} enviada para impressão!`);
      }
    } else if (action.dataset.action === 'kds-mark-dispatched') {
      const pv = (state.salesOrders || []).find((p) => p.id === action.dataset.id);
      if (pv && pv.dispatchStatus !== 'dispatched') {
        const packProd = currentProduct(pv.dispatchPackProductId || 'packaging-sacola-kraft');
        if (packProd && Number(packProd.stock) > 0) {
          updateProductStock(packProd.id, -1, 'dispatch_packaging', `Baixa automática Embalagem de Despacho (07) · ${pv.code}`, {
            commercialUnit: 'Sacola Despacho KDS',
            commercialQty: 1,
            commercialUnitValue: computeBaseUnitCost(packProd),
            factorUsed: 1,
            baseUnit: packProd.unit || 'un',
            baseQty: -1,
            baseUnitCost: computeBaseUnitCost(packProd),
            operator: 'Expedição KDS'
          });
        }
        pv.dispatchStatus = 'dispatched';
        if (saveData()) {
          showNotice(`✅ Pedido ${pv.code} despachado/entregue! 1x "${packProd?.name || 'Sacola Kraft M'}" (07) baixada automaticamente no estoque.`);
          render('orders');
        }
      }
    } else if (action.dataset.action === 'kds-send-scheduled-to-sep') {
      const pv = (state.salesOrders || []).find((p) => p.id === action.dataset.id);
      if (pv) {
        pv.dispatchStatus = 'separating';
        ordersUiState.activeTab = 'expedition';
        if (saveData()) {
          showNotice(`Encomenda ${pv.code} liberada para separação na Aba 1 (Expedição KDS)!`);
          render('orders');
        }
      }
    } else if (action.dataset.action === 'orders-new-future-in-pos') {
      posUiState.channel = 'Encomenda Futura';
      posUiState.deliveryDateIso = addDays(isoToday(), 2);
      posUiState.paymentCondition = 'deposit_50';
      posUiState.activeTab = 'checkout';
      syncFirstSplitPaymentWithDueNow();
      render('pos');
    } else if (action.dataset.action === 'switch-pricing-tab') {
      pricingUiState.activeTab = action.dataset.tab || 'channels';
      render('pricing');
    } else if (action.dataset.action === 'pricing-remove-fixed-cost') {
      state.fixedCosts = (state.fixedCosts || []).filter((f) => f.id !== action.dataset.id);
      if (saveData()) {
        showNotice('Custo fixo removido do cálculo de Ponto de Equilíbrio.');
        render('pricing');
      }
    } else if (action.dataset.action === 'switch-payables-tab') {
      payablesUiState.activeTab = action.dataset.tab || 'titles';
      render('payables');
    } else if (action.dataset.action === 'payables-filter-kind') {
      payablesUiState.filterKind = action.dataset.kind || 'all';
      render('payables');
    } else if (action.dataset.action === 'reconcile-bank-batch') {
      const rec = (state.bankReconciliations || []).find((r) => r.id === action.dataset.id);
      if (rec && rec.status !== 'reconciled') {
        const diffLoss = Math.max(0, Number((rec.expectedNet - rec.actualBankCredited).toFixed(2)));
        rec.status = 'reconciled';
        if (diffLoss > 0) {
          state.ledger.push({
            id: makeId(),
            kind: 'expense',
            dreCategory: 'fixed_expense',
            description: `Ajuste Conciliação Extrato: ${rec.channelLabel} (${rec.divergenceNote})`,
            amount: diffLoss,
            dueDate: isoToday(),
            settlementDate: isoToday(),
            paid: true,
            source: 'Conciliação Bancária'
          });
        }
        if (saveData()) {
          showNotice(`Extrato conciliado! Diferença de ${money(diffLoss)} registrada e auditada para o saldo bancário bater 100%.`);
          render('payables');
        }
      }
    } else if (action.dataset.action === 'switch-reports-tab') {
      reportsUiState.activeTab = action.dataset.tab || 'dre';
      render('reports');
    } else if (action.dataset.action === 'toggle-ledger') {
      const item = state.ledger.find((entry) => entry.id === action.dataset.id);
      if (!item) throw new Error('Lançamento não encontrado.');
      item.paid = !item.paid;
      if (saveData()) render('payables');
    } else if (action.dataset.action === 'switch-purchases-tab') {
      purchasesUiState.activeTab = action.dataset.tab || 'receive';
      render('purchases');
    } else if (action.dataset.action === 'switch-purchase-entry-mode') {
      purchasesUiState.entryMode = action.dataset.mode || 'manual';
      render('purchases');
    } else if (action.dataset.action === 'purchase-load-sample-xml') {
      const sampleXml = `<nfeProc><NFe><infNFe><ide><nNF>0048210</nNF></ide><emit><xNome>Atacadão Distribuidora de Alimentos Ltda</xNome></emit><det nItem="1"><prod><cProd>FORN-LC395-CX24</cProd><cEAN>7891000100103</cEAN><xProd>Leite Condensado Integral 395g</xProd><uCom>CX24LT395</uCom><qCom>2</qCom><vProd>380.00</vProd></prod><rastro><nLote>LOTE-NESTLE-9482B</nLote><dVal>2027-08-15</dVal></rastro></det><det nItem="2"><prod><cProd>EMB-PT100-50</cProd><cEAN>7897000000121</cEAN><xProd>Pote Plástico 100ml</xProd><uCom>PCT50PT</uCom><qCom>1</qCom><vProd>21.00</vProd></prod></det><det nItem="3"><prod><cProd>GRAF-AD30</cProd><cEAN>7897000000152</cEAN><xProd>Adesivo Redondo Logo</xProd><uCom>FL30AD</uCom><qCom>2</qCom><vProd>21.00</vProd></prod></det><cobr><dup><dVenc>${addDays(isoToday(), 15)}</dVenc></dup></cobr></infNFe></NFe></nfeProc>`;
      const parsed = parseNfeXmlToReceiptLines(sampleXml);
      purchasesUiState.supplierName = parsed.supplierName;
      purchasesUiState.invoiceNumber = parsed.invoiceNumber;
      purchasesUiState.payableDueDate = parsed.dueDate;
      purchasesUiState.linkedOcId = 'oc-00042';
      purchasesUiState.receiptLines = parsed.lines;
      showNotice('XML da NF-e #0048210 importado! Potes (50 un) + Adesivos (60 un) + Leite Condensado carregados. Clique em CONCLUIR ENTRADA para ver o Cross-Docking liberar a OP-00128!');
      render('purchases');
    } else if (action.dataset.action === 'purchase-load-divergence-scenario' || action.dataset.action === 'purchase-simulate-ocr-romaneio') {
      purchasesUiState.supplierName = 'Atacadão Distribuidora de Alimentos Ltda';
      purchasesUiState.invoiceNumber = action.dataset.action === 'purchase-simulate-ocr-romaneio' ? 'ROM-000914' : 'NF-0048255';
      purchasesUiState.receiptLines = [
        {
          id: makeId(),
          productId: 'ingredient-milk',
          productCode9: '01.00.00001',
          productName: 'Leite Condensado Integral 395g',
          unitCode: 'CX24LT395',
          pkgLabel: 'caixas',
          subUnitCountPerPkg: 24,
          subUnitLabel: 'lata',
          pkgFactor: 9480,
          invoicedPackagesQty: 10,
          acceptedPackagesQty: 8,
          packagesQty: 8,
          divergenceReason: 'Falta + Avaria combinadas (faltou 1 caixa + 1 caixa molhada/latas amassadas)',
          uep: 'g',
          totalBaseQty: 75840,
          invoicedLineValue: 1900.0,
          totalLineValue: 1520.0,
          refusedValue: 380.0,
          controlsFefo: true,
          manufacturerLot: 'LOTE-NESTLE-9510A',
          expiryDate: '2027-07-20',
          shortShelfLifeAccepted: false,
          receivedAt: isoToday(),
          storageLocation: 'Almoxarifado Seco - Prateleira B2'
        }
      ];
      showNotice('Cenário de Divergência carregado: 10 caixas no papel, 8 caixas aceitas p/ estoque e 2 recusadas (R$ 380,00 de glosa + Comunicado Padronizado gerado)!');
      render('purchases');
    } else if (action.dataset.action === 'purchase-simulate-short-expiry') {
      purchasesUiState.expiryDate = addDays(purchasesUiState.receivedAt || isoToday(), 7);
      purchasesUiState.acceptShortShelfLife = false;
      showNotice('Validade simulada para apenas 7 dias! Observe o Alerta Sanitário Amarelo abaixo.');
      render('purchases');
    } else if (action.dataset.action === 'purchase-ocr-label-photo') {
      const randSuffix = Math.floor(1000 + Math.random() * 9000);
      purchasesUiState.manufacturerLot = `LOTE-NESTLE-${randSuffix}B`;
      purchasesUiState.expiryDate = '2027-08-15';
      showNotice(`Rótulo lido via OCR da câmera! Lote identificado: ${purchasesUiState.manufacturerLot} · Validade: 15/08/2027.`);
      render('purchases');
    } else if (action.dataset.action === 'purchase-print-lot-label') {
      const lines = ensureReceiptLines();
      const line = lines.find((l) => l.id === action.dataset.id);
      if (line) {
        const prod = currentProduct(line.productId);
        const secDays = Number(prod?.secondaryShelfLifeDays) || (getMinimumSafeShelfLifeDays(prod, line.storageLocation) === 5 ? 3 : 5);
        const labelObj = {
          id: makeId(),
          layoutId: 'layout-compact-50x30',
          sourceType: 'receipt',
          productId: line.productId,
          productCode9: line.productCode9,
          productName: line.productName,
          supplierLot: line.manufacturerLot || 'ISENTO',
          subLotCode: line.manufacturerLot || 'ISENTO',
          qtyFormatted: `${number(line.totalBaseQty, 0)} ${line.uep} (${line.acceptedPackagesQty ?? line.packagesQty}× ${line.unitCode})`,
          receivedDate: line.receivedAt || purchasesUiState.receivedAt || isoToday(),
          openedDate: isoToday(),
          originalExpiryDate: line.expiryDate || '',
          secondaryExpiryDate: line.controlsFefo ? computeSecondaryAnvisaExpiry(isoToday(), secDays, line.expiryDate) : '',
          storageLocation: line.storageLocation,
          operator: user?.name || 'Operador Doca',
          copies: Math.max(1, Math.round(Number(line.acceptedPackagesQty ?? line.packagesQty) || 1))
        };
        if (!Array.isArray(state.printedLabels)) state.printedLabels = [];
        state.printedLabels.unshift(labelObj);
        purchasesUiState.activeLabelPreview = labelObj;
        saveData();
        showNotice(`Etiqueta compacta de lote gerada para "${line.productName}" (Validade pós-abertura: ${labelObj.secondaryExpiryDate ? friendlyDate(labelObj.secondaryExpiryDate) : 'Não expira'})!`);
        render('purchases');
      }
    } else if (action.dataset.action === 'purchase-print-single-label') {
      if (purchasesUiState.activeLabelPreview) {
        const opened = openPrintWindowForLabels([purchasesUiState.activeLabelPreview]);
        showNotice(opened ? 'Janela de impressão térmica enviada!' : 'Etiqueta pronta na Fila de Impressão Térmica!');
      }
    } else if (action.dataset.action === 'purchase-open-fractioning-routine') {
      if (action.dataset.productId) labelsUiState.selectedProductId = action.dataset.productId;
      labelsUiState.activeTab = 'fractioning';
      render('labels');
    } else if (action.dataset.action === 'purchase-close-label-preview') {
      purchasesUiState.activeLabelPreview = null;
      render('purchases');
    } else if (action.dataset.action === 'purchase-go-unlocked-pcp') {
      pcpUiState.activeTab = 'queue';
      render('production');
    } else if (action.dataset.action === 'purchase-copy-anomaly-notice') {
      if (purchasesUiState.lastAnomalyNoticeText && navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(purchasesUiState.lastAnomalyNoticeText).catch(() => {});
      }
      showNotice('Comunicado padronizado de divergência copiado para a área de transferência!');
    } else if (action.dataset.action === 'purchase-print-anomaly-notice') {
      if (typeof window !== 'undefined' && typeof window.open === 'function' && purchasesUiState.lastAnomalyNoticeText) {
        const w = window.open('', '_blank', 'width=640,height=520');
        if (w?.document) {
          w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Termo de Ressalva / Divergência</title></head><body onload="window.print()" style="font-family:sans-serif;padding:24px"><pre style="white-space:pre-wrap;font-size:13px;border:2px solid #000;padding:16px">${escapeHtml(purchasesUiState.lastAnomalyNoticeText)}\n\n__________________________________________\nAssinatura do Motorista / Entregador</pre></body></html>`);
          w.document.close();
        }
      }
      showNotice('Termo de Ressalva / Divergência preparado para impressão e assinatura no canhoto!');
    } else if (action.dataset.action === 'purchase-edit-line') {
      const lines = ensureReceiptLines();
      const line = lines.find((l) => l.id === action.dataset.id);
      if (line) {
        purchasesUiState.editingLineId = line.id;
        purchasesUiState.selectedProductId = line.productId;
        purchasesUiState.selectedUnitCode = line.unitCode;
        purchasesUiState.invoicedPackagesQty = line.invoicedPackagesQty ?? line.packagesQty;
        purchasesUiState.acceptedPackagesQty = line.acceptedPackagesQty ?? line.packagesQty;
        purchasesUiState.divergenceReason = line.divergenceReason || DIVERGENCE_REASONS_LIST[1];
        purchasesUiState.lineTotalValue = line.invoicedLineValue ?? line.totalLineValue;
        purchasesUiState.manufacturerLot = line.manufacturerLot || 'LOTE-NESTLE-9482B';
        purchasesUiState.expiryDate = line.expiryDate || '2027-08-15';
        purchasesUiState.storageLocation = line.storageLocation || 'Almoxarifado Seco - Prateleira B2';
        showNotice(`Editando "${line.productName}". Ajuste Qtd. Aceita / Divergência no Passo 2 e clique em [SALVAR ALTERAÇÃO DO ITEM].`);
        render('purchases');
      }
    } else if (action.dataset.action === 'purchase-remove-line') {
      const lines = ensureReceiptLines();
      purchasesUiState.receiptLines = lines.filter((l) => l.id !== action.dataset.id);
      render('purchases');
    } else if (action.dataset.action === 'purchase-cancel-receipt') {
      purchasesUiState.receiptLines = [];
      purchasesUiState.editingLineId = null;
      purchasesUiState.lastCrossDockingUnlocks = [];
      showNotice('Conferência de entrada limpa.');
      render('purchases');
    } else if (action.dataset.action === 'purchase-pull-oc-to-tab1') {
      const oc = (state.purchaseOrders || []).find((o) => o.id === action.dataset.id);
      if (oc) {
        purchasesUiState.linkedOcId = oc.id;
        purchasesUiState.supplierName = oc.supplierName || 'Atacadão Distribuidora de Alimentos Ltda';
        purchasesUiState.receiptLines = (oc.items || []).map((it) => {
          const p = currentProduct(it.productId);
          const qty = Number(it.packagesQty) || 1;
          const val = Number(it.totalLineValue) || 21.0;
          return {
            id: makeId(),
            productId: it.productId,
            productCode9: p ? formatProductCode9(ensureProductCode(p)) : '07.00.00012',
            productName: it.productName || p?.name || 'Item OC',
            unitCode: it.unitCode || 'PCT50PT',
            pkgLabel: it.unitCode?.startsWith('CX') ? 'caixas' : it.unitCode?.startsWith('FL') ? 'folhas' : 'pacotes',
            subUnitCountPerPkg: it.pkgFactor || 50,
            subUnitLabel: 'un',
            pkgFactor: Number(it.pkgFactor) || 50,
            invoicedPackagesQty: qty,
            acceptedPackagesQty: qty,
            packagesQty: qty,
            divergenceReason: '',
            uep: it.uep || p?.unit || 'un',
            totalBaseQty: Number(it.totalBaseQty) || 50,
            invoicedLineValue: val,
            totalLineValue: val,
            refusedValue: 0,
            controlsFefo: Boolean(it.controlsFefo),
            manufacturerLot: it.manufacturerLot || '',
            expiryDate: it.expiryDate || '',
            shortShelfLifeAccepted: false,
            receivedAt: purchasesUiState.receivedAt || isoToday(),
            storageLocation: it.storageLocation || 'Gaveteiro Descartáveis'
          };
        });
        purchasesUiState.activeTab = 'receive';
        showNotice(`Ordem ${oc.code} puxada para a Aba 1! Clique em CONCLUIR ENTRADA para abastecer potes/adesivos e desbloquear automaticamente a ${oc.linkedOpCode || 'OP'} (Cross-Docking)!`);
        render('purchases');
      }
    } else if (action.dataset.action === 'purchase-print-oc') {
      const oc = (state.purchaseOrders || []).find((o) => o.id === action.dataset.id);
      if (oc) {
        showNotice(`Espelho do Pedido de Compra ${oc.code} (${oc.title}) enviado para impressão / PDF!`);
      }
    } else if (action.dataset.action === 'switch-labels-tab') {
      labelsUiState.activeTab = action.dataset.tab || 'fractioning';
      render('labels');
    } else if (action.dataset.action === 'labels-load-choc-example') {
      labelsUiState.selectedProductId = 'ingredient-chocolate-nobre';
      labelsUiState.totalFractionQty = 2100;
      labelsUiState.containersCount = 3;
      labelsUiState.containerType = 'Bisnaga Dosadora Cozinha';
      labelsUiState.conservationPreset = 'choc_15d';
      labelsUiState.secondaryDays = 15;
      labelsUiState.destinationLocation = 'Bancada Confeitaria - Potes Herméticos';
      showNotice('Exemplo carregado: Barra de Chocolate Nobre 2,1kg derretida e dividida em 3 bisnagas (+15 dias pós-abertura ANVISA)!');
      render('labels');
    } else if (action.dataset.action === 'labels-select-edit-layout') {
      labelsUiState.editingLayoutId = action.dataset.id;
      render('labels');
    } else if (action.dataset.action === 'labels-set-default-layout') {
      (state.labelLayouts || []).forEach((l) => { l.isDefault = (l.id === action.dataset.id); });
      if (saveData()) {
        showNotice('Layout definido como padrão para impressão rápida na doca de recebimento!');
        render('labels');
      }
    } else if (action.dataset.action === 'labels-filter-queue') {
      labelsUiState.queueFilter = action.dataset.filter || 'all';
      render('labels');
    } else if (action.dataset.action === 'labels-print-one') {
      const lbl = (state.printedLabels || []).find((x) => x.id === action.dataset.id);
      if (lbl) {
        openPrintWindowForLabels([lbl]);
        showNotice(`Etiqueta de "${lbl.productName}" enviada para impressão!`);
      }
    } else if (action.dataset.action === 'labels-print-all') {
      const list = state.printedLabels || [];
      openPrintWindowForLabels(list);
      showNotice(`Fila térmica com ${list.length} etiqueta(s) enviada para impressão!`);
    } else if (action.dataset.action === 'purchase-history-inspect') {
      const id = action.dataset.id;
      const mode = action.dataset.mode || 'details';
      if (purchasesUiState.expandedHistoryId === id && purchasesUiState.expandedHistoryMode === mode) {
        purchasesUiState.expandedHistoryId = null;
        purchasesUiState.expandedHistoryMode = '';
      } else {
        purchasesUiState.expandedHistoryId = id;
        purchasesUiState.expandedHistoryMode = mode;
      }
      render('purchases');
    } else if (action.dataset.action === 'discard-ocr-draft') {
      currentOcrDraft = null;
      render('purchases');
    } else if (action.dataset.action === 'load-friday-mrp-scenario') {
      const milkIntegral = currentProduct('milk-uht-integral');
      if (milkIntegral) {
        milkIntegral.stock = 1200;
        const cx1l = ensureProductPackagings(milkIntegral).find((pk) => Number(pk.factor) === 1000);
        if (cx1l) {
          cx1l.lastTotalValue = 5.5;
          milkIntegral.preferredPackagingId = cx1l.id;
        }
      }
      const ensureScenarioProductAndRecipe = (prodId, code, name, milkPerUnitMl, unitPrice) => {
        let prod = currentProduct(prodId);
        if (!prod) {
          prod = {
            id: prodId,
            code,
            typeCode: '05',
            seqCode: code.slice(2),
            name,
            kind: 'resale_finished',
            unit: 'un',
            stock: 0,
            baseUnitCost: Number(((milkPerUnitMl * 0.0055)).toFixed(6)),
            purchaseUnit: 'UN',
            conversion: 1,
            purchasePrice: 0,
            showInMenu: true,
            movesStock: true,
            allowInRecipe: true,
            purchasePackagings: [{ id: `pkg-${prodId}`, unitId: 'unit-un-1', label: 'UN', factor: 1, supplierEan: '', lastTotalValue: 0 }],
            salePresentations: [{ id: `pres-${prodId}`, label: 'Unidade encomenda (1 UN)', factor: 1, suggestedPrice: unitPrice, mode: 'recipe_or_direct' }],
            taxProfileId: 'tax-produto-acabado',
            ncm: '1905.90.90',
            cfop: '5101'
          };
          state.products.push(prod);
        }
        let rec = state.recipes.find((r) => r.productId === prodId);
        const batchYield = 10;
        const batchMilkMl = Math.round(milkPerUnitMl * batchYield);
        if (!rec) {
          rec = {
            id: `recipe-${prodId}`,
            name: `Ficha ${name} (Lote 10 UN)`,
            productId: prodId,
            rawInputQty: batchMilkMl,
            yieldQty: batchYield,
            yieldUnit: 'un',
            transformNote: `Cada lote de 10 UN consome ${batchMilkMl} ml de Leite UHT Integral`,
            items: [
              { productId: 'milk-uht-integral', qty: batchMilkMl, allowSubstitute: true, substituteProductId: 'milk-uht-semidesnatado' }
            ]
          };
          state.recipes.push(rec);
        } else {
          rec.yieldQty = batchYield;
          rec.items = [{ productId: 'milk-uht-integral', qty: batchMilkMl, allowSubstitute: true, substituteProductId: 'milk-uht-semidesnatado' }];
        }
      };

      ensureScenarioProductAndRecipe('finished-brig-branco', '040300010', 'Brigadeiro Branco Gourmet', 10, 3.5);
      ensureScenarioProductAndRecipe('finished-mousse-copinho', '040300011', 'Copinho de Mousse de Chocolate', 10, 5.0);
      ensureScenarioProductAndRecipe('finished-docinho-ninho', '040300012', 'Docinho de Leite Ninho', 7, 3.5);

      state.orders = [
        { id: 'order-101', customer: 'Pedido 101 · Festa Sábado', productId: 'finished-brig-branco', qty: 150, total: 525, date: isoToday(), deliveryDate: isoToday(), status: 'kitchen', channel: 'Encomenda', allergy: '' },
        { id: 'order-102', customer: 'Pedido 102 · Evento Corporativo', productId: 'finished-mousse-copinho', qty: 80, total: 400, date: isoToday(), deliveryDate: isoToday(), status: 'kitchen', channel: 'Encomenda', allergy: '' },
        { id: 'order-103', customer: 'Pedido 103 · Aniversário Sábado', productId: 'finished-docinho-ninho', qty: 200, total: 700, date: isoToday(), deliveryDate: isoToday(), status: 'kitchen', channel: 'Encomenda', allergy: '' }
      ];
      mrpUiSettings.strategy = 'preferred';
      mrpUiSettings.safetyPercent = 0;
      if (saveData()) {
        showNotice('Cenário de Sexta-Feira carregado: Estoque de 1.200 ml de Leite UHT Integral vs Demanda Bruta de 3.700 ml (Déficit: 2.500 ml → Sugestão: 3 Caixas de 1L por R$ 16,50, sobrando 500 ml).');
        render('mrp');
      }
    } else if (action.dataset.action === 'receive-all-mrp-items') {
      const mrp = computeMrpRequirements();
      if (!mrp.deficitLines.length) {
        showNotice('Não há itens com déficit na lista de compras.');
        return;
      }
      const operator = user?.name || user?.email || 'Titular da conta';
      let totalPurchaseCost = 0;
      const summaryParts = [];
      mrp.deficitLines.forEach((line) => {
        const prod = line.product;
        const addedBase = Number(line.plan.totalPurchasedBase) || 0;
        const estCost = Number(line.plan.estimatedCost) || 0;
        const commQty = Number(line.plan.primaryPkgQty) || 1;
        const factor = Number(line.plan.primaryPkgFactor) || 1;
        const commUnit = line.plan.primaryPkgLabel || prod.purchaseUnit || 'UN';
        if (addedBase <= 0) return;
        const baseUnitCost = Number((estCost / addedBase).toFixed(6));
        const commUnitVal = Number((estCost / commQty).toFixed(4));
        const prevStock = Math.max(0, Number(prod.stock) || 0);
        const prevCost = computeBaseUnitCost(prod);
        const nextStock = prevStock + addedBase;
        prod.baseUnitCost = nextStock > 0 && prevStock > 0 && prevCost > 0
          ? Number((((prevStock * prevCost) + estCost) / nextStock).toFixed(6))
          : baseUnitCost;
        updateProductStock(prod.id, addedBase, 'receipt', `Compra orientada por demanda (MRP · ${line.plan.summaryLabel})`, {
          commercialUnit: commUnit,
          commercialQty: commQty,
          commercialUnitValue: commUnitVal,
          factorUsed: factor,
          baseUnit: prod.unit,
          baseQty: addedBase,
          baseUnitCost,
          operator
        });
        totalPurchaseCost += estCost;
        summaryParts.push(`${line.plan.summaryLabel} de ${prod.name} (+${formatComfortStock(addedBase, prod.unit)})`);
      });
      if (totalPurchaseCost > 0) {
        state.ledger.push({
          id: makeId(),
          kind: 'expense',
          description: `Compra Lista MRP (${summaryParts.length} insumo[s])`,
          amount: totalPurchaseCost,
          dueDate: isoToday(),
          paid: true,
          source: 'Compra MRP'
        });
      }
      if (saveData()) {
        showNotice(`Entrada concluída! Estoque abastecido (${summaryParts.join(' · ')}) e pronto para liberar as Ordens de Produção.`);
        render('mrp');
      }
    } else if (action.dataset.action === 'pin-guard-cancel') {
      pinGuardUiState.pendingOp = null;
      pinGuardUiState.errorMsg = '';
      render(activePage);
    } else if (action.dataset.action === 'rbac-switch-to-manager') {
      if (!state.rbac) state.rbac = { activeRole: 'manager', managerPin: '1234' };
      state.rbac.activeRole = 'manager';
      saveData();
      syncTopbarGovernanceChrome();
      showNotice('Simulador RBAC alternado para 👑 Gestor (Acesso Total).');
      render(activePage);
    } else if (action.dataset.action === 'switch-users-tab') {
      usersUiState.activeTab = action.dataset.tab || 'team';
      render('users');
    } else if (action.dataset.action === 'export-audit-logs-csv') {
      const rows = [
        'ID;DATA_HORA;OPERADOR;PERFIL_RBAC;MODULO;ACAO;DETALHE;PIN_VALIDADO',
        ...(state.auditLogs || []).map((l) => [
          l.id,
          l.timestamp,
          (l.actor || '').replace(/;/g, ','),
          l.role,
          (l.module || '').replace(/;/g, ','),
          (l.action || '').replace(/;/g, ','),
          (l.detail || '').replace(/;/g, ','),
          l.pinVerified ? 'SIM' : 'NAO'
        ].join(';'))
      ].join('\n');
      if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
        const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `auditoria_imutavel_kitchen_${isoToday()}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
      showNotice('Trilha de Auditoria Imutável exportada em CSV!');
    } else if (action.dataset.action === 'recipe-delete-pin') {
      const rec = (state.recipes || []).find((r) => r.id === action.dataset.id);
      if (rec) {
        requestManagerPinGuard('recipe_delete', `Exclusão da Ficha Técnica ${rec.code || ''} (${rec.name})`, {
          recipeId: rec.id,
          defaultReason: `Descontinuação de receita ${rec.code || rec.name}`
        });
      }
    } else if (action.dataset.action === 'switch-clients-tab') {
      clientsUiState.activeTab = action.dataset.tab || 'portfolio';
      render('clients');
    } else if (action.dataset.action === 'clients-filter-comodato') {
      clientsUiState.filterComodato = action.dataset.filter || 'all';
      render('clients');
    } else if (action.dataset.action === 'client-start-pos-order') {
      const cName = action.dataset.name || '';
      const cObj = (state.people || []).find((p) => p.role === 'Cliente' && p.name === cName);
      posUiState.customerName = cName;
      posUiState.customerDoc = cObj ? (cObj.type === 'pj' ? (cObj.cnpj || '') : (cObj.cpf || '')) : '';
      posUiState.activeTab = 'checkout';
      const ov = findClientOverdueComodatos(cName);
      if (ov.length) {
        showNotice(`🚨 Atenção: ${cName} possui ${ov.length} Comodato(s) em atraso! Confira o alerta vermelho no topo do PDV.`, false);
      }
      render('pos');
    } else if (action.dataset.action === 'switch-suppliers-tab') {
      suppliersUiState.activeTab = action.dataset.tab || 'directory';
      render('suppliers');
    } else if (action.dataset.action === 'delete-supplier-depara') {
      state.supplierSkuMappings = (state.supplierSkuMappings || []).filter((m) => m.id !== action.dataset.id);
      if (saveData()) {
        showNotice('Vínculo De-Para removido.');
        render('suppliers');
      }
    } else if (action.dataset.action === 'switch-settings-tab') {
      settingsUiState.activeTab = action.dataset.tab || 'fiscal';
      render('settings');
    } else if (action.dataset.action === 'topbar-offline-pill') {
      if (isPageAllowedForCurrentRole('settings')) {
        settingsUiState.activeTab = 'hardware_offline';
        render('settings');
      } else {
        state.offlineModeSimulated = !state.offlineModeSimulated;
        syncTopbarGovernanceChrome();
        showNotice(state.offlineModeSimulated ? '🟠 Contingência Offline ativada! Vendas e apontamentos entram na fila local.' : '🟢 Conexão restabelecida!');
        render(activePage);
      }
    } else if (action.dataset.action === 'offline-toggle-simulation') {
      state.offlineModeSimulated = !state.offlineModeSimulated;
      saveData();
      syncTopbarGovernanceChrome();
      showNotice(state.offlineModeSimulated
        ? '🟠 Queda de internet simulada! Feche vendas no PDV ou aponte panelas no Kitchen Express para ver a Fila Offline PWA em ação.'
        : '🟢 Rede online restabelecida! Clique em Sincronizar caso haja itens na fila.');
      render(activePage);
    } else if (action.dataset.action === 'offline-sync-now') {
      const count = Array.isArray(state.offlineSyncQueue) ? state.offlineSyncQueue.length : 0;
      state.offlineModeSimulated = false;
      (state.salesOrders || []).forEach((pv) => {
        if (String(pv.fiscalDocLabel || '').includes('Contingência Offline NFC-e')) {
          pv.fiscalDocLabel = `NFC-e Contingência Transmitida & Autorizada SEFAZ (${pv.receiptNumber})`;
        }
      });
      state.offlineSyncQueue = [];
      if (count > 0) {
        recordAuditLog('Contingência Offline PWA', 'Sincronização de Fila Local', `${count} operação(ões) offline sincronizadas com sucesso (PDV/SEFAZ/Bancada).`, false);
      }
      saveData();
      syncTopbarGovernanceChrome();
      showNotice(`🟢 Sincronização concluída! ${count} operação(ões) da fila offline transmitidas e conciliadas sem perda de dados.`);
      render(activePage);
    } else if (action.dataset.action === 'hw-test-sefaz') {
      if (!state.hardwareIntegrations) state.hardwareIntegrations = {};
      state.hardwareIntegrations.lastSefazPing = `Online · ${95 + Math.floor(Math.random() * 45)}ms (SEFAZ-${state.settings?.uf || 'SP'} Status 107 Serviço em Operação)`;
      saveData();
      showNotice(`⚡ Retorno SEFAZ: ${state.hardwareIntegrations.lastSefazPing}!`);
      render('settings');
    } else if (action.dataset.action === 'hw-test-scale') {
      if (!state.hardwareIntegrations) state.hardwareIntegrations = {};
      const sampleKg = (0.35 + Math.random() * 0.45).toFixed(3).replace('.', ',');
      state.hardwareIntegrations.lastScaleReading = `${sampleKg} kg estável (WebSerial OK)`;
      saveData();
      showNotice(`⚖️ Leitura recebida da balança serial: ${state.hardwareIntegrations.lastScaleReading}!`);
      render('settings');
    } else if (action.dataset.action === 'hw-test-printer') {
      showNotice('🖨️ Cupom de teste 80mm ESC/POS e etiqueta térmica 60×40mm RDC 216 enviados ao spooler local com sucesso!');
    } else if (action.dataset.action === 'hw-simulate-delivery-order') {
      const ch = action.dataset.channel || 'iFood App';
      const prod = currentProduct('finished-brigadeiro-pote-3un') || menuProducts()[0];
      const codes = nextPvSequenceCodes();
      const qty = 3;
      const unitPrice = Number(prod?.suggestedPrice || 12);
      const total = Number((qty * unitPrice + 8).toFixed(2));
      const feeAmt = ch.includes('iFood') ? Number((total * 0.12).toFixed(2)) : 0;
      const netAmt = Number((total - feeAmt).toFixed(2));
      if (prod && prod.movesStock !== false && Number(prod.stock) >= qty) {
        updateProductStock(prod.id, -qty, 'sale', `Importação Automática ${ch} (${codes.pvCode})`);
      }
      const importedPv = {
        id: makeId(),
        code: codes.pvCode,
        receiptNumber: codes.receiptCode,
        createdAt: `${friendlyDate(isoToday())} - Agora`,
        dateIso: isoToday(),
        channel: ch,
        saleProfile: 'standard',
        isFutureOrder: false,
        deliveryDateTime: `${friendlyDate(isoToday())} - Entrega Imediata (${ch})`,
        customerName: ch.includes('iFood') ? 'Pedido iFood #8841 ( Fernanda L. )' : 'Pedido WhatsApp Bot ( Lucas M. )',
        customerDoc: '',
        items: [
          { productId: prod?.id || 'finished-brigadeiro-pote-3un', code9: prod ? formatProductCode9(ensureProductCode(prod)) : '04.00.00015', name: prod?.shortAlias || prod?.name || 'Brigadeiro Pote', typeCode: '04', qty, unitPrice, subtotal: qty * unitPrice, fefoLot: 'FEFO Automático API' },
          { productId: 'service-delivery-fee', code9: '10.00.00002', name: 'Taxa de Entrega Canal', typeCode: '10', qty: 1, unitPrice: 8.0, subtotal: 8.0, fefoLot: 'Serviço' }
        ],
        comodato: null,
        subtotal: total,
        discount: 0,
        total,
        paymentCondition: 'full',
        paidAmount: total,
        remainingAmount: 0,
        feeTotal: feeAmt,
        netAmount: netAmt,
        payments: [{ method: 'online_app', label: `Pagamento Online (${ch})`, amount: total, feeRate: ch.includes('iFood') ? 12 : 0, feeAmount: feeAmt, netAmount: netAmt, settlement: ch.includes('iFood') ? 'D+7' : 'D+0' }],
        stockProcessed: true,
        financeProcessed: true,
        stockTrackStatus: 'fefo_deducted',
        stockTrackSummary: `Importado via Webhook ${ch} -> Enviado direto p/ Expedição KDS`,
        linkedOpCode: '',
        dispatchStatus: 'separating',
        dispatchPackProductId: 'packaging-sacola-kraft',
        dispatchPackLabel: '1x Sacola Kraft M (07.00.00050)',
        fiscalStatus: 'nfce_issued',
        fiscalKey: `3526 1214 5585 0001 9065 0010 0000 ${codes.seqNum} 1928 3746 10`,
        fiscalDocLabel: `NFC-e #${codes.seqNum} Emitida Automaticamente via API`,
        canceled: false
      };
      state.salesOrders.unshift(importedPv);
      state.ledger.push({
        id: makeId(),
        kind: 'income',
        dreCategory: 'revenue',
        pvCode: codes.pvCode,
        description: `Venda Integrada ${ch} · ${codes.pvCode}`,
        amount: netAmt,
        dueDate: isoToday(),
        paid: !ch.includes('iFood'),
        source: ch
      });
      recordAuditLog('Integração Delivery API', `Pedido Importado (${ch})`, `${codes.pvCode} (${money(total)}) injetado automaticamente na fila do KDS.`, false);
      saveData();
      ordersUiState.activeTab = 'expedition';
      showNotice(`🛵 Pedido externo ${codes.pvCode} (${ch}) recebido via API, baixado no FEFO e enviado direto para a Expedição KDS!`);
      render('orders');
    } else if (action.dataset.action === 'accounting-lock-period') {
      const ym = action.dataset.period || isoToday().slice(0, 7);
      const dre = computeComprehensiveDreMetrics(false);
      if (!Array.isArray(state.closedPeriods)) state.closedPeriods = [];
      const existing = state.closedPeriods.find((c) => c.period === ym);
      const payload = {
        period: ym,
        locked: true,
        closedAt: `${friendlyDate(isoToday())} ${new Date().toTimeString().slice(0, 5)}`,
        closedBy: user?.name || 'Titular / Gestor',
        grossWithNf: dre.grossWithNf,
        grossReceiptOnly: dre.grossReceiptOnly,
        dasProvision: dre.taxProvisionDas,
        netEconomicProfit: dre.netEconomicProfit,
        note: `Competência ${ym} encerrada no DRE com provisão DAS.`
      };
      if (existing) Object.assign(existing, payload);
      else state.closedPeriods.unshift(payload);
      settingsUiState.selectedPeriod = ym;
      recordAuditLog('Fechamento Contábil', 'Trava Mensal de Competência', `Competência ${ym} fechada (DAS ${money(dre.taxProvisionDas)} · Lucro Líquido ${money(dre.netEconomicProfit)}). Retroativos bloqueados.`, false);
      saveData();
      showNotice(`🔒 Competência ${ym} fechada com sucesso! Lançamentos e estornos retroativos neste mês estão travados.`);
      render('settings');
    } else if (action.dataset.action === 'accounting-unlock-period') {
      const ym = action.dataset.period || isoToday().slice(0, 7);
      requestManagerPinGuard('period_unlock', `Reabertura Excepcional da Competência Contábil ${ym}`, {
        period: ym,
        defaultReason: `Ajuste contábil autorizado na competência ${ym}`
      });
    } else if (action.dataset.action === 'accounting-download-package') {
      const ym = action.dataset.period || settingsUiState.selectedPeriod || isoToday().slice(0, 7);
      const pkg = buildAccountantMonthlyPackageObject(ym);
      const jsonStr = JSON.stringify(pkg, null, 2);
      if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
        const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pacote_contabil_kitchen_${ym}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
      recordAuditLog('Contabilidade', 'Exportação do Pacote do Contador', `Pacote mensal ${ym} exportado (${pkg.inboundPurchaseXmlManifest.count} XMLs entrada, ${pkg.outboundFiscalDocumentsSefaz.count} NFC-e/NF-e saída, DAS ${money(pkg.dasTaxProvisionSimplesNacional.provisionedDasAmount)}).`, false);
      saveData();
      showNotice(`📦 Pacote Contábil de ${ym} baixado (.JSON) contendo XMLs de compra, chaves NFC-e/NF-e, turnos de caixa, DAS e DRE!`);
    } else if (action.dataset.action === 'accounting-download-csv') {
      const ym = action.dataset.period || settingsUiState.selectedPeriod || isoToday().slice(0, 7);
      const pkg = buildAccountantMonthlyPackageObject(ym);
      const dre = pkg.accrualDreAndInventoryValuation.dreSnapshot;
      const csv = [
        `PACOTE CONTABIL KITCHEN - COMPETENCIA;${ym}`,
        `STATUS_TRAVA;${pkg.periodLocked ? 'FECHADA' : 'ABERTA'}`,
        `FATURAMENTO_COM_NF;${dre.grossWithNf || 0}`,
        `RECEITA_OPERACIONAL_RECIBO;${dre.grossReceiptOnly || 0}`,
        `PROVISAO_DAS_SIMPLES;${dre.taxProvisionDas || 0}`,
        `TAXAS_ADQUIRENTES_E_APPS;${dre.totalAcquirerAndAppFees || 0}`,
        `CMV_CONSUMIDO_COMPETENCIA;${dre.totalAccrualCmv || 0}`,
        `PERDAS_E_DESCARTES;${dre.totalLossesCost || 0}`,
        `DESPESAS_FIXAS_OPERACIONAIS;${dre.fixedAndOpExpenses || 0}`,
        `PRO_LABORE_FIXO;${dre.proLaboreFixed || 0}`,
        `LUCRO_LIQUIDO_ECONOMICO;${dre.netEconomicProfit || 0}`,
        `DISTRIBUICAO_LUCROS_SOCIOS;${dre.profitDistributions || 0}`,
        `ESTOQUE_IMOBILIZADO_FINAL;${pkg.accrualDreAndInventoryValuation.immobilizedInventoryValue || 0}`
      ].join('\n');
      if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `resumo_dre_das_kitchen_${ym}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
      showNotice(`📊 Resumo Fiscal & DRE da competência ${ym} exportado em CSV para a contabilidade!`);
    } else if (action.dataset.action === 'tower-fefo-promo-pos') {
      const prod = currentProduct(action.dataset.productId) || menuProducts()[0];
      if (prod) {
        const basePrice = Number(prod.suggestedPrice || 12);
        const promoPrice = Number((basePrice * 0.85).toFixed(2));
        const existing = posUiState.cart.find((c) => c.productId === prod.id);
        if (existing) existing.qty += 1;
        else posUiState.cart.push({ productId: prod.id, qty: 1, unitPrice: promoPrice });
        posUiState.activeTab = 'checkout';
        syncFirstSplitPaymentWithDueNow();
        showNotice(`🏷️ Ação FEFO: "${prod.shortAlias || prod.name}" adicionado ao PDV com promoção relâmpago -15% (${money(promoPrice)}) p/ giro imediato!`);
        render('pos');
      }
    } else if (action.dataset.action === 'tower-fefo-open-pcp') {
      pcpUiState.activeTab = 'queue';
      showNotice('🥣 Fila do PCP aberta para priorizar o consumo do lote próximo ao vencimento (FEFO)!');
      render('production');
    } else if (action.dataset.action === 'tower-open-conciliation') {
      inventoryUiState.activeTab = 'conciliation';
      render('losses');
    } else if (action.dataset.action === 'tower-open-comodatos') {
      ordersUiState.activeTab = 'comodatos';
      render('orders');
    } else if (action.dataset.action === 'tower-open-reconciliation') {
      payablesUiState.activeTab = 'reconciliation';
      render('payables');
    } else if (action.dataset.action === 'toggle-user-status') {
      if (!Array.isArray(state.users)) state.users = [];
      const member = state.users.find((entry) => entry.id === action.dataset.id);
      if (!member) throw new Error('Usuário não encontrado.');
      member.status = member.status === 'Inativo' ? 'Ativo' : 'Inativo';
      if (saveData()) {
        showNotice(`Acesso do usuário ${member.status === 'Ativo' ? 'reativado' : 'desativado'}.`);
        render('users');
      }
    }
  }

  function showFatal(message) {
    workspace.innerHTML = `<section class="panel"><h1>Não foi possível abrir o Kitchen</h1><p>${escapeHtml(message)}</p><a class="btn" href="/">Voltar à prateleira</a></section>`;
  }

  function kitchenLoginUrl() {
    return typeof loginUrlForCurrentPage === 'function'
      ? loginUrlForCurrentPage()
      : '/login?next=%2Fkitchen';
  }

  document.addEventListener('click', (event) => {
    try {
      if (!event.target.closest('.module-menu')) closeMenus();
      handleClick(event.target);
    } catch (error) {
      showNotice(error.message || 'Não foi possível concluir a operação.', true);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { closeMenus(); closeInfoPopovers(); }
  });
  document.addEventListener('submit', async (event) => {
    if (!event.target.matches('form')) return;
    event.preventDefault();
    const form = event.target;
    const submitter = event.submitter || form.querySelector('button[type="submit"]');
    if (submitter?.name === 'saveAsNew') {
      form.dataset.saveAsNew = submitter.value;
    }
    const submitButton = submitter;
    if (submitButton?.disabled) return;
    if (submitButton) submitButton.disabled = true;
    try {
      await handleSubmit(form);
    } catch (error) {
      showNotice(error.message || 'Confira os dados e tente novamente.', true);
    } finally {
      if (submitButton?.isConnected) submitButton.disabled = false;
    }
  });
  document.addEventListener('change', (event) => {
    try { handleChange(event.target); }
    catch (error) { showNotice(error.message || 'Não foi possível atualizar o registro.', true); }
  });
  document.addEventListener('focusout', (event) => {
    handleFocusOut(event.target).catch((error) => {
      showNotice(error.message || 'Não foi possível validar o campo.', true);
    });
  });

  async function initialize() {
    try {
      if (demoMode) {
        user = {
          id: 'demo-kitchen',
          organizationId: 'demo-kitchen',
          name: 'Demonstração',
          accessRole: 'demo',
          organizationRole: 'owner',
          accessLevel: 'manager',
          subscription: { plan: 'basic', active: false, modules: [] }
        };
      } else {
        const storedSession = getActiveSession();
        if (!storedSession) {
          window.location.replace(kitchenLoginUrl());
          return;
        }
        const response = await fetch('/api/auth/session', {
          credentials: 'same-origin',
          cache: 'no-store',
          headers: masterOrganizationHeaders(storedSession.user)
        });
        if (response.status === 401 || response.status === 403) {
          clearStoredSession();
          window.location.replace(kitchenLoginUrl());
          return;
        }
        if (!response.ok) throw new Error(`Não foi possível validar a sessão (HTTP ${response.status}).`);
        user = await response.json();
        if (!user || typeof user !== 'object') throw new Error('Resposta de sessão inválida.');
      }

      document.getElementById('user-name').textContent = user.name || user.email || 'Conta';
      if (demoMode) {
        const storageNote = document.getElementById('storage-note');
        storageNote.textContent =
          'Modo demonstração: dados fictícios ficam somente neste navegador. Não use informações reais de clientes ou da empresa; nenhuma operação é enviada ao servidor.';
        document.querySelector('.footer-note').textContent =
          'Kitchen · Demonstração local; os dados podem ser apagados pelo navegador.';
      }
      cloudInventory = !demoMode && (user.accessRole === 'master' ||
        (user.subscription?.plan === 'pro' &&
         Array.isArray(user.subscription.modules) &&
         user.subscription.modules.includes('kitchen')));
      inventoryReadOnly = cloudInventory &&
        user.accessRole !== 'master' &&
        user.subscription.active !== true;
      if (cloudInventory) {
        const storageNote = document.getElementById('storage-note');
        if (user.accessRole === 'master') {
          storageNote.textContent =
            `Acesso master à organização ${user.organizationName || user.organizationId}. As operações são registradas na auditoria. `;
          const switchOrganization = document.createElement('a');
          switchOrganization.href = '/admin';
          switchOrganization.textContent = 'Selecionar outra organização';
          storageNote.appendChild(switchOrganization);
        } else {
          storageNote.innerHTML = inventoryReadOnly
            ? '<span aria-hidden="true">ⓘ</span><span><strong>Estoque em modo de consulta:</strong> a assinatura não está vigente. Produtos, fichas, produção, perdas e movimentações estão no PostgreSQL; ações de escrita exigem uma assinatura ativa. As demais telas continuam locais neste protótipo.</span>'
            : '<span aria-hidden="true">ⓘ</span><span><strong>Estoque sincronizado:</strong> produtos, fichas, produção, perdas e movimentações estão no PostgreSQL da organização. Os dados locais anteriores não são importados e permanecem neste navegador; as demais telas também continuam locais neste protótipo.</span>';
        }
        document.getElementById('storage-note').classList.add('cloud-note');
        document.querySelector('.footer-note').textContent = 'Kitchen · Estoque sincronizado por organização; demais rotinas ainda demonstrativas.';
      }
      storageKey = dataKeyFor(user);
      const stored = localStorage.getItem(storageKey);
      if (stored === null) {
        state = initialData(!cloudInventory);
      } else {
        try { state = JSON.parse(stored); }
        catch { throw new Error('Os dados locais do Kitchen estão corrompidos. Não foram sobrescritos.'); }
        if (!validData(state)) throw new Error('Os dados locais do Kitchen têm formato inválido. Não foram sobrescritos.');
        state = { ...initialData(!cloudInventory), ...state };
      }
      if (!Array.isArray(state.users)) state.users = initialData(true).users;
      if (!Array.isArray(state.units) || state.units.length < 15) state.units = initialData(true).units;
      if (!Array.isArray(state.taxProfiles) || !state.taxProfiles.length) state.taxProfiles = initialData(true).taxProfiles;
      if (!Array.isArray(state.purchases) || !state.purchases.length) state.purchases = initialData(true).purchases;
      if (!Array.isArray(state.purchaseOrders) || !state.purchaseOrders.length) state.purchaseOrders = initialData(true).purchaseOrders;
      if (!Array.isArray(state.labelLayouts) || !state.labelLayouts.length) state.labelLayouts = initialData(true).labelLayouts;
      if (!Array.isArray(state.printedLabels) || !state.printedLabels.length) state.printedLabels = initialData(true).printedLabels;
      if (!Array.isArray(state.inventorySessions) || !state.inventorySessions.length) state.inventorySessions = initialData(true).inventorySessions;
      if (!state.cashShift || typeof state.cashShift !== 'object') state.cashShift = initialData(true).cashShift;
      if (!Array.isArray(state.salesOrders) || !state.salesOrders.length) state.salesOrders = initialData(true).salesOrders;
      if (!Array.isArray(state.fixedCosts) || !state.fixedCosts.length) state.fixedCosts = initialData(true).fixedCosts;
      if (!Array.isArray(state.bankReconciliations) || !state.bankReconciliations.length) state.bankReconciliations = initialData(true).bankReconciliations;
      const demoFallback = initialData(true);
      if (!state.rbac || typeof state.rbac !== 'object') state.rbac = demoFallback.rbac;
      if (!Array.isArray(state.auditLogs) || !state.auditLogs.length) state.auditLogs = demoFallback.auditLogs;
      if (!Array.isArray(state.supplierSkuMappings) || !state.supplierSkuMappings.length) state.supplierSkuMappings = demoFallback.supplierSkuMappings;
      if (!Array.isArray(state.supplierPriceHistory) || !state.supplierPriceHistory.length) state.supplierPriceHistory = demoFallback.supplierPriceHistory;
      if (!Array.isArray(state.offlineSyncQueue)) state.offlineSyncQueue = [];
      if (!state.hardwareIntegrations || typeof state.hardwareIntegrations !== 'object') state.hardwareIntegrations = demoFallback.hardwareIntegrations;
      if (!Array.isArray(state.closedPeriods) || !state.closedPeriods.length) state.closedPeriods = demoFallback.closedPeriods;
      if (Array.isArray(state.people)) {
        for (const dp of demoFallback.people) {
          if (!state.people.some((p) => p.id === dp.id || p.name === dp.name)) {
            state.people.push(dp);
          }
        }
      }
      if (Array.isArray(state.productionOrders)) {
        for (const dpo of demoFallback.productionOrders) {
          if (!state.productionOrders.some((po) => po.id === dpo.id)) {
            state.productionOrders.push(dpo);
          }
        }
      }
      window.addEventListener('online', () => { syncTopbarGovernanceChrome(); });
      window.addEventListener('offline', () => { syncTopbarGovernanceChrome(); });
      if (!Array.isArray(state.inventoryMovements)) state.inventoryMovements = [];
      if (!Array.isArray(state.productionOrders) || !state.productionOrders.length) state.productionOrders = initialData(true).productionOrders;
      if (!Array.isArray(state.pcpQueue) || !state.pcpQueue.length) state.pcpQueue = initialData(true).pcpQueue;
      if (!Array.isArray(state.equivalences) || !state.equivalences.length) {
        state.equivalences = initialData(true).equivalences;
      } else {
        for (const eqDemo of initialData(true).equivalences) {
          if (!state.equivalences.some((e) => e.primaryProductId === eqDemo.primaryProductId && e.equivalentProductId === eqDemo.equivalentProductId)) {
            state.equivalences.push(eqDemo);
          }
        }
      }
      delete state.genericIngredients;
      if (Array.isArray(state.recipes)) {
        const demoRecipes = initialData(true).recipes;
        for (const dr of demoRecipes) {
          if (!state.recipes.some((r) => r.id === dr.id || r.code === dr.code)) {
            state.recipes.unshift(dr);
          }
        }
        state.recipes.forEach((r) => {
          if (Array.isArray(r.items)) {
            r.items.forEach((it) => { delete it.genericGroupId; });
          }
        });
      }
      if (Array.isArray(state.products)) {
        const demoCatalog = initialData(true).products;
        for (const demoProd of demoCatalog) {
          if (!state.products.some((p) => p.id === demoProd.id)) {
            state.products.push(demoProd);
          }
        }
        state.products.forEach((prod, idx) => {
          if (prod.kind === 'finished') prod.kind = 'finished_product';
          if (prod.kind === 'ingredient') prod.kind = 'raw_material';
          prod.code = ensureProductCode(prod, idx + 1);
          const meta = productKindMeta(prod.kind);
          if (!prod.flowCode) prod.flowCode = meta.defaultFlowCode || '00';

          if (prod.showInMenu === undefined) prod.showInMenu = meta.showInMenu;
          if (prod.movesStock === undefined) prod.movesStock = meta.movesStock;
          if (prod.allowInRecipe === undefined) prod.allowInRecipe = meta.allowInRecipe;
          if (!prod.baseUnitCost) prod.baseUnitCost = computeBaseUnitCost(prod);
          if (!Array.isArray(prod.purchasePackagings) || !prod.purchasePackagings.length) {
            prod.purchasePackagings = ensureProductPackagings(prod);
          }
          if (!Array.isArray(prod.salePresentations) || !prod.salePresentations.length) {
            prod.salePresentations = ensureSalePresentations(prod);
          }
        });
      }
      if (!demoMode && (user.accessRole === 'master' || user.organizationRole === 'owner' ||
          (user.accessLevel === 'manager' && user.subscription?.active === true))) {
        try {
          const members = await apiRequest('/api/organization/members');
          if (Array.isArray(members)) {
            const titularName = user.name || user.email || 'Titular da conta';
            for (const member of members) {
              if (member.organization_role === 'owner' || member.id_usuario === user.id) continue;
              const existing = state.users.find((u) => u.email?.toLowerCase() === member.email?.toLowerCase());
              if (!existing) {
                state.users.push({
                  id: member.id_usuario,
                  name: member.nome,
                  email: member.email,
                  phone: '',
                  jobTitle: 'Membro da organização',
                  accessLevel: member.access_level || 'user',
                  status: member.status_conta === 'ativo' && !member.deleted_at ? 'Ativo' : 'Inativo',
                  linkedOwner: titularName,
                  organizationId: user.organizationId
                });
              }
            }
          }
        } catch {
          // Mantém lista local de usuários caso a consulta de membros não esteja disponível
        }
      }
      if (cloudInventory) {
        localInventorySnapshot = {
          products: state.products,
          recipes: state.recipes,
          losses: state.losses,
          inventoryMovements: state.inventoryMovements,
          productionOrders: state.productionOrders
        };
        state.products = [];
        state.recipes = [];
        state.losses = [];
        state.inventoryMovements = [];
        state.productionOrders = [];
        try {
          await refreshCloudInventory();
        } catch (cloudError) {
          console.warn('Estoque na nuvem indisponível, ativando modo local:', cloudError.message);
          cloudInventory = false;
          const fallback = initialData(true);
          state.products = localInventorySnapshot.products?.length ? localInventorySnapshot.products : fallback.products;
          state.recipes = localInventorySnapshot.recipes?.length ? localInventorySnapshot.recipes : fallback.recipes;
          state.losses = localInventorySnapshot.losses || [];
          state.inventoryMovements = localInventorySnapshot.inventoryMovements || [];
          state.productionOrders = localInventorySnapshot.productionOrders || [];
          if (!state.people?.length) state.people = fallback.people;
          if (!state.orders?.length) state.orders = fallback.orders;
          if (!state.ledger?.length) state.ledger = fallback.ledger;
          showNotice('Tabelas de estoque na nuvem ainda não inicializadas no banco; operando com armazenamento local.', false);
        }
      }
      if (stored === null || cloudInventory) {
        if (!saveData()) return;
      }
      render('dashboard');
    } catch (error) {
      console.error('Não foi possível inicializar o Kitchen:', error);
      showFatal(error.message || 'Erro ao validar a conta.');
    }
  }

  initialize();
})();
