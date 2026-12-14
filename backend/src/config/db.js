const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionTimeoutMillis: Number(process.env.DB_CONNECT_TIMEOUT_MS || 5000),
});

const DB_UNAVAILABLE_CODES = new Set([
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENOTFOUND',
  'ECONNRESET',
  'EHOSTUNREACH',
  '57P01',
  '57P02',
  '57P03',
  '08000',
  '08001',
  '08003',
  '08004',
  '08006'
]);

function isDatabaseUnavailableError(error) {
  if (!error) return false;
  if (DB_UNAVAILABLE_CODES.has(error.code)) return true;
  const msg = String(error.message || '');
  return /ECONNREFUSED|ETIMEDOUT|Connection terminated|terminating connection|the database system is starting up|shutting down/i.test(msg);
}

const connectToDB = async () => {
  let client;
  try {
    client = await pool.connect();
    console.log('Conectado ao PostgreSQL');
  } catch (err) {
    console.error('Aviso: Falha ao conectar no banco no arranque inicial:', err.message);
  } finally {
    if (client) client.release();
  }
};

connectToDB();

pool.on('error', (err) => {
  console.error('Erro inesperado no cliente do PostgreSQL', err);
});

pool.isDatabaseUnavailableError = isDatabaseUnavailableError;

module.exports = pool;