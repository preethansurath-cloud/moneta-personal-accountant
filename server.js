require('dotenv').config();

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');
const { DatabaseSync } = require('node:sqlite');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const helmet = require('helmet');
const { Pool } = require('pg');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);
const APP_ORIGIN = process.env.APP_ORIGIN?.trim() || process.env.RENDER_EXTERNAL_URL?.trim() || '';
const isSqlite = !process.env.DATABASE_URL;
const PIN_MAX_ATTEMPTS = 5;
const PIN_LOCK_MS = 15 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const COOKIE_NAME = 'moneta_session';
const scrypt = promisify(crypto.scrypt);

const authPepper = process.env.AUTH_PEPPER?.trim() || process.env.PIN_PEPPER?.trim() || (isProduction ? '' : 'moneta-local-development-pepper');
if (isProduction && authPepper.length < 32) throw new Error('AUTH_PEPPER must be at least 32 characters.');
if (isProduction && isSqlite) throw new Error('DATABASE_URL is required in production; local SQLite is for development only.');
if (isProduction && process.env.DATABASE_SSL !== 'true') throw new Error('DATABASE_SSL=true is required in production.');
const databaseSslMode = process.env.DATABASE_SSL_MODE?.trim().toLowerCase() || 'verify-full';
if (!['verify-full', 'require'].includes(databaseSslMode)) throw new Error('DATABASE_SSL_MODE must be verify-full or require.');
if (isProduction && !APP_ORIGIN.startsWith('https://')) throw new Error('Set APP_ORIGIN to the exact HTTPS site origin in production.');

let pool = null;
let sqlite = null;
if (isSqlite) {
  const configuredDataDirectory = process.env.MONETA_DATA_DIR?.trim();
  const dataDirectory = configuredDataDirectory ? path.resolve(configuredDataDirectory) : path.join(__dirname, 'data');
  fs.mkdirSync(dataDirectory, { recursive: true });
  sqlite = new DatabaseSync(path.join(dataDirectory, 'moneta.sqlite'));
  sqlite.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
} else {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: databaseSslMode !== 'require' } : false,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

function sqliteSql(sql) {
  return sql.replace(/\s+FOR UPDATE\b/gi, '').replace(/\bnow\(\)/gi, 'CURRENT_TIMESTAMP').replace(/\$(\d+)/g, '?$1');
}
function sqliteQuery(sql, params = []) {
  const statement = sqlite.prepare(sqliteSql(sql));
  if (/^\s*(SELECT|WITH)\b/i.test(sql) || /\bRETURNING\b/i.test(sql)) {
    const rows = statement.all(...params);
    return { rows, rowCount: rows.length };
  }
  const result = statement.run(...params);
  return { rows: [], rowCount: Number(result.changes) };
}
const query = (sql, params = []) => isSqlite ? Promise.resolve(sqliteQuery(sql, params)) : pool.query(sql, params);
async function connect() {
  if (!isSqlite) return pool.connect();
  return {
    query: async (sql, params = []) => {
      if (/^\s*(BEGIN|COMMIT|ROLLBACK)\b/i.test(sql)) sqlite.exec(sql);
      else return sqliteQuery(sql, params);
      return { rows: [], rowCount: 0 };
    },
    release() {},
  };
}

app.set('trust proxy', process.env.TRUST_PROXY === '1' ? 1 : false);
app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: isProduction ? [] : null,
    },
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));
app.use(express.json({ limit: '8kb', strict: true }));
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store');
  next();
});

function originGuard(req, res, next) {
  const configuredOrigin = APP_ORIGIN.replace(/\/$/, '');
  const expectedOrigin = configuredOrigin || `${req.protocol}://${req.get('host')}`;
  if (!req.get('origin') || req.get('origin') !== expectedOrigin) {
    return res.status(403).json({ message: 'Request origin could not be verified.' });
  }
  next();
}

const loginRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many sign-in attempts. Please try again later.' },
});

function normalizeEmail(value) {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

async function credentialDigest(secret, salt) {
  return scrypt(`${secret}\0${authPepper}`, Buffer.from(salt, 'hex'), 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
}

function readCookie(req, name) {
  const cookieHeader = req.headers.cookie || '';
  for (const piece of cookieHeader.split(';')) {
    const [key, ...value] = piece.trim().split('=');
    if (key === name) return decodeURIComponent(value.join('='));
  }
  return null;
}

function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_TTL_MS,
  };
}

app.get('/', (_req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/ai-engine.js', (_req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.type('application/javascript');
  res.sendFile(path.join(__dirname, 'ai-engine.js'));
});

app.get('/ecosystem.js', (_req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.type('application/javascript');
  res.sendFile(path.join(__dirname, 'ecosystem.js'));
});

app.get('/api/health', async (_req, res) => {
  try {
    await query('SELECT 1 AS ok');
    return res.json({ status: 'ok' });
  } catch (error) {
    console.error('Health check failed:', error.code || error.name || 'database error');
    return res.status(503).json({ status: 'unavailable' });
  }
});

app.post('/api/auth/signup', originGuard, loginRateLimit, async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : null;
  if (!email || password.length < 10 || password.length > 128) return res.status(400).json({ message: 'Enter a valid email and a password with at least 10 characters.' });

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await credentialDigest(password, salt)).toString('hex');
  const client = await connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO moneta_users (id, phone_e164, email, display_name, phone_verified_at, password_salt, password_hash)
       VALUES ($1, $2, $3, NULLIF($4, ''), NULL, $5, $6)
       ON CONFLICT (email) WHERE email IS NOT NULL DO NOTHING
       RETURNING id, email, display_name, pin_hash`,
      [crypto.randomUUID(), `email:${email}`, email, name || '', salt, hash],
    );
    if (!rows[0]) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'An account already exists for this email. Sign in instead.' });
    }
    const user = rows[0];
    const sessionToken = crypto.randomBytes(32).toString('base64url');
    const sessionHash = crypto.createHash('sha256').update(sessionToken).digest('hex');
    await client.query('INSERT INTO moneta_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [sessionHash, user.id, new Date(Date.now() + SESSION_TTL_MS).toISOString()]);
    await client.query('COMMIT');
    res.cookie(COOKIE_NAME, sessionToken, sessionCookieOptions());
    return res.status(201).json({ user: { id: user.id, email: user.email, name: user.display_name, hasPin: Boolean(user.pin_hash) } });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Moneta account could not be created:', error.code || 'database error');
    return res.status(503).json({ message: 'Account creation is temporarily unavailable. Please try again.' });
  } finally {
    client.release();
  }
});

app.post('/api/auth/login', originGuard, loginRateLimit, async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || password.length < 1 || password.length > 128) return res.status(401).json({ message: 'Email or password is incorrect.' });
  const client = await connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT * FROM moneta_users WHERE email = $1 FOR UPDATE', [email]);
    const user = rows[0];
    if (!user || !user.password_salt || !user.password_hash) {
      await client.query('ROLLBACK');
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }
    if (user.pin_locked_until && new Date(user.pin_locked_until).getTime() > Date.now()) {
      await client.query('ROLLBACK');
      return res.status(429).json({ message: 'Too many incorrect sign-in attempts. Try again in 15 minutes.' });
    }
    const passwordCandidate = await credentialDigest(password, user.password_salt);
    const expectedPassword = Buffer.from(user.password_hash, 'hex');
    let validCredentials = passwordCandidate.length === expectedPassword.length && crypto.timingSafeEqual(passwordCandidate, expectedPassword);
    if (!validCredentials) {
      const { rows: attemptRows } = await client.query(
        `UPDATE moneta_users SET pin_failed_attempts = CASE WHEN pin_failed_attempts + 1 >= $2 THEN 0 ELSE pin_failed_attempts + 1 END,
         pin_locked_until = CASE WHEN pin_failed_attempts + 1 >= $2 THEN $3 ELSE pin_locked_until END
         WHERE id = $1 RETURNING pin_locked_until`,
        [user.id, PIN_MAX_ATTEMPTS, new Date(Date.now() + PIN_LOCK_MS).toISOString()],
      );
      await client.query('COMMIT');
      const locked = attemptRows[0]?.pin_locked_until && new Date(attemptRows[0].pin_locked_until).getTime() > Date.now();
      return res.status(locked ? 429 : 401).json({ message: locked ? 'Too many incorrect sign-in attempts. Try again in 15 minutes.' : 'Email or password is incorrect.' });
    }

    await client.query('UPDATE moneta_users SET pin_failed_attempts = 0, pin_locked_until = NULL, updated_at = now() WHERE id = $1', [user.id]);
    const sessionToken = crypto.randomBytes(32).toString('base64url');
    const sessionHash = crypto.createHash('sha256').update(sessionToken).digest('hex');
    await client.query('DELETE FROM moneta_sessions WHERE expires_at <= $1', [new Date().toISOString()]);
    await client.query('INSERT INTO moneta_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [sessionHash, user.id, new Date(Date.now() + SESSION_TTL_MS).toISOString()]);
    await client.query('COMMIT');
    res.cookie(COOKIE_NAME, sessionToken, sessionCookieOptions());
    return res.json({ user: { id: user.id, email: user.email, name: user.display_name, hasPin: Boolean(user.pin_hash) } });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Moneta email sign-in could not be completed:', error.code || 'database error');
    return res.status(503).json({ message: 'Sign-in is temporarily unavailable. Please try again.' });
  } finally {
    client.release();
  }
});

app.get('/api/auth/me', async (req, res) => {
  const token = readCookie(req, COOKIE_NAME);
  if (!token) return res.status(401).json({ message: 'Not signed in.' });
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  try {
    const { rows } = await query(
      `SELECT u.id, u.email, u.display_name, u.pin_hash, s.expires_at
       FROM moneta_sessions s JOIN moneta_users u ON u.id = s.user_id
      WHERE s.token_hash = $1`,
      [tokenHash],
    );
    if (!rows[0] || new Date(rows[0].expires_at).getTime() <= Date.now()) {
      res.clearCookie(COOKIE_NAME, sessionCookieOptions());
      return res.status(401).json({ message: 'Session expired.' });
    }
    const user = rows[0];
    return res.json({ user: { id: user.id, email: user.email, name: user.display_name, hasPin: Boolean(user.pin_hash) } });
  } catch (error) {
    console.error('Session lookup failed:', error.code || 'database error');
    return res.status(503).json({ message: 'Login service is temporarily unavailable.' });
  }
});

async function getSessionUser(req) {
  const token = readCookie(req, COOKIE_NAME);
  if (!token) return null;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const { rows } = await query(
    `SELECT u.id, u.email, u.display_name, s.expires_at
       FROM moneta_sessions s JOIN moneta_users u ON u.id = s.user_id
      WHERE s.token_hash = $1`,
    [tokenHash],
  );
  if (!rows[0] || new Date(rows[0].expires_at).getTime() <= Date.now()) return null;
  return rows[0];
}

async function requireAuth(req, res, next) {
  try {
    const user = await getSessionUser(req);
    if (!user) return res.status(401).json({ message: 'Sign in to use your private Moneta recommendations.' });
    req.monetaUser = user;
    next();
  } catch (error) {
    console.error('Catalogue session lookup failed:', error.code || error.name || 'database error');
    res.status(503).json({ message: 'Moneta is temporarily unable to load your secure catalogue.' });
  }
}

app.get('/api/catalogue/all', requireAuth, async (_req, res) => {
  try {
    const [sources, schemes, insurance, savings, cards] = await Promise.all([
      query('SELECT * FROM source_registry ORDER BY authority'),
      query('SELECT * FROM government_schemes ORDER BY name'),
      query('SELECT * FROM insurance_products ORDER BY category'),
      query('SELECT * FROM savings_products ORDER BY name'),
      query('SELECT * FROM credit_cards ORDER BY issuer, card_name'),
    ]);
    res.json({ sources: sources.rows, schemes: schemes.rows, insurance: insurance.rows, savings: savings.rows, cards: cards.rows });
  } catch (error) {
    console.error('Catalogue read failed:', error.code || error.name || 'database error');
    res.status(503).json({ message: 'Trusted catalogue is temporarily unavailable.' });
  }
});

app.post('/api/catalogue/recommendations', originGuard, requireAuth, async (req, res) => {
  const module = typeof req.body?.module === 'string' ? req.body.module.slice(0, 48) : '';
  const input = req.body?.input;
  const result = req.body?.result;
  if (!['schemes', 'insurance', 'savings', 'credit'].includes(module) || !input || !result) {
    return res.status(400).json({ message: 'Recommendation details are incomplete.' });
  }
  const inputJson = JSON.stringify(input);
  const resultJson = JSON.stringify(result);
  if (inputJson.length > 6000 || resultJson.length > 12000) return res.status(413).json({ message: 'Recommendation is too large to save.' });
  try {
    const id = crypto.randomUUID();
    await query('INSERT INTO user_recommendations (id, user_id, module, input_json, result_json) VALUES ($1, $2, $3, $4, $5)', [id, String(req.monetaUser.id), module, inputJson, resultJson]);
    res.status(201).json({ id, saved: true });
  } catch (error) {
    console.error('Recommendation save failed:', error.code || error.name || 'database error');
    res.status(503).json({ message: 'Your recommendation could not be saved right now.' });
  }
});

app.post('/api/catalogue/admin/refresh', originGuard, async (req, res) => {
  const expected = process.env.CATALOGUE_ADMIN_TOKEN?.trim();
  const supplied = req.get('x-moneta-admin-token') || '';
  const authorized = Boolean(expected) && supplied.length === expected.length && crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(expected));
  if (!authorized) {
    return res.status(403).json({ message: 'Catalogue administrator access required.' });
  }
  try {
    await seedTrustedCatalogue();
    res.json({ refreshed: true });
  } catch (error) {
    console.error('Catalogue refresh failed:', error.code || error.name || 'database error');
    res.status(500).json({ message: 'Catalogue refresh failed.' });
  }
});

app.post('/api/auth/logout', originGuard, async (req, res) => {
  const token = readCookie(req, COOKIE_NAME);
  if (token) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await query('DELETE FROM moneta_sessions WHERE token_hash = $1', [tokenHash]).catch(() => {});
  }
  res.clearCookie(COOKIE_NAME, sessionCookieOptions());
  res.status(204).end();
});

app.use('/api', (_req, res) => res.status(404).json({ message: 'API route not found.' }));
app.use((error, _req, res, _next) => {
  if (error?.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid request body.' });
  console.error('Unhandled server error:', error.code || error.name || 'unknown error');
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

const catalogueColumns = {
  source_registry: ['id', 'authority', 'source_url', 'verification_status', 'last_verified_at', 'effective_from', 'notes'],
  government_schemes: ['id', 'name', 'scope', 'states_json', 'category', 'short_benefit', 'eligibility_json', 'deadline_text', 'apply_url', 'source_id', 'verification_status', 'last_verified_at'],
  insurance_products: ['id', 'provider_name', 'product_name', 'category', 'coverage_summary', 'premium_text', 'exclusions_text', 'waiting_period_text', 'eligibility_text', 'source_url', 'source_id', 'verification_status', 'last_verified_at'],
  savings_products: ['id', 'name', 'provider', 'product_type', 'rate_text', 'effective_date_text', 'min_investment_text', 'lock_in_text', 'tax_text', 'risk_text', 'withdrawal_text', 'source_url', 'source_id', 'verification_status', 'last_verified_at'],
  credit_cards: ['id', 'issuer', 'card_name', 'joining_fee_text', 'annual_fee_text', 'renewal_waiver_text', 'online_reward_rate', 'offline_reward_rate', 'monthly_cap_text', 'benefit_text', 'exclusions_text', 'income_requirement_text', 'apr_text', 'cash_advance_text', 'official_url', 'terms_url', 'source_id', 'verification_status', 'last_verified_at'],
};

function catalogueRow(table, row) {
  if (table === 'government_schemes') return { ...row, states_json: JSON.stringify(row.states || []), eligibility_json: JSON.stringify(row.eligibility || {}) };
  return row;
}

async function upsertCatalogueRow(table, rawRow) {
  const row = catalogueRow(table, rawRow);
  const columns = catalogueColumns[table];
  const values = columns.map((column) => row[column] ?? null);
  const placeholders = columns.map((_, index) => `$${index + 1}`).join(', ');
  const updates = columns.filter((column) => column !== 'id').map((column) => `${column} = EXCLUDED.${column}`).join(', ');
  await query(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders}) ON CONFLICT (id) DO UPDATE SET ${updates}`, values);
}

async function seedTrustedCatalogue() {
  const cataloguePath = path.join(__dirname, 'trusted-finance-catalogue.json');
  const catalogue = JSON.parse(fs.readFileSync(cataloguePath, 'utf8'));
  for (const row of catalogue.sources || []) await upsertCatalogueRow('source_registry', row);
  for (const table of ['government_schemes', 'insurance_products', 'savings_products', 'credit_cards']) {
    for (const row of catalogue[table] || []) await upsertCatalogueRow(table, row);
  }
}

async function start() {
  const schemaPath = path.join(__dirname, isSqlite ? 'schema.sqlite.sql' : 'schema.sql');
  if (isSqlite) {
    sqlite.exec(fs.readFileSync(schemaPath, 'utf8'));
    const columns = new Set(sqlite.prepare('PRAGMA table_info(moneta_users)').all().map((column) => column.name));
    for (const [name, type] of [['email', 'TEXT'], ['password_salt', 'TEXT'], ['password_hash', 'TEXT']]) {
      if (!columns.has(name)) sqlite.exec(`ALTER TABLE moneta_users ADD COLUMN ${name} ${type}`);
    }
    sqlite.exec('CREATE UNIQUE INDEX IF NOT EXISTS moneta_users_email_idx ON moneta_users (email) WHERE email IS NOT NULL');
  } else {
    await pool.query(fs.readFileSync(schemaPath, 'utf8'));
    await pool.query('CREATE UNIQUE INDEX IF NOT EXISTS moneta_users_email_idx ON moneta_users (email) WHERE email IS NOT NULL');
  }
  await seedTrustedCatalogue();
  app.listen(PORT, '0.0.0.0', () => console.log(`Moneta server listening on port ${PORT}`));
}

start().catch((error) => {
  console.error('Moneta server could not start:', error.message);
  process.exitCode = 1;
});
