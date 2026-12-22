import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DATA_DIR = path.join(process.cwd(), 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');
const ANALYTICS_FILE = path.join(DATA_DIR, 'analytics.json');

const DEFAULT_ANALYTICS = {
  totalViews: 0,
  uniqueVisitors: [],
  daily: {},
  recentVisits: []
};

function getAdminConfig() {
  const username = process.env.ADMIN_USER || 'mrxnexsus';
  const password = process.env.ADMIN_PASSWORD || 'abcd5678';
  const secret = process.env.ADMIN_SECRET || `${username}:${password}:nc-uns-session`;
  const token = crypto.createHmac('sha256', secret).update(`${username}:${password}`).digest('hex');
  return { username, password, token };
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf-8');
  const bufB = Buffer.from(String(b || ''), 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJson(filePath, fallback) {
  ensureDir();
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), 'utf-8');
    return structuredClone(fallback);
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return structuredClone(fallback);
  }
}

function writeJson(filePath, data) {
  ensureDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(body);
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1024 * 64) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function isAuthorized(req) {
  const { token } = getAdminConfig();
  const headerToken = req.headers['x-admin-token'];
  return typeof headerToken === 'string' && safeEqual(headerToken, token);
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || '-';
}

function summarizeUserAgent(ua = '') {
  const s = String(ua);
  const browser =
    s.includes('Edg/') ? 'Edge' :
    s.includes('Chrome/') ? 'Chrome' :
    s.includes('Firefox/') ? 'Firefox' :
    s.includes('Safari/') ? 'Safari' : 'Browser';
  const os =
    s.includes('Windows') ? 'Windows' :
    s.includes('Android') ? 'Android' :
    s.includes('iPhone') || s.includes('iPad') ? 'iOS' :
    s.includes('Mac OS') ? 'macOS' :
    s.includes('Linux') ? 'Linux' : 'Unknown OS';
  return `${browser} · ${os}`;
}

function buildAnalyticsSummary(analytics) {
  const today = new Date().toISOString().slice(0, 10);
  const todayBucket = analytics.daily?.[today] || { views: 0, visitors: [] };

  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const bucket = analytics.daily?.[d] || { views: 0, visitors: [] };
    last7Days.push({
      date: d,
      views: bucket.views || 0,
      unique: Array.isArray(bucket.visitors) ? bucket.visitors.length : 0
    });
  }

  return {
    totalViews: analytics.totalViews || 0,
    uniqueVisitorsCount: Array.isArray(analytics.uniqueVisitors) ? analytics.uniqueVisitors.length : 0,
    todayViews: todayBucket.views || 0,
    todayUniqueVisitors: Array.isArray(todayBucket.visitors) ? todayBucket.visitors.length : 0,
    last7Days,
    recentVisits: Array.isArray(analytics.recentVisits) ? analytics.recentVisits : []
  };
}

/**
 * Shared Connect/Express middleware for /api/history, /api/analytics, and /api/admin/verify.
 * Works identically in Vite dev server and Express production server.
 */
export async function historyMiddleware(req, res, next) {
  const rawUrl = req.url || '';
  const [pathname, queryString = ''] = rawUrl.split('?');

  if (pathname === '/api/admin/verify' && req.method === 'POST') {
    try {
      const raw = await readRequestBody(req);
      const body = raw ? JSON.parse(raw) : {};
      const { username, password, token } = getAdminConfig();
      if (safeEqual(body.username, username) && safeEqual(body.password, password)) {
        return sendJson(res, 200, { ok: true, token });
      }
      return sendJson(res, 401, { ok: false, message: 'Username atau password salah.' });
    } catch {
      return sendJson(res, 400, { ok: false, message: 'Request tidak valid.' });
    }
  }

  if (pathname === '/api/analytics/visit' && req.method === 'POST') {
    try {
      const raw = await readRequestBody(req);
      const body = raw ? JSON.parse(raw) : {};
      const analytics = readJson(ANALYTICS_FILE, DEFAULT_ANALYTICS);

      const ip = getClientIp(req);
      const ua = req.headers['user-agent'] || '';
      const rawVisitorId = String(body.visitorId || '').trim() || `${ip}|${ua}`;
      const visitorHash = crypto.createHash('sha256').update(rawVisitorId).digest('hex').slice(0, 16);
      const today = new Date().toISOString().slice(0, 10);

      analytics.totalViews = (analytics.totalViews || 0) + 1;
      if (!Array.isArray(analytics.uniqueVisitors)) analytics.uniqueVisitors = [];
      if (!analytics.uniqueVisitors.includes(visitorHash)) {
        analytics.uniqueVisitors.push(visitorHash);
      }

      if (!analytics.daily || typeof analytics.daily !== 'object') analytics.daily = {};
      if (!analytics.daily[today]) analytics.daily[today] = { views: 0, visitors: [] };
      analytics.daily[today].views += 1;
      if (!analytics.daily[today].visitors.includes(visitorHash)) {
        analytics.daily[today].visitors.push(visitorHash);
      }

      if (!Array.isArray(analytics.recentVisits)) analytics.recentVisits = [];
      analytics.recentVisits.unshift({
        id: crypto.randomUUID(),
        path: String(body.path || '/').slice(0, 100),
        device: summarizeUserAgent(ua),
        ip,
        createdAt: new Date().toISOString()
      });
      if (analytics.recentVisits.length > 100) {
        analytics.recentVisits = analytics.recentVisits.slice(0, 100);
      }

      writeJson(ANALYTICS_FILE, analytics);
      return sendJson(res, 200, { ok: true });
    } catch {
      return sendJson(res, 400, { ok: false });
    }
  }

  if (pathname === '/api/analytics') {
    if (!isAuthorized(req)) {
      return sendJson(res, 401, { message: 'Unauthorized' });
    }
    if (req.method === 'GET') {
      const analytics = readJson(ANALYTICS_FILE, DEFAULT_ANALYTICS);
      return sendJson(res, 200, buildAnalyticsSummary(analytics));
    }
    if (req.method === 'DELETE') {
      writeJson(ANALYTICS_FILE, DEFAULT_ANALYTICS);
      return sendJson(res, 200, buildAnalyticsSummary(DEFAULT_ANALYTICS));
    }
    return sendJson(res, 405, { message: 'Method not allowed' });
  }

  if (pathname !== '/api/history') {
    return next();
  }

  if (req.method === 'GET') {
    if (!isAuthorized(req)) {
      return sendJson(res, 401, { message: 'Unauthorized' });
    }
    const items = readJson(HISTORY_FILE, []);
    return sendJson(res, 200, { items: Array.isArray(items) ? items : [] });
  }

  if (req.method === 'POST') {
    try {
      const raw = await readRequestBody(req);
      const body = raw ? JSON.parse(raw) : {};
      const nim = String(body.nim || '').trim();
      const email = String(body.email || '').trim();
      const phoneNumber = String(body.phoneNumber || '').trim();

      if (!nim || !phoneNumber) {
        return sendJson(res, 400, { message: 'NIM dan nomor HP wajib diisi.' });
      }

      const existing = readJson(HISTORY_FILE, []);
      const items = Array.isArray(existing) ? existing : [];
      const entry = {
        id: crypto.randomUUID(),
        nim,
        email: email || '-',
        phoneNumber,
        createdAt: new Date().toISOString()
      };

      items.unshift(entry);
      writeJson(HISTORY_FILE, items);
      return sendJson(res, 201, { ok: true, item: entry });
    } catch {
      return sendJson(res, 400, { message: 'Gagal menyimpan history.' });
    }
  }

  if (req.method === 'DELETE') {
    if (!isAuthorized(req)) {
      return sendJson(res, 401, { message: 'Unauthorized' });
    }
    const params = new URLSearchParams(queryString);
    const id = params.get('id');

    if (id) {
      const existing = readJson(HISTORY_FILE, []);
      const filtered = (Array.isArray(existing) ? existing : []).filter((item) => item.id !== id);
      writeJson(HISTORY_FILE, filtered);
      return sendJson(res, 200, { ok: true, items: filtered });
    }

    writeJson(HISTORY_FILE, []);
    return sendJson(res, 200, { ok: true, items: [] });
  }

  return sendJson(res, 405, { message: 'Method not allowed' });
}
