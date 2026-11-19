const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const storeSource = fs.readFileSync(
  path.join(__dirname, '../../frontend/js/store.js'),
  'utf8'
) + '\nglobalThis.appStateUnderTest = appState;';
const sessionSource = fs.readFileSync(
  path.join(__dirname, '../../frontend/js/session.js'),
  'utf8'
) + '\nglobalThis.sessionHelpersUnderTest = { loginUrlForCurrentPage, resolvePostLoginPath };';
const mainSource = fs.readFileSync(
  path.join(__dirname, '../../frontend/js/main.js'),
  'utf8'
);

function createStore(user, demoMode = false) {
  const values = new Map();
  if (user) {
    values.set('sessionExpiresAt', new Date(Date.now() + 60_000).toISOString());
    values.set('userData', JSON.stringify(user));
  }
  let fetchCalls = 0;
  let lastFetchOptions = null;
  const context = {
    CONFIG: { API_BASE_URL: 'https://api.example.test/api', USE_MOCKS: false },
    window: { location: { search: demoMode ? '?demo=1' : '' } },
    URLSearchParams,
    getActiveSession: () => ({
      expiresAt: Date.parse(values.get('sessionExpiresAt') || ''),
      user
    }),
    masterOrganizationHeaders: (candidate) => candidate?.accessRole === 'master'
      ? { 'X-Master-Organization-Id': 'target-organization-id' }
      : {},
    localStorage: {
      getItem: (key) => values.has(key) ? values.get(key) : null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key)
    },
    fetch: async (url, options) => {
      fetchCalls += 1;
      lastFetchOptions = options;
      return { ok: true, status: 200, json: async () => ({ saved: true }) };
    },
    crypto: webcrypto
  };
  vm.runInNewContext(storeSource, context);
  context.appStateUnderTest.init();
  return {
    appState: context.appStateUnderTest,
    values,
    getFetchCalls: () => fetchCalls,
    getLastFetchOptions: () => lastFetchOptions
  };
}

test('demo mode persists finance data in a separate local namespace without calling the API', async () => {
  const { appState, values, getFetchCalls } = createStore(null, true);

  const transaction = await appState.fetchAuth('/budget/transactions', {
    method: 'POST',
    body: JSON.stringify({ descricao: 'Lançamento da demonstração', valor_total: 25 })
  });
  const transactions = await appState.fetchAuth('/budget/transactions');

  assert.equal(appState.isDemoMode, true);
  assert.equal(transaction.descricao, 'Lançamento da demonstração');
  assert.equal(JSON.parse(JSON.stringify(transactions))[0].id_transacao, transaction.id_transacao);
  assert.equal(values.has('5585:local:demo-finance:finance'), true);
  assert.equal(values.has('sessionExpiresAt'), false);
  assert.equal(getFetchCalls(), 0);
  await assert.rejects(
    appState.fetchAuth('/organization/members'),
    /não está disponível no modo demonstração/
  );
  assert.equal(getFetchCalls(), 0);
});

test('free account transaction data stays in organization-scoped local storage', async () => {
  const { appState, values, getFetchCalls } = createStore({
    id: 'user-id',
    organizationId: 'organization-id',
    accessRole: 'user',
    organizationRole: 'owner',
    subscription: { plan: 'basic', active: false, modules: [] }
  });

  const transaction = await appState.fetchAuth('/budget/transactions', {
    method: 'POST',
    body: JSON.stringify({ descricao: 'Teste local', valor_total: 12.5 })
  });
  const transactions = await appState.fetchAuth('/budget/transactions');

  assert.equal(transaction.descricao, 'Teste local');
  assert.equal(JSON.parse(JSON.stringify(transactions))[0].id_transacao, transaction.id_transacao);
  assert.equal(values.has('5585:local:organization-id:finance'), true);
  assert.equal(getFetchCalls(), 0);
});

test('expired pro account cannot write cloud data', async () => {
  const { appState, getFetchCalls } = createStore({
    id: 'user-id',
    organizationId: 'organization-id',
    accessRole: 'user',
    organizationRole: 'owner',
    subscription: {
      plan: 'pro',
      status: 'expired',
      active: false,
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
      modules: ['budget', 'investments']
    }
  });

  await assert.rejects(
    appState.fetchAuth('/budget/transactions', { method: 'POST', body: '{}' }),
    /somente para leitura/
  );
  assert.equal(getFetchCalls(), 0);
});

test('master accounts bypass plan and module limits and send the selected organization', async () => {
  const { appState, getFetchCalls, getLastFetchOptions } = createStore({
    id: 'master-user-id',
    organizationId: 'master-organization-id',
    accessRole: 'master',
    organizationRole: 'member',
    accessLevel: 'reader',
    permissions: {},
    subscription: { plan: 'basic', active: false, modules: [] }
  });

  assert.equal(appState.dataMode(), 'cloud');
  assert.equal(appState.hasModuleAccess('investments'), true);
  assert.equal(appState.canWriteData('kitchen'), true);
  await appState.fetchAuth('/budget/transactions', {
    method: 'POST',
    body: JSON.stringify({ descricao: 'Operação master' })
  });

  assert.equal(getFetchCalls(), 1);
  assert.equal(
    getLastFetchOptions().headers['X-Master-Organization-Id'],
    'target-organization-id'
  );
});

test('login redirects preserve the selected module and valid master organization', () => {
  const context = {
    window: { location: { href: 'https://5585projects.com.br/financas', origin: 'https://5585projects.com.br' } },
    URL,
    URLSearchParams
  };
  vm.runInNewContext(sessionSource, context);

  assert.equal(
    context.sessionHelpersUnderTest.loginUrlForCurrentPage(),
    '/login?next=%2Ffinancas'
  );
  context.window.location.href =
    'https://5585projects.com.br/kitchen?masterOrganizationId=c5b40a38-f854-4b6d-a2f0-7da506984db3';
  assert.equal(
    context.sessionHelpersUnderTest.loginUrlForCurrentPage(),
    '/login?next=%2Fkitchen%3FmasterOrganizationId%3Dc5b40a38-f854-4b6d-a2f0-7da506984db3'
  );
  context.window.location.href = 'https://5585projects.com.br/unknown';
  assert.equal(context.sessionHelpersUnderTest.loginUrlForCurrentPage(), '/login');
  assert.equal(context.sessionHelpersUnderTest.resolvePostLoginPath('/financas'), '/financas');
  assert.equal(
    context.sessionHelpersUnderTest.resolvePostLoginPath('/kitchen?masterOrganizationId=c5b40a38-f854-4b6d-a2f0-7da506984db3'),
    '/kitchen?masterOrganizationId=c5b40a38-f854-4b6d-a2f0-7da506984db3'
  );
  assert.equal(context.sessionHelpersUnderTest.resolvePostLoginPath('https://evil.example/'), '/');
  assert.equal(context.sessionHelpersUnderTest.resolvePostLoginPath('/unknown'), '/');
});

test('finance stops initialization and preserves its route when the API session is unauthorized', async () => {
  let onReady;
  let redirectedTo = null;
  const context = {
    document: { addEventListener: (_event, handler) => { onReady = handler; } },
    window: {
      location: {
        href: 'https://5585projects.com.br/financas',
        origin: 'https://5585projects.com.br',
        search: '',
        replace: (url) => { redirectedTo = url; }
      }
    },
    URLSearchParams,
    getActiveSession: () => ({ user: { id: 'existing-user' } }),
    appState: {
      user: { id: 'existing-user' },
      async refreshSession() {
        this.user = null;
        return false;
      }
    }
  };
  vm.runInNewContext(mainSource, context);

  await onReady();

  assert.equal(redirectedTo, '/login?next=%2Ffinancas');
  assert.equal(context.appState.user, null);
});
