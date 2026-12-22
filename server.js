import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { historyMiddleware } from './historyMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const UPSTREAM_ORIGIN = 'https://profil.uns.ac.id';

app.use(historyMiddleware);

app.use('/uns-site', express.raw({ type: '*/*', limit: '2mb' }), async (req, res) => {
  const targetPath = req.url || '/';
  const targetUrl = `${UPSTREAM_ORIGIN}${targetPath}`;

  try {
    const headers = {
      Origin: UPSTREAM_ORIGIN,
      Referer: targetPath.includes('lupaPassword')
        ? `${UPSTREAM_ORIGIN}/site/lupaPassword`
        : `${UPSTREAM_ORIGIN}/site`,
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: req.headers.accept || 'text/html,application/xhtml+xml,application/xml;q=0.9,image/*,*/*;q=0.8'
    };

    if (req.headers.cookie) {
      headers.Cookie = req.headers.cookie;
    }
    if (req.headers['content-type']) {
      headers['Content-Type'] = req.headers['content-type'];
    }

    const hasBody = req.method !== 'GET' && req.method !== 'HEAD' && Buffer.isBuffer(req.body) && req.body.length > 0;

    const upstreamRes = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: hasBody ? req.body : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(15000)
    });

    console.log(`[PROXY] ${req.method} ${targetPath} -> ${upstreamRes.status}`);

    const contentType = upstreamRes.headers.get('content-type');
    if (contentType) {
      // Serve HTML from /uns-site as text/plain so Cloudflare Email Obfuscation
      // does not rewrite student emails into "[email protected]" before DOMParser reads them.
      if (contentType.toLowerCase().includes('text/html')) {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      } else {
        res.setHeader('Content-Type', contentType);
      }
    }

    const location = upstreamRes.headers.get('location');
    if (location) {
      res.setHeader(
        'Location',
        location.replace(/^https?:\/\/profil\.uns\.ac\.id/i, '/uns-site')
      );
    }

    const setCookies =
      typeof upstreamRes.headers.getSetCookie === 'function'
        ? upstreamRes.headers.getSetCookie()
        : [];
    if (setCookies.length > 0) {
      res.setHeader(
        'Set-Cookie',
        setCookies.map((cookie) =>
          cookie
            .replace(/;\s*Domain=[^;]+/gi, '')
            .replace(/;\s*Secure/gi, '')
            .replace(/;\s*SameSite=None/gi, '; SameSite=Lax')
        )
      );
    }

    const buffer = Buffer.from(await upstreamRes.arrayBuffer());
    return res.status(upstreamRes.status).send(buffer);
  } catch (err) {
    console.error(`[PROXY ERROR] ${targetPath}:`, err?.cause?.code || err?.code || '', err.message);
    if (!res.headersSent) {
      return res.status(502).json({
        error: 'Upstream proxy error',
        detail: err?.cause?.message || err.message
      });
    }
  }
});

const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));

app.use((_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[SERVER] Running on http://0.0.0.0:${PORT}`);
});
