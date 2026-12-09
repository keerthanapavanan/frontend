export const escapeHtml = s =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Plain text (paragraphs separated by blank lines) -> editor HTML.
export const textToHtml = t =>
  t ? t.split(/\n\n+/).map(p => '<p>' + escapeHtml(p).replace(/\n/g, '<br>') + '</p>').join('') : '';

// Editor HTML -> plain text, one paragraph or list item per line.
export function htmlToText(h) {
  const b = new DOMParser().parseFromString(h || '', 'text/html').body;
  const ps = b.querySelectorAll('p,li');
  return ps.length ? [...ps].map(p => p.textContent).join('\n') : b.textContent;
}
