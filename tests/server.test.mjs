import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { createServer } from '../server.mjs';
import { REPORTS, endpoint, csv } from '../public/reports.js';

async function listen(server) {
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  return `http://127.0.0.1:${server.address().port}`;
}
function close(server) { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); }

test('contratos: defaults, limites e parâmetros obrigatórios', () => {
  assert.equal(endpoint(REPORTS[0]), '/api/painel/especialidades');
  assert.equal(endpoint(REPORTS[2], 5), '/api/painel/ranking-carga?limite=5');
  assert.equal(endpoint(REPORTS[3], 7), '/api/painel/departamentos-descobertos?dia=7');
  assert.equal(endpoint(REPORTS[4], 2), '/api/painel/plantonistas-noturnos?minimo=2');
  for (const value of [0, 37, 1.5, '', 'abc']) assert.throws(() => endpoint(REPORTS[2], value));
  for (const value of [0, 8, undefined]) assert.throws(() => endpoint(REPORTS[3], value));
  assert.throws(() => endpoint(REPORTS[4], 0));
});
test('CSV mantém acentos, aspas e impede fórmulas em planilhas', () => {
  const result = csv([{ nome: 'João "Silva";teste' }, { nome: '=1+1' }], [['nome', 'Nome']]);
  assert.ok(result.startsWith('\uFEFF'));
  assert.ok(result.includes('João ""Silva"";teste'));
  assert.ok(result.includes("'=1+1"));
});
test('servidor entrega a interface, encaminha os seis GETs e preserva erros da API', async () => {
  const requests = [];
  const upstream = http.createServer((req, res) => {
    requests.push(req.url);
    res.setHeader('Content-Type', 'application/json');
    if (req.url.includes('dia=0')) { res.writeHead(400).end(JSON.stringify({ detail: 'Dia inválido' })); return; }
    res.end(JSON.stringify([{ teste: true }]));
  });
  const upstreamUrl = await listen(upstream);
  const app = createServer({ backendUrl: upstreamUrl });
  const base = await listen(app);
  try {
    const page = await fetch(base);
    assert.equal(page.status, 200); assert.match(await page.text(), /lang="pt-BR"/);
    for (const asset of ['styles.css', 'app.js', 'reports.js', 'favicon.svg']) assert.equal((await fetch(`${base}/${asset}`)).status, 200);
    for (const report of REPORTS) {
      const path = endpoint(report, report.filter?.value);
      const response = await fetch(base + path);
      assert.equal(response.status, 200); assert.deepEqual(await response.json(), [{ teste: true }]);
      assert.equal(requests.at(-1), path);
    }
    const invalid = await fetch(`${base}/api/painel/departamentos-descobertos?dia=0`);
    assert.equal(invalid.status, 400); assert.equal((await invalid.json()).detail, 'Dia inválido');
    assert.equal((await fetch(`${base}/api/alocacoes`)).status, 404);
    assert.equal((await fetch(`${base}/.env`)).status, 404);
    assert.equal((await fetch(`${base}/api/painel/dias`, { method: 'POST' })).status, 405);
    await close(upstream);
    const unavailable = await fetch(`${base}/api/painel/dias`);
    assert.equal(unavailable.status, 502); assert.match((await unavailable.json()).detail, /backend/);
  } finally { await close(app); if (upstream.listening) await close(upstream); }
});
