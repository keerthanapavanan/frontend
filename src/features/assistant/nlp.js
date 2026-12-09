// Rule-based stand-ins for an AI model. Pure functions, no React.
// CONCERNS (carried over from the demo):
// - English-only keyword rules. Malayalam needs a model, and pdf.js often garbles legacy-font Malayalam PDFs.
// - Scanned PDFs and photos have no text. They need OCR (e.g. Tesseract.js) or a server-side step.
// - For real thapals, send the extracted text to a backend endpoint that calls an AI model and returns JSON.
//   Never put an API key in the browser.
import { AD_TYPES, DEPTS, SECTIONS } from '../../config/constants';

const DEPT_KEYWORDS = [
  [/public works|pwd/, 0], [/health/, 1], [/tourism/, 2], [/education/, 3],
  [/finance|budget/, 4], [/local self|panchayat|municipal/, 5], [/agricultur/, 6],
];
const REF_RE = /[A-Z]{2,}(?:\/[A-Za-z0-9.]+)+\/\d{4}/;
const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const toIso = s => { const [a, b, c] = s.split(/[.\/]/); return `${c}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`; };

// Keeps the three most informative sentences. May drop facts; see keyFacts().
export function summarize(T) {
  const protect = t => t.replace(/\b(No|Rs|Dt|Sri|Smt|Ref)\./g, '$1§');
  const restore = t => t.replace(/§/g, '.');
  const KW = /last date|invite|tender|notif|hereby|request|publish|with effect|must|apply|amount|exempt/i;
  const body = protect(T).replace(/^\s*Sir,|Yours faithfully,[\s\S]*$/g, '').replace(/\s+/g, ' ').trim();
  return body.split(/\.\s+(?=[A-Z])/)
    .map((s, i) => ({
      s: restore(s.replace(/\.$/, '')), i,
      v: (s.match(/\d/g) || []).length * 0.4 + (KW.test(s) ? 2 : 0) + (i === 0 ? 1 : 0) - (/kindly|urgent|reference to the above/i.test(s) ? 3 : 0),
    }))
    .sort((a, b) => b.v - a.v).slice(0, 3).sort((a, b) => a.i - b.i)
    .map(o => o.s + '.').join(' ');
}

// Builds a request draft from the text of a thapal.
export function parseThapal(T, file, defaultRef) {
  const q = T.toLowerCase();
  const ref = (T.match(REF_RE) || [''])[0];
  const type = /tender|\bbid\b/.test(q) ? 'Tender notice'
    : /g\.o\.|government order/.test(q) ? 'Government order (GO)'
    : /diary/.test(q) ? 'Diary entry'
    : /magazine/.test(q) ? 'Magazine insertion' : 'Newspaper advertisement';
  // Department: letterhead (first 400 chars) first, then the whole text.
  const dm = DEPT_KEYWORDS.find(([r]) => r.test(q.slice(0, 400))) || DEPT_KEYWORDS.find(([r]) => r.test(q));
  const pm = T.match(/(?:publish|appear|published|insert)[^.]{0,80}?(\d{1,2}[.\/]\d{1,2}[.\/]\d{4})/i);
  const med = [];
  if (/malayalam/.test(q)) med.push('Malayalam dailies');
  if (/english/.test(q)) med.push('English dailies');
  if (type === 'Magazine insertion') med.push('Magazines and periodicals');
  if (/gazette/.test(q)) med.push('Kerala Gazette');
  if (type === 'Diary entry') med.push('Government diary');
  const sj = (T.match(/(?:sub|subject)\s*[:\-]\s*(.+)/i) || [])[1];
  const text = T.trim() ? (dm ? DEPTS[dm[1]] + '\n' : '') + summarize(T) + (ref ? '\nRef: ' + ref : '') : '';
  return {
    sub: sj ? sj.trim() : file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
    ref: defaultRef, type, dept: dm ? dm[1] : -1,
    pri: /most urgent/.test(q) ? 'Most urgent' : /urgent|immediate/.test(q) ? 'Urgent' : 'Normal',
    d1: pm ? toIso(pm[1]) : '', d2: pm ? toIso(pm[1]) : '',
    med, text, file, src: T, editId: null,
  };
}

export function blankDraft(ref) {
  return { sub: '', ref, type: AD_TYPES[0], dept: -1, pri: 'Normal', d1: '', d2: '', med: [], text: '', file: null, src: '', editId: null };
}

export function missing(d) {
  const m = [];
  if (!d.sub.trim()) m.push('subject');
  if (d.dept < 0) m.push('department');
  if (!d.d1) m.push('publication date');
  else if (d.d2 && d.d2 < d.d1) m.push('publication date (end is before start)');
  if (!d.med.length) m.push('media category');
  if (!d.text.trim()) m.push('advertisement text');
  return m;
}

// Compares reference no., dates and amounts in the source letter with the advertisement text.
export function keyFacts(d) {
  if (!d.src) return null;
  const F = [...new Set([
    ...(d.src.match(new RegExp(REF_RE, 'g')) || []).slice(0, 1),
    ...(d.src.match(/\b\d{1,2}[.\/]\d{1,2}[.\/]\d{4}\b/g) || []),
    ...(d.src.match(/Rs\.\s?[\d,]+/g) || []),
  ])];
  if (!F.length) return null;
  const lost = F.filter(v => !d.text.includes(v));
  return { total: F.length, lost };
}

// Applies typed instructions ("priority urgent", "publish on 20.12.2026") to a draft.
// Returns the new draft and the list of fields that changed.
export function applyEdits(q, raw, draft) {
  const d = { ...draft, med: draft.med.slice() };
  const ch = [];
  const tx = raw.match(/\b(?:ad(?:vertisement)?\s*)?(?:text|content)\s*(?:is|:|to)\s*([\s\S]+)/i);
  if (tx) { d.text = tx[1].trim(); return { draft: d, changes: ['advertisement text'] }; }
  const ds = [...raw.matchAll(/(\d{1,2})(?:st|nd|rd|th)?[.\/\- ]+(\d{1,2}|[a-z]{3,9})[.\/\-, ]+(\d{4})/gi)]
    .map(m => {
      const mo = /^\d+$/.test(m[2]) ? +m[2] : MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1;
      return mo > 0 ? `${m[3]}-${String(mo).padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
    }).filter(Boolean);
  if (ds.length) { d.d1 = ds[0]; d.d2 = ds[1] || ds[0]; ch.push('publication dates'); }
  if (/most urgent/.test(q)) { d.pri = 'Most urgent'; ch.push('priority'); }
  else if (/urgent/.test(q)) { d.pri = 'Urgent'; ch.push('priority'); }
  else if (/priority.*normal|normal priority/.test(q)) { d.pri = 'Normal'; ch.push('priority'); }
  const ty = [[/tender/, 'Tender notice'], [/\bg\.?o\.?\b|government order/, 'Government order (GO)'], [/diary/, 'Diary entry'], [/magazine/, 'Magazine insertion'], [/newspaper/, 'Newspaper advertisement']].find(([r]) => r.test(q));
  if (ty && /type|make it|change|set it|as a/.test(q) && !/media|dailies/.test(q)) { d.type = ty[1]; ch.push('type'); }
  const md = [];
  if (/malayalam/.test(q)) md.push('Malayalam dailies');
  if (/english/.test(q)) md.push('English dailies');
  if (/gazette/.test(q)) md.push('Kerala Gazette');
  if (/media|dailies/.test(q)) {
    if (/magazine/.test(q)) md.push('Magazines and periodicals');
    if (/diary/.test(q)) md.push('Government diary');
  }
  if (md.length) { d.med = md; ch.push('media category'); }
  if (/department|dept/.test(q)) {
    const k = DEPT_KEYWORDS.find(([r]) => r.test(q));
    if (k) { d.dept = k[1]; ch.push('department'); }
  }
  const sj = raw.match(/(?:subject|title)\s*(?:is|:|to)\s*(.+)/i);
  if (sj) { d.sub = sj[1].trim(); ch.push('subject'); }
  return { draft: d, changes: ch };
}

// Finds who "send this to Anitha" or "forward to the accounts section" refers to.
// CONCERN: the first section with a name hit wins, so "Anitha and Meera" only picks the Print Section.
export function findTarget(q) {
  const ks = Object.keys(SECTIONS);
  for (const s of ks) {
    const us = SECTIONS[s].filter(u => {
      const first = u.replace(/^Dr\.\s*/, '').split(' ')[0].toLowerCase();
      return q.includes(first) || q.includes(u.toLowerCase());
    });
    if (us.length) return { s, us };
  }
  const a = [['print', 0], ['information officer', 1], ['officer', 1], ['account', 2], ['media cell', 3], ['records', 4]].find(([k]) => q.includes(k));
  if (!a) return null;
  const s = ks[a[1]];
  return /\ball\b|everyone|everybody/.test(q) ? { s, us: SECTIONS[s].slice() } : { s };
}
