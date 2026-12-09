import { DEPTS } from '../../config/constants';
import { fmtDate } from '../../utils/format';
import { htmlToText } from '../../utils/text';

const date = v => (v ? fmtDate(v) : '');

// Every column a report can show. `kind` decides how the column is summarised:
// cat = counted by value, list = each value counted, date = range, text/longtext = how many are filled in.
export const FIELDS = [
  { key: 'sub', label: 'Subject', aliases: ['subject', 'title'], kind: 'text', get: x => x.sub },
  { key: 'ref', label: 'Reference no.', aliases: ['reference', 'reference number', 'ref', 'ref no'], kind: 'text', get: x => x.ref },
  { key: 'dept', label: 'Department', aliases: ['department', 'dept', 'issuing department'], kind: 'cat', get: x => DEPTS[x.dept] ?? '' },
  { key: 'type', label: 'Advertisement type', aliases: ['type', 'ad type', 'advertisement type'], kind: 'cat', get: x => x.type },
  { key: 'rec', label: 'Received', aliases: ['received', 'received on', 'received date', 'date received'], kind: 'date', raw: x => x.rec, get: x => date(x.rec) },
  { key: 'pri', label: 'Priority', aliases: ['priority', 'urgency'], kind: 'cat', get: x => x.pri },
  { key: 'status', label: 'Status', aliases: ['status'], kind: 'cat', get: x => x.status },
  { key: 'd1', label: 'Publication from', aliases: ['publication from', 'publication start', 'start date', 'from date'], kind: 'date', raw: x => x.d1, get: x => date(x.d1) },
  { key: 'd2', label: 'Publication to', aliases: ['publication to', 'publication end', 'end date', 'to date'], kind: 'date', raw: x => x.d2, get: x => date(x.d2) },
  { key: 'med', label: 'Media category', aliases: ['media', 'media category', 'medium'], kind: 'list', list: x => x.med || [], get: x => (x.med || []).join(', ') },
  { key: 'to', label: 'Forwarded to', aliases: ['forwarded to', 'forwarded', 'assignee', 'assigned to'], kind: 'text', get: x => x.to },
  { key: 'doc', label: 'Attachment', aliases: ['attachment', 'document', 'file'], kind: 'text', get: x => x.file?.name || x.docName || '' },
  { key: 'text', label: 'Advertisement text', aliases: ['advertisement text', 'ad text', 'text', 'content'], kind: 'longtext', get: x => htmlToText(x.html).trim() },
];
export const FIELD = Object.fromEntries(FIELDS.map(f => [f.key, f]));

const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ');
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FILLER = new Set(('show me give generate create make build a an the report reports summary summarise summarize with and of ' +
  'for by on based column columns field fields please include including list table only also using in want need i get').split(' '));

// Finds column names in free text ("subject, department and priority").
// -> { fields: FIELD[] in the order typed, unknown: string[] words that matched nothing }
export function matchColumns(input) {
  let s = ` ${norm(input)} `;
  if (/\b(all|every)( the)? (columns|fields)\b/.test(s) || s.trim() === 'all') return { fields: FIELDS, unknown: [] };

  const aliases = FIELDS
    .flatMap(f => [norm(f.label).trim(), ...f.aliases].map(a => ({ a, f })))
    .sort((x, y) => y.a.length - x.a.length); // longest first, so "publication from" wins over "from"
  const hits = [];
  for (const { a, f } of aliases) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(a)}(?![\\p{L}\\p{N}])`, 'gu');
    s = s.replace(re, (m, pos) => { hits.push({ f, pos }); return ' '.repeat(m.length); });
  }
  const seen = new Set();
  const fields = hits.sort((a, b) => a.pos - b.pos).map(h => h.f).filter(f => !seen.has(f.key) && seen.add(f.key));
  const unknown = s.split(' ').filter(w => w && !FILLER.has(w));
  return { fields, unknown };
}
