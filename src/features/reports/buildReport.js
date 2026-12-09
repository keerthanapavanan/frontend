import { DEPTS } from '../../config/constants';
import { fmtDate, today } from '../../utils/format';
import { FIELD, FIELDS } from './reportFields';

// A report is plain data that ReportView renders and toCsv exports:
// { title, subtitle, narrative: string[], summary: [{label, lines[]}], columns: FIELD[], groups: [{title?, rows[]}], empty? }

const byRecDesc = (a, b) => (b.rec || '').localeCompare(a.rec || '') || (b.id ?? 0) - (a.id ?? 0);

function count(values) {
  const m = new Map();
  values.forEach(v => { const k = v || 'Not set'; m.set(k, (m.get(k) || 0) + 1); });
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
const countLines = pairs => pairs.map(([k, n]) => `${k}: ${n}`);

function range(values) {
  const v = values.filter(Boolean).sort();
  if (!v.length) return 'Not set';
  return v[0] === v[v.length - 1] ? fmtDate(v[0]) : `${fmtDate(v[0])} – ${fmtDate(v[v.length - 1])}`;
}

// Summary lines for one column, chosen by the column's kind.
export function summariseField(f, rows) {
  if (f.kind === 'cat') return countLines(count(rows.map(f.get)));
  if (f.kind === 'list') return countLines(count(rows.flatMap(r => (f.list(r).length ? f.list(r) : ['']))));
  if (f.kind === 'date') {
    const missing = rows.filter(r => !f.raw(r)).length;
    return [`Range: ${range(rows.map(f.raw))}`, ...(missing ? [`Not set: ${missing}`] : [])];
  }
  const filled = rows.filter(r => String(f.get(r) || '').trim()).length;
  return [`Filled in: ${filled} of ${rows.length}`];
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Short written overview of all submitted files.
function narrative(rows) {
  if (!rows.length) return [];
  const lines = [`${plural(rows.length, 'submitted file')}, received ${range(rows.map(r => r.rec))}.`];
  const depts = count(rows.map(FIELD.dept.get));
  const [topDept, deptN] = depts[0];
  if (topDept !== 'Not set' && (depts.length === 1 || deptN > depts[1][1])) lines.push(`Most requests came from ${topDept} (${deptN}).`);
  const urgent = rows.filter(r => r.pri === 'Urgent' || r.pri === 'Most urgent').length;
  lines.push(`${plural(urgent, 'request')} marked Urgent or Most urgent.`);
  const now = today();
  const upcoming = rows.filter(r => r.d1 && r.d1 >= now).length;
  lines.push(`Publication period: ${range(rows.flatMap(r => [r.d1, r.d2]))}. ${upcoming} still to start.`);
  const media = count(rows.flatMap(r => r.med || []))[0];
  if (media) lines.push(`Most used media: ${media[0]} (${media[1]}).`);
  return lines;
}

const overviewSections = rows =>
  ['dept', 'type', 'pri', 'med'].map(k => ({ label: FIELD[k].label, lines: summariseField(FIELD[k], rows) }));

function groupBy(rows, keyOf, sortKeys = (a, b) => a.localeCompare(b)) {
  const m = new Map();
  rows.forEach(r => { const k = keyOf(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); });
  return [...m.keys()].sort(sortKeys).map(k => ({ title: k, rows: m.get(k) }));
}

const monthOf = d => (d ? new Date(d).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '');

export const TEMPLATES = [
  {
    key: 'register',
    name: 'Submitted files register',
    description: 'Every submitted file with all fields, newest first.',
    groups: rows => [{ rows: [...rows].sort(byRecDesc) }],
  },
  {
    key: 'department',
    name: 'Department-wise report',
    description: 'All fields, grouped by issuing department with a count for each.',
    groups: rows => groupBy([...rows].sort(byRecDesc), r => DEPTS[r.dept] ?? 'Department not set'),
  },
  {
    key: 'schedule',
    name: 'Publication schedule',
    description: 'All fields, ordered by publication date and grouped by month.',
    groups: rows => {
      const sorted = [...rows].sort((a, b) => (a.d1 || '9999').localeCompare(b.d1 || '9999'));
      const order = [...new Set(sorted.map(r => monthOf(r.d1) || 'Publication date not set'))];
      return groupBy(sorted, r => monthOf(r.d1) || 'Publication date not set', (a, b) => order.indexOf(a) - order.indexOf(b));
    },
  },
];

const EMPTY = 'There are no submitted files yet. Submit a request and it will appear in reports.';
const subtitle = rows => `Generated ${new Date().toLocaleString('en-IN')} · ${plural(rows.length, 'submitted file')}`;

// spec: { kind: 'template', key } | { kind: 'summary' } | { kind: 'custom', keys: string[] }
export function buildReport(spec, rows) {
  const base = { subtitle: subtitle(rows), empty: rows.length ? null : EMPTY };
  if (spec.kind === 'template') {
    const t = TEMPLATES.find(x => x.key === spec.key);
    return { ...base, title: t.name, narrative: [], summary: overviewSections(rows), columns: FIELDS, groups: t.groups(rows) };
  }
  if (spec.kind === 'summary') {
    return { ...base, title: 'Report summary · submitted files', narrative: narrative(rows), summary: overviewSections(rows), columns: [], groups: [] };
  }
  const columns = spec.keys.map(k => FIELD[k]);
  return {
    ...base,
    title: `Custom report · ${columns.map(c => c.label).join(', ')}`,
    narrative: rows.length ? [`${plural(rows.length, 'submitted file')}. Summary of the columns you asked for:`] : [],
    summary: columns.map(f => ({ label: f.label, lines: summariseField(f, rows) })),
    columns,
    groups: [{ rows: [...rows].sort(byRecDesc) }],
  };
}

export function toCsv(report) {
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = report.groups.flatMap(g => g.rows);
  return [report.columns.map(c => esc(c.label)).join(','), ...rows.map(r => report.columns.map(c => esc(c.get(r))).join(','))].join('\r\n');
}
