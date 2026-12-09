import { request } from './client';

const fromDto = d => ({
  id: d.id,
  content: d.content,
  authorName: d.authorName,
  authorDesignation: d.authorDesignation || '',
  createdAt: d.createdAt,
});

export const listNotes = requestId => request(`/file-requests/${requestId}/notes`).then(r => r.map(fromDto));
export const addNote = (requestId, { content, authorName, authorDesignation }) =>
  request(`/file-requests/${requestId}/notes`, { method: 'POST', body: { content, authorName, authorDesignation } }).then(fromDto);
