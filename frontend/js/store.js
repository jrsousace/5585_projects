// store.js - Gerenciador de Estado (Fase 2)

const PESSOAL_PRESET_TAXONOMY = [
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

function buildLocalPessoalPreset(ccId = 'local-cc-1') {
  const groups = [];
  const categories = [];
  let catCounter = 1;
  PESSOAL_PRESET_TAXONOMY.forEach((entry, gIdx) => {
    const id_grupo = `local-group-${gIdx + 1}`;
    groups.push({ id_grupo, grupo: entry.grupo, id_cc: ccId });
    entry.categorias.forEach((nome_categoria) => {
      categories.push({
        id_categoria: `local-category-${catCounter++}`,
        nome_categoria,
        id_grupo
      });
    });
  });
  return { groups, categories };
}

const CURATED_BANKS_LOCAL = [
  { compe: '001', ispb: '00000000', nome_curto: 'Banco do Brasil', nome_completo: 'Banco do Brasil S.A.', swift_bic: 'BRASBRRJXXX' },
  { compe: '003', ispb: '04902979', nome_curto: 'BASA', nome_completo: 'Banco da Amazônia S.A. (BASA)', swift_bic: 'AMAZBRRJXXX' },
  { compe: '004', ispb: '07237373', nome_curto: 'BNB', nome_completo: 'Banco do Nordeste do Brasil S.A. (BNB)', swift_bic: 'BNBRBRRJXXX' },
  { compe: '033', ispb: '90400888', nome_curto: 'Santander', nome_completo: 'Banco Santander (Brasil) S.A.', swift_bic: 'BSCHBRSPXXX' },
  { compe: '041', ispb: '92702067', nome_curto: 'Banrisul', nome_completo: 'Banrisul (Banco do Estado do RS)', swift_bic: 'BRGSBRRSXXX' },
  { compe: '070', ispb: '00000208', nome_curto: 'BRB', nome_completo: 'BRB - Banco de Brasília S.A.', swift_bic: 'BRBSBRDFXXX' },
  { compe: '077', ispb: '00416968', nome_curto: 'Banco Inter', nome_completo: 'Banco Inter S.A.', swift_bic: 'ITEMBRSPXXX' },
  { compe: '102', ispb: '02332886', nome_curto: 'XP Investimentos', nome_completo: 'XP Investimentos CCTVM S.A.', swift_bic: 'XPINBRSPXXX' },
  { compe: '104', ispb: '00360305', nome_curto: 'Caixa Econômica Federal', nome_completo: 'Caixa Econômica Federal', swift_bic: 'CEFXBRSPXXX' },
  { compe: '121', ispb: '10664513', nome_curto: 'Agibank', nome_completo: 'Banco Agibank S.A.', swift_bic: 'Não possui próprio (opera via parceiros)' },
  { compe: '136', ispb: '00315557', nome_curto: 'Unicred', nome_completo: 'Unicred do Brasil', swift_bic: 'UCRD BRSPXXX' },
  { compe: '197', ispb: '16501555', nome_curto: 'Stone', nome_completo: 'Stone Pagamentos S.A.', swift_bic: 'Não possui próprio' },
  { compe: '208', ispb: '30306294', nome_curto: 'BTG Pactual', nome_completo: 'Banco BTG Pactual S.A.', swift_bic: 'BPACBRRJXXX' },
  { compe: '212', ispb: '92894922', nome_curto: 'Banco Original', nome_completo: 'Banco Original S.A.', swift_bic: 'ORGCBRSPXXX' },
  { compe: '218', ispb: '71027866', nome_curto: 'Banco BS2', nome_completo: 'Banco BS2 S.A.', swift_bic: 'BSCHBRSPXXX / BONSBRSPXXX' },
  { compe: '237', ispb: '60746948', nome_curto: 'Bradesco / Next', nome_completo: 'Banco Bradesco S.A. / Next', swift_bic: 'BBDEBRSPXXX' },
  { compe: '260', ispb: '18236120', nome_curto: 'Nubank', nome_completo: 'Nu Pagamentos S.A. (Nubank)', swift_bic: 'NUPABRSPXXX' },
  { compe: '290', ispb: '08561701', nome_curto: 'PagBank', nome_completo: 'PagBank (PagSeguro Internet S.A.)', swift_bic: 'Não possui próprio' },
  { compe: '323', ispb: '10573521', nome_curto: 'Mercado Pago', nome_completo: 'Mercado Pago IP Ltda.', swift_bic: 'Não possui próprio' },
  { compe: '335', ispb: '27098060', nome_curto: 'Banco Digio', nome_completo: 'Banco Digio S.A.', swift_bic: 'Opera via Bradesco (BBDEBRSPXXX)' },
  { compe: '336', ispb: '31872495', nome_curto: 'C6 Bank', nome_completo: 'Banco C6 S.A. (C6 Bank)', swift_bic: 'CSIXBRSPXXX' },
  { compe: '341', ispb: '60701190', nome_curto: 'Itaú / Iti', nome_completo: 'Itaú Unibanco S.A. / Iti', swift_bic: 'ITAUBRSPXXX' },
  { compe: '380', ispb: '22896431', nome_curto: 'PicPay Bank', nome_completo: 'PicPay Bank - Banco Múltiplo S.A.', swift_bic: 'Não possui próprio' },
  { compe: '422', ispb: '58160789', nome_curto: 'Banco Safra', nome_completo: 'Banco Safra S.A.', swift_bic: 'SAFRBRSPXXX' },
  { compe: '655', ispb: '59588111', nome_curto: 'Neon / Banco BV', nome_completo: 'Banco Neon / Votorantim (BV)', swift_bic: 'BVOTBRSPXXX' },
  { compe: '745', ispb: '33479023', nome_curto: 'Citibank', nome_completo: 'Banco Citibank S.A.', swift_bic: 'CITIBRSPXXX' },
  { compe: '748', ispb: '01181521', nome_curto: 'Sicredi', nome_completo: 'Banco Cooperativo Sicredi S.A.', swift_bic: 'BCSI BRRSXXX' },
  { compe: '756', ispb: '02038232', nome_curto: 'Sicoob', nome_completo: 'Banco Cooperativo Sicoob S.A.', swift_bic: 'BCOOBRSPXXX' }
];

const appState = {
  user: null,
  isDemoMode: false,
  budget: {
    transactions: [],
    categories: [],
    accounts: []
  },
  
  // Função para inicializar o estado baseado no JWT/localStorage
  init() {
    this.isDemoMode = new URLSearchParams(window.location.search).get('demo') === '1';
    if (this.isDemoMode) {
      this.user = {
        id: 'demo-finance',
        organizationId: 'demo-finance',
        name: 'Demonstração',
        accessRole: 'demo',
        organizationRole: 'owner',
        accessLevel: 'manager',
        subscription: { plan: 'basic', active: false, modules: [] }
      };
      return;
    }
    const session = getActiveSession();
    this.user = session ? session.user : null;
  },

  dataMode() {
    if (this.user?.accessRole === 'master') return 'cloud';
    if (this.user?.subscription?.plan !== 'pro') return 'local';
    const expiresAt = this.user.subscription.expiresAt;
    return this.user.subscription.active === true &&
      expiresAt &&
      Date.parse(expiresAt) > Date.now()
      ? 'cloud'
      : 'readonly';
  },

  canWriteData(moduleName) {
    if (this.user?.accessRole === 'master') return true;
    if (this.dataMode() === 'readonly') return false;
    if (this.user?.organizationRole === 'owner' || this.user?.accessLevel === 'manager') return true;
    if (this.user?.accessLevel === 'reader') return false;
    return this.user.permissions?.[moduleName]?.write === true;
  },

  async refreshSession() {
    if (this.isDemoMode) return true;
    if (!localStorage.getItem('sessionExpiresAt')) return false;

    const response = await fetch(`${CONFIG.API_BASE_URL}/auth/session`, {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: masterOrganizationHeaders(this.user)
    });
    if (response.status === 401 || response.status === 403) {
      this.clear();
      return false;
    }
    if (!response.ok) {
      throw new Error(`Não foi possível atualizar a sessão (HTTP ${response.status}).`);
    }

    const user = await response.json();
    localStorage.setItem('userData', JSON.stringify(user));
    if (user.expiresAt) localStorage.setItem('sessionExpiresAt', user.expiresAt);
    this.user = user;
    return true;
  },

  hasModuleAccess(moduleName) {
    if (!this.user) return false;
    if (this.user.accessRole === 'master') return true;
    const permissionModule = moduleName === 'premium' ? 'budget' : moduleName;
    return this.user.organizationRole === 'owner' ||
      this.user.accessLevel === 'manager' ||
      this.user.permissions?.[permissionModule]?.read === true;
  },

  localStorageKey(moduleName) {
    const organizationId = this.user?.organizationId || this.user?.id;
    if (!organizationId) throw new Error('Não foi possível identificar a conta para o armazenamento local.');
    return `5585:local:${organizationId}:${moduleName}`;
  },

  readLocalData(moduleName) {
    const key = this.localStorageKey(moduleName);
    const stored = localStorage.getItem(key);
    if (stored === null) {
      if (moduleName === 'investments') return { investments: [] };
      const preset = buildLocalPessoalPreset('local-cc-1');
      return {
        transactions: [],
        costCenters: [
          { id_cc: 'local-cc-1', centro_custo: 'Pessoal', is_padrao: true }
        ],
        groups: preset.groups,
        categories: preset.categories,
        accounts: [
          {
            id_conta: 'local-account-1',
            conta: 'Dinheiro Físico',
            tipo_conta: 'dinheiro',
            saldo_inicial: 0,
            is_padrao: true,
            codigo_banco: null,
            banco: null,
            agencia: null,
            num_conta: null,
            digito: null
          }
        ],
        cards: [],
        importedDocuments: [],
        banks: CURATED_BANKS_LOCAL.map((b) => ({ ...b })),
        paymentMethods: ['PIX', 'Dinheiro', 'Crédito', 'Débito']
          .map((forma_pagamento, index) => ({ id_forma_pg: `local-payment-${index + 1}`, nome: forma_pagamento, forma_pagamento })),
        investmentTypes: ['Renda Fixa', 'Renda Variável (Ações)', 'Fundos Imobiliários (FIIs)', 'Previdência Privada']
          .map((tipo, index) => ({ id_tipo_investimento: `local-invtype-${index + 1}`, id: `local-invtype-${index + 1}`, nome: tipo, tipo })),
        goals: []
      };
    }

    try {
      const data = JSON.parse(stored);
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error('Invalid local dataset');
      }
      if (moduleName === 'investments') {
        if (!Array.isArray(data.investments)) throw new Error('Invalid investments dataset');
      } else {
        for (const collection of ['transactions', 'costCenters', 'groups', 'categories', 'accounts', 'cards', 'importedDocuments', 'banks', 'paymentMethods', 'investmentTypes', 'goals', 'budgets']) {
          if (data[collection] === undefined) {
            data[collection] = collection === 'banks' ? CURATED_BANKS_LOCAL.map((b) => ({ ...b })) : [];
          }
          if (!Array.isArray(data[collection])) throw new Error('Invalid finance dataset');
        }
        if (data.banks.length < CURATED_BANKS_LOCAL.length) {
          const byCompe = new Map(data.banks.map((b) => [String(b.compe), b]));
          CURATED_BANKS_LOCAL.forEach((b) => {
            if (!byCompe.has(b.compe)) data.banks.push({ ...b });
            else if (!byCompe.get(b.compe).swift_bic) byCompe.get(b.compe).swift_bic = b.swift_bic;
          });
        }
        if (data.accounts.length === 1 && data.accounts[0].conta === 'Carteira Principal' && data.cards.length === 0) {
          data.accounts[0].conta = 'Dinheiro Físico';
          data.accounts[0].tipo_conta = 'dinheiro';
          data.accounts[0].is_padrao = true;
        }
        if (data.accounts.length === 0) {
          data.accounts.push({
            id_conta: 'local-account-1',
            conta: 'Dinheiro Físico',
            tipo_conta: 'dinheiro',
            saldo_inicial: 0,
            is_padrao: true,
            codigo_banco: null,
            banco: null,
            num_conta: null
          });
        } else if (!data.accounts.some((a) => a.is_padrao === true)) {
          const cashAcc = data.accounts.find((a) => a.tipo_conta === 'dinheiro') || data.accounts[0];
          cashAcc.is_padrao = true;
        }
        if (data.costCenters.length === 0) {
          data.costCenters.push({ id_cc: 'local-cc-1', centro_custo: 'Pessoal', is_padrao: true });
        } else if (!data.costCenters.some((c) => c.is_padrao === true)) {
          const preferred = data.costCenters.find((c) => String(c.centro_custo || '').trim().toLowerCase() === 'pessoal') || data.costCenters[0];
          preferred.is_padrao = true;
        }
      }
      return data;
    } catch {
      throw new Error('Os dados locais desta conta estão corrompidos e não foram alterados.');
    }
  },

  writeLocalData(moduleName, data) {
    try {
      localStorage.setItem(this.localStorageKey(moduleName), JSON.stringify(data));
    } catch (error) {
      if (error?.name === 'QuotaExceededError') {
        throw new Error('O armazenamento local do navegador está cheio. Libere espaço antes de salvar.');
      }
      throw error;
    }
  },

  async localDataRequest(endpoint, options) {
    const method = (options.method || 'GET').toUpperCase();
    const [rawPath, rawQuery = ''] = String(endpoint || '').split('?');
    const queryParams = new URLSearchParams(rawQuery);
    const txPutMatch = method === 'PUT' && /^\/budget\/transactions\/([^/]+)$/.exec(rawPath);
    const faturaItemsMatch = method === 'GET' && /^\/budget\/faturas\/([^/]+)\/itens$/.exec(rawPath);
    const faturaDeleteMatch = method === 'DELETE' && /^\/budget\/faturas\/([^/]+)$/.exec(rawPath);
    const metaDeleteMatch = method === 'DELETE' && /^\/auxiliary\/metas\/([^/]+)$/.exec(rawPath);
    const auxPutMatch = method === 'PUT' && /^\/auxiliary\/(centros-custo|grupos|categorias|contas|cartoes|bancos|formas-pagamento|tipos-investimento|metas)\/([^/]+)$/.exec(rawPath);
    const financeEndpoints = new Set([
      '/budget/transactions',
      '/budget/planning',
      '/budget/planning/batch',
      '/budget/planning/copy',
      '/budget/faturas',
      '/budget/ocr/commit',
      '/budget/assinaturas',
      '/auxiliary/centros-custo',
      '/auxiliary/categorias',
      '/auxiliary/grupos',
      '/auxiliary/contas',
      '/auxiliary/cartoes',
      '/auxiliary/formas-pagamento',
      '/auxiliary/tipos-investimento',
      '/auxiliary/metas',
      '/auxiliary/bancos',
      '/auxiliary/bancos/sync'
    ]);
    const investmentEndpoint = rawPath === '/investments';
    if (!financeEndpoints.has(rawPath) && !investmentEndpoint && !txPutMatch && !auxPutMatch && !faturaItemsMatch && !faturaDeleteMatch && !metaDeleteMatch) return undefined;

    const moduleName = investmentEndpoint ? 'investments' : 'budget';
    if (!this.hasModuleAccess(moduleName)) throw new Error('Você não tem permissão para acessar este módulo.');
    if (method !== 'GET' && !this.canWriteData(moduleName)) {
      throw new Error(this.dataMode() === 'readonly'
        ? 'A assinatura venceu. Os dados na nuvem estão disponíveis somente para leitura.'
        : 'Você não tem permissão para alterar os dados deste módulo.');
    }

    const data = this.readLocalData(investmentEndpoint ? 'investments' : 'finance');
    if (faturaItemsMatch) {
      const doc = (data.importedDocuments || []).find((d) => d.id_documento === faturaItemsMatch[1]);
      if (!doc) throw new Error('Documento não encontrado.');
      const items = (data.transactions || []).filter((t) => t.id_documento_importado === doc.id_documento);
      return { document: doc, items };
    }
    if (faturaDeleteMatch) {
      const docIdx = (data.importedDocuments || []).findIndex((d) => d.id_documento === faturaDeleteMatch[1]);
      if (docIdx === -1) throw new Error('Documento não encontrado.');
      const beforeLen = data.transactions.length;
      data.transactions = data.transactions.filter((t) => t.id_documento_importado !== faturaDeleteMatch[1]);
      data.importedDocuments.splice(docIdx, 1);
      this.writeLocalData('finance', data);
      return { reversedTransactions: beforeLen - data.transactions.length, message: 'Importação estornada.' };
    }
    if (metaDeleteMatch) {
      const idx = (data.goals || []).findIndex((g) => (g.id_meta || g.id) === metaDeleteMatch[1]);
      if (idx === -1) throw new Error('Meta não encontrada.');
      data.goals.splice(idx, 1);
      this.writeLocalData('finance', data);
      return { deletedId: metaDeleteMatch[1], message: 'Meta excluída.' };
    }
    if (method === 'GET' && rawPath === '/budget/planning') {
      const reqPeriod = queryParams.get('period') || new Date().toISOString().slice(0, 7);
      const reqStart = queryParams.get('start');
      const reqEnd = queryParams.get('end');
      const filterCc = queryParams.get('id_cc') || null;
      let months = [new Date().toISOString().slice(0, 7)];
      let mode = 'month';
      if (reqPeriod === 'all') {
        mode = 'all';
        const setYm = new Set((data.transactions || []).map((t) => String(t.competencia || t.data_vencimento || '').slice(0, 7)).filter((s) => /^\d{4}-\d{2}$/.test(s)));
        months = setYm.size > 0 ? [...setYm].sort() : months;
      } else if (reqStart && reqEnd && /^\d{4}-\d{2}$/.test(reqStart) && /^\d{4}-\d{2}$/.test(reqEnd)) {
        const [sy, sm] = reqStart.split('-').map(Number);
        const [ey, em] = reqEnd.split('-').map(Number);
        months = [];
        for (let m = sy * 12 + sm - 1; m <= Math.min(ey * 12 + em - 1, sy * 12 + sm + 59); m++) {
          months.push(`${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}`);
        }
        mode = months.length === 1 ? 'month' : 'range';
      } else if (/^\d{4}$/.test(reqPeriod)) {
        months = Array.from({ length: 12 }, (_, i) => `${reqPeriod}-${String(i + 1).padStart(2, '0')}`);
        mode = 'year';
      } else if (/^\d{4}-\d{2}$/.test(reqPeriod)) {
        months = [reqPeriod];
      }
      const inferNat = (gName) => /^receita|entradas/i.test(String(gName || '')) ? 'receita' : 'despesa';
      const evalSt = (nat, plan, exec) => {
        const pct = plan > 0 ? Number(((exec / plan) * 100).toFixed(2)) : (exec > 0 ? 100 : 0);
        if (nat === 'receita') {
          if (plan <= 0 && exec <= 0) return { pct: 0, status: 'neutro' };
          if (plan <= 0 && exec > 0) return { pct: 100, status: 'extra' };
          return { pct, status: pct >= 100 ? 'superado' : (pct >= 70 ? 'em_curso' : 'abaixo') };
        }
        if (plan <= 0 && exec <= 0) return { pct: 0, status: 'neutro' };
        if (plan <= 0 && exec > 0) return { pct: 100, status: 'sem_orcamento' };
        if (exec > plan + 0.009) return { pct, status: 'estourado' };
        return { pct, status: pct >= 80 ? 'atencao' : 'ok' };
      };
      let recPlan = 0, recPago = 0, recPend = 0, despPlan = 0, despPago = 0, despPend = 0;
      const alerts = [];
      const monthSet = new Set(months);
      const filteredTx = (data.transactions || []).filter((t) => {
        const ym = String(t.competencia || t.data_vencimento || '').slice(0, 7);
        return mode === 'all' || monthSet.has(ym);
      });
      const tree = (data.costCenters || [])
        .filter((cc) => !filterCc || (cc.id_cc || cc.id) === filterCc)
        .map((cc) => {
          const ccId = cc.id_cc || cc.id;
          const grps = (data.groups || []).filter((g) => g.id_cc === ccId).map((g) => {
            const gNat = inferNat(g.grupo);
            const cats = (data.categories || []).filter((c) => c.id_grupo === g.id_grupo).map((c) => {
              const baseRow = (data.budgets || []).find((b) => b.id_categoria === c.id_categoria && !b.competencia);
              const singleRow = months.length === 1 ? (data.budgets || []).find((b) => b.id_categoria === c.id_categoria && b.competencia === months[0]) : null;
              let plan = 0;
              months.forEach((ym) => {
                const mr = (data.budgets || []).find((b) => b.id_categoria === c.id_categoria && b.competencia === ym);
                plan += mr ? Number(mr.valor_limite || 0) : (baseRow ? Number(baseRow.valor_limite || 0) : 0);
              });
              plan = Number(plan.toFixed(2));
              const nat = singleRow?.natureza || baseRow?.natureza || gNat;
              const catTxs = filteredTx.filter((t) => t.id_categoria === c.id_categoria);
              let rp = 0, rn = 0, dp = 0, dn = 0;
              catTxs.forEach((t) => {
                const v = Number(t.valor_total || 0);
                if (t.tipo === 'receita') { if ((t.transacao_status || 'pago') === 'pago') rp += v; else rn += v; }
                else { if ((t.transacao_status || 'pago') === 'pago') dp += v; else dn += v; }
              });
              recPago += rp; recPend += rn; despPago += dp; despPend += dn;
              if (nat === 'receita') recPlan += plan; else despPlan += plan;
              const exec = Number((nat === 'receita' ? (rp + rn) : (dp + dn)).toFixed(2));
              const { pct, status } = evalSt(nat, plan, exec);
              if (nat === 'despesa' && (status === 'estourado' || status === 'sem_orcamento')) {
                alerts.push({ tipo: status, categoria: c.nome_categoria, grupo: g.grupo, planejado: plan, executado: exec, excesso: Number((exec - plan).toFixed(2)) });
              }
              return {
                id_categoria: c.id_categoria, nome_categoria: c.nome_categoria, id_grupo: g.id_grupo, natureza: nat,
                valor_base: baseRow ? Number(baseRow.valor_limite || 0) : 0,
                valor_mes: singleRow ? Number(singleRow.valor_limite || 0) : null,
                tem_ajuste_mes: Boolean(singleRow),
                origem_planejamento: singleRow ? 'mes' : (baseRow?.valor_limite > 0 ? 'base' : 'nao_definido'),
                planejado: plan,
                executado_pago: Number((nat === 'receita' ? rp : dp).toFixed(2)),
                executado_pendente: Number((nat === 'receita' ? rn : dn).toFixed(2)),
                executado_total: exec,
                desvio_saldo: Number((nat === 'receita' ? exec - plan : plan - exec).toFixed(2)),
                percentual: pct, status_execucao: status, qtd_lancamentos: catTxs.length
              };
            });
            const gp = Number(cats.reduce((s, x) => s + x.planejado, 0).toFixed(2));
            const ge = Number(cats.reduce((s, x) => s + x.executado_total, 0).toFixed(2));
            const gst = evalSt(gNat, gp, ge);
            return {
              id_grupo: g.id_grupo, id_cc: ccId, grupo: g.grupo, natureza: gNat,
              planejado: gp,
              executado_pago: Number(cats.reduce((s, x) => s + x.executado_pago, 0).toFixed(2)),
              executado_pendente: Number(cats.reduce((s, x) => s + x.executado_pendente, 0).toFixed(2)),
              executado_total: ge,
              desvio_saldo: Number((gNat === 'receita' ? ge - gp : gp - ge).toFixed(2)),
              percentual: gst.pct, status_execucao: gst.status, categorias: cats
            };
          });
          const dpCc = Number(grps.filter((g) => g.natureza === 'despesa').reduce((s, g) => s + g.planejado, 0).toFixed(2));
          const deCc = Number(grps.filter((g) => g.natureza === 'despesa').reduce((s, g) => s + g.executado_total, 0).toFixed(2));
          const cst = evalSt('despesa', dpCc, deCc);
          return {
            id_cc: ccId, centro_custo: cc.centro_custo, is_padrao: Boolean(cc.is_padrao),
            receita_planejada: Number(grps.filter((g) => g.natureza === 'receita').reduce((s, g) => s + g.planejado, 0).toFixed(2)),
            receita_executada: Number(grps.filter((g) => g.natureza === 'receita').reduce((s, g) => s + g.executado_total, 0).toFixed(2)),
            despesa_planejada: dpCc, despesa_executada: deCc, folga_despesa: Number((dpCc - deCc).toFixed(2)),
            percentual_despesa: cst.pct, status_execucao: cst.status, grupos: grps
          };
        });
      // Uncategorized transactions
      filteredTx.filter((t) => !t.id_categoria).forEach((t) => {
        const v = Number(t.valor_total || 0);
        if (t.tipo === 'receita') { if ((t.transacao_status || 'pago') === 'pago') recPago += v; else recPend += v; }
        else { if ((t.transacao_status || 'pago') === 'pago') despPago += v; else despPend += v; }
      });
      const recExec = Number((recPago + recPend).toFixed(2));
      const despExec = Number((despPago + despPend).toFixed(2));
      const pctDesp = despPlan > 0 ? Number(((despExec / despPlan) * 100).toFixed(2)) : (despExec > 0 ? 100 : 0);
      return {
        periodo: { modo: mode, competencia_referencia: months[0], meses: months, qtd_meses: months.length, id_cc: filterCc },
        resumo: {
          receita_planejada: Number(recPlan.toFixed(2)), receita_executada: recExec,
          receita_paga: Number(recPago.toFixed(2)), receita_pendente: Number(recPend.toFixed(2)),
          percentual_execucao_receita: recPlan > 0 ? Number(((recExec / recPlan) * 100).toFixed(2)) : 0,
          despesa_planejada: Number(despPlan.toFixed(2)), despesa_executada: despExec,
          despesa_paga: Number(despPago.toFixed(2)), despesa_pendente: Number(despPend.toFixed(2)),
          percentual_execucao_despesa: pctDesp,
          margem_planejada: Number((recPlan - despPlan).toFixed(2)),
          resultado_executado: Number((recExec - despExec).toFixed(2)),
          folga_orcamentaria: Number((despPlan - despExec).toFixed(2)),
          validacao_planejamento: (recPlan === 0 && despPlan === 0) ? 'nao_elaborado' : (despPlan > recPlan ? 'deficit_planejado' : 'equilibrado'),
          validacao_execucao: despPlan === 0 && despExec > 0 ? 'gasto_sem_orcamento' : (despExec > despPlan ? 'estourado' : (pctDesp >= 80 ? 'atencao' : 'dentro_do_plano')),
          qtd_alertas: alerts.length
        },
        alertas: alerts,
        arvore: tree
      };
    }
    if (method === 'GET') {
      const accountsWithBalances = (data.accounts || []).map((acc) => {
        const delta = (data.transactions || []).reduce((sum, t) => {
          if (t.id_conta !== acc.id_conta || t.transacao_status !== 'pago') return sum;
          if (t.tipo === 'receita') return sum + Number(t.valor_total || 0);
          if (t.tipo === 'despesa' && (!t.modalidade_cartao || t.modalidade_cartao === 'debito')) {
            return sum - Number(t.valor_total || 0);
          }
          return sum;
        }, 0);
        return {
          ...acc,
          tipo_conta: acc.tipo_conta || (String(acc.conta || '').toLowerCase() === 'dinheiro físico' ? 'dinheiro' : 'corrente'),
          saldo_inicial: Number(acc.saldo_inicial || 0),
          saldo_atual: Number((Number(acc.saldo_inicial || 0) + delta).toFixed(2))
        };
      });

      const cardsWithBalances = (data.cards || []).map((card) => {
        const parentAcc = (data.accounts || []).find((a) => a.id_conta === card.id_conta);
        let movDebito = 0;
        let faturaAberta = 0;
        let movCreditoTotal = 0;
        (data.transactions || []).forEach((t) => {
          if (t.id_cartao !== card.id_cartao || t.tipo !== 'despesa') return;
          const val = Number(t.valor_total || 0);
          if (t.modalidade_cartao === 'debito' && t.transacao_status === 'pago') movDebito += val;
          if (t.modalidade_cartao === 'credito') {
            movCreditoTotal += val;
            if ((t.transacao_status || 'pendente') !== 'pago') faturaAberta += val;
          }
        });
        const lim = Number(card.limite_credito || 0);
        return {
          ...card,
          nome_conta: parentAcc?.conta || '',
          banco_conta: parentAcc?.banco || null,
          movimentado_debito: Number(movDebito.toFixed(2)),
          fatura_credito_aberta: Number(faturaAberta.toFixed(2)),
          movimentado_credito_total: Number(movCreditoTotal.toFixed(2)),
          limite_disponivel: Number((lim - faturaAberta).toFixed(2))
        };
      });

      const txEnriched = (data.transactions || []).map((t) => {
        const acc = (data.accounts || []).find((a) => a.id_conta === t.id_conta);
        const card = (data.cards || []).find((c) => c.id_cartao === t.id_cartao);
        const cat = (data.categories || []).find((c) => c.id_categoria === t.id_categoria);
        const grp = cat ? (data.groups || []).find((g) => g.id_grupo === cat.id_grupo) : null;
        const cc = grp ? (data.costCenters || []).find((x) => (x.id_cc || x.id) === grp.id_cc) : null;
        return {
          ...t,
          competencia: String(t.competencia || t.data_vencimento || '').slice(0, 7),
          categoria: cat?.nome_categoria || t.categoria || null,
          id_grupo: grp?.id_grupo || null,
          nome_grupo: grp?.grupo || null,
          id_cc: (cc?.id_cc || cc?.id) || null,
          nome_centro_custo: cc?.centro_custo || null,
          nome_conta: acc?.conta || t.nome_conta || null,
          nome_cartao: card?.nome_cartao || t.nome_cartao || null,
          cartao_ultimos_digitos: card?.ultimos_digitos || t.cartao_ultimos_digitos || null
        };
      }).filter((t) => {
        const fp = queryParams.get('period');
        const fcc = queryParams.get('id_cc');
        if (fp && /^\d{4}-\d{2}$/.test(fp) && t.competencia !== fp) return false;
        if (fp && /^\d{4}$/.test(fp) && !String(t.competencia || '').startsWith(fp)) return false;
        if (fcc && t.id_cc !== fcc) return false;
        return true;
      });

      const sortedBanks = [...(data.banks || CURATED_BANKS_LOCAL)].sort((a, b) =>
        String(a.compe || '').padStart(3, '0').localeCompare(String(b.compe || '').padStart(3, '0'))
      );

      const collections = {
        '/budget/transactions': txEnriched,
        '/budget/faturas': (data.importedDocuments || []).map((d) => {
          const acc = (data.accounts || []).find((a) => a.id_conta === d.id_conta);
          const card = (data.cards || []).find((c) => c.id_cartao === d.id_cartao);
          return {
            ...d,
            nome_conta: acc?.conta || null,
            nome_cartao: card?.nome_cartao || null,
            cartao_ultimos_digitos: card?.ultimos_digitos || null
          };
        }),
        '/budget/assinaturas': [],
        '/auxiliary/centros-custo': data.costCenters,
        '/auxiliary/categorias': data.categories,
        '/auxiliary/grupos': data.groups,
        '/auxiliary/contas': accountsWithBalances,
        '/auxiliary/cartoes': cardsWithBalances,
        '/auxiliary/formas-pagamento': data.paymentMethods,
        '/auxiliary/tipos-investimento': data.investmentTypes,
        '/auxiliary/metas': data.goals,
        '/auxiliary/bancos': sortedBanks,
        '/investments': data.investments
      };
      return collections[rawPath];
    }

    let payload;
    try {
      payload = options.body ? JSON.parse(options.body) : {};
    } catch {
      throw new Error('Não foi possível interpretar os dados enviados para salvar.');
    }

    const id = globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    if (auxPutMatch) {
      const [, resource, targetId] = auxPutMatch;
      if (resource === 'centros-custo') {
        const item = data.costCenters.find((c) => (c.id_cc || c.id) === targetId);
        if (!item) throw new Error('Centro de custo não encontrado.');
        if (payload.is_padrao === false && item.is_padrao === true) {
          throw new Error('A organização deve manter um Centro de Custo padrão.');
        }
        item.centro_custo = payload.centro_custo || payload.nome || item.centro_custo;
        if (payload.is_padrao === true) {
          data.costCenters.forEach((c) => { c.is_padrao = ((c.id_cc || c.id) === targetId); });
        }
        this.writeLocalData('finance', data);
        return item;
      }
      if (resource === 'grupos') {
        const item = data.groups.find((g) => g.id_grupo === targetId);
        if (!item) throw new Error('Grupo não encontrado.');
        item.grupo = payload.grupo || item.grupo;
        if (payload.id_cc !== undefined) item.id_cc = payload.id_cc;
        this.writeLocalData('finance', data);
        return item;
      }
      if (resource === 'categorias') {
        const item = data.categories.find((c) => c.id_categoria === targetId);
        if (!item) throw new Error('Categoria não encontrada.');
        item.nome_categoria = payload.nome_categoria || item.nome_categoria;
        if (payload.id_grupo !== undefined) item.id_grupo = payload.id_grupo;
        this.writeLocalData('finance', data);
        return item;
      }
      if (resource === 'contas') {
        const item = data.accounts.find((c) => c.id_conta === targetId);
        if (!item) throw new Error('Conta não encontrada.');
        if (payload.tipo_conta === 'dinheiro' && (data.cards || []).some((k) => k.id_conta === targetId)) {
          throw new Error('Esta conta possui cartões vinculados e não pode ser convertida para Dinheiro Físico.');
        }
        if (payload.is_padrao === false && item.is_padrao === true) {
          throw new Error('A organização deve manter uma conta padrão.');
        }
        Object.assign(item, payload);
        if (payload.is_padrao === true) {
          data.accounts.forEach((a) => { a.is_padrao = (a.id_conta === targetId); });
        }
        this.writeLocalData('finance', data);
        return item;
      }
      if (resource === 'cartoes') {
        const item = (data.cards || []).find((k) => k.id_cartao === targetId);
        if (!item) throw new Error('Cartão não encontrado.');
        const targetAcc = data.accounts.find((a) => a.id_conta === (payload.id_conta || item.id_conta));
        if (!targetAcc || targetAcc.tipo_conta === 'dinheiro') {
          throw new Error('Contas de Dinheiro Físico não permitem vínculo de cartões.');
        }
        Object.assign(item, payload);
        this.writeLocalData('finance', data);
        return item;
      }
      if (resource === 'bancos') {
        const compe = String(targetId).padStart(3, '0');
        const idx = data.banks.findIndex((b) => String(b.compe) === compe);
        const updatedBank = {
          compe,
          ispb: String(payload.ispb || '').replace(/\D/g, '').padStart(8, '0').slice(0, 8),
          nome_completo: payload.nome_completo,
          nome_curto: payload.nome_curto || payload.nome_completo,
          swift_bic: payload.swift_bic || null
        };
        if (idx >= 0) data.banks[idx] = updatedBank;
        else data.banks.push(updatedBank);
        this.writeLocalData('finance', data);
        return updatedBank;
      }
      if (resource === 'formas-pagamento') {
        const item = data.paymentMethods.find((f) => (f.id_forma_pg || f.id) === targetId);
        if (!item) throw new Error('Forma de pagamento não encontrada.');
        const nome = payload.forma_pagamento || payload.nome || item.nome;
        item.forma_pagamento = nome;
        item.nome = nome;
        this.writeLocalData('finance', data);
        return item;
      }
      if (resource === 'tipos-investimento') {
        const item = data.investmentTypes.find((t) => (t.id_tipo_investimento || t.id) === targetId);
        if (!item) throw new Error('Tipo de investimento não encontrado.');
        const tipo = payload.tipo || payload.nome || item.tipo;
        item.tipo = tipo;
        item.nome = tipo;
        this.writeLocalData('finance', data);
        return item;
      }
      if (resource === 'metas') {
        const item = data.goals.find((g) => (g.id_meta || g.id) === targetId);
        if (!item) throw new Error('Meta não encontrada.');
        if (payload.aporte_delta !== undefined) {
          item.saldo_acumulado = Math.max(0, Number((Number(item.saldo_acumulado || 0) + Number(payload.aporte_delta || 0)).toFixed(2)));
        } else {
          if (payload.nome_meta || payload.nome) item.nome_meta = payload.nome_meta || payload.nome;
          if (payload.valor_alvo !== undefined) item.valor_alvo = Number(payload.valor_alvo);
          if (payload.saldo_acumulado !== undefined) item.saldo_acumulado = Number(payload.saldo_acumulado);
          if (payload.data_alvo !== undefined) item.data_alvo = payload.data_alvo;
          if (payload.id_categoria !== undefined) item.id_categoria = payload.id_categoria;
          if (payload.observacao !== undefined) item.observacao = payload.observacao;
        }
        item.status_meta = payload.status_meta || (item.saldo_acumulado >= item.valor_alvo ? 'concluida' : 'em_andamento');
        this.writeLocalData('finance', data);
        return item;
      }
    }
    if (rawPath === '/budget/planning/batch' && method === 'PUT') {
      const escopo = payload.escopo === 'base' ? 'base' : 'mes';
      const comp = escopo === 'mes' ? payload.competencia : null;
      (payload.itens || []).forEach((it) => {
        if (escopo === 'mes' && it.limpar_ajuste_mes) {
          data.budgets = (data.budgets || []).filter((b) => !(b.id_categoria === it.id_categoria && b.competencia === comp));
          return;
        }
        const val = Number(Number(it.valor_limite || 0).toFixed(2));
        const idx = (data.budgets || []).findIndex((b) => b.id_categoria === it.id_categoria && (b.competencia || null) === comp);
        if (escopo === 'base' && val === 0) {
          if (idx >= 0) data.budgets.splice(idx, 1);
          return;
        }
        const nextRow = { id_orcamento: idx >= 0 ? data.budgets[idx].id_orcamento : `${id}-${it.id_categoria}`, id_categoria: it.id_categoria, valor_limite: val, natureza: it.natureza || 'despesa', competencia: comp };
        if (idx >= 0) data.budgets[idx] = nextRow; else data.budgets.push(nextRow);
      });
      this.writeLocalData('finance', data);
      return { escopo, competencia: comp, savedCount: (payload.itens || []).length, message: 'Planejamento salvo localmente.' };
    }
    if (rawPath === '/budget/planning/copy' && method === 'POST') {
      const orig = payload.origem === 'base' ? null : payload.origem;
      const dest = payload.destino === 'base' ? null : payload.destino;
      const src = (data.budgets || []).filter((b) => (b.competencia || null) === orig && Number(b.valor_limite) > 0);
      src.forEach((s) => {
        const idx = data.budgets.findIndex((b) => b.id_categoria === s.id_categoria && (b.competencia || null) === dest);
        const row = { ...s, id_orcamento: `${id}-${s.id_categoria}`, competencia: dest };
        if (idx >= 0) data.budgets[idx] = row; else data.budgets.push(row);
      });
      this.writeLocalData('finance', data);
      return { copiedCount: src.length, message: 'Planejamento copiado localmente.' };
    }
    if (txPutMatch) {
      const idx = data.transactions.findIndex((t) => t.id_transacao === txPutMatch[1]);
      if (idx === -1) throw new Error('Transação não encontrada.');
      data.transactions[idx] = { ...data.transactions[idx], ...payload };
      this.writeLocalData('finance', data);
      return data.transactions[idx];
    }
    if (rawPath === '/budget/ocr/commit') {
      const items = Array.isArray(payload.itens) ? payload.itens : [];
      const sum = items.reduce((acc, it) => acc + Number(it.valor_total || 0), 0);
      const doc = {
        id_documento: id,
        tipo_documento: payload.tipo_documento,
        nome_arquivo: payload.nome_arquivo,
        hash_sha256: payload.hash_sha256,
        emissor: payload.emissor,
        data_vencimento: payload.data_vencimento,
        valor_total_importado: Number(sum.toFixed(2)),
        qtd_itens: items.length,
        id_conta: payload.id_conta || null,
        id_cartao: payload.id_cartao || null,
        modalidade_cartao: payload.modalidade_cartao || null,
        status_documento: payload.transacao_status === 'pago' ? 'pago' : 'importado',
        motor_ocr: payload.motor_ocr || 'local',
        timestamp_criacao: new Date().toISOString()
      };
      data.importedDocuments.unshift(doc);
      items.forEach((it, idx) => {
        const cat = (data.categories || []).find((c) => c.id_categoria === it.id_categoria);
        data.transactions.push({
          ...it,
          id_transacao: `${id}-${idx + 1}`,
          id_conta: payload.id_conta || null,
          id_cartao: payload.id_cartao || null,
          modalidade_cartao: payload.modalidade_cartao || null,
          id_documento_importado: id,
          categoria: cat?.nome_categoria || null
        });
      });
      this.writeLocalData('finance', data);
      return { document: doc, importedCount: items.length, totalImported: doc.valor_total_importado };
    }
    if (rawPath === '/budget/transactions') {
      const transaction = { ...payload, id_transacao: id };
      data.transactions.push(transaction);
      this.writeLocalData('finance', data);
      return transaction;
    }
    if (endpoint === '/auxiliary/centros-custo') {
      const makeDefault = payload.is_padrao === true || !data.costCenters.some((c) => c.is_padrao === true);
      if (makeDefault) data.costCenters.forEach((c) => { c.is_padrao = false; });
      const cc = { id_cc: id, centro_custo: payload.centro_custo || payload.nome, is_padrao: makeDefault };
      data.costCenters.push(cc);
      this.writeLocalData('finance', data);
      return cc;
    }
    if (endpoint === '/auxiliary/categorias') {
      const category = { ...payload, id_categoria: id };
      data.categories.push(category);
      this.writeLocalData('finance', data);
      return category;
    }
    if (endpoint === '/auxiliary/grupos') {
      const group = { ...payload, id_grupo: id };
      data.groups.push(group);
      this.writeLocalData('finance', data);
      return group;
    }
    if (endpoint === '/auxiliary/formas-pagamento') {
      const nome = payload.forma_pagamento || payload.nome;
      const fp = { id_forma_pg: id, forma_pagamento: nome, nome };
      data.paymentMethods.push(fp);
      this.writeLocalData('finance', data);
      return fp;
    }
    if (endpoint === '/auxiliary/tipos-investimento') {
      const tipo = payload.tipo || payload.nome;
      const ti = { id_tipo_investimento: id, id, tipo, nome: tipo };
      data.investmentTypes.push(ti);
      this.writeLocalData('finance', data);
      return ti;
    }
    if (rawPath === '/auxiliary/metas') {
      const alvo = Number(payload.valor_alvo ?? payload.alvo ?? 0);
      const atual = Number(payload.saldo_acumulado ?? payload.atual ?? 0);
      const goal = {
        id_meta: id,
        nome_meta: payload.nome_meta || payload.nome,
        valor_alvo: alvo,
        saldo_acumulado: atual,
        data_alvo: payload.data_alvo || null,
        id_categoria: payload.id_categoria || null,
        observacao: payload.observacao || null,
        status_meta: payload.status_meta || (atual >= alvo ? 'concluida' : 'em_andamento')
      };
      data.goals.push(goal);
      this.writeLocalData('finance', data);
      return goal;
    }
    if (endpoint === '/auxiliary/contas') {
      const makeDefault = payload.is_padrao === true || !data.accounts.some((a) => a.is_padrao === true);
      if (makeDefault) data.accounts.forEach((a) => { a.is_padrao = false; });
      const account = {
        id_conta: id,
        tipo_conta: payload.tipo_conta || 'corrente',
        saldo_inicial: Number(payload.saldo_inicial || 0),
        ...payload,
        is_padrao: makeDefault
      };
      data.accounts.push(account);
      this.writeLocalData('finance', data);
      return account;
    }
    if (endpoint === '/auxiliary/cartoes') {
      const parentAcc = data.accounts.find((a) => a.id_conta === payload.id_conta);
      if (!parentAcc || parentAcc.tipo_conta === 'dinheiro') {
        throw new Error('Contas de Dinheiro Físico não permitem vínculo de cartões.');
      }
      const card = { id_cartao: id, ativo: true, ...payload };
      data.cards.push(card);
      this.writeLocalData('finance', data);
      return card;
    }
    if (endpoint === '/auxiliary/bancos') {
      const compe = /^\d{1,3}$/.test(String(payload.compe || '').trim())
        ? String(payload.compe).trim().padStart(3, '0')
        : String(payload.compe || '').trim().toUpperCase();
      const bank = {
        compe,
        ispb: String(payload.ispb || '').replace(/\D/g, '').padStart(8, '0').slice(0, 8),
        nome_completo: payload.nome_completo,
        nome_curto: payload.nome_curto || payload.nome_completo,
        swift_bic: payload.swift_bic || null
      };
      const idx = data.banks.findIndex((b) => b.compe === compe);
      if (idx >= 0) data.banks[idx] = bank;
      else data.banks.push(bank);
      this.writeLocalData('finance', data);
      return bank;
    }
    if (endpoint === '/auxiliary/bancos/sync') {
      const byCompe = new Map(data.banks.map((b) => [b.compe, b]));
      CURATED_BANKS_LOCAL.forEach((b) => {
        byCompe.set(b.compe, { ...byCompe.get(b.compe), ...b });
      });
      data.banks = [...byCompe.values()];
      this.writeLocalData('finance', data);
      return {
        total: data.banks.length,
        message: `Catálogo atualizado localmente (${data.banks.length} instituições com COMPE, ISPB e SWIFT/BIC).`
      };
    }
    if (endpoint === '/investments') {
      const investment = { ...payload, id_investimento: id };
      data.investments.push(investment);
      this.writeLocalData('investments', data);
      return investment;
    }
    throw new Error('Esta operação ainda não está disponível no armazenamento local.');
  },

  // Logout
  clear() {
    if (this.isDemoMode) {
      this.user = null;
      this.isDemoMode = false;
      return;
    }
    this.user = null;
    fetch(`${CONFIG.API_BASE_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      keepalive: true
    }).catch((error) => console.error('Nao foi possivel encerrar o cookie da sessao:', error));
    clearStoredSession();
  },

  // Helper central para requisições autenticadas (Fase 3)
  async fetchAuth(endpoint, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const isDataEndpoint = endpoint.startsWith('/budget/') ||
      endpoint.startsWith('/auxiliary/') ||
      endpoint === '/investments';
    if (this.isDemoMode) {
      const localResult = await this.localDataRequest(endpoint, options);
      if (localResult !== undefined) return localResult;
      throw new Error('Este recurso não está disponível no modo demonstração.');
    }
    if (!localStorage.getItem('sessionExpiresAt')) throw new Error('Nao autenticado');

    if (isDataEndpoint && this.dataMode() === 'local') {
      const localResult = await this.localDataRequest(endpoint, options);
      if (localResult !== undefined) return localResult;
    }
    if (isDataEndpoint && this.dataMode() === 'readonly' && method !== 'GET') {
      throw new Error('A assinatura venceu. Os dados na nuvem estão disponíveis somente para leitura.');
    }

    const defaultHeaders = { 'Content-Type': 'application/json' };

    const res = await fetch(`${CONFIG.API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        ...defaultHeaders,
        ...options.headers,
        ...masterOrganizationHeaders(this.user)
      }
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Erro HTTP: ${res.status}`);
    }

    if (res.status === 204) return null;
    return res.json();
  },

  // MÉTODOS DE DADOS - CADASTROS
  async fetchCategorias() {
    if (CONFIG.USE_MOCKS) {
      return [
        { id_categoria: 'uuid-m1', nome_categoria: 'Moradia' },
        { id_categoria: 'uuid-m2', nome_categoria: 'Alimentação' },
        { id_categoria: 'uuid-m3', nome_categoria: 'Lazer' }
      ];
    }
    const categorias = await this.fetchAuth('/auxiliary/categorias');
    this.budget.categories = categorias;
    return categorias;
  },

  async salvarCategoria(payload, id = null) {
    if (CONFIG.USE_MOCKS) {
      return { id_categoria: id || 'uuid-m4', ...payload };
    }
    const endpoint = id ? `/auxiliary/categorias/${encodeURIComponent(id)}` : '/auxiliary/categorias';
    const novaCat = await this.fetchAuth(endpoint, {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
    if (!id) this.budget.categories.push(novaCat);
    return novaCat;
  },

  async fetchBancos() {
    if (CONFIG.USE_MOCKS) {
      return CURATED_BANKS_LOCAL;
    }
    return this.fetchAuth('/auxiliary/bancos');
  },

  async salvarBanco(payload, compe = null) {
    if (CONFIG.USE_MOCKS) return payload;
    const endpoint = compe ? `/auxiliary/bancos/${encodeURIComponent(compe)}` : '/auxiliary/bancos';
    return this.fetchAuth(endpoint, {
      method: compe ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
  },

  async sincronizarBancos() {
    if (CONFIG.USE_MOCKS) return { total: CURATED_BANKS_LOCAL.length, message: 'Catálogo atualizado.' };
    return this.fetchAuth('/auxiliary/bancos/sync', { method: 'POST' });
  },

  async fetchCartoes() {
    if (CONFIG.USE_MOCKS) return [];
    return this.fetchAuth('/auxiliary/cartoes');
  },

  async salvarCartao(payload, id = null) {
    if (CONFIG.USE_MOCKS) return payload;
    const endpoint = id ? `/auxiliary/cartoes/${encodeURIComponent(id)}` : '/auxiliary/cartoes';
    return this.fetchAuth(endpoint, {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
  },

  async fetchGrupos() {
    if (CONFIG.USE_MOCKS) {
      return [
        { id_grupo: 'g1', grupo: 'Despesas Fixas' },
        { id_grupo: 'g2', grupo: 'Despesas Variáveis' }
      ];
    }
    return this.fetchAuth('/auxiliary/grupos');
  },

  async fetchContas() {
    if (CONFIG.USE_MOCKS) {
      return [
        { id_conta: 'c1', conta: 'Conta Corrente Nu', banco: 'Nubank', num_conta: '12345-6' }
      ];
    }
    return this.fetchAuth('/auxiliary/contas');
  },

  async fetchCentrosCusto() {
    if (CONFIG.USE_MOCKS) return [{ id: 'cc1', id_cc: 'cc1', nome: 'Pessoal', centro_custo: 'Pessoal', is_padrao: true }];
    const rows = await this.fetchAuth('/auxiliary/centros-custo');
    return rows.map((c) => ({
      id: c.id_cc || c.id,
      id_cc: c.id_cc || c.id,
      nome: c.centro_custo || c.nome,
      centro_custo: c.centro_custo || c.nome,
      is_padrao: c.is_padrao === true
    }));
  },

  async fetchFormasPgto() {
    if (CONFIG.USE_MOCKS) return [{ id: 'f1', nome: 'Cartão de Crédito' }, { id: 'f2', nome: 'PIX' }];
    const formas = await this.fetchAuth('/auxiliary/formas-pagamento');
    return formas.map(f => ({ id: f.id_forma_pg, nome: f.nome || f.forma_pagamento }));
  },

  async fetchTiposInvestimento() {
    if (CONFIG.USE_MOCKS) return [
      { id: 't1', nome: 'Renda Fixa' }, 
      { id: 't2', nome: 'Renda Variável (Ações)' },
      { id: 't3', nome: 'Fundos Imobiliários (FIIs)' },
      { id: 't4', nome: 'Previdência Privada' }
    ];
    const rows = await this.fetchAuth('/auxiliary/tipos-investimento');
    return rows.map((t) => ({
      id: t.id_tipo_investimento || t.id,
      id_tipo_investimento: t.id_tipo_investimento || t.id,
      nome: t.tipo || t.nome,
      tipo: t.tipo || t.nome
    }));
  },

  // --- MÓDULO DE FATURAS E IMPORTAÇÃO ---
  async fetchFaturas() {
    if (CONFIG.USE_MOCKS) {
      return [
        { id: 'fat1', vencimento: '2023-11-10', referencia: 'Cartão Nubank (Final 4832)', valor: 1420.00, status: 'Aberta' },
        { id: 'fat2', vencimento: '2023-11-05', referencia: 'Conta de Luz (Enel)', valor: 96.00, status: 'Paga' },
        { id: 'fat3', vencimento: '2023-11-15', referencia: 'Cartão Itaú (Final 1122)', valor: 350.60, status: 'Fechada' }
      ];
    }
    return this.fetchAuth('/budget/faturas'); // Placeholder para backend real
  },

  // --- MÓDULO DE ASSINATURAS ---
  async fetchAssinaturas() {
    if (CONFIG.USE_MOCKS) {
      return [
        { id: 'as1', servico: 'Netflix Premium', categoria: 'Lazer', proxima_cobranca: '2023-11-12', valor: 55.90, status: 'Ativo' },
        { id: 'as2', servico: 'Spotify Family', categoria: 'Lazer', proxima_cobranca: '2023-11-08', valor: 34.90, status: 'Ativo' },
        { id: 'as3', servico: 'Amazon AWS', categoria: 'Empresa', proxima_cobranca: '2023-11-15', valor: 120.00, status: 'Ativo' },
        { id: 'as4', servico: 'Academia SmartFit', categoria: 'Saúde', proxima_cobranca: '2023-11-20', valor: 119.90, status: 'Pausado' }
      ];
    }
    return this.fetchAuth('/budget/assinaturas'); // Placeholder
  },

  // --- MÓDULO DE INVESTIMENTOS ---
  async fetchInvestimentos() {
    if (CONFIG.USE_MOCKS) {
      return [
        { id: 'inv1', ativo: 'Tesouro Selic 2029', nome_tipo_investimento: 'Renda Fixa', data_aplicacao: '2023-01-10', valor_investido: 10000.00, indexador: 'Selic', taxa_contratada: 100, vencimento: '2029-03-01' },
        { id: 'inv2', ativo: 'PETR4', nome_tipo_investimento: 'Renda Variável (Ações)', data_aplicacao: '2023-05-15', valor_investido: 5200.00, indexador: 'Ações/FIIs', taxa_contratada: null, vencimento: null },
        { id: 'inv3', ativo: 'CDB Banco Inter', nome_tipo_investimento: 'Renda Fixa', data_aplicacao: '2023-08-20', valor_investido: 15000.00, indexador: 'CDI', taxa_contratada: 110, vencimento: '2025-08-20' },
        { id: 'inv4', ativo: 'HGLG11', nome_tipo_investimento: 'Fundos Imobiliários (FIIs)', data_aplicacao: '2023-09-05', valor_investido: 8500.00, indexador: 'Ações/FIIs', taxa_contratada: null, vencimento: null }
      ];
    }
    return this.fetchAuth('/investments'); // Rota do backend já pronta
  },

  // --- PERÍODO ATIVO GLOBAL (PRESET MÊS/ANO ATUAL) & PLANEJAMENTO ORÇAMENTÁRIO ---
  activePeriod: new Date().toISOString().slice(0, 7),

  getActivePeriod() {
    if (!this.activePeriod || !/^\d{4}-(0[1-9]|1[0-2])$/.test(this.activePeriod)) {
      this.activePeriod = new Date().toISOString().slice(0, 7);
    }
    return this.activePeriod;
  },

  setActivePeriod(ym) {
    if (typeof ym === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(ym.trim())) {
      this.activePeriod = ym.trim();
    }
    return this.getActivePeriod();
  },

  shiftIsoMonth(ym, deltaMonths) {
    const base = /^\d{4}-(0[1-9]|1[0-2])$/.test(String(ym || '')) ? ym : this.getActivePeriod();
    const [y, m] = base.split('-').map(Number);
    const total = y * 12 + (m - 1) + Number(deltaMonths || 0);
    const ny = Math.floor(total / 12);
    const nm = (total % 12) + 1;
    return `${ny}-${String(nm).padStart(2, '0')}`;
  },

  formatIsoMonthLabel(ym) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(ym || ''))) return String(ym || '');
    const [y, m] = ym.split('-').map(Number);
    const monthsPt = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    return `${monthsPt[m - 1]} / ${y}`;
  },

  async fetchPlanejamento({ period, start, end, id_cc } = {}) {
    const qs = new URLSearchParams();
    if (start && end) {
      qs.set('start', start);
      qs.set('end', end);
    } else {
      qs.set('period', period || this.getActivePeriod());
    }
    if (id_cc) qs.set('id_cc', id_cc);
    return this.fetchAuth(`/budget/planning?${qs.toString()}`);
  },

  async salvarPlanejamentoBatch(payload) {
    return this.fetchAuth('/budget/planning/batch', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  async copiarPlanejamento(payload) {
    return this.fetchAuth('/budget/planning/copy', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // --- MÓDULO DE METAS E ORÇAMENTO ---
  async fetchMetas() {
    if (CONFIG.USE_MOCKS) {
      return [
        { id: 'm1', id_meta: 'm1', nome: 'Reserva de Emergência', alvo: 15000.00, atual: 11200.00, data_alvo: '2027-06-30', status_meta: 'em_andamento' },
        { id: 'm2', id_meta: 'm2', nome: 'Viagem em Família', alvo: 25000.00, atual: 4500.00, data_alvo: '2028-12-31', status_meta: 'em_andamento' },
        { id: 'm3', id_meta: 'm3', nome: 'Troca de Carro', alvo: 40000.00, atual: 40000.00, data_alvo: null, status_meta: 'concluida' }
      ];
    }
    const rows = await this.fetchAuth('/auxiliary/metas');
    return rows.map((m) => ({
      id: m.id_meta || m.id,
      id_meta: m.id_meta || m.id,
      nome: m.nome_meta || m.nome,
      nome_meta: m.nome_meta || m.nome,
      alvo: Number(m.valor_alvo ?? m.alvo ?? 0),
      atual: Number(m.saldo_acumulado ?? m.atual ?? 0),
      data_alvo: m.data_alvo ? String(m.data_alvo).slice(0, 10) : null,
      id_categoria: m.id_categoria || null,
      categoria_vinculada: m.categoria_vinculada || null,
      observacao: m.observacao || null,
      status_meta: m.status_meta || 'em_andamento'
    }));
  },

  async salvarMeta(payload, id = null) {
    const endpoint = id ? `/auxiliary/metas/${encodeURIComponent(id)}` : '/auxiliary/metas';
    return this.fetchAuth(endpoint, {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
  },

  async excluirMeta(id) {
    return this.fetchAuth(`/auxiliary/metas/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  async fetchOrcamentoMensal(period) {
    const plan = await this.fetchPlanejamento({ period: period || this.getActivePeriod() });
    return {
      teto: Number(plan?.resumo?.despesa_planejada || 0),
      gasto: Number(plan?.resumo?.despesa_executada || 0),
      receita_planejada: Number(plan?.resumo?.receita_planejada || 0),
      receita_executada: Number(plan?.resumo?.receita_executada || 0),
      resumo: plan?.resumo || {}
    };
  },

  async salvarEntidadeSimples(endpoint, payload, method = 'POST') {
    if (CONFIG.USE_MOCKS) return payload;
    return this.fetchAuth(endpoint, { method, body: JSON.stringify(payload) });
  }

};

// Inicializa o estado ao carregar
appState.init();
