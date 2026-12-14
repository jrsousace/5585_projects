const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { readSessionCookie } = require('../utils/sessionCookie');
const organizationIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const authMiddleware = async (req, res, next) => {
  const token = readSessionCookie(req);
  if (!token) {
    return res.status(401).json({ message: 'Acesso negado. Token não fornecido.' });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    console.error('JWT_SECRET ausente ou menor que 32 bytes.');
    return res.status(500).json({ message: 'Serviço de autenticação indisponível.' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch {
    return res.status(403).json({ message: 'Token inválido ou expirado.' });
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const allowedOrigins = new Set(
      (process.env.CORS_ALLOWED_ORIGINS || 'https://5585projects.com.br')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
    );
    if (!allowedOrigins.has(req.headers.origin)) {
      return res.status(403).json({ message: 'Origem não autorizada para esta operação.' });
    }
  }

  try {
    const { rows } = await db.query(
      `SELECT u.access_role, u.organization_role, u.access_level, u.permissions,
              u.email_verified, u.token_version, u.id_organizacao,
              o.assinatura_plano, o.assinatura_status, o.assinatura_expira_em
       FROM Usuarios u
       JOIN Organizacoes o ON o.id_organizacao = u.id_organizacao
       WHERE u.id_usuario = $1 AND u.status_conta = 'ativo' AND u.deleted_at IS NULL
       LIMIT 1`,
      [decoded.userId]
    );

    if (rows.length === 0) {
      return res.status(403).json({ message: 'Conta inativa ou não encontrada.' });
    }
    if (!rows[0].email_verified) {
      return res.status(403).json({ message: 'Confirme seu e-mail antes de usar esta sessão.' });
    }
    if ((decoded.tokenVersion || 0) !== rows[0].token_version) {
      return res.status(403).json({ message: 'Sessão encerrada. Entre novamente.' });
    }

    const isMaster = rows[0].access_role === 'master';
    const requestedOrganizationId = req.headers['x-master-organization-id'];
    if (requestedOrganizationId !== undefined && !isMaster) {
      return res.status(403).json({ message: 'Apenas a conta master pode selecionar outra organização.' });
    }

    let activeOrganization = {
      id_organizacao: rows[0].id_organizacao,
      nome: null,
      assinatura_plano: rows[0].assinatura_plano,
      assinatura_status: rows[0].assinatura_status,
      assinatura_expira_em: rows[0].assinatura_expira_em
    };
    if (requestedOrganizationId !== undefined) {
      if (typeof requestedOrganizationId !== 'string' ||
          !organizationIdPattern.test(requestedOrganizationId)) {
        return res.status(400).json({ message: 'Identificador de organização master inválido.' });
      }

      const { rows: organizations } = await db.query(
        `SELECT id_organizacao, nome, assinatura_plano, assinatura_status, assinatura_expira_em
         FROM Organizacoes
         WHERE id_organizacao = $1`,
        [requestedOrganizationId]
      );
      if (organizations.length === 0) {
        return res.status(404).json({ message: 'Organização não encontrada.' });
      }
      activeOrganization = organizations[0];
    }

    if (isMaster && requestedOrganizationId &&
        requestedOrganizationId.toLowerCase() !== rows[0].id_organizacao.toLowerCase()) {
      await db.query(
        `INSERT INTO Auditoria_Organizacao
           (organization_id, actor_user_id, action, target_type, target_id, new_state)
         VALUES ($1, $2, 'master.cross_tenant.access', 'organization', $1,
                 jsonb_build_object('method', $3::text, 'path', $4::text))`,
        [activeOrganization.id_organizacao, decoded.userId, req.method, req.path]
      );
    }

    req.user = {
      ...decoded,
      accessRole: rows[0].access_role,
      organizationId: activeOrganization.id_organizacao,
      organizationName: activeOrganization.nome,
      organizationRole: isMaster ? 'owner' : rows[0].organization_role,
      accessLevel: isMaster ? 'manager' : rows[0].access_level,
      permissions: isMaster
        ? {
            budget: { read: true, write: true, export: true },
            investments: { read: true, write: true, export: true },
            kitchen: { read: true, write: true, export: true }
          }
        : rows[0].permissions,
      plan: activeOrganization.assinatura_plano,
      subscriptionStatus: activeOrganization.assinatura_status,
      subscriptionExpiresAt: activeOrganization.assinatura_expira_em
    };
    return next();
  } catch (error) {
    const dbDown = typeof db.isDatabaseUnavailableError === 'function'
      ? db.isDatabaseUnavailableError(error)
      : ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', '57P01', '57P03', '08006'].includes(error?.code);
    if (dbDown) {
      console.error('Validação de sessão indisponível por falha de conexão ao PostgreSQL:', error.message);
      return res.status(503).json({
        code: 'DATABASE_UNAVAILABLE',
        message: 'O serviço de banco de dados está temporariamente indisponível.'
      });
    }
    console.error('Erro ao validar status da conta:', error);
    return res.status(500).json({ message: 'Não foi possível validar a conta.' });
  }
};

module.exports = authMiddleware;
