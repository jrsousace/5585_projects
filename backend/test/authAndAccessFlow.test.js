const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const dbMock = {
  query: async () => ({ rows: [], rowCount: 0 }),
  connect: async () => ({
    query: async () => ({ rows: [], rowCount: 0 }),
    release() {}
  }),
  isDatabaseUnavailableError(err) {
    return err?.code === 'ECONNREFUSED' || /ECONNREFUSED/i.test(String(err?.message || ''));
  }
};

const dbPath = require.resolve('../src/config/db');
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: dbMock
};

const emailServicePath = require.resolve('../src/utils/emailService');
require.cache[emailServicePath] = {
  id: emailServicePath,
  filename: emailServicePath,
  loaded: true,
  exports: {
    getEmailConfiguration: () => ({ host: 'smtp.example.test', port: 587, from: 'noreply@example.test' }),
    sendVerificationEmail: async () => {},
    sendPasswordResetEmail: async () => {}
  }
};

const authController = require('../src/controllers/authController');
const authMiddleware = require('../src/middlewares/authMiddleware');

const JWT_TEST_SECRET = 'test-secret-with-at-least-thirty-two-bytes-long!!';

function createRes() {
  return {
    statusCode: 200,
    headers: {},
    cookies: [],
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    set(key, val) {
      this.headers[key] = val;
      return this;
    },
    cookie(name, val, opts) {
      this.cookies.push({ name, val, opts });
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

test('login returns 503 DATABASE_UNAVAILABLE instead of opaque 500 when Cloud SQL is suspended (ECONNREFUSED)', async () => {
  process.env.JWT_SECRET = JWT_TEST_SECRET;
  dbMock.query = async () => {
    const err = new Error('connect ECONNREFUSED /cloudsql/projects-979b2:southamerica-east1:postgres5585/.s.PGSQL.5432');
    err.code = 'ECONNREFUSED';
    throw err;
  };

  const req = {
    ip: '127.0.0.1',
    headers: {},
    body: { email: 'usuario@empresa.com.br', password: 'ValidPassword123!' }
  };
  const res = createRes();
  await authController.login(req, res);

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.code, 'DATABASE_UNAVAILABLE');
  assert.match(res.body.message, /banco de dados está temporariamente indisponível/i);
});

test('login blocks unverified email with 403 EMAIL_NOT_VERIFIED and issues __session cookie when verified', async () => {
  process.env.JWT_SECRET = JWT_TEST_SECRET;
  const passwordHash = await bcrypt.hash('ValidPassword123!', 4);
  let emailVerifiedFlag = false;

  dbMock.query = async (sql) => {
    if (sql.includes('FROM Auth_Rate_Limits')) {
      return { rows: [{ blocked_until: null }] };
    }
    if (sql.includes('DELETE FROM Auth_Rate_Limits')) {
      return { rows: [] };
    }
    if (sql.includes('FROM Usuarios u')) {
      return {
        rows: [{
          id_usuario: 'c5b40a38-f854-4b6d-a2f0-7da506984db3',
          nome: 'Titular Teste',
          email: 'titular@empresa.com.br',
          senha_hash: passwordHash,
          access_role: 'user',
          organization_role: 'owner',
          access_level: 'manager',
          permissions: {},
          email_verified: emailVerifiedFlag,
          token_version: 2,
          id_organizacao: 'b7be8178-73f3-4f13-a768-9d8a53d2be2b',
          assinatura_plano: 'basic',
          assinatura_status: 'free',
          assinatura_expira_em: null
        }]
      };
    }
    return { rows: [] };
  };

  // 1. Unverified email -> 403 EMAIL_NOT_VERIFIED
  const resUnverified = createRes();
  await authController.login(
    { ip: '127.0.0.1', headers: {}, body: { email: 'titular@empresa.com.br', password: 'ValidPassword123!' } },
    resUnverified
  );
  assert.equal(resUnverified.statusCode, 403);
  assert.equal(resUnverified.body.code, 'EMAIL_NOT_VERIFIED');

  // 2. Verified email -> 200 + __session HttpOnly cookie + user session
  emailVerifiedFlag = true;
  const resVerified = createRes();
  await authController.login(
    { ip: '127.0.0.1', headers: {}, body: { email: 'titular@empresa.com.br', password: 'ValidPassword123!' } },
    resVerified
  );
  assert.equal(resVerified.statusCode, 200);
  assert.equal(resVerified.cookies.length, 1);
  assert.equal(resVerified.cookies[0].name, '__session');
  assert.equal(resVerified.cookies[0].opts.httpOnly, true);
  assert.equal(resVerified.body.user.email, 'titular@empresa.com.br');
  assert.ok(Date.parse(resVerified.body.expiresAt) > Date.now());

  // 3. Validate session access via authMiddleware + getSession
  const token = resVerified.cookies[0].val;
  const sessionReq = {
    method: 'GET',
    path: '/api/auth/session',
    headers: { cookie: `__session=${token}` }
  };
  const sessionRes = createRes();
  let nextCalled = false;
  await authMiddleware(sessionReq, sessionRes, () => { nextCalled = true; });
  assert.equal(nextCalled, true);

  dbMock.query = async () => ({
    rows: [{
      id_usuario: 'c5b40a38-f854-4b6d-a2f0-7da506984db3',
      nome: 'Titular Teste',
      email: 'titular@empresa.com.br',
      access_role: 'user',
      id_organizacao: 'b7be8178-73f3-4f13-a768-9d8a53d2be2b',
      organization_name: 'Confeitaria 5585',
      assinatura_plano: 'basic',
      assinatura_status: 'free',
      assinatura_expira_em: null
    }]
  });
  await authController.getSession(sessionReq, sessionRes);
  assert.equal(sessionRes.statusCode, 200);
  assert.equal(sessionRes.body.organizationName, 'Confeitaria 5585');
  assert.equal( jwt.decode(token).tokenVersion, 2);
});

test('register creates organization + owner account cleanly and handles formatted PJ/mobile helpers', async () => {
  const queries = [];
  dbMock.connect = async () => ({
    async query(sql, params) {
      queries.push(sql);
      if (sql.includes('SELECT id_usuario FROM Usuarios')) return { rows: [], rowCount: 0 };
      if (sql.includes('INSERT INTO Organizacoes')) return { rows: [{ id_organizacao: 'b7be8178-73f3-4f13-a768-9d8a53d2be2b' }] };
      if (sql.includes('INSERT INTO Usuarios')) return { rows: [{ id_usuario: 'c5b40a38-f854-4b6d-a2f0-7da506984db3' }] };
      if (sql.includes('INSERT INTO Centro_Custo')) return { rows: [{ id_cc: '11111111-1111-4111-8111-111111111111' }] };
      if (sql.includes('INSERT INTO Grupo')) return { rows: [{ id_grupo: '22222222-2222-4222-8222-222222222222' }] };
      return { rows: [], rowCount: 1 };
    },
    release() {}
  });

  // Load frontend registration-form helpers in VM to verify formatted phone & CNPJ normalization
  const regFormSource = fs.readFileSync(
    path.join(__dirname, '../../frontend/js/registration-form.js'),
    'utf8'
  ) + '\nglobalThis.regHelpers = { normalizeBrazilianMobileDigits, isValidBrazilianCnpj, isValidBrazilianCpf };';
  const ctx = {
    document: { addEventListener() {} },
    window: { setTimeout }
  };
  vm.runInNewContext(regFormSource, ctx);

  // Pasted formatted phone with +55 and mask -> normalized to 11 digits
  assert.equal(ctx.regHelpers.normalizeBrazilianMobileDigits('+55 (11) 98888-7777'), '11988887777');
  assert.equal(ctx.regHelpers.normalizeBrazilianMobileDigits('(11) 98888-7777'), '11988887777');
  // Pasted 18-char formatted CNPJ -> valid
  assert.equal(ctx.regHelpers.isValidBrazilianCnpj('11.222.333/0001-81'), true);

  const req = {
    body: {
      nome: 'Maria Confeiteira',
      tipo_cadastro: 'pj',
      cpf: '529.982.247-25',
      data_nascimento: '1990-05-20',
      telefone: `55${ctx.regHelpers.normalizeBrazilianMobileDigits('+55 (11) 98888-7777')}`,
      email: 'maria@confeitaria5585.com.br',
      logradouro: 'Av. Paulista',
      numero: '1500',
      complemento: 'Loja 2',
      bairro: 'Bela Vista',
      municipio: 'São Paulo',
      uf: 'SP',
      cep: '01310-100',
      cnpj: '11.222.333/0001-81',
      razao_social: 'Confeitaria 5585 Ltda',
      nome_fantasia: 'Kitchen 5585',
      password: 'StrongPassword123!'
    }
  };
  const res = createRes();
  await authController.register(req, res);

  assert.equal(res.statusCode, 201);
  assert.match(res.body.message, /Conta criada/i);
  assert.ok(queries.some((q) => q.includes('COMMIT')));
});
