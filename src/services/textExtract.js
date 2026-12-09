// Reads text out of an attached file in the browser. pdf.js and mammoth are loaded
// on demand so they stay out of the main bundle.
export const fileKind = f => {
  const n = f.name.toLowerCase();
  if (/^text\//.test(f.type) || /\.(txt|md|csv)$/.test(n)) return 'text';
  if (f.type === 'application/pdf' || n.endsWith('.pdf')) return 'pdf';
  if (n.endsWith('.docx')) return 'docx';
  return null;
};

export const EXTRACT_LABEL = { pdf: 'Reading PDF...', docx: 'Reading Word file...', text: 'Reading text...' };
export const UNSUPPORTED_MSG = 'Text extraction works for PDF, Word (.docx) and text files. Images need OCR.';

async function readPdf(file) {
  const pdfjs = await import('pdfjs-dist');
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  let t = '';
  for (let p = 1; p <= doc.numPages; p++) {
    const c = await (await doc.getPage(p)).getTextContent();
    t += c.items.map(i => i.str + (i.hasEOL ? '\n' : ' ')).join('') + '\n\n';
  }
  return t;
}

async function readDocx(file) {
  const mammoth = (await import('mammoth/mammoth.browser.js')).default;
  return (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
}

const tidy = t => t.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

// Resolves to cleaned text ('' if the file has none). Throws on unsupported or unreadable files.
export async function extractText(file) {
  const kind = fileKind(file);
  if (kind === 'text') return tidy(await file.text());
  if (kind === 'pdf') return tidy(await readPdf(file));
  if (kind === 'docx') return tidy(await readDocx(file));
  throw new Error('unsupported');
}
