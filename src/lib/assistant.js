export const GREETING =
  'Hello. I can explain this page and the approval steps. Try: “how do I attach a file?” or “who approves?”';

// Keyword-matched canned answers for the demo chatbot.
export function answer(text) {
  const q = text.toLowerCase();
  if (/attach|browse|file|upload/.test(q)) return 'Use Browse to pick the thapal file. Preview becomes active once a file is attached and opens it on the right side.';
  if (/preview/.test(q)) return 'Preview splits the screen in half. Images, PDFs and text files show in the browser. Other types stay attached but are not previewed.';
  if (/submit|forward|send/.test(q)) return 'Submit opens a window. Pick a section on the left, then tick the users on the right, and confirm with Submit.';
  if (/approv|officer/.test(q)) return 'The Information Officer approves the advertisement text before it goes to the media. Bills are verified afterwards by Accounts.';
  if (/type|dropdown|field/.test(q)) return 'Fields: reference no., advertisement type, issuing department, priority, publication start and end dates and media categories (select as many as needed), plus the advertisement text.';
  if (/bill|pay/.test(q)) return 'After release, the media bill is checked against the release order and, if it matches, approved for payment.';
  return 'I did not catch that. Ask about attaching files, preview, submit, approval or bills.';
}
