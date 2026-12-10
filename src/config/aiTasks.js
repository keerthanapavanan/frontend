// Which AI task (rules in the backend's ai-instructions.yml) each advertisement type uses.
// The client only sends the task name; the backend holds the instructions.
export const DEFAULT_SUMMARY_TASK = 'advertisement-summary';

// Types not listed use DEFAULT_SUMMARY_TASK (compress, keeping every point).
export const SUMMARY_TASK_BY_TYPE = {
  'Tender notice': 'tender-summary',
  'Diary entry': 'diary-summary',
};

export const summaryTaskFor = advertisementType => SUMMARY_TASK_BY_TYPE[advertisementType] || DEFAULT_SUMMARY_TASK;
