require('dotenv').config();
const assert = require('assert');
const crypto = require('crypto');
const http = require('http');
const app = require('../../server');
const db = require('../config/db');
const { seedAccounts, computeCpf } = require('./seedAccounts');

function computeNumericCnpj(base12) {
  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const digits = base12.split('').map(Number);
  const r1 = digits.reduce((acc, d, idx) => acc + d * weights1[idx], 0) % 11;
  digits.push(r1 < 2 ? 0 : 11 - r1);
  const r2 = digits.reduce((acc, d, idx) => acc + d * weights2[idx], 0) % 11;
  digits.push(r2 < 2 ? 0 : 11 - r2);
  return digits.join('');
}

async function apiCall(baseUrl, path, { method = 'GET', cookie = '', body, headers = {} } = {}) {
  const reqHeaders = {
    Origin: baseUrl,
    ...headers
  };
  if (cookie) reqHeaders.Cookie = cookie;
  if (body !== undefined) reqHeaders['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const setCookie = res.headers.get('set-cookie') || '';
  const sessionMatch = setCookie.match(/__session=[^;]+/);
  const nextCookie = sessionMatch ? sessionMatch[0] : cookie;
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, json, text, cookie: nextCookie };
}

async function runHomologValidation() {
  console.log('=== INICIANDO HOMOLOGAÇÃO COMPLETA NO DOCKER POSTGRESQL ===');
  await seedAccounts();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  process.env.CORS_ALLOWED_ORIGINS = `${process.env.CORS_ALLOWED_ORIGINS || ''},${baseUrl}`;
  process.env.PUBLIC_APP_URL = baseUrl;

  const createdOrgIds = [];
  const cleanupProductIds = [];
  const passLog = [];
  const check = (name, condition, detail = '') => {
    if (!condition) {
      throw new Error(`FALHA [${name}] ${detail}`);
    }
    passLog.push(`✔ ${name}`);
  };

  try {
    // 1. Healthcheck & Static Frontend Parity
    const health = await apiCall(baseUrl, '/api/health');
    check('1.1 Healthcheck PostgreSQL Docker (/api/health)', health.status === 200 && health.json?.database === 'ok');

    const loginPage = await apiCall(baseUrl, '/login');
    check('1.2 Servico estatico full-stack (/login cleanUrl)', loginPage.status === 200 && loginPage.text.includes('Login'));

    // 2. Fluxo Completo de Cadastro PJ + Login + Troca de Senha (token_version)
    const runTag = Date.now().toString().slice(-6);
    const pjEmail = `homolog.pj.${runTag}@5585.local`;
    const initialPass = 'SenhaForte@2026';
    const updatedPass = 'NovaSenhaForte@2026';

    const regPj = await apiCall(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        tipo_cadastro: 'pj',
        nome: 'Mariana Confeiteira Homolog',
        cpf: computeCpf(`45123${runTag.slice(-4)}`),
        data_nascimento: '1992-08-20',
        telefone: '5511977776666',
        cep: '01310100',
        logradouro: 'Avenida Paulista',
        numero: '1578',
        complemento: 'Loja 2',
        bairro: 'Bela Vista',
        municipio: 'São Paulo',
        uf: 'SP',
        cnpj: computeNumericCnpj(`123456${runTag}`),
        razao_social: `Atelier Doce Homolog ${runTag} LTDA`,
        nome_fantasia: `Atelier Doce ${runTag}`,
        email: pjEmail,
        password: initialPass
      }
    });
    check('2.1 Cadastro PJ com validacao fiscal e auto-confirmacao local', regPj.status === 201, JSON.stringify(regPj.json));

    const loginPj = await apiCall(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: pjEmail, password: initialPass }
    });
    check('2.2 Login da conta PJ recem-cadastrada com cookie HttpOnly __session', loginPj.status === 200 && loginPj.cookie.startsWith('__session='));
    createdOrgIds.push(loginPj.json.user.organizationId);

    const sessionPj = await apiCall(baseUrl, '/api/auth/session', { cookie: loginPj.cookie });
    check('2.3 Validacao de sessao autenticada (/api/auth/session)', sessionPj.status === 200 && sessionPj.json?.email === pjEmail);

    const changePw = await apiCall(baseUrl, '/api/auth/password/change', {
      method: 'POST',
      cookie: loginPj.cookie,
      body: { currentPassword: initialPass, newPassword: updatedPass }
    });
    check('2.4 Alteracao de senha incrementa token_version', changePw.status === 200);

    const oldCookieRejected = await apiCall(baseUrl, '/api/auth/session', { cookie: loginPj.cookie });
    check('2.5 Revogacao imediata do JWT anterior apos troca de senha', oldCookieRejected.status === 403);

    // 3. Fluxos de Salvamento e Interacao entre Tabelas (Financeiro + Kitchen) na Conta PRO
    const defaultPass = process.env.BOOTSTRAP_MASTER_PASSWORD || 'Homolog@5585#2026';
    const proLogin = await apiCall(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'pro.owner@5585.local', password: defaultPass }
    });
    check('3.1 Login Titular PRO Ativo', proLogin.status === 200);
    const proCookie = proLogin.cookie;
    const proOrgId = proLogin.json.user.organizationId;

    const ccRes = await apiCall(baseUrl, '/api/auxiliary/centros-custo', {
      method: 'POST',
      cookie: proCookie,
      body: { centro_custo: `Produção Confeitaria ${runTag}` }
    });
    check('3.2 Salvamento Centro_Custo', ccRes.status === 201 && Boolean(ccRes.json?.id_cc));

    const grpRes = await apiCall(baseUrl, '/api/auxiliary/grupos', {
      method: 'POST',
      cookie: proCookie,
      body: { grupo: `Insumos Lácteos ${runTag}`, id_cc: ccRes.json.id_cc }
    });
    check('3.3 Salvamento Grupo vinculado a Centro_Custo', grpRes.status === 201 && grpRes.json?.id_cc === ccRes.json.id_cc);

    const catRes = await apiCall(baseUrl, '/api/auxiliary/categorias', {
      method: 'POST',
      cookie: proCookie,
      body: { nome_categoria: `Chocolates & Cremes ${runTag}`, id_grupo: grpRes.json.id_grupo }
    });
    check('3.4 Salvamento Categoria vinculada a Grupo', catRes.status === 201 && catRes.json?.id_grupo === grpRes.json.id_grupo);

    const contaRes = await apiCall(baseUrl, '/api/auxiliary/contas', {
      method: 'POST',
      cookie: proCookie,
      body: { conta: `Conta Movimento ${runTag}`, codigo_banco: '341', banco: 'ITAÚ UNIBANCO S.A.', agencia: '0001', num_conta: '99887', digito: '5', id_cc: ccRes.json.id_cc }
    });
    check('3.5 Salvamento Conta bancaria vinculada', contaRes.status === 201 && Boolean(contaRes.json?.id_conta));

    const fpRes = await apiCall(baseUrl, '/api/auxiliary/formas-pagamento', {
      method: 'POST',
      cookie: proCookie,
      body: { forma_pagamento: `PIX QR Loja ${runTag}` }
    });
    check('3.6 Salvamento Forma_Pagamento', fpRes.status === 201 && Boolean(fpRes.json?.id_forma_pg));

    const txCreate = await apiCall(baseUrl, '/api/budget/transactions', {
      method: 'POST',
      cookie: proCookie,
      body: {
        tipo: 'despesa',
        transacao_status: 'pendente',
        descricao: `Compra Lote Chocolate ${runTag}`,
        valor_total: 422.5,
        data_vencimento: '2026-12-20',
        competencia: '2026-12',
        id_categoria: catRes.json.id_categoria,
        id_forma_pg: fpRes.json.id_forma_pg,
        id_conta: contaRes.json.id_conta,
        observacao: 'Teste relacional completo'
      }
    });
    check('3.7 Salvamento Transacoes + Descricao atomica', txCreate.status === 201 && Boolean(txCreate.json?.id_transacao));

    const txPay = await apiCall(baseUrl, `/api/budget/transactions/${txCreate.json.id_transacao}`, {
      method: 'PUT',
      cookie: proCookie,
      body: { transacao_status: 'pago', data_pagamento: '2026-12-15', valor_total: 422.5 }
    });
    check('3.8 Baixa de pagamento em Transacoes (PUT pendente -> pago)', txPay.status === 200 && txPay.json?.transacao_status === 'pago');

    const tiRes = await apiCall(baseUrl, '/api/auxiliary/tipos-investimento', {
      method: 'POST',
      cookie: proCookie,
      body: { tipo: `Reserva Caixa ${runTag}` }
    });
    check('3.9 Salvamento Tipo_Investimento', tiRes.status === 201);

    const invRes = await apiCall(baseUrl, '/api/investments', {
      method: 'POST',
      cookie: proCookie,
      body: {
        ativo: `CDB Liquidez Diária ${runTag}`,
        id_tipo_investimento: tiRes.json.id_tipo_investimento,
        id_conta: contaRes.json.id_conta,
        valor_investido: 2500.0,
        data_aplicacao: '2026-12-15',
        indexador: 'CDI',
        taxa_contratada: 105
      }
    });
    check('3.10 Salvamento Investimentos com defaults seguros de quantidade/preco_unitario', invRes.status === 201 && Number(invRes.json?.quantidade) === 1);

    const metaRes = await apiCall(baseUrl, '/api/auxiliary/metas', {
      method: 'POST',
      cookie: proCookie,
      body: { nome_meta: `Forno Combinado ${runTag}`, valor_alvo: 18000, saldo_acumulado: 2500 }
    });
    check('3.11 Salvamento Metas', metaRes.status === 201);

    // 4. Fluxo Relacional Completo do Kitchen (Produtos -> Ficha Tecnica -> Compra -> OP PCP -> Perda -> Venda Idempotente)
    const prodInsumo = await apiCall(baseUrl, '/api/kitchen/inventory/products', {
      method: 'POST',
      cookie: proCookie,
      body: {
        idempotencyKey: crypto.randomUUID(),
        name: `Leite Condensado Homolog ${runTag}`,
        kind: 'ingredient',
        unit: 'g',
        purchaseUnit: 'Lata 395g',
        conversion: 395,
        stock: 0,
        purchasePrice: 7.9
      }
    });
    check('4.1 Kitchen: Cadastro Insumo N:1 (Lata 395g -> UEP g)', prodInsumo.status === 201 && Boolean(prodInsumo.json?.product?.id));
    const insumoId = prodInsumo.json.product.id;
    cleanupProductIds.push(insumoId);

    const prodAcabado = await apiCall(baseUrl, '/api/kitchen/inventory/products', {
      method: 'POST',
      cookie: proCookie,
      body: {
        idempotencyKey: crypto.randomUUID(),
        name: `Brigadeiro Pote 100g Homolog ${runTag}`,
        kind: 'finished',
        unit: 'un',
        purchaseUnit: 'un',
        conversion: 1,
        stock: 0,
        purchasePrice: 5.0
      }
    });
    check('4.2 Kitchen: Cadastro Produto Acabado', prodAcabado.status === 201 && Boolean(prodAcabado.json?.product?.id));
    const acabadoId = prodAcabado.json.product.id;
    cleanupProductIds.push(acabadoId);

    const fichaRes = await apiCall(baseUrl, '/api/kitchen/inventory/recipes', {
      method: 'POST',
      cookie: proCookie,
      body: {
        idempotencyKey: crypto.randomUUID(),
        productId: acabadoId,
        name: `Massa Brigadeiro Homolog ${runTag}`,
        yieldQty: 2,
        items: [
          {
            productId: insumoId,
            qty: 395
          }
        ]
      }
    });
    check('4.3 Kitchen: Ficha Tecnica + Ficha_Itens (N:1)', fichaRes.status === 201 && fichaRes.json?.recipe?.items?.length === 1);
    const fichaId = fichaRes.json.recipe.id;

    // 3 latas x 395g = 1185g
    const movCompra = await apiCall(baseUrl, '/api/kitchen/inventory/movements', {
      method: 'POST',
      cookie: proCookie,
      body: {
        idempotencyKey: crypto.randomUUID(),
        productId: insumoId,
        type: 'receipt',
        direction: 'in',
        purchaseQuantity: 3,
        purchasePrice: 7.9,
        reason: `NF-${runTag}`
      }
    });
    check('4.4 Kitchen: Entrada de Compra N:1 (3 latas x 395g -> 1185g UEP)',
      movCompra.status === 201 && Number(movCompra.json?.movement?.balanceAfter) === 1185);

    const opRes = await apiCall(baseUrl, '/api/kitchen/inventory/production', {
      method: 'POST',
      cookie: proCookie,
      body: {
        idempotencyKey: crypto.randomUUID(),
        recipeId: fichaId,
        batches: 1
      }
    });
    check('4.5 Kitchen: OP explode ficha tecnica (baixa 395g insumo -> 790g e soma 2un acabado)',
      opRes.status === 201 && Number(opRes.json?.order?.outputQty) === 2);

    const perdaRes = await apiCall(baseUrl, '/api/kitchen/inventory/losses', {
      method: 'POST',
      cookie: proCookie,
      body: {
        idempotencyKey: crypto.randomUUID(),
        productId: insumoId,
        qty: 290,
        reason: 'producao'
      }
    });
    check('4.6 Kitchen: Registro de Perda abate saldo fisico (790g -> 500g)', perdaRes.status === 201);

    const saleIdemKey = crypto.randomUUID();
    const venda1 = await apiCall(baseUrl, '/api/kitchen/inventory/sales', {
      method: 'POST',
      cookie: proCookie,
      body: {
        idempotencyKey: saleIdemKey,
        productId: acabadoId,
        qty: 1
      }
    });
    const vendaReplay = await apiCall(baseUrl, '/api/kitchen/inventory/sales', {
      method: 'POST',
      cookie: proCookie,
      body: {
        idempotencyKey: saleIdemKey,
        productId: acabadoId,
        qty: 1
      }
    });
    check('4.7 Kitchen: Venda PDV + Replay Idempotente sem baixa duplicada (2un -> 1un)',
      venda1.status === 201 && vendaReplay.status === 200 && vendaReplay.json?.replayed === true);

    const checkBalances = await db.query(
      'SELECT id_produto, estoque_atual FROM Kitchen_Produtos WHERE id_produto = ANY($1::uuid[])',
      [[insumoId, acabadoId]]
    );
    const balMap = new Map(checkBalances.rows.map((r) => [r.id_produto, Number(r.estoque_atual)]));
    check('4.8 Kitchen: Conferencia exata de saldo SQL pos-interacoes (500g insumo, 1un acabado)',
      balMap.get(insumoId) === 500 && balMap.get(acabadoId) === 1);

    // 5. Integridade Relacional Cross-Tenant (SQL Composite FKs & HTTP Isolation)
    const expiredLogin = await apiCall(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'expired.owner@5585.local', password: defaultPass }
    });
    check('5.1 Login Titular PRO Expirado', expiredLogin.status === 200);
    const expiredOrgId = expiredLogin.json.user.organizationId;

    let crossTenantSqlBlocked = false;
    try {
      await db.query(
        'INSERT INTO Categoria (nome_categoria, id_grupo, id_organizacao) VALUES ($1, $2, $3)',
        ['Tentativa Cross-Tenant SQL', grpRes.json.id_grupo, expiredOrgId]
      );
    } catch (sqlErr) {
      crossTenantSqlBlocked = sqlErr.code === '23503';
    }
    check('5.2 PostgreSQL Composite FK bloqueia vinculo entre tabelas de organizacoes distintas (23503)', crossTenantSqlBlocked);

    // 6. Matriz Completa de Controle de Acessos (Reader, PRO Expirado, Free/Basic, Convites, Master)
    const readerLogin = await apiCall(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'pro.reader@5585.local', password: defaultPass }
    });
    const readerRead = await apiCall(baseUrl, '/api/budget/transactions', { cookie: readerLogin.cookie });
    const readerWrite = await apiCall(baseUrl, '/api/auxiliary/centros-custo', {
      method: 'POST',
      cookie: readerLogin.cookie,
      body: { centro_custo: 'Bloqueado' }
    });
    const readerOrgAdmin = await apiCall(baseUrl, '/api/organization/members', { cookie: readerLogin.cookie });
    check('6.1 Perfil Leitor (reader): leitura permitida (200) e escrita/gestao bloqueadas (403)',
      readerRead.status === 200 && readerWrite.status === 403 && readerOrgAdmin.status === 403);

    const expiredRead = await apiCall(baseUrl, '/api/budget/transactions', { cookie: expiredLogin.cookie });
    const expiredWrite = await apiCall(baseUrl, '/api/budget/transactions', {
      method: 'POST',
      cookie: expiredLogin.cookie,
      body: { tipo: 'despesa', descricao: 'Bloqueada', valor_total: 10, data_vencimento: '2026-12-20' }
    });
    check('6.2 Assinatura PRO Expirada: leitura na nuvem liberada (200) e gravacao bloqueada (403)',
      expiredRead.status === 200 && expiredWrite.status === 403);

    const freeLogin = await apiCall(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'free.owner@5585.local', password: defaultPass }
    });
    const freeCloudAttempt = await apiCall(baseUrl, '/api/budget/transactions', { cookie: freeLogin.cookie });
    const freeAdminAttempt = await apiCall(baseUrl, '/api/admin/organizations', { cookie: freeLogin.cookie });
    check('6.3 Plano Gratuito (basic/free): API nuvem e painel admin bloqueados no servidor (403)',
      freeCloudAttempt.status === 403 && freeAdminAttempt.status === 403);

    // Convite + Aceite + Revogacao de Membro
    const inviteEmail = `membro.${runTag}@5585.local`;
    const inviteRes = await apiCall(baseUrl, '/api/organization/invitations', {
      method: 'POST',
      cookie: proCookie,
      body: { nome: 'Confeiteiro Convidado', email: inviteEmail, accessLevel: 'user' }
    });
    check('6.4 Criacao de convite de membro (/api/organization/invitations)', inviteRes.status === 201 && inviteRes.json?.invitationUrl?.includes('token='));

    const inviteToken = new URL(inviteRes.json.invitationUrl).searchParams.get('token');
    const acceptRes = await apiCall(baseUrl, '/api/auth/invitations/accept', {
      method: 'POST',
      body: {
        token: inviteToken,
        nome: 'Confeiteiro Convidado',
        email: inviteEmail,
        password: initialPass,
        cpf: computeCpf(`65432${runTag.slice(-4)}`),
        data_nascimento: '1995-04-10',
        telefone: '5511966665555',
        cep: '01310100',
        logradouro: 'Avenida Paulista',
        numero: '500',
        complemento: '',
        bairro: 'Bela Vista',
        municipio: 'São Paulo',
        uf: 'SP'
      }
    });
    check('6.5 Aceite de convite vincula membro a organizacao', acceptRes.status === 201);

    const memberLogin = await apiCall(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: inviteEmail, password: initialPass }
    });
    check('6.6 Login do membro convidado', memberLogin.status === 200);

    const deactivateMember = await apiCall(baseUrl, `/api/organization/members/${memberLogin.json.user.id}/status`, {
      method: 'PUT',
      cookie: proCookie,
      body: { active: false }
    });
    const deactivatedSession = await apiCall(baseUrl, '/api/auth/session', { cookie: memberLogin.cookie });
    check('6.7 Desativacao de membro revoga sessao ativa imediatamente (204 -> 403)',
      deactivateMember.status === 204 && deactivatedSession.status === 403);

    // Master Admin + Cross-Tenant Audit
    const masterEmail = (process.env.MASTER_ACCOUNT_EMAIL || 'jrsousace@gmail.com').trim().toLowerCase();
    const masterLogin = await apiCall(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: masterEmail, password: defaultPass }
    });
    check('6.8 Login Conta Master', masterLogin.status === 200 && masterLogin.json?.user?.accessRole === 'master');

    const adminOrgs = await apiCall(baseUrl, '/api/admin/organizations', { cookie: masterLogin.cookie });
    check('6.9 Acesso Master ao painel /api/admin/organizations', adminOrgs.status === 200 && Array.isArray(adminOrgs.json));

    const masterCrossRead = await apiCall(baseUrl, '/api/kitchen/inventory', {
      cookie: masterLogin.cookie,
      headers: { 'X-Master-Organization-Id': proOrgId }
    });
    const auditCross = await db.query(
      `SELECT 1 FROM Auditoria_Organizacao
       WHERE organization_id = $1 AND action = 'master.cross_tenant.access'
       LIMIT 1`,
      [proOrgId]
    );
    check('6.10 Acesso Master Cross-Tenant com registro imutavel em Auditoria_Organizacao',
      masterCrossRead.status === 200 && auditCross.rowCount > 0);

    // Limpeza dos registros efemeros criados durante a validacao
    if (cleanupProductIds.length) {
      await db.query('DELETE FROM Kitchen_Perdas WHERE id_produto = ANY($1::uuid[])', [cleanupProductIds]);
      await db.query('DELETE FROM Kitchen_Movimentacoes WHERE id_produto = ANY($1::uuid[])', [cleanupProductIds]);
    }
    await db.query('DELETE FROM Kitchen_Ordens_Producao WHERE id_ficha = $1', [fichaId]);
    await db.query('DELETE FROM Kitchen_Ficha_Itens WHERE id_ficha = $1', [fichaId]);
    await db.query('DELETE FROM Kitchen_Fichas_Tecnicas WHERE id_ficha = $1', [fichaId]);
    if (cleanupProductIds.length) {
      await db.query('DELETE FROM Kitchen_Produtos WHERE id_produto = ANY($1::uuid[])', [cleanupProductIds]);
    }
    await db.query('DELETE FROM Metas WHERE id_meta = $1', [metaRes.json.id_meta]);
    await db.query('DELETE FROM Investimentos WHERE id_investimento = $1', [invRes.json.id_investimento]);
    await db.query('DELETE FROM Tipo_Investimento WHERE id_tipo_investimento = $1', [tiRes.json.id_tipo_investimento]);
    await db.query('DELETE FROM Transacoes WHERE id_transacao = $1', [txCreate.json.id_transacao]);
    if (txCreate.json.id_descricao) {
      await db.query('DELETE FROM Descricao WHERE id_descricao = $1', [txCreate.json.id_descricao]);
    }
    await db.query('DELETE FROM Forma_Pagamento WHERE id_forma_pg = $1', [fpRes.json.id_forma_pg]);
    await db.query('DELETE FROM Conta WHERE id_conta = $1', [contaRes.json.id_conta]);
    await db.query('DELETE FROM Categoria WHERE id_categoria = $1', [catRes.json.id_categoria]);
    await db.query('DELETE FROM Grupo WHERE id_grupo = $1', [grpRes.json.id_grupo]);
    await db.query('DELETE FROM Centro_Custo WHERE id_cc = $1', [ccRes.json.id_cc]);
    await db.query('DELETE FROM Auditoria_Organizacao WHERE organization_id = $1 AND target_id = $2', [proOrgId, memberLogin.json.user.id]);
    await db.query('DELETE FROM Auditoria_Organizacao WHERE organization_id = $1 AND target_id = $2', [proOrgId, inviteRes.json.invitation.id_convite]);
    await db.query('DELETE FROM Usuarios WHERE id_usuario = $1', [memberLogin.json.user.id]);
    await db.query('DELETE FROM Convites_Organizacao WHERE id_convite = $1', [inviteRes.json.invitation.id_convite]);

    for (const orgId of createdOrgIds) {
      await db.query('DELETE FROM Tipo_Investimento WHERE id_organizacao = $1', [orgId]);
      await db.query('DELETE FROM Conta WHERE id_organizacao = $1', [orgId]);
      await db.query('DELETE FROM Forma_Pagamento WHERE id_organizacao = $1', [orgId]);
      await db.query('DELETE FROM Categoria WHERE id_organizacao = $1', [orgId]);
      await db.query('DELETE FROM Grupo WHERE id_organizacao = $1', [orgId]);
      await db.query('DELETE FROM Centro_Custo WHERE id_organizacao = $1', [orgId]);
      await db.query('DELETE FROM Usuarios WHERE id_organizacao = $1', [orgId]);
      await db.query('DELETE FROM Organizacoes WHERE id_organizacao = $1', [orgId]);
    }

    assert.ok(passLog.length >= 25);
    for (const line of passLog) console.log(line);
    console.log(`\n=== HOMOLOGAÇÃO APROVADA: ${passLog.length}/${passLog.length} VERIFICAÇÕES PASSARAM ===`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

if (require.main === module) {
  runHomologValidation()
    .then(() => db.end())
    .catch(async (error) => {
      console.error('\n❌ ERRO NA HOMOLOGAÇÃO:', error.message);
      await db.end().catch(() => {});
      process.exit(1);
    });
}

module.exports = { runHomologValidation };
