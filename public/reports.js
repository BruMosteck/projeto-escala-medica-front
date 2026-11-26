export const DAYS = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'];
export const REPORTS = [
  { id: 'r1', name: 'Especialidades', title: 'Horas por especialidade', path: 'especialidades',
    description: 'Distribuição das horas da semana e participação dos médicos em cada especialidade.',
    note: 'Inclui especialidades sem plantões. Médicos distintos; horas somadas por alocação.',
    columns: [['especialidade', 'Especialidade'], ['medicos', 'Cadastrados'], ['medicosEscalados', 'Escalados'], ['horasAlocadas', 'Horas', 'hours']], chart: ['especialidade', 'horasAlocadas', 'Horas alocadas por especialidade'] },
  { id: 'r2', name: 'Prédios', title: 'Movimento por prédio', path: 'predios',
    description: 'Departamentos, plantões e horas de atendimento em cada prédio do hospital.',
    note: 'Um médico pode atuar em mais de um prédio. Somar os médicos dos prédios não representa pessoas únicas no hospital.',
    columns: [['predio', 'Prédio'], ['departamentos', 'Departamentos'], ['plantoes', 'Plantões'], ['medicos', 'Médicos'], ['horasAlocadas', 'Horas', 'hours']], chart: ['predio', 'horasAlocadas', 'Horas alocadas por prédio'] },
  { id: 'r3', name: 'Uso da carga', title: 'Ranking de uso da carga', path: 'ranking-carga',
    description: 'Profissionais escalados com maior percentual de utilização da carga semanal.',
    note: 'Ordem: percentual decrescente, horas decrescentes e nome crescente. O percentual é calculado pelo backend.',
    filter: { key: 'limite', label: 'Quantidade de médicos', min: 1, max: 36, value: 5 },
    columns: [['medico', 'Médico'], ['especialidade', 'Especialidade'], ['regime', 'Regime'], ['horasAlocadas', 'Horas', 'hours'], ['cargaSemanal', 'Carga semanal', 'hours'], ['percentualCarga', 'Utilização', 'percent']], chart: ['medico', 'percentualCarga', 'Utilização da carga semanal (%)'] },
  { id: 'r4', name: 'Sem cobertura', title: 'Departamentos descobertos', path: 'departamentos-descobertos',
    description: 'Departamentos sem nenhum médico escalado no dia selecionado.',
    note: 'Qualquer plantão no dia já representa cobertura, independentemente do turno. A lista segue a ordem de prédio e departamento.',
    filter: { key: 'dia', label: 'Dia da semana', value: 7 },
    empty: 'Todos os departamentos têm pelo menos um médico escalado neste dia.',
    columns: [['idDepartamento', 'ID'], ['departamento', 'Departamento'], ['predio', 'Prédio']] },
  { id: 'r5', name: 'Plantões noturnos', title: 'Plantonistas noturnos', path: 'plantonistas-noturnos',
    description: 'Médicos que atingiram o mínimo de plantões no turno Noite durante a semana.',
    note: 'Cada alocação no turno Noite conta como um plantão. Ordem: mais noites primeiro e nome crescente.',
    filter: { key: 'minimo', label: 'Mínimo de noites', min: 1, value: 2 },
    columns: [['medico', 'Médico'], ['especialidade', 'Especialidade'], ['noites', 'Noites']], chart: ['medico', 'noites', 'Plantões noturnos por médico'] },
  { id: 'r6', name: 'Resumo semanal', title: 'Retrato de cada dia', path: 'dias',
    description: 'Acompanhe a distribuição dos profissionais, departamentos e horas nos sete dias da semana.',
    note: 'Dias sem escala aparecem com zero. Um profissional pode aparecer em vários dias; as contagens diárias não devem ser somadas como pessoas únicas.',
    columns: [['dia', 'Dia'], ['medicos', 'Médicos'], ['departamentos', 'Departamentos'], ['horasAlocadas', 'Horas', 'hours']], chart: ['dia', 'horasAlocadas', 'Horas alocadas por dia'] },
];

export function endpoint(report, value) {
  const base = `/api/painel/${report.path}`;
  if (!report.filter) return base;
  const f = report.filter;
  const n = Number(value);
  const min = f.key === 'dia' ? 1 : f.min;
  const max = f.key === 'dia' ? 7 : f.max;
  if (!Number.isSafeInteger(n) || n < min || (max !== undefined && n > max)) {
    throw new Error(`${f.label}: informe um número inteiro ${max ? `entre ${min} e ${max}` : `a partir de ${min}`}.`);
  }
  return `${base}?${new URLSearchParams({ [f.key]: n })}`;
}

export function csv(rows, columns) {
  const cell = value => {
    let str = String(value ?? '');
    if (/^[\s]*[=+@-]/.test(str)) str = `'${str}`;
    return `"${str.replaceAll('"', '""')}"`;
  };
  return '\uFEFF' + [columns.map(c => cell(c[1])).join(';'), ...rows.map(row => columns.map(c => cell(row[c[0]])).join(';'))].join('\r\n');
}
