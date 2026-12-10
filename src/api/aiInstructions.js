import { request } from './client';

// AI instruction sets: the rules the AI follows for each task (backend table ai_instruction_sets).
export const listInstructionSets = () => request('/ai-instructions');
export const createInstructionSet = s => request('/ai-instructions', { method: 'POST', body: s });
export const updateInstructionSet = (id, s) => request(`/ai-instructions/${id}`, { method: 'PUT', body: s });
export const deleteInstructionSet = id => request(`/ai-instructions/${id}`, { method: 'DELETE' });
