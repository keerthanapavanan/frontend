import { request } from './client';

// AI rewrite of letter text into advertisement copy. `task` selects the rule set in the
// backend's ai-instructions.yml (e.g. tender-summary). Pass `texts` for multi-document tasks.
export const summariseWithAi = ({ task, text, texts, notes, department, advertisementType }) =>
  request(`/assist/summarise?task=${encodeURIComponent(task)}`, {
    method: 'POST',
    body: { text, texts, notes, department, advertisementType },
  }).then(r => r.summary);
