require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { permissionsForAccessLevel } = require('../middlewares/permissionMiddleware');

const DEFAULT_BANKS = [
  { compe: '001', ispb: '00000000', nome_curto: 'BCO DO BRASIL S.A.', nome_completo: 'Banco do Brasil S.A.' },
  { compe: '033', ispb: '90400888', nome_curto: 'BCO SANTANDER (BRASIL) S.A.', nome_completo: 'Banco Santander (Brasil) S.A.' },
  { compe: '077', ispb: '00416968', nome_curto: 'BANCO INTER', nome_completo: 'Banco Inter S.A.' },
  { compe: '104', ispb: '00360305', nome_curto: 'CAIXA ECONOMICA FEDERAL', nome_completo: 'Caixa Econômica Federal' },
  { compe: '208', ispb: '30306294', nome_curto: 'BANCO BTG PACTUAL S.A.', nome_completo: 'Banco BTG Pactual S.A.' },
  { compe: '237', ispb: '60746948', nome_curto: 'BCO BRADESCO S.A.', nome_completo: 'Banco Bradesco S.A.' },
  { compe: '260', ispb: '18236120', nome_curto: 'NU PAGAMENTOS S.A.', nome_completo: 'Nu Pagamentos S.A. - Instituição de Pagamento' },
  { compe: '336', ispb: '31872495', nome_curto: 'BCO C6 S.A.', nome_completo: 'Banco C6 S.A.' },
  { compe: '341', ispb: '60701190', nome_curto: 'ITAÚ UNIBANCO S.A.', nome_completo: 'Itaú Unibanco S.A.' },
  { compe: '748', ispb: '01181521', nome_curto: 'BCO COOPERATIVO SICREDI S.A.', nome_completo: 'Banco Cooperativo Sicredi S.A.' },
  { compe: '756', ispb: '02038232', nome_curto: 'BANCOOB / SICOOB', nome_completo: 'Banco Cooperativo Sicoob S.A.' }
];

function computeCpf(base9) {
  const nums = base9.split('').map(Number);
  let s1 = 0;
  for (let i = 0; i < 9; i++) s1 += nums[i] * (10 - i);
  const d1 = (s1 * 10) % 11 === 10 ? 0 : (s1 * 10) % 11;
  nums.push(d1);
  let s2 = 0;
  for (let i = 0; i < 10; i++) s2 += nums[i] * (11 - i);
  const d2 = (s2 * 10) % 11 === 10 ? 0 : (s2 * 10) % 11;
  nums.push(d2);
  return nums.join('');
}

async function seedTenantDefaults(client, organizationId, userId) {
  const existingCc = await client.query(
    'SELECT id_cc FROM Centro_Custo WHERE id_organizacao = $1 LIMIT 1',
    [organizationId]
  );
  if (existingCc.rowCount > 0) return;

  const ccPessoal = await client.query(
    'INSERT INTO Centro_Custo (centro_custo, usuario_criacao, id_organizacao) VALUES ($1, $2, $3) RETURNING id_cc',
    ['Pessoal', userId, organizationId]
  );
  await client.query(
    'INSERT INTO Centro_Custo (centro_custo, usuario_criacao, id_organizacao) VALUES ($1, $2, $3)',
    ['Operação Cozinha / Empresa', userId, organizationId]
  );

  const grupoFixa = await client.query(
    'INSERT INTO Grupo (grupo, id_cc, usuario_criacao, id_organizacao) VALUES ($1, $2, $3, $4) RETURNING id_grupo',
    ['Despesas Fixas', ccPessoal.rows[0].id_cc, userId, organizationId]
  );

  for (const cat of ['Moradia', 'Alimentação', 'Transporte', 'Saúde', 'Lazer']) {
    await client.query(
      'INSERT INTO Categoria (nome_categoria, id_grupo, usuario_criacao, id_organizacao) VALUES ($1, $2, $3, $4)',
      [cat, grupoFixa.rows[0].id_grupo, userId, organizationId]
    );
  }

  for (const fp of ['PIX', 'Dinheiro', 'Crédito', 'Débito', 'TED', 'Voucher']) {
    await client.query(
      'INSERT INTO Forma_Pagamento (forma_pagamento, usuario_criacao, id_organizacao) VALUES ($1, $2, $3)',
      [fp, userId, organizationId]
    );
  }

  await client.query(
    'INSERT INTO Conta (conta, id_cc, codigo_banco, banco, usuario_criacao, id_organizacao) VALUES ($1, $2, $3, $4, $5, $6)',
    ['Conta Principal Loja', ccPessoal.rows[0].id_cc, '260', 'NU PAGAMENTOS S.A.', userId, organizationId]
  );

  for (const ti of ['Renda Fixa', 'Renda Variável (Ações)', 'Fundos Imobiliários (FIIs)', 'Previdência Privada']) {
    await client.query(
      'INSERT INTO Tipo_Investimento (tipo, usuario_criacao, id_organizacao) VALUES ($1, $2, $3)',
      [ti, userId, organizationId]
    );
  }
}

async function upsertOrganizationAndUser(client, spec, senhaHash, forcePasswordReset) {
  const existing = await client.query(
    'SELECT id_usuario, id_organizacao FROM Usuarios WHERE LOWER(email) = $1 LIMIT 1',
    [spec.email.toLowerCase()]
  );

  let organizationId = spec.organizationId || null;
  let userId;

  if (existing.rowCount > 0) {
    userId = existing.rows[0].id_usuario;
    organizationId = existing.rows[0].id_organizacao;

    await client.query(
      `UPDATE Organizacoes
       SET assinatura_plano = $1,
           assinatura_status = $2,
           assinatura_expira_em = $3
       WHERE id_organizacao = $4`,
      [spec.plan, spec.subscriptionStatus, spec.expiresAt, organizationId]
    );

    await client.query(
      `UPDATE Usuarios
       SET access_role = $1,
           organization_role = $2,
           access_level = $3,
           permissions = $4,
           email_verified = TRUE,
           status_conta = 'ativo',
           deleted_at = NULL,
           ${forcePasswordReset ? 'senha_hash = $6, token_version = token_version + 1,' : ''}
           timestamp_atualizacao = CURRENT_TIMESTAMP
       WHERE id_usuario = $5`,
      forcePasswordReset
        ? [spec.accessRole, spec.organizationRole, spec.accessLevel, spec.permissions, userId, senhaHash]
        : [spec.accessRole, spec.organizationRole, spec.accessLevel, spec.permissions, userId]
    );
  } else {
    if (!organizationId) {
      const orgInsert = await client.query(
        `INSERT INTO Organizacoes
           (nome, assinatura_plano, assinatura_status, assinatura_expira_em, tipo_cadastro)
         VALUES ($1, $2, $3, $4, 'pf')
         RETURNING id_organizacao`,
        [spec.orgName, spec.plan, spec.subscriptionStatus, spec.expiresAt]
      );
      organizationId = orgInsert.rows[0].id_organizacao;
    }

    const userInsert = await client.query(
      `INSERT INTO Usuarios
         (id_organizacao, nome, email, senha_hash, access_role, organization_role, access_level,
          permissions, email_verified, cpf, data_nascimento, telefone,
          logradouro, numero, complemento, bairro, municipio, uf, cep)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE, $9, '1990-05-15', '5511988887777',
               'Avenida Paulista', '1000', 'Sala 10', 'Bela Vista', 'São Paulo', 'SP', '01310100')
       RETURNING id_usuario`,
      [
        organizationId,
        spec.name,
        spec.email.toLowerCase(),
        senhaHash,
        spec.accessRole,
        spec.organizationRole,
        spec.accessLevel,
        spec.permissions,
        spec.cpf
      ]
    );
    userId = userInsert.rows[0].id_usuario;
  }

  if (spec.organizationRole === 'owner') {
    await seedTenantDefaults(client, organizationId, userId);
  }

  return { userId, organizationId, created: existing.rowCount === 0 };
}

async function seedAccounts() {
  const masterEmail = (process.env.MASTER_ACCOUNT_EMAIL || 'jrsousace@gmail.com').trim().toLowerCase();
  const bootstrapPassword = process.env.BOOTSTRAP_MASTER_PASSWORD || 'Homolog@5585#2026';
  const seedHomologMatrix = process.env.SEED_HOMOLOG_MATRIX !== 'false';
  const forceReset = process.env.FORCE_RESET_BOOTSTRAP_PASSWORD === 'true';

  if ([...bootstrapPassword].length < 12) {
    throw new Error('BOOTSTRAP_MASTER_PASSWORD deve ter pelo menos 12 caracteres.');
  }

  const senhaHash = await bcrypt.hash(bootstrapPassword, 12);
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    for (const bank of DEFAULT_BANKS) {
      await client.query(
        `INSERT INTO Bancos (compe, ispb, nome_curto, nome_completo)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (compe) DO UPDATE
         SET ispb = EXCLUDED.ispb,
             nome_curto = EXCLUDED.nome_curto,
             nome_completo = EXCLUDED.nome_completo`,
        [bank.compe, bank.ispb, bank.nome_curto, bank.nome_completo]
      );
    }

    const activeExpiry = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
    const pastExpiry = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();

    const masterResult = await upsertOrganizationAndUser(
      client,
      {
        orgName: '5585 Projects Master',
        name: 'Junior Sousa (Master)',
        email: masterEmail,
        cpf: computeCpf('321654987'),
        accessRole: 'master',
        organizationRole: 'owner',
        accessLevel: 'manager',
        permissions: permissionsForAccessLevel('manager'),
        plan: 'pro',
        subscriptionStatus: 'active',
        expiresAt: activeExpiry
      },
      senhaHash,
      forceReset
    );

    const summary = [{ email: masterEmail, role: 'master', created: masterResult.created }];

    if (seedHomologMatrix) {
      const proOrgOwner = await upsertOrganizationAndUser(
        client,
        {
          orgName: 'Confeitaria Gourmet PRO (Homolog)',
          name: 'Gestor Titular PRO',
          email: 'pro.owner@5585.local',
          cpf: computeCpf('147258369'),
          accessRole: 'user',
          organizationRole: 'owner',
          accessLevel: 'manager',
          permissions: permissionsForAccessLevel('manager'),
          plan: 'pro',
          subscriptionStatus: 'active',
          expiresAt: activeExpiry
        },
        senhaHash,
        forceReset
      );
      summary.push({ email: 'pro.owner@5585.local', role: 'pro-owner', created: proOrgOwner.created });

      const proReader = await upsertOrganizationAndUser(
        client,
        {
          organizationId: proOrgOwner.organizationId,
          orgName: 'Confeitaria Gourmet PRO (Homolog)',
          name: 'Auditor Leitor PRO',
          email: 'pro.reader@5585.local',
          cpf: computeCpf('258369147'),
          accessRole: 'user',
          organizationRole: 'member',
          accessLevel: 'reader',
          permissions: permissionsForAccessLevel('reader'),
          plan: 'pro',
          subscriptionStatus: 'active',
          expiresAt: activeExpiry
        },
        senhaHash,
        forceReset
      );
      summary.push({ email: 'pro.reader@5585.local', role: 'pro-reader', created: proReader.created });

      const expiredOwner = await upsertOrganizationAndUser(
        client,
        {
          orgName: 'Cozinha Assinatura Expirada (Homolog)',
          name: 'Titular PRO Expirado',
          email: 'expired.owner@5585.local',
          cpf: computeCpf('369147258'),
          accessRole: 'user',
          organizationRole: 'owner',
          accessLevel: 'manager',
          permissions: permissionsForAccessLevel('manager'),
          plan: 'pro',
          subscriptionStatus: 'expired',
          expiresAt: pastExpiry
        },
        senhaHash,
        forceReset
      );
      summary.push({ email: 'expired.owner@5585.local', role: 'pro-expired', created: expiredOwner.created });

      const freeOwner = await upsertOrganizationAndUser(
        client,
        {
          orgName: 'Conta Básica Local (Homolog)',
          name: 'Titular Plano Gratuito',
          email: 'free.owner@5585.local',
          cpf: computeCpf('741852963'),
          accessRole: 'user',
          organizationRole: 'owner',
          accessLevel: 'manager',
          permissions: permissionsForAccessLevel('manager'),
          plan: 'basic',
          subscriptionStatus: 'free',
          expiresAt: null
        },
        senhaHash,
        forceReset
      );
      summary.push({ email: 'free.owner@5585.local', role: 'basic-free', created: freeOwner.created });
    }

    await client.query('COMMIT');
    console.log('Seed concluído com sucesso:', JSON.stringify(summary));
    return summary;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seedAccounts()
    .then(() => db.end())
    .catch(async (error) => {
      console.error('Falha ao executar seed de contas:', error.message);
      await db.end().catch(() => {});
      process.exit(1);
    });
}

module.exports = { seedAccounts, computeCpf };
