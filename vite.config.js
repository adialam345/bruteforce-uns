import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { historyMiddleware } from './historyMiddleware.js'

const historyPlugin = () => ({
  name: 'local-history-api',
  configureServer(server) {
    server.middlewares.use(historyMiddleware);
  }
});

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), historyPlugin()],
  build: {
    target: 'esnext'
  },
  server: {
    proxy: {
      '/api-local-pddikti': {
        target: 'http://127.0.0.1:5001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-local-pddikti/, '')
      },
      '/api-pddikti': {
        target: 'https://api-pddikti.ridwaanhall.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-pddikti/, '')
      },
      '/uns-site': {
        target: 'https://profil.uns.ac.id',
        changeOrigin: true,
        secure: false, // Sometimes needed for SSL with proxies
        rewrite: (path) => path.replace(/^\/uns-site/, ''),
        cookieDomainRewrite: {
          "profil.uns.ac.id": "" // Rewrite to current domain (localhost)
        },
        configure: (proxy, _options) => {
          proxy.on('proxyReq', (proxyReq, req, _res) => {
            proxyReq.setHeader('Origin', 'https://profil.uns.ac.id');
            // Dynamically set referer based on path if needed
            if (req.url.includes('lupaPassword')) {
              proxyReq.setHeader('Referer', 'https://profil.uns.ac.id/site/lupaPassword');
            } else {
              proxyReq.setHeader('Referer', 'https://profil.uns.ac.id/site');
            }
            proxyReq.setHeader('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
          });
          proxy.on('proxyRes', (proxyRes, req, res) => {
            // Remove security headers
            delete proxyRes.headers['x-frame-options'];
            delete proxyRes.headers['content-security-policy'];

            // Rewrite Location header to keep redirects within the proxy
            if (proxyRes.headers['location']) {
              // Replace the absolute upstream URL with the proxy path
              // Handles site, site/lupaPassword, etc.
              proxyRes.headers['location'] = proxyRes.headers['location'].replace('https://profil.uns.ac.id', '/uns-site');
            }

            // Fix set-cookie to be compatible with localhost http
            const cookies = proxyRes.headers['set-cookie'];
            if (cookies) {
              const newCookies = cookies.map(cookie =>
                cookie.replace(/; Secure/gi, '')
                  .replace(/; SameSite=None/gi, '; SameSite=Lax')
              );
              proxyRes.headers['set-cookie'] = newCookies;
            }
          });
        }
      }
    }
  }
})
