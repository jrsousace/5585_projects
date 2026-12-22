const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./src/routes/authRoutes');
const budgetRoutes = require('./src/routes/budgetRoutes');
const db = require('./src/config/db');

const app = express();
const PORT = process.env.PORT || 8080;
app.set('trust proxy', 1);
const getAllowedOrigins = () => new Set(
  (process.env.CORS_ALLOWED_ORIGINS || 'https://5585projects.com.br')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);

// Middlewares
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || getAllowedOrigins().has(origin));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Master-Organization-Id'],
  credentials: true,
  optionsSuccessStatus: 204,
  maxAge: 600
}));
app.use(express.json({ limit: '15mb' })); // Parseia body em JSON (suporta upload OCR base64 até 8MB binário)

// Rotas Base
app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    return res.set('Cache-Control', 'no-store').json({
      status: 'ok',
      database: 'ok',
      message: 'API SaaS Financeiro rodando!'
    });
  } catch (error) {
    console.error('Healthcheck falhou ao consultar PostgreSQL:', error.message);
    return res.status(503).set('Cache-Control', 'no-store').json({
      status: 'degraded',
      database: 'unavailable',
      code: 'DATABASE_UNAVAILABLE',
      message: 'API ativa, porém o banco de dados PostgreSQL está indisponível.'
    });
  }
});

// Registrar rotas
app.use('/api/auth', authRoutes);
app.use('/api/admin', require('./src/routes/adminRoutes'));
app.use('/api/organization', require('./src/routes/organizationRoutes'));
app.use('/api/budget', budgetRoutes);
app.use('/api/auxiliary', require('./src/routes/auxiliaryRoutes'));
app.use('/api/investments', require('./src/routes/investmentsRoutes'));
app.use('/api/kitchen', require('./src/routes/kitchenRoutes'));
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Rota da API não encontrada.' });
});

const frontendDir = path.resolve(__dirname, '../frontend');
if (fs.existsSync(frontendDir)) {
  app.use(express.static(frontendDir, {
    extensions: ['html'],
    setHeaders(res, filePath) {
      if (/\.(html|js|css)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    }
  }));
}

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor rodando na porta ${PORT}`);
  });
}

module.exports = app;
