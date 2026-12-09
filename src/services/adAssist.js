// Writing help for the advertisement body, shared by Standard and Assistant modes.
import { summariseWithAi } from '../api/assist';
import { summaryTaskFor } from '../config/aiTasks';
import { summarize as quickSummary } from '../features/assistant/nlp';
import { extractText } from './textExtract';

// Summarises with the AI backend, using the rule set for the advertisement type (config/aiTasks.js). If that fails (no key, network, quota), falls back to the
// quick on-device summary so the button still does something, and says which one was used.
// Resolves to { text, source: 'ai' | 'quick', reason? }.
export async function summariseAd(text, context = {}) {
  const input = (text || '').trim();
  if (!input) throw new Error('There is nothing to summarise yet. Type the text or attach the thapal.');
  try {
    const task = context.task || summaryTaskFor(context.advertisementType);
    const out = (await summariseWithAi({ ...context, task, text: input })).trim();
    if (out) return { text: out, source: 'ai' };
    throw new Error('The AI returned an empty summary');
  } catch (e) {
    const out = quickSummary(input).trim();
    if (!out) throw new Error('That text is too short to summarise.');
    return { text: out, source: 'quick', reason: e.message };
  }
}

// Plain text of an attached letter ('' when it has none or cannot be read).
export async function letterText(file) {
  if (!file) return '';
  try { return (await extractText(file)).trim(); } catch { return ''; }
}

export const assistStatus = r => (r.source === 'ai'
  ? 'Summarised with AI. Please review it before saving.'
  : `AI summary unavailable (${shorten(r.reason)}), so a quick summary was used. Please review it.`);

const shorten = s => {
  const t = String(s || 'unknown error').split('\n')[0];
  return t.length > 90 ? t.slice(0, 87) + '...' : t;
};
