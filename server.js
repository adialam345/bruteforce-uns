import express from 'express';
import httpProxy from 'http-proxy';
import https from 'https';
import path from 'path';
import { fileURLToPath } from 'url';
import { historyMiddleware } from './historyMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

const httpsAgent = new https.Agent({
  keepAlive: true,
  rejectUnauthorized: false
});

const proxy = httpProxy.createProxyServer({
  target: 'https://profil.uns.ac.id',
  changeOrigin: true,
  secure: false,
  agent: httpsAgent,
  proxyTimeout: 15000,
  timeout: 15000,
  cookieDomainRewrite: {
    'profil.uns.ac.id': ''
  }
});

proxy.on('proxyReq', (proxyReq, req) => {
  proxyReq.setHeader('Origin', 'https://profil.uns.ac.id');
  if (req.url && req.url.includes('lupaPassword')) {
    proxyReq.setHeader('Referer', 'https://profil.uns.ac.id/site/lupaPassword');
  } else {
    proxyReq.setHeader('Referer', 'https://profil.uns.ac.id/site');
  }
  proxyReq.setHeader(
    'User-Agent',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  );
});

proxy.on('proxyRes', (proxyRes, req) => {
  console.log(`[PROXY] ${req.method} ${req.url} -> ${proxyRes.statusCode}`);
  delete proxyRes.headers['x-frame-options'];
  delete proxyRes.headers['content-security-policy'];

  if (proxyRes.headers['location']) {
    proxyRes.headers['location'] = proxyRes.headers['location'].replace(
      'https://profil.uns.ac.id',
      '/uns-site'
    );
  }

  const cookies = proxyRes.headers['set-cookie'];
  if (cookies) {
    proxyRes.headers['set-cookie'] = cookies.map((cookie) =>
      cookie
        .replace(/; Secure/gi, '')
        .replace(/; SameSite=None/gi, '; SameSite=Lax')
    );
  }
});

proxy.on('error', (err, req, res) => {
  console.error(`[PROXY ERROR] ${req?.url}:`, err.code || '', err.message);
  if (res && !res.headersSent) {
    res.status(502).json({ error: 'Upstream proxy error', detail: err.message });
  }
});

app.use(historyMiddleware);

app.use('/uns-site', (req, res) => {
  if (!req.url) req.url = '/';
  proxy.web(req, res);
});

const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));

app.use((_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[SERVER] Running on http://0.0.0.0:${PORT}`);
});

