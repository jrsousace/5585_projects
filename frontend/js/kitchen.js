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
          showInMenu: true,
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
        { id: 'demo-order-1', customer: 'Cliente demonstração', productId: 'finished-brigadeiro', qty: 12, total: 36, date: isoToday(), deliveryDate: isoToday(), status: 'kitchen', channel: 'Encomenda', allergy: '' },
        { id: 'demo-order-2', customer: 'Pedido teste', productId: 'finished-brigadeiro', qty: 6, total: 18, date: isoToday(), deliveryDate: isoToday(), status: 'ready', channel: 'Balcão', allergy: '' }
      ] : [],
      ledger: includeDemos ? [
        { id: 'demo-revenue', kind: 'income', description: 'Venda de demonstração', amount: 18, dueDate: isoToday(), paid: true, source: 'Venda' },
        { id: 'demo-expense', kind: 'expense', description: 'Compra teste de embalagens', amount: 9, dueDate: isoToday(), paid: true, source: 'Despesa' }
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
      losses: [],
      inventoryMovements: [],
      pcpQueue: includeDemos ? [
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
        }
      ] : [],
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
    return state.products.filter((product) =>
      product.showInMenu !== undefined
        ? Boolean(product.showInMenu)
        : ['finished', 'finished_product', 'resale_finished', 'virtual_kit', 'service', 'asset'].includes(product.kind)
    );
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

  function renderDashboard() {
    const todayOrders = state.orders.filter((order) => order.date === isoToday());
    const revenue = todayOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    const production = todayOrders.filter((order) => order.status === 'kitchen').reduce((sum, order) => sum + Number(order.qty || 0), 0);
    const lowStock = state.products.filter((product) => product.movesStock !== false && ['ingredient', 'raw_material', 'supply', 'semi_finished'].includes(product.kind) && product.stock < 500);
    const alerts = [
      ...lowStock.map((product) => rowCard(`Estoque baixo: ${product.name}`, `${formatComfortStock(product.stock, product.unit)} disponíveis`, '<span class="tag red">Repor</span>')),
      ...state.orders.filter((order) => order.status === 'kitchen').slice(0, 3).map((order) => rowCard(order.customer, `${order.qty} × ${productName(order.productId)} · entrega ${friendlyDate(order.deliveryDate)}`, '<span class="tag orange">Produção</span>'))
    ];
    return `${pageHeading('Visão geral', 'Bom dia, sua cozinha está pronta.', 'Acompanhe pedidos, produção e resultado da operação.', new Date().toLocaleDateString('pt-BR', { dateStyle: 'full' }))}
      <div class="grid metrics">
        ${metric('Pedidos de hoje', String(todayOrders.length), 'Balcão e encomendas')}
        ${metric('Produção em aberto', `${production} un.`, 'Itens aguardando produção')}
        ${metric('Vendas registradas hoje', money(revenue), cloudInventory ? 'Agenda local/protótipo' : 'Valores de demonstração')}
        ${metric('Itens cadastrados', String(state.products.length), 'Insumos e produtos acabados')}
      </div>
      <div class="grid dashboard-grid">
        ${panel('Fila da cozinha', 'Pedidos que ainda precisam de atenção.', `<div class="stack">${todayOrders.length ? todayOrders.map((order) => rowCard(order.customer, `${order.qty} × ${productName(order.productId)} · ${friendlyDate(order.deliveryDate)}`, `<span class="tag ${statusClass[order.status] || ''}">${statusLabel[order.status] || 'Pedido'}</span>`)).join('') : empty('Nenhum pedido para hoje.')}</div>`, '<button class="btn small" data-page="orders">Ver agenda</button>')}
        ${panel('Alertas da operação', 'Estoque e prazos para olhar agora.', `<div class="stack">${alerts.length ? alerts.slice(0, 5).join('') : empty('Tudo certo: sem alertas no momento.')}</div>`)}
      </div>`;
  }

  function renderAllergyTags(allergies) {
    if (!allergies) return '<span class="tag">Não informado</span>';
    const list = String(allergies).split(',').map((item) => item.trim()).filter(Boolean);
    if (!list.length) return '<span class="tag">Não informado</span>';
    return `<div class="tag-list">${list.map((item) => `<span class="tag red">⚠ ${escapeHtml(item)}</span>`).join('')}</div>`;
  }

  function renderUsers() {
    const titularName = user?.name || user?.email || 'Titular da conta';
    const titularEmail = user?.email || 'titular@conta.local';
    const orgLabel = user?.organizationName || user?.organizationId || 'Conta da prateleira';
    const usersList = Array.isArray(state.users) ? state.users : [];
    const titularRow = `<tr>
      <td><strong>${escapeHtml(titularName)}</strong><br><span class="row-meta">${escapeHtml(titularEmail)}</span></td>
      <td><span class="tag green">Titular da conta</span><br><span class="row-meta">Prateleira: ${escapeHtml(orgLabel)}</span></td>
      <td>Gestão total (Prateleira + Kitchen)</td>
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
              ['user', 'Usuário (consultar e alterar)'],
              ['reader', 'Leitor (somente consulta)'],
              ['manager', 'Gestor (administrar usuários e dados)']
            ], member.accessLevel || 'user')}
          </select>
        </td>
        <td><span class="tag ${isActive ? 'green' : 'red'}">${escapeHtml(member.status || 'Ativo')}</span>${member.invitationUrl ? `<br><a href="${escapeHtml(member.invitationUrl)}" target="_blank" rel="noopener noreferrer" class="row-meta" style="text-decoration:underline">Link de convite ↗</a>` : ''}</td>
        <td><button type="button" class="btn small secondary" data-action="toggle-user-status" data-id="${escapeHtml(member.id)}">${isActive ? 'Desativar' : 'Reativar'}</button></td>
      </tr>`;
    });
    return `${pageHeading('Cadastros · Acesso ao sistema', 'Usuários da conta', 'Cadastre pessoas que podem acessar o sistema adquirido na prateleira, vinculadas ao titular da conta.', `Titular: ${titularName}`)}
      <div class="grid section-grid">
        ${panel('Novo usuário vinculado ao titular', `O acesso fica vinculado ao titular (${titularName}) e à organização ${orgLabel}.`, `<form id="user-form"><div class="form-grid">
          ${field('Titular responsável (Prateleira)', 'user-owner', `<input id="user-owner" name="linkedOwner" value="${escapeHtml(titularName)} (${escapeHtml(orgLabel)})" readonly>`, true)}
          ${field('Nome completo do usuário', 'user-full-name', '<input id="user-full-name" name="name" required maxlength="100" placeholder="Nome completo">')}
          ${field('CPF do usuário', 'user-cpf', '<input id="user-cpf" name="cpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" required><span class="inline-hint" id="user-cpf-hint">Validação de dígitos ao sair do campo.</span>')}
          ${field('E-mail de acesso ao sistema', 'user-email', '<input id="user-email" name="email" type="email" required maxlength="120" placeholder="usuario@empresa.com.br">')}
          ${field('Telefone / WhatsApp', 'user-phone', '<input id="user-phone" name="phone" type="tel" maxlength="20" placeholder="(11) 90000-0000">')}
          ${field('Função na operação', 'user-job', `<select id="user-job" name="jobTitle">${selectOptions([
            ['Confeitaria / Produção', 'Confeitaria / Produção'],
            ['Atendimento / Comercial', 'Atendimento / Comercial'],
            ['Estoque e Compras', 'Estoque e Compras'],
            ['Expedição / Delivery', 'Expedição / Delivery'],
            ['Financeiro / Administrativo', 'Financeiro / Administrativo'],
            ['Gerência Geral', 'Gerência Geral']
          ], 'Confeitaria / Produção')}</select>`)}
          ${field('Nível de acesso ao sistema', 'user-access-level', `<select id="user-access-level" name="accessLevel">${selectOptions([
            ['user', 'Usuário — consultar e registrar operações'],
            ['reader', 'Leitor — somente consulta'],
            ['manager', 'Gestor — administrar usuários e operação']
          ], 'user')}</select>`)}
        </div><p class="inline-hint" style="margin-top:8px">Usuários cadastrados acessam o módulo adquirido pelo titular conforme o nível de permissão definido.</p><div class="form-actions"><button class="btn" type="submit">Vincular usuário à conta</button></div></form>`)}
        ${panel('Usuários vinculados à conta', 'Gerencie quem possui permissão para acessar o sistema adquirido pelo titular.', table(['Usuário','Função / Vínculo','Nível de acesso','Status','Ação'], [titularRow, ...memberRows], 'Nenhum usuário vinculado.'))}
      </div>`;
  }

  function renderClients() {
    const clients = state.people.filter((person) => person.role === 'Cliente');
    const clientRows = clients.map((client) => {
      const isPj = client.type === 'pj';
      const rep = client.representative;
      const docInfo = isPj
        ? `CNPJ: ${client.cnpj || '—'}${client.company ? ` · ${client.company}` : ''}`
        : `CPF: ${client.cpf || '—'}`;
      const repHtml = isPj && rep?.name
        ? `<span class="tag">PJ</span><br><span class="row-meta"><strong>Rep.:</strong> ${escapeHtml(rep.name)}${rep.role ? ` (${escapeHtml(rep.role)})` : ''}${rep.cpf ? ` · CPF ${escapeHtml(rep.cpf)}` : ''}${rep.phone ? ` · ${escapeHtml(rep.phone)}` : ''}</span>`
        : `<span class="tag">${isPj ? 'PJ' : 'PF'}</span>`;
      const defaultLimit = Number.isFinite(Number(client.creditLimit)) && Number(client.creditLimit) > 0
        ? Number(client.creditLimit)
        : (isPj ? 2500 : 1000);
      const days = Number(client.invoiceDays) || 0;
      return `<tr>
        <td><strong>${escapeHtml(client.name)}</strong><br><span class="row-meta">${escapeHtml(docInfo)}</span></td>
        <td>${repHtml}</td>
        <td>${escapeHtml(client.city || '—')}<br><span class="row-meta">${escapeHtml(client.phone || client.email || '')}</span></td>
        <td>${renderAllergyTags(client.allergies)}</td>
        <td><strong>${money(defaultLimit)}</strong><br><span class="row-meta">${days === 0 ? 'À vista (0 dias)' : `${days} dias`}</span></td>
      </tr>`;
    });
    const allergyCheckboxes = COMMON_ALLERGIES.map((allergy) => `
      <label class="check-pill">
        <input type="checkbox" name="allergyPreset" value="${escapeHtml(allergy)}">
        <span>${escapeHtml(allergy)}</span>
      </label>
    `).join('');
    return `${pageHeading('Cadastros · Comercial', 'Clientes', 'Cadastre clientes PF (limite padrão R$ 1.000,00 à vista) e PJ com representante legal (limite padrão R$ 2.500,00 à vista).')}
      <div class="grid section-grid">
        ${panel('Novo cliente', 'Vendas operam sempre à vista (0 dias); prazos específicos poderão ser liberados futuramente por venda.', `<form id="client-form"><div class="form-grid">
          ${field('Tipo de cliente', 'client-type', `<select name="type" id="client-type">${selectOptions([['pf','Pessoa Física (PF)'],['pj','Pessoa Jurídica (PJ)']],'pf')}</select>`)}
          ${field('Nome do cliente / Nome fantasia', 'client-name', '<input id="client-name" name="name" required maxlength="100" placeholder="Nome completo ou Nome Fantasia">')}
          <div id="client-pf" class="field full"><div class="form-grid">
            ${field('CPF do cliente', 'cpf', '<input id="cpf" name="cpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" required><span class="inline-hint" id="cpf-hint">Validação de dígitos acontece ao sair do campo.</span>')}
            ${field('Data de nascimento / aniversário', 'client-birthday', '<input id="client-birthday" name="birthday" type="date">')}
          </div></div>
          <div id="client-pj" class="field full" hidden><div class="form-grid">
            ${field('CNPJ da empresa', 'cnpj', '<input id="cnpj" name="cnpj" maxlength="18" placeholder="00.000.000/0000-00"><span class="inline-hint" id="cnpj-hint">Validação de dígitos acontece ao sair do campo.</span>')}
            ${field('Razão social', 'client-company', '<input id="client-company" name="company" maxlength="120" placeholder="Razão social da empresa">')}
          </div></div>
          ${field('E-mail do cliente', 'client-email', '<input id="client-email" name="email" type="email" maxlength="100" placeholder="cliente@exemplo.com">')}
          ${field('Telefone / WhatsApp', 'client-phone', '<input id="client-phone" name="phone" type="tel" maxlength="20" placeholder="(11) 90000-0000">')}
          ${field('CEP', 'cep', '<input name="cep" id="cep" inputmode="numeric" maxlength="9" placeholder="00000-000">')}
          ${field('Cidade', 'city', '<input name="city" id="city" maxlength="60" placeholder="Ex.: São Paulo">')}
          ${field('Endereço completo', 'address', '<input name="address" id="address" maxlength="120" placeholder="Rua, número, bairro, complemento">', true)}

          <div id="client-pj-rep" class="subpanel" hidden>
            <h3 class="subpanel-title">Representante da empresa (Pessoa Jurídica)</h3>
            <p class="subpanel-subtitle">Dados obrigatórios do representante responsável pelos pedidos e relacionamento da empresa.</p>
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
          ${field('Prazo padrão (dias)', 'invoice-days', '<input id="invoice-days" name="invoiceDays" type="number" min="0" max="0" value="0" readonly><span class="inline-hint">Sempre à vista (0 dias). Prazos futuros apenas em vendas específicas.</span>')}

          <div class="subpanel">
            <h3 class="subpanel-title">Alergias e restrições alimentares</h3>
            <p class="subpanel-subtitle">Marque os alérgenos conhecidos na lista pré-estabelecida e informe outros separados por vírgula.</p>
            <div class="allergy-grid">${allergyCheckboxes}</div>
            <div style="margin-top:10px">
              ${field('Outros alérgenos / restrições (separados por vírgula)', 'allergies-other', '<input id="allergies-other" name="allergiesOther" maxlength="160" placeholder="Ex.: gergelim, canela, mel, coco">', true)}
            </div>
          </div>
        </div><div class="form-actions"><button class="btn" type="submit">Salvar cliente</button></div></form>`)}
        ${panel('Clientes cadastrados', 'Alergias aparecem como alerta de segurança nos pedidos e no PDV.', table(['Cliente','Tipo / Representante','Cidade / Contato','Alergias','Limite / Prazo'], clientRows, 'Cadastre o primeiro cliente.'))}
      </div>`;
  }

  function renderSuppliers() {
    const suppliers = state.people.filter((person) => person.role === 'Fornecedor');
    const supplierRows = suppliers.map((supplier) => {
      const doc = supplier.type === 'pf' ? `CPF: ${supplier.cpf || '—'}` : `CNPJ: ${supplier.cnpj || '—'}`;
      return `<tr>
        <td><strong>${escapeHtml(supplier.name)}</strong><br><span class="row-meta">${escapeHtml(supplier.company ? `${supplier.company} · ${doc}` : doc)}</span></td>
        <td><span class="tag">${escapeHtml(supplier.category || 'Insumos gerais')}</span></td>
        <td>${escapeHtml(supplier.repName || '—')}<br><span class="row-meta">${escapeHtml(supplier.phone || supplier.email || '')}</span></td>
        <td>Entrega: ${number(supplier.leadTimeDays || 0, 0)} dia(s)<br><span class="row-meta">${escapeHtml(supplier.paymentTerms || 'À vista')}</span></td>
        <td>${escapeHtml(supplier.city || '—')}</td>
      </tr>`;
    });
    return `${pageHeading('Cadastros · Suprimentos', 'Fornecedores', 'Cadastre fornecedores de matéria-prima, embalagens e serviços da operação.')}
      <div class="grid section-grid">
        ${panel('Novo fornecedor', 'Mantenha contatos, categorias de insumos e prazos de entrega organizados.', `<form id="supplier-form"><div class="form-grid">
          ${field('Tipo de pessoa', 'supplier-type', `<select name="type" id="supplier-type">${selectOptions([['pj','Pessoa Jurídica (PJ)'],['pf','Pessoa Física / Produtor (PF)']],'pj')}</select>`)}
          ${field('Categoria de fornecimento', 'supplier-category', `<select name="category" id="supplier-category">${selectOptions([
            ['Laticínios e secos','Laticínios e secos'],
            ['Chocolates e cacau','Chocolates e cacau'],
            ['Embalagens e descartáveis','Embalagens e descartáveis'],
            ['Frutas e perecíveis','Frutas e perecíveis'],
            ['Confeitos e decoração','Confeitos e decoração'],
            ['Equipamentos e utensílios','Equipamentos e utensílios'],
            ['Serviços e logística','Serviços e logística']
          ],'Laticínios e secos')}</select>`)}
          <div id="supplier-pj" class="field full">${field('CNPJ do fornecedor', 'supplier-cnpj', '<input id="supplier-cnpj" name="cnpj" maxlength="18" placeholder="00.000.000/0000-00" required><span class="inline-hint" id="supplier-cnpj-hint">Validação de dígitos ao sair do campo.</span>')}</div>
          <div id="supplier-pf" class="field full" hidden>${field('CPF do fornecedor', 'supplier-cpf', '<input id="supplier-cpf" name="cpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00"><span class="inline-hint" id="supplier-cpf-hint">Validação de dígitos ao sair do campo.</span>')}</div>
          ${field('Nome fantasia / fornecedor', 'supplier-name', '<input id="supplier-name" name="name" required maxlength="100" placeholder="Ex.: Distribuidora Doce Lar">')}
          ${field('Razão social', 'supplier-company', '<input id="supplier-company" name="company" maxlength="120" placeholder="Razão social">')}
          ${field('Representante / vendedor', 'supplier-rep', '<input id="supplier-rep" name="repName" maxlength="100" placeholder="Nome do contato comercial">')}
          ${field('Telefone / WhatsApp comercial', 'supplier-phone', '<input id="supplier-phone" name="phone" type="tel" maxlength="20" placeholder="(11) 90000-0000">')}
          ${field('E-mail para pedidos', 'supplier-email', '<input id="supplier-email" name="email" type="email" maxlength="100" placeholder="pedidos@fornecedor.com">')}
          ${field('Prazo médio de entrega (dias)', 'supplier-lead-time', '<input id="supplier-lead-time" name="leadTimeDays" type="number" min="0" max="90" value="2">')}
          ${field('Condição de pagamento', 'supplier-payment-terms', `<select id="supplier-payment-terms" name="paymentTerms">${selectOptions([
            ['À vista / PIX','À vista / PIX'],
            ['Boleto 7 dias','Boleto 7 dias'],
            ['Boleto 14 dias','Boleto 14 dias'],
            ['Boleto 28 dias','Boleto 28 dias'],
            ['Cartão de crédito','Cartão de crédito']
          ],'À vista / PIX')}</select>`)}
          ${field('CEP', 'supplier-cep', '<input name="cep" id="supplier-cep" inputmode="numeric" maxlength="9" placeholder="00000-000">')}
          ${field('Cidade', 'supplier-city', '<input name="city" id="supplier-city" maxlength="60" placeholder="Ex.: São Paulo">')}
          ${field('Endereço', 'supplier-address', '<input name="address" id="supplier-address" maxlength="120" placeholder="Logradouro, número, bairro">', true)}
        </div><div class="form-actions"><button class="btn" type="submit">Salvar fornecedor</button></div></form>`)}
        ${panel('Fornecedores cadastrados', 'Parceiros homologados para compra de insumos e embalagens.', table(['Fornecedor','Categoria','Contato comercial','Entrega / Pagamento','Cidade'], supplierRows, 'Cadastre o primeiro fornecedor.'))}
      </div>`;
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

  function renderSettings() {
    const s = state.settings || {};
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

    return `${pageHeading('Cadastros · Governança Tributária e Financeira', 'Fiscal e recebimentos', 'Parâmetros fiscais nos padrões de mercado (Regime Tributário, CRT, NCM/LC 116, CEST, CFOP, CSOSN/CST, alíquotas) e taxas/prazos de liquidação para produtos e serviços.')}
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
      const xProd = extractTag(prodXml, 'xProd') || `Item XML #${idx + 1}`;
      const qCom = Math.max(1, Number(extractTag(prodXml, 'qCom')) || 1);
      const vProd = Math.max(0.01, Number(extractTag(prodXml, 'vProd')) || 50);
      const uCom = (extractTag(prodXml, 'uCom') || 'CX').toUpperCase();
      const nLote = extractTag(rastroXml, 'nLote') || `LOTE-XML-${100 + idx}`;
      const dVal = extractTag(rastroXml, 'dVal') || addDays(isoToday(), 180);

      const lowerName = xProd.toLowerCase();
      let matchedProd = (state.products || []).find((p) =>
        lowerName.includes(String(p.name || '').toLowerCase().slice(0, 12)) ||
        (lowerName.includes('leite cond') && p.id === 'ingredient-milk') ||
        (lowerName.includes('pote') && p.id === 'packaging-pote-100ml') ||
        (lowerName.includes('adesivo') && p.id === 'packaging-adesivo-logo') ||
        (lowerName.includes('açúcar') && p.id === 'ingredient-sugar-25kg')
      ) || state.products[0];

      const uep = (matchedProd?.unit || 'g').toLowerCase();
      const pkgOpts = getPackagingOptionsForProduct(matchedProd);
      const matchedPkg = pkgOpts.find((o) => o.code.includes(uCom)) || pkgOpts[0];
      const pkgFactor = Number(matchedPkg?.factor) || Number(matchedProd?.conversion) || 1;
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

  function renderThermalLabelCardHtml(lbl, layout = null) {
    const activeLayout = layout ||
      (state.labelLayouts || []).find((l) => l.id === lbl.layoutId) ||
      (state.labelLayouts || [])[0] || {
        name: 'Compacta de Lote (50×30 mm)',
        dimensions: '50×30 mm',
        showCode9: true,
        showSupplierLot: true,
        showReceivedDate: true,
        showOpenedDate: true,
        showSecondaryExpiry: true,
        showOriginalExpiry: false,
        showStorageLocation: true,
        showOperator: true
      };

    return `<div class="anvisa-label-card">
      <div class="lbl-header">
        <span>KITCHEN · ANVISA</span>
        <span>${escapeHtml(activeLayout.dimensions || '60×40 mm')}</span>
      </div>
      <div class="lbl-title">
        ${activeLayout.showCode9 && lbl.productCode9 ? `[${escapeHtml(lbl.productCode9)}] ` : ''}${escapeHtml(lbl.productName || 'Insumo')}
      </div>
      ${lbl.qtyFormatted ? `<div class="lbl-row"><span> Conteúdo:</span><strong>${escapeHtml(lbl.qtyFormatted)}</strong></div>` : ''}
      ${activeLayout.showSupplierLot ? `<div class="lbl-row"><span>Lote Forn./Sub:</span><strong>${escapeHtml(lbl.subLotCode || lbl.supplierLot || 'ISENTO')}</strong></div>` : ''}
      ${activeLayout.showReceivedDate ? `<div class="lbl-row"><span>Recebimento:</span><strong>${friendlyDate(lbl.receivedDate || isoToday())}</strong></div>` : ''}
      ${activeLayout.showOpenedDate && lbl.openedDate ? `<div class="lbl-row"><span>Abertura/Manip.:</span><strong>${friendlyDate(lbl.openedDate)}</strong></div>` : ''}
      ${activeLayout.showOriginalExpiry && lbl.originalExpiryDate ? `<div class="lbl-row"><span>Val. Original:</span><span>${friendlyDate(lbl.originalExpiryDate)}</span></div>` : ''}
      ${activeLayout.showSecondaryExpiry ? `
        <div class="lbl-expiry-box">
          <span>USO ATÉ (PÓS-ABERTURA):</span>
          <span>${lbl.secondaryExpiryDate ? friendlyDate(lbl.secondaryExpiryDate) : 'NÃO EXPIRA'}</span>
        </div>` : ''}
      ${activeLayout.showStorageLocation && lbl.storageLocation ? `<div class="lbl-row" style="border:0;padding-top:2px"><span>Local:</span><strong>${escapeHtml(lbl.storageLocation)}</strong></div>` : ''}
      ${activeLayout.showOperator && lbl.operator ? `<div class="lbl-row" style="border:0"><span>Resp.:</span><span>${escapeHtml(lbl.operator)}</span></div>` : ''}
    </div>`;
  }

  function openPrintWindowForLabels(labelsToPrint) {
    if (typeof window === 'undefined' || typeof window.open !== 'function') return false;
    const list = Array.isArray(labelsToPrint) ? labelsToPrint : [labelsToPrint];
    if (!list.length) return false;
    const win = window.open('', '_blank', 'width=520,height=640');
    if (!win || !win.document) return false;
    const cardsHtml = list.map((lbl) => `
      <div style="border:2px solid #000;border-radius:6px;padding:10px 12px;margin-bottom:12px;font-family:monospace;page-break-inside:avoid;max-width:320px">
        <div style="display:flex;justify-content:space-between;border-bottom:2px solid #000;padding-bottom:4px;font-size:11px;font-weight:bold">
          <span>KITCHEN · RASTREABILIDADE ANVISA</span>
          <span>${escapeHtml(lbl.copies || 1)}x</span>
        </div>
        <div style="font-size:14px;font-weight:bold;margin:6px 0">${escapeHtml(lbl.productName)}</div>
        <div style="font-size:12px">Lote Fornecedor: <strong>${escapeHtml(lbl.supplierLot || 'ISENTO')}</strong></div>
        <div style="font-size:12px">Data Recebimento: <strong>${friendlyDate(lbl.receivedDate || isoToday())}</strong></div>
        ${lbl.openedDate ? `<div style="font-size:12px">Abertura / Fracionamento: <strong>${friendlyDate(lbl.openedDate)}</strong></div>` : ''}
        <div style="margin-top:6px;padding:5px;border:1.5px solid #000;font-size:12px;font-weight:bold">
          VALIDADE PÓS-ABERTURA: ${lbl.secondaryExpiryDate ? friendlyDate(lbl.secondaryExpiryDate) : 'NÃO EXPIRA'}
        </div>
        <div style="font-size:11px;margin-top:4px">Local: ${escapeHtml(lbl.storageLocation || 'Cozinha')} · Resp.: ${escapeHtml(lbl.operator || 'Operador')}</div>
      </div>
    `).join('');
    win.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Etiquetas de Lote ANVISA</title></head><body onload="window.print()">${cardsHtml}</body></html>`);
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
      return true;
    });

    const cardsGridHtml = filtered.length
      ? `<div class="anvisa-label-grid">
          ${filtered.map((lbl) => `
            <div>
              ${renderThermalLabelCardHtml(lbl)}
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
                <span class="tag ${lbl.sourceType === 'fractioning' ? 'orange' : 'green'}">${lbl.sourceType === 'fractioning' ? 'Fracionamento ANVISA' : 'Recebimento Doca'} · ${lbl.copies || 1} cópia(s)</span>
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
              <button type="button" class="btn small ${filter === 'fractioning' ? '' : 'secondary'}" data-action="labels-filter-queue" data-filter="fractioning">Fracionamento / Pós-Abertura</button>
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
        <td><strong>FC: ${fc.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}</strong> (Perda: ${loss.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)<br><span class="tag ${String(ord.efficiencyStatus || '').includes('abaixo') || String(ord.efficiencyStatus || '').includes('Desvio') ? 'orange' : 'green'}">${escapeHtml(ord.efficiencyStatus || 'Normal')}</span></td>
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

            <div class="form-actions" style="justify-content:space-between">
              <button type="button" class="btn secondary" data-action="pcp-cancel-cooking">[ CANCELAR ]</button>
              <button type="submit" class="btn">[ CONCLUIR E DAR ENTRADA NO ESTOQUE ]</button>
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

  function renderLosses() {
    const rows = state.losses.slice().reverse().map((loss) => {
      const prod = currentProduct(loss.productId);
      return `<tr><td>${friendlyDate(loss.date)}</td><td>${escapeHtml(productName(loss.productId))}</td><td>${escapeHtml(formatComfortStock(loss.qty, prod?.unit || 'un'))}</td><td>${escapeHtml(loss.reason)}</td><td>${money(loss.cost)}</td></tr>`;
    });
    const lossForm = inventoryReadOnly ? '' : panel('Apontar perda', 'A quantidade sai do estoque na unidade-base e o custo é calculado pelo custo médio base ou ficha técnica.', `<form id="loss-form"><div class="form-grid">
          ${field('Insumo, semi-acabado ou produto', 'loss-product', `<select name="productId" required>${productOptions('any')}</select>`, true)}
          ${field('Quantidade perdida (na unidade-base g, mL ou UN)', 'loss-qty', '<input name="qty" type="number" min="0.001" step="0.001" required>')}
          ${field('Motivo', 'loss-reason', `<select name="reason">${selectOptions([['validade','Validade vencida'],['avaria','Avaria / queda'],['producao','Falha de produção'],['outro','Outro']],'validade')}</select>`)}
        </div><div class="form-actions"><button class="btn danger" type="submit">Registrar perda</button></div></form>`);
    return `${pageHeading('Produção e estoque', 'Perdas e quebras', 'Registre descarte por validade, acidente ou falha de produção.')}
      <div class="grid section-grid">
        ${lossForm}
        ${panel('Histórico de perdas', 'Custo calculado na unidade-base padronizada.', table(['Data','Item','Quantidade Base','Motivo','Custo'], rows, 'Nenhuma perda registrada.'))}
      </div>`;
  }

  function renderPos() {
    const products = menuProducts();
    const firstMenuProd = products[0];
    const firstPresentations = ensureSalePresentations(firstMenuProd);
    const defaultPrice = firstPresentations[0]?.suggestedPrice || firstMenuProd?.suggestedPrice || 6;

    const saleForm = inventoryReadOnly ? '' : panel(
      'Nova venda (Cardápio / PDV com Apresentação Flexível)',
      'Regra 3 e Regra 5: selecione o item de cardápio e a Unidade de Apresentação (ex.: Copo 300 mL, Jarra 1 L, Unidade, Caixinha c/ 4 ou Prato com Explosão de Receita).',
      `<form id="pos-form"><div class="form-grid">
        ${field('Item do Cardápio (Exibir em cardápio = Sim)', 'pos-product', `<select id="pos-product" name="productId" required>${productOptions('menu')}</select>`, true)}
        ${field('Unidade de apresentação / tamanho de venda', 'pos-presentation', `<select id="pos-presentation" name="presentationId">${firstPresentations.map((pr) => `<option value="${escapeHtml(pr.id)}" data-factor="${Number(pr.factor)}" data-price="${Number(pr.suggestedPrice || 0)}" data-mode="${escapeHtml(pr.mode || 'direct')}" data-label="${escapeHtml(pr.label)}">${escapeHtml(pr.label)} — baixa fator ${number(pr.factor, 2)} ${(firstMenuProd?.unit || 'un').toUpperCase()}</option>`).join('')}</select>`, true)}
        ${field('Modo de baixa / operação no PDV', 'pos-deduction-mode', `<select id="pos-deduction-mode" name="deductionMode">${selectOptions([
          ['auto', 'Automático (Baixa saldo pronto, explode ficha técnica, explode Kit Virtual 06.07 ou registra Comodato 09.08)'],
          ['direct', 'Fator de conversão direto no item (ex.: Copo 300 mL / Porção Balança 100 g)'],
          ['recipe', 'Explosão direta da Ficha Técnica (baixa ingredientes em g, mL, UN)'],
          ['tasting', '🥂 Degustação / Cortesia / Brinde (R$ 0,00 receita → apropria custo em Despesa de Marketing)']
        ], 'auto')}</select>`, true)}
        ${field('Quantidade comercial vendida', 'pos-qty', '<input id="pos-qty" name="qty" type="number" min="1" step="1" value="1" required>')}
        ${field('Preço unitário da apresentação (R$)', 'pos-price', `<input id="pos-price" name="price" type="number" min="0" step="0.01" value="${Number(defaultPrice).toFixed(2)}" required>`)}
        ${field('Cliente (opcional)', 'pos-customer', `<select id="pos-customer" name="customer"><option value="">Venda balcão</option>${personOptions('Cliente')}</select>`)}
        ${field('Pagamento', 'pos-payment', `<select id="pos-payment" name="payment">${selectOptions([['pix','PIX'],['cash','Dinheiro'],['debit','Cartão de débito'],['credit','Cartão de crédito']],'pix')}</select>`)}
      </div><p id="allergy-warning" class="notice error" hidden></p><div class="form-actions"><button class="btn" type="submit">Concluir venda e gravar snapshot</button></div></form>`
    );
    return `${pageHeading('Comercial e operação · Venda Flexível (Regra 3)', 'Frente de caixa (PDV)', 'Separa Unidade de Apresentação (fracionados/combos como Copo 300 mL, Jarra 1 L) da Explosão de Ficha Técnica (pratos e encomendas).')}
      <div class="grid section-grid">
        ${saleForm}
        ${panel('Itens ativos no Cardápio', 'Exibe apenas itens marcados com "Exibir em cardápio".', `<div class="stack">${products.length ? products.map((product, idx) => {
          const code6 = formatProductCode6(ensureProductCode(product, idx + 1));
          const pres = ensureSalePresentations(product).map((p) => p.label).join(' · ');
          const stockText = product.movesStock === false
            ? 'Serviço (não movimenta estoque físico)'
            : `${formatComfortStock(product.stock, product.unit)} disponíveis no núcleo (${product.unit})`;
          return rowCard(`[${code6}] ${product.name}`, `${stockText} · Apresentações: ${pres}`, `<span class="tag ${product.movesStock === false || product.stock > 0 ? 'green' : 'orange'}">${product.movesStock === false ? 'Serviço' : (product.stock > 0 ? 'Disponível' : 'Sob preparo / Receita')}</span>`);
        }).join('') : empty('Marque produtos com a opção "Exibir em cardápio" no cadastro.')}</div>`)}
      </div>`;
  }

  function renderOrders() {
    const capacity = Number(state.settings.dailyCapacity) || 0;
    const todaysOrders = state.orders.filter((order) => order.deliveryDate === isoToday()).length;
    const statuses = ['kitchen', 'ready', 'delivery', 'delivered'];
    const columns = statuses.map((status) => {
      const orders = state.orders.filter((order) => order.status === status);
      return `<section class="kanban-column"><div class="kanban-title"><span>${statusLabel[status]}</span><span class="tag">${orders.length}</span></div>${orders.length ? orders.map((order) => `<article class="row-card"><div class="row-main"><strong class="row-title">${escapeHtml(order.customer)}</strong><span class="row-meta">${number(order.qty)} × ${escapeHtml(productName(order.productId))}<br>Entrega ${friendlyDate(order.deliveryDate)} · ${money(order.total)}</span>${order.allergy ? `<span class="tag red" style="margin-top:7px">⚠ ${escapeHtml(order.allergy)}</span>` : ''}<div style="margin-top:9px"><select aria-label="Status do pedido" data-order-status="${escapeHtml(order.id)}">${selectOptions(statuses.map((item) => [item, statusLabel[item]]), status)}</select></div></div></article>`).join('') : '<p class="inline-hint">Sem pedidos</p>'}</section>`;
    }).join('');
    return `${pageHeading('Comercial e operação', 'Encomendas e entregas', 'Veja prazos, capacidade diária e andamento de cada pedido.', `${todaysOrders}/${capacity} pedidos hoje`)}
      <div class="grid section-grid" style="margin-bottom:16px">
        ${panel('Nova encomenda', 'A agenda bloqueia novas encomendas acima da capacidade configurada.', `<form id="order-form"><div class="form-grid">
          ${field('Cliente', 'order-customer', `<select name="customer" required>${personOptions('Cliente') || '<option value="">Cadastre uma pessoa antes</option>'}</select>`)}
          ${field('Produto', 'order-product', `<select name="productId" required>${productOptions('finished')}</select>`)}
          ${field('Quantidade', 'order-qty', '<input name="qty" type="number" min="1" step="1" required>')}
          ${field('Total do pedido (R$)', 'order-total', '<input name="total" type="number" min="0" step="0.01" required>')}
          ${field('Data de entrega', 'order-date', `<input name="deliveryDate" type="date" min="${isoToday()}" value="${isoToday()}" required>`)}
        </div><div class="form-actions"><button class="btn" type="submit">Adicionar à agenda</button></div></form>`)}
        ${panel('Capacidade da cozinha', 'Pedidos de encomenda por dia, conforme a capacidade cadastrada.', `<div class="metric"><div class="metric-label">Hoje · ${friendlyDate(isoToday())}</div><p class="metric-value">${todaysOrders} / ${capacity}</p><p class="metric-foot">${capacity - todaysOrders > 0 ? `${capacity - todaysOrders} vagas disponíveis` : 'Capacidade atingida'}</p></div>`)}
      </div>
      <div class="grid orders-grid">${columns}</div>`;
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

  function renderPricing() {
    const rows = finishedProducts().map((product) => `<tr><td><strong>${escapeHtml(product.name)}</strong></td><td>${escapeHtml(formatBaseCost6(costPerUnit(product.id), product.unit))}</td><td>${money(product.suggestedPrice || 0)}</td><td>${escapeHtml(formatComfortStock(product.stock, product.unit))}</td></tr>`);
    return `${pageHeading('Faturamento e financeiro', 'Precificação inteligente', 'Simule preço a partir do custo, impostos, taxa de cartão e margem desejada.')}
      <div class="grid section-grid">
        ${panel('Simulador de markup', 'Fórmula: custo ÷ (1 − impostos − cartão − margem).', `<form id="pricing-form"><div class="form-grid">
          ${field('Produto acabado', 'pricing-product', `<select name="productId" required>${productOptions('finished')}</select>`)}
          ${field('Margem desejada (%)', 'margin', '<input name="margin" type="number" min="0" max="80" step="0.1" value="25" required>')}
          ${field('Taxas fiscais (%)', 'pricing-tax', `<input name="tax" type="number" min="0" max="40" step="0.01" value="${Number(state.settings.taxRate)}" required>`)}
          ${field('Cartão / gateway (%)', 'pricing-card', `<input name="card" type="number" min="0" max="20" step="0.01" value="${Number(state.settings.cardRate)}" required>`)}
        </div><div class="form-actions"><button class="btn" type="submit">Calcular preço sugerido</button></div><div id="pricing-result" class="calc-result" hidden><span>Preço sugerido / unidade</span><strong></strong></div></form>`)}
        ${panel('Custo estimado dos produtos', 'Sem ficha técnica, o custo aparece como zero.', table(['Produto','Custo un.','Preço simulado','Estoque'], rows, 'Cadastre produtos acabados.'))}
      </div>`;
  }

  function renderPayables() {
    const rows = state.ledger.slice().reverse().map((item) => {
      const rebateAlertBadge = item.rebatePendingAmount > 0
        ? `<br><span class="tag red">⚠️ Cobrar Abatimento / NF Devolução / Cashback: ${money(item.rebatePendingAmount)}</span>`
        : item.rebateAppliedAmount > 0
          ? `<br><span class="tag green">✔ Líquido pós-glosa (-${money(item.rebateAppliedAmount)} recusado na doca)</span>`
          : '';
      return `<tr><td>${friendlyDate(item.dueDate)}</td><td><span class="tag ${item.kind === 'income' ? 'green' : 'orange'}">${item.kind === 'income' ? 'A receber' : 'A pagar'}</span></td><td><strong>${escapeHtml(item.description)}</strong>${rebateAlertBadge}</td><td><strong>${money(item.amount)}</strong></td><td>${item.paid ? '<span class="tag green">Pago/recebido</span>' : '<span class="tag orange">Em aberto</span>'}</td><td>${item.source === 'Venda' ? 'Venda' : `<button class="btn small secondary" data-action="toggle-ledger" data-id="${escapeHtml(item.id)}">${item.paid ? 'Reabrir' : 'Liquidar'}</button>`}</td></tr>`;
    });
    return `${pageHeading('Faturamento e financeiro', 'Contas a pagar e receber', 'Organize compromissos e previsão de recebimento.')}
      <div class="grid section-grid">
        ${panel('Novo lançamento', 'Lançamentos são locais e não geram boleto ou cobrança.', `<form id="ledger-form"><div class="form-grid">
          ${field('Tipo', 'ledger-kind', `<select name="kind">${selectOptions([['expense','Conta a pagar'],['income','Conta a receber']],'expense')}</select>`)}
          ${field('Descrição', 'ledger-description', '<input name="description" required maxlength="80" placeholder="Ex.: Fornecedor ou conta de energia">')}
          ${field('Valor (R$)', 'ledger-amount', '<input name="amount" type="number" min="0.01" step="0.01" required>')}
          ${field('Vencimento / previsão', 'ledger-date', `<input name="dueDate" type="date" value="${isoToday()}" required>`)}
          ${field('Prazo cartão (D+ dias)', 'ledger-settlement', `<input name="settlement" type="number" min="0" max="90" value="${Number(state.settings.cardSettlementDays)}">`)}
        </div><div class="form-actions"><button class="btn" type="submit">Adicionar lançamento</button></div></form>`)}
        ${panel('Lançamentos', 'Marque pagamentos e recebimentos para atualizar o fluxo.', table(['Data','Tipo','Descrição','Valor','Situação','Ação'], rows, 'Nenhum lançamento registrado.'))}
      </div>`;
  }

  function renderReports() {
    const paid = state.ledger.filter((item) => item.paid);
    const income = paid.filter((item) => item.kind === 'income').reduce((sum, item) => sum + Number(item.amount), 0);
    const expense = paid.filter((item) => item.kind === 'expense').reduce((sum, item) => sum + Number(item.amount), 0);
    const pending = state.ledger.filter((item) => !item.paid).reduce((sum, item) => sum + (item.kind === 'income' ? 1 : -1) * Number(item.amount), 0);
    const lossCost = state.losses.reduce((sum, loss) => sum + Number(loss.cost), 0);
    const rows = [
      `<tr><td>Entradas recebidas</td><td>${money(income)}</td></tr>`,
      `<tr><td>Saídas pagas</td><td>${money(expense)}</td></tr>`,
      `<tr><td>Perdas registradas</td><td>${money(lossCost)}</td></tr>`,
      `<tr><td><strong>Resultado demonstrativo</strong></td><td><strong>${money(income - expense - lossCost)}</strong></td></tr>`,
      `<tr><td>Saldo previsto em aberto</td><td>${money(pending)}</td></tr>`
    ];
    return `${pageHeading('Faturamento e financeiro', 'Fluxo de caixa e DRE', 'Resumo simples dos lançamentos marcados como pagos/recebidos.')}
      <div class="grid metrics">${metric('Entradas realizadas', money(income), 'Valores demonstrativos')}${metric('Saídas realizadas', money(expense), 'Contas liquidadas')}${metric('Perdas e quebras', money(lossCost), 'Custo estimado')}${metric('Resultado do período', money(income - expense - lossCost), 'Não é DRE contábil')}</div>
      ${panel('Resumo gerencial', 'Não substitui escrituração contábil nem extrato bancário.', table(['Indicador','Valor'], rows, 'Sem movimentos.'))}`;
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
      losses: { templateId: 'tpl-kitchen-losses', title: 'Perdas e Quebras' },
      pos: { templateId: 'tpl-kitchen-pos', title: 'Frente de Caixa (PDV)' },
      orders: { templateId: 'tpl-kitchen-orders', title: 'Encomendas e Entregas' },
      quotes: { templateId: 'tpl-kitchen-quotes', title: 'Orçamentos para Eventos' },
      pricing: { templateId: 'tpl-kitchen-pricing', title: 'Precificação Inteligente' },
      payables: { templateId: 'tpl-kitchen-payables', title: 'Contas a Pagar e Receber' },
      reports: { templateId: 'tpl-kitchen-reports', title: 'Fluxo de Caixa e DRE' },
      crm: { templateId: 'tpl-kitchen-crm', title: 'Relacionamento e RFM' },
      partnerships: { templateId: 'tpl-kitchen-partnerships', title: 'Parcerias B2B' }
    },
    renderTemplate(pageKey, container) {
      const route = this.routes[pageKey] || this.routes.dashboard;
      const template = document.getElementById(route.templateId);
      container.innerHTML = '';
      if (template && template.content) {
        const clone = template.content.cloneNode(true);
        const slot = clone.querySelector('[data-template-slot]');
        if (slot) {
          slot.innerHTML = renderers[pageKey]();
        }
        container.appendChild(clone);
      } else {
        container.innerHTML = renderers[pageKey]();
      }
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
      showNotice(`Apontamento concluído! Lote ${generatedLotCode} (Validade FEFO: ${friendlyDate(expiryDate)}) entrou no estoque com +${realPortionsQty} un (Fator de Cocção: ${cookingFactor.toLocaleString('pt-BR')}).`);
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
      const response = await apiRequest('/api/kitchen/inventory/losses', {
        method: 'POST',
        body: JSON.stringify({
          idempotencyKey,
          productId: value('productId'),
          qty: Number(value('qty')),
          reason: value('reason')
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
    if (form.id === 'user-form') {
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
      const product = currentProduct(value('productId'));
      const qty = Number(value('qty'));
      if (!product || qty <= 0) throw new Error('Selecione o item e informe uma quantidade válida.');
      const baseCost = costPerUnit(product.id) || computeBaseUnitCost(product);
      updateProductStock(product.id, -qty, 'loss', value('reason'), {
        commercialUnit: product.unit,
        commercialQty: qty,
        commercialUnitValue: baseCost,
        factorUsed: 1,
        baseUnit: product.unit,
        baseQty: -qty,
        baseUnitCost: baseCost
      });
      const cost = baseCost * qty;
      state.losses.push({ id: makeId(), productId: product.id, qty, reason: value('reason'), cost, date: isoToday() });
      state.ledger.push({ id: makeId(), kind: 'expense', description: `Perda: ${product.name}`, amount: cost, dueDate: isoToday(), paid: true, source: 'Perda' });
      activePage = 'losses';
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
      const productId = value('productId');
      const cost = costPerUnit(productId);
      const tax = Number(value('tax')) / 100;
      const card = Number(value('card')) / 100;
      const margin = Number(value('margin')) / 100;
      const denominator = 1 - tax - card - margin;
      if (cost <= 0) throw new Error('Cadastre uma ficha técnica antes de calcular o preço.');
      if (denominator <= 0) throw new Error('A soma de impostos, taxa e margem deve ser menor que 100%.');
      const price = cost / denominator;
      const result = document.getElementById('pricing-result');
      result.querySelector('strong').textContent = money(price);
      result.hidden = false;
      const product = currentProduct(productId);
      product.suggestedPrice = price;
      saveData();
      return;
    } else if (form.id === 'ledger-form') {
      const date = value('dueDate');
      state.ledger.push({
        id: makeId(), kind: value('kind'), description: value('description'), amount: Number(value('amount')),
        dueDate: date, paid: false, source: value('kind') === 'income' && Number(value('settlement')) ? `Cartão D+${value('settlement')}` : 'Manual'
      });
      activePage = 'payables';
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
      const sampleXml = `<nfeProc><NFe><infNFe><ide><nNF>0048210</nNF></ide><emit><xNome>Atacadão Distribuidora de Alimentos Ltda</xNome></emit><det nItem="1"><prod><xProd>Leite Condensado Integral 395g</xProd><uCom>CX24LT395</uCom><qCom>2</qCom><vProd>380.00</vProd></prod><rastro><nLote>LOTE-NESTLE-9482B</nLote><dVal>2027-08-15</dVal></rastro></det><det nItem="2"><prod><xProd>Pote Plástico 100ml</xProd><uCom>PCT50PT</uCom><qCom>1</qCom><vProd>21.00</vProd></prod></det><det nItem="3"><prod><xProd>Adesivo Redondo Logo</xProd><uCom>FL30AD</uCom><qCom>2</qCom><vProd>21.00</vProd></prod></det><cobr><dup><dVenc>${addDays(isoToday(), 15)}</dVenc></dup></cobr></infNFe></NFe></nfeProc>`;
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
