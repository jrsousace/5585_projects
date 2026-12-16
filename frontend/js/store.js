// store.js - Gerenciador de Estado (Fase 2)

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
      return moduleName === 'investments'
        ? { investments: [] }
        : {
            transactions: [],
            costCenters: [
              { id_cc: 'local-cc-1', centro_custo: 'Pessoal' },
              { id_cc: 'local-cc-2', centro_custo: 'MEI / Empresa' }
            ],
            groups: [
              { id_grupo: 'local-group-1', grupo: 'Despesas Fixas', id_cc: 'local-cc-1' }
            ],
            categories: ['Moradia', 'Alimentação', 'Transporte', 'Saúde', 'Lazer']
              .map((nome_categoria, index) => ({ id_categoria: `local-category-${index + 1}`, nome_categoria, id_grupo: 'local-group-1' })),
            accounts: [
              { id_conta: 'local-account-1', conta: 'Carteira Principal', banco: null, num_conta: null }
            ],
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
        for (const collection of ['transactions', 'costCenters', 'groups', 'categories', 'accounts', 'paymentMethods', 'investmentTypes', 'goals']) {
          if (data[collection] === undefined) data[collection] = [];
          if (!Array.isArray(data[collection])) throw new Error('Invalid finance dataset');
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
    const txPutMatch = method === 'PUT' && /^\/budget\/transactions\/([^/]+)$/.exec(endpoint);
    const financeEndpoints = new Set([
      '/budget/transactions',
      '/budget/faturas',
      '/budget/assinaturas',
      '/auxiliary/centros-custo',
      '/auxiliary/categorias',
      '/auxiliary/grupos',
      '/auxiliary/contas',
      '/auxiliary/formas-pagamento',
      '/auxiliary/tipos-investimento',
      '/auxiliary/metas',
      '/auxiliary/bancos'
    ]);
    const investmentEndpoint = endpoint === '/investments';
    if (!financeEndpoints.has(endpoint) && !investmentEndpoint && !txPutMatch) return undefined;

    const moduleName = investmentEndpoint ? 'investments' : 'budget';
    if (!this.hasModuleAccess(moduleName)) throw new Error('Você não tem permissão para acessar este módulo.');
    if (method !== 'GET' && !this.canWriteData(moduleName)) {
      throw new Error(this.dataMode() === 'readonly'
        ? 'A assinatura venceu. Os dados na nuvem estão disponíveis somente para leitura.'
        : 'Você não tem permissão para alterar os dados deste módulo.');
    }

    const data = this.readLocalData(investmentEndpoint ? 'investments' : 'finance');
    if (method === 'GET') {
      const collections = {
        '/budget/transactions': data.transactions,
        '/budget/faturas': [],
        '/budget/assinaturas': [],
        '/auxiliary/centros-custo': data.costCenters,
        '/auxiliary/categorias': data.categories,
        '/auxiliary/grupos': data.groups,
        '/auxiliary/contas': data.accounts,
        '/auxiliary/formas-pagamento': data.paymentMethods,
        '/auxiliary/tipos-investimento': data.investmentTypes,
        '/auxiliary/metas': data.goals,
        '/auxiliary/bancos': [
          { compe: '001', ispb: '00000000', nome_curto: 'BCO DO BRASIL S.A.', nome_completo: 'Banco do Brasil S.A.' },
          { compe: '033', ispb: '90400888', nome_curto: 'BCO SANTANDER (BRASIL) S.A.', nome_completo: 'Banco Santander (Brasil) S.A.' },
          { compe: '104', ispb: '00360305', nome_curto: 'CAIXA ECONOMICA FEDERAL', nome_completo: 'Caixa Econômica Federal' },
          { compe: '237', ispb: '60746948', nome_curto: 'BCO BRADESCO S.A.', nome_completo: 'Banco Bradesco S.A.' },
          { compe: '260', ispb: '18236120', nome_curto: 'NU PAGAMENTOS S.A.', nome_completo: 'Nu Pagamentos S.A. - Instituição de Pagamento' },
          { compe: '341', ispb: '60701190', nome_curto: 'ITAÚ UNIBANCO S.A.', nome_completo: 'Itaú Unibanco S.A.' }
        ],
        '/investments': data.investments
      };
      return collections[endpoint];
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
    if (txPutMatch) {
      const idx = data.transactions.findIndex((t) => t.id_transacao === txPutMatch[1]);
      if (idx === -1) throw new Error('Transação não encontrada.');
      data.transactions[idx] = { ...data.transactions[idx], ...payload };
      this.writeLocalData('finance', data);
      return data.transactions[idx];
    }
    if (endpoint === '/budget/transactions') {
      const transaction = { ...payload, id_transacao: id };
      data.transactions.push(transaction);
      this.writeLocalData('finance', data);
      return transaction;
    }
    if (endpoint === '/auxiliary/centros-custo') {
      const cc = { id_cc: id, centro_custo: payload.centro_custo || payload.nome };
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
    if (endpoint === '/auxiliary/metas') {
      const goal = {
        id_meta: id,
        nome_meta: payload.nome_meta || payload.nome,
        valor_alvo: Number(payload.valor_alvo ?? payload.alvo ?? 0),
        saldo_acumulado: Number(payload.saldo_acumulado ?? payload.atual ?? 0)
      };
      data.goals.push(goal);
      this.writeLocalData('finance', data);
      return goal;
    }
    if (endpoint === '/auxiliary/contas') {
      const account = { ...payload, id_conta: id };
      data.accounts.push(account);
      this.writeLocalData('finance', data);
      return account;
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

  async salvarCategoria(payload) {
    if (CONFIG.USE_MOCKS) {
      return { id_categoria: 'uuid-m4', ...payload };
    }
    const novaCat = await this.fetchAuth('/auxiliary/categorias', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    this.budget.categories.push(novaCat);
    return novaCat;
  },

  async fetchBancos() {
    if (CONFIG.USE_MOCKS) {
      // Lista local estática (Mocks com os novos campos da BrasilAPI)
      return [
        { compe: '001', ispb: '00000000', nome_curto: 'BCO DO BRASIL S.A.', nome_completo: 'Banco do Brasil S.A.' },
        { compe: '033', ispb: '90400888', nome_curto: 'BCO SANTANDER (BRASIL) S.A.', nome_completo: 'Banco Santander (Brasil) S.A.' },
        { compe: '104', ispb: '00360305', nome_curto: 'CAIXA ECONOMICA FEDERAL', nome_completo: 'Caixa Econômica Federal' },
        { compe: '237', ispb: '60746948', nome_curto: 'BCO BRADESCO S.A.', nome_completo: 'Banco Bradesco S.A.' },
        { compe: '260', ispb: '18236120', nome_curto: 'NU PAGAMENTOS S.A.', nome_completo: 'Nu Pagamentos S.A. - Instituição de Pagamento' },
        { compe: '341', ispb: '60701190', nome_curto: 'ITAÚ UNIBANCO S.A.', nome_completo: 'Itaú Unibanco S.A.' }
      ];
    }
    return this.fetchAuth('/auxiliary/bancos');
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
    if (CONFIG.USE_MOCKS) return [{ id: 'cc1', nome: 'Pessoal' }, { id: 'cc2', nome: 'Empresa' }];
    const rows = await this.fetchAuth('/auxiliary/centros-custo');
    return rows.map((c) => ({ id: c.id_cc || c.id, id_cc: c.id_cc || c.id, nome: c.centro_custo || c.nome, centro_custo: c.centro_custo || c.nome }));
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

  // --- MÓDULO DE METAS E ORÇAMENTO ---
  async fetchMetas() {
    if (CONFIG.USE_MOCKS) {
      return [
        { id: 'm1', nome: 'Reserva de Emergência', alvo: 15000.00, atual: 11200.00, vinculo: 'inv3' },
        { id: 'm2', nome: 'Viagem Japão', alvo: 25000.00, atual: 4500.00, vinculo: 'inv1' },
        { id: 'm3', nome: 'Troca de Carro', alvo: 40000.00, atual: 40000.00, vinculo: 'none' }
      ];
    }
    const rows = await this.fetchAuth('/auxiliary/metas');
    return rows.map((m) => ({
      id: m.id_meta || m.id,
      nome: m.nome_meta || m.nome,
      alvo: Number(m.valor_alvo ?? m.alvo ?? 0),
      atual: Number(m.saldo_acumulado ?? m.atual ?? 0),
      vinculo: 'none'
    }));
  },

  async fetchOrcamentoMensal() {
    if (CONFIG.USE_MOCKS) {
      return { teto: 6000.00, gasto: 4850.50 };
    }
    return { teto: 0, gasto: 0 };
  },

  async salvarEntidadeSimples(endpoint, payload) {
    if (CONFIG.USE_MOCKS) return payload;
    return this.fetchAuth(endpoint, { method: 'POST', body: JSON.stringify(payload) });
  }

};

// Inicializa o estado ao carregar
appState.init();
