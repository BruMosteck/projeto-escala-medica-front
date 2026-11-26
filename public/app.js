import { DAYS, REPORTS, endpoint, csv } from './reports.js';
const $ = id => document.getElementById(id);
const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const filters = new Map();
let current, rows = [], controller, requestId = 0;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function format(value, type) {
  if (value === null || value === undefined) return '—';
  if (type === 'percent') return `${number.format(value)}%`;
  if (type === 'hours') return `${number.format(value)} h`;
  return typeof value === 'number' ? number.format(value) : String(value);
}
function renderFilter() {
  const form = $('filters');
  form.replaceChildren();
  const f = current.filter;
  if (!f) return;
  const label = element('label', f.label);
  label.htmlFor = 'filter-value';
  const input = element(f.key === 'dia' ? 'select' : 'input');
  input.id = 'filter-value'; input.name = f.key;
  if (f.key === 'dia') DAYS.forEach((day, i) => { const opt = element('option', day); opt.value = i + 1; input.append(opt); });
  else { input.type = 'number'; input.min = f.min; if (f.max) input.max = f.max; input.step = 1; input.required = true; }
  input.value = filters.get(current.id) ?? f.value;
  const button = element('button', 'Aplicar'); button.type = 'submit';
  form.append(label, input, button);
}
function renderSummary() {
  const cards = [['Registros na consulta', rows.length, 'Resultado atual']];
  if (current.columns.some(c => c[0] === 'horasAlocadas')) {
    cards.push(['Horas alocadas', `${number.format(rows.reduce((sum, row) => sum + Number(row.horasAlocadas || 0), 0))} h`, current.id === 'r3' ? 'Somente os médicos do ranking' : 'Total do relatório']);
  }
  if (current.id === 'r6' && rows.length) {
    const peak = rows.reduce((a, b) => Number(a.horasAlocadas) >= Number(b.horasAlocadas) ? a : b);
    cards.push(['Maior volume de horas', peak.dia, `${format(peak.horasAlocadas, 'hours')} alocadas`]);
  } else cards.push(['Relatório', current.id.toUpperCase(), 'Consulta de leitura']);
  $('summary').replaceChildren(...cards.map(([label, value, detail]) => {
    const card = element('div', undefined, 'metric');
    card.append(element('span', label), element('strong', String(value)), element('small', detail));
    return card;
  }));
}
function renderChart() {
  const chart = $('chart'); chart.replaceChildren(); chart.hidden = !current.chart || !rows.length;
  if (chart.hidden) return;
  const [label, key, title] = current.chart;
  chart.setAttribute('aria-label', `${title}. Valores completos na tabela abaixo.`);
  chart.append(element('h3', title));
  const max = Math.max(1, ...rows.map(row => Number(row[key]) || 0));
  rows.forEach(row => {
    const line = element('div', undefined, 'chart-row');
    const meter = element('meter'); meter.min = 0; meter.max = max; meter.value = Math.max(0, Number(row[key]) || 0);
    meter.setAttribute('aria-label', String(row[label]));
    line.append(element('span', String(row[label])), meter, element('b', format(row[key], key === 'percentualCarga' ? 'percent' : key === 'horasAlocadas' ? 'hours' : undefined)));
    chart.append(line);
  });
}
function renderRows() {
  const heading = element('tr');
  current.columns.forEach(([, title]) => { const th = element('th', title); th.scope = 'col'; heading.append(th); });
  $('thead').replaceChildren(heading);
  $('tbody').replaceChildren(...rows.map(row => {
    const tr = element('tr'); current.columns.forEach(([key, , type]) => tr.append(element('td', format(row[key], type)))); return tr;
  }));
  $('caption').textContent = current.title;
  $('count').textContent = `${rows.length} ${rows.length === 1 ? 'registro' : 'registros'}`;
  $('export').disabled = !rows.length;
  renderSummary(); renderChart();
}
async function load() {
  controller?.abort(); controller = new AbortController();
  const seq = ++requestId;
  rows = []; renderRows();
  $('summary').replaceChildren();
  $('feedback').textContent = 'Consultando a escala…'; $('feedback').className = 'feedback';
  $('connection').textContent = 'Consultando API'; $('connection').className = 'status';
  $('updated').textContent = 'Consulta em andamento';
  $('table-wrap').setAttribute('aria-busy', 'true');
  try {
    const value = current.filter ? $('filter-value').value : undefined;
    const url = endpoint(current, value);
    if (current.filter) filters.set(current.id, value);
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || data.title || `Erro HTTP ${response.status}`);
    if (!Array.isArray(data) || data.some(row => !row || typeof row !== 'object' || Array.isArray(row) || current.columns.some(([key]) => !(key in row)))) throw new Error('A API devolveu um formato diferente do contrato deste relatório.');
    if (seq !== requestId) return;
    rows = data; renderRows();
    $('feedback').textContent = rows.length ? '' : current.empty || 'Nenhum resultado para os filtros informados.';
    $('connection').textContent = 'API conectada'; $('connection').className = 'status online';
    $('updated').textContent = `Atualizado às ${new Date().toLocaleTimeString('pt-BR')}`;
  } catch (error) {
    if (seq !== requestId || error.name === 'AbortError') return;
    $('feedback').textContent = error.message; $('feedback').className = 'feedback error';
    $('connection').textContent = 'Falha na consulta'; $('connection').className = 'status offline';
    $('updated').textContent = 'A consulta não foi concluída';
  } finally { if (seq === requestId) $('table-wrap').setAttribute('aria-busy', 'false'); }
}
function navigate() {
  current = REPORTS.find(r => `#${r.id}` === location.hash) || REPORTS[5];
  $('title').textContent = current.title; document.title = `${current.title} | Escala Médica`;
  $('description').textContent = current.description; $('note').textContent = current.note;
  $('report-code').textContent = current.id.toUpperCase();
  for (const link of $('navigation').children) {
    if (link.hash === `#${current.id}`) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  }
  renderFilter(); load();
}
const order = [REPORTS[5], ...REPORTS.slice(0, 5)];
order.forEach(report => {
  const link = element('a'); link.href = `#${report.id}`;
  link.append(element('span', report.id.toUpperCase(), 'nav-code'), document.createTextNode(report.name));
  $('navigation').append(link);
});
$('refresh').addEventListener('click', load);
$('filters').addEventListener('submit', event => { event.preventDefault(); load(); });
$('export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([csv(rows, current.columns)], { type: 'text/csv;charset=utf-8' }));
  const link = element('a'); link.href = url; link.download = `escala-medica-${current.id}.csv`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
addEventListener('hashchange', navigate); navigate();
