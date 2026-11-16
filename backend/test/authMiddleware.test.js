const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const db = {
  query: async () => {
    throw new Error('Unexpected database query.');
  }
};
const dbPath = require.resolve('../src/config/db');
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: db
};
const authMiddleware = require('../src/middlewares/authMiddleware');

const originalQuery = db.query;
const originalSecret = process.env.JWT_SECRET;
const secret = 'test-secret-with-at-least-thirty-two-bytes';
const masterId = 'c5b40a38-f854-4b6d-a2f0-7da506984db3';
const ownOrganizationId = 'b7be8178-73f3-4f13-a768-9d8a53d2be2b';
const targetOrganizationId = '4c4fc1bc-5045-4fad-9f62-2fd318169e85';

function createRequest(accessRole, targetOrganizationIdHeader) {
  process.env.JWT_SECRET = secret;
  const token = jwt.sign({ userId: masterId, tokenVersion: 0 }, secret, { algorithm: 'HS256' });
  const headers = {
    cookie: `5585_session=${token}`,
    origin: 'https://5585projects.com.br'
  };
  if (targetOrganizationIdHeader !== undefined) {
    headers['x-master-organization-id'] = targetOrganizationIdHeader;
  }
  return {
    headers,
    method: 'GET',
    path: '/api/budget/transactions',
    accessRole
  };
}

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test.afterEach(() => {
  db.query = originalQuery;
  if (originalSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalSecret;
});

test('master organization context is validated, applied, and audited', async () => {
  const auditParameters = [];
  db.query = async (query, parameters) => {
    if (query.includes('FROM Usuarios u')) {
      return {
        rows: [{
          access_role: 'master',
          organization_role: 'owner',
          access_level: 'manager',
          permissions: {},
          email_verified: true,
          token_version: 0,
          id_organizacao: ownOrganizationId,
          assinatura_plano: 'basic',
          assinatura_status: 'free',
          assinatura_expira_em: null
        }]
      };
    }
    if (query.includes('FROM Organizacoes')) {
      return {
        rows: [{
          id_organizacao: targetOrganizationId,
          nome: 'Organização alvo',
          assinatura_plano: 'basic',
          assinatura_status: 'free',
          assinatura_expira_em: null
        }]
      };
    }
    if (query.includes('INSERT INTO Auditoria_Organizacao')) {
      auditParameters.push(parameters);
      return { rows: [] };
    }
    throw new Error('Unexpected database query.');
  };

  const req = createRequest('master', targetOrganizationId);
  const res = createResponse();
  let nextCalled = false;
  await authMiddleware(req, res, () => { nextCalled = true; });

  assert.equal(nextCalled, true);
  assert.equal(req.user.organizationId, targetOrganizationId);
  assert.equal(req.user.organizationRole, 'owner');
  assert.equal(req.user.accessLevel, 'manager');
  assert.equal(req.user.permissions.budget.write, true);
  assert.equal(auditParameters.length, 1);
  assert.deepEqual(auditParameters[0], [
    targetOrganizationId,
    masterId,
    'GET',
    '/api/budget/transactions'
  ]);
});

test('non-master accounts cannot select another organization', async () => {
  db.query = async () => ({
    rows: [{
      access_role: 'user',
      organization_role: 'owner',
      access_level: 'manager',
      permissions: {},
      email_verified: true,
      token_version: 0,
      id_organizacao: ownOrganizationId,
      assinatura_plano: 'pro',
      assinatura_status: 'active',
      assinatura_expira_em: new Date(Date.now() + 60_000)
    }]
  });

  const req = createRequest('user', targetOrganizationId);
  const res = createResponse();
  let nextCalled = false;
  await authMiddleware(req, res, () => { nextCalled = true; });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
});
