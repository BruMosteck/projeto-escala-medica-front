import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { REPORTS } from './public/reports.js';

const root = new URL('./public/', import.meta.url);
const assets = new Map([
  ['/', ['index.html', 'text/html']], ['/index.html', ['index.html', 'text/html']],
  ['/styles.css', ['styles.css', 'text/css']], ['/app.js', ['app.js', 'text/javascript']],
  ['/reports.js', ['reports.js', 'text/javascript']],
  ['/favicon.svg', ['favicon.svg', 'image/svg+xml']],
]);
const allowed = new Set(REPORTS.map(r => `/api/painel/${r.path}`));

export function createServer({ backendUrl = 'http://localhost:8081' } = {}) {
  const backend = new URL(backendUrl);
  if (!['http:', 'https:'].includes(backend.protocol) || backend.username || backend.password) {
    throw new Error('BACKEND_URL deve ser uma URL HTTP(S) sem credenciais.');
  }
  return http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    try {
      const url = new URL(req.url, 'http://localhost');
      if (req.method !== 'GET') {
        res.writeHead(405, { Allow: 'GET' }).end();
        return;
      }
      if (allowed.has(url.pathname)) {
        const upstream = await fetch(new URL(url.pathname + url.search, backend), {
          headers: { Accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(10000),
        });
        const body = await upstream.text();
        res.writeHead(upstream.status, {
          'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
        }).end(body);
        return;
      }
      const asset = assets.get(url.pathname);
      if (!asset) { res.writeHead(404).end('Não encontrado'); return; }
      const body = await readFile(new URL(asset[0], root));
      res.writeHead(200, { 'Content-Type': `${asset[1]}; charset=utf-8` }).end(body);
    } catch {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
        .end(JSON.stringify({ title: 'API indisponível', detail: 'Não foi possível consultar o backend. Verifique se a API está em execução e confira BACKEND_URL no arquivo .env.' }));
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 5173);
  const server = createServer({ backendUrl: process.env.BACKEND_URL });
  server.on('error', error => { console.error(error.message); process.exitCode = 1; });
  server.listen(port, '127.0.0.1', () => console.log(`Escala Médica: http://localhost:${port}`));
}
