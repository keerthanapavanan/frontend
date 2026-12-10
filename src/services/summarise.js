// Local, extractive summary of extracted file text: picks the sentences that carry the
// most frequent content words and pulls out dates, amounts and reference numbers.
// Runs in the browser with no AI service; swap `summarise` for an API call later if needed.

const STOP = new Set(('a an the and or but of to in on for with by at from as is are was were be been being this that these ' +
  'those it its into than then there their which who whom will shall may can not no such any all each per under over about ' +
  'after before above below between also has have had do does did our your we you they he she them his her shall should would')
  .split(' '));

const words = s => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];

export function splitSentences(text) {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?।])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 25);
}

function pickSentences(text, max) {
  const sents = splitSentences(text);
  if (sents.length <= max) return sents;
  const freq = new Map();
  sents.forEach(s => words(s).forEach(w => { if (w.length > 2 && !STOP.has(w)) freq.set(w, (freq.get(w) || 0) + 1); }));
  const scored = sents.map((s, i) => {
    const ws = words(s).filter(w => freq.has(w));
    const score = ws.reduce((a, w) => a + freq.get(w), 0) / Math.sqrt(Math.max(ws.length, 1)) + (i === 0 ? 2 : 0);
    return { i, s, score };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, max).sort((a, b) => a.i - b.i).map(x => x.s);
}

const uniq = (arr, n = 6) => [...new Set(arr.map(x => x.trim()))].slice(0, n);
const MONTHS = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec';

function keyFacts(text) {
  const dates = [
    ...(text.match(/\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b/g) || []),
    ...(text.match(new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS})[a-z]*\\.?,?\\s+\\d{4}\\b`, 'gi')) || []),
  ];
  const amounts = text.match(/(?:₹|Rs\.?|INR)\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:lakh|lakhs|crore|crores))?/gi) || [];
  const refs = text.match(/\b[A-Z]{2,}(?:[/-][A-Z0-9]+){2,}\b/g) || [];
  return [
    { label: 'Dates', values: uniq(dates) },
    { label: 'Amounts', values: uniq(amounts) },
    { label: 'Reference numbers', values: uniq(refs) },
  ].filter(f => f.values.length);
}

// -> { summary: string[], facts: [{label, values[]}], wordCount }
export function summarise(text, maxSentences = 5) {
  return { summary: pickSentences(text, maxSentences), facts: keyFacts(text), wordCount: words(text).length };
}
