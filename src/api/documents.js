import { request } from './client';
// Stores text parsed from an attached file as embedded chunks in the vector database.
// fileRequestId is null for a request that has not been saved yet.
export const saveDocumentText = (fileName, text, fileRequestId = null) =>
  request('/documents', { method: 'POST', body: { fileName, text, fileRequestId } });
