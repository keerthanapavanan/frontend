import { BASE, ApiError, TOKEN_KEY, request } from './client';
import { fromDto } from './fileRequests';

// Stores the file on the server (replacing any earlier one). Resolves to the updated request.
export function uploadDocument(requestId, file) {
  const body = new FormData();
  body.append('file', file);
  return request(`/file-requests/${requestId}/document`, { method: 'POST', body }).then(fromDto);
}

// Downloads the stored document as a File so the preview can show it.
export async function fetchDocument(requestId, name, type) {
  let res;
  try {
    const t = sessionStorage.getItem(TOKEN_KEY);
    res = await fetch(`${BASE}/file-requests/${requestId}/document`, t ? { headers: { Authorization: `Bearer ${t}` } } : undefined);
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(body?.error || `Could not load the document (${res.status})`, res.status);
  }
  const blob = await res.blob();
  return new File([blob], name || 'document', { type: type || blob.type });
}

// Stores text parsed from an attached file as embedded chunks in the vector database.
// fileRequestId is null for a request that has not been saved yet.
export const saveDocumentText = (fileName, text, fileRequestId = null) =>
  request('/documents', { method: 'POST', body: { fileName, text, fileRequestId } });
