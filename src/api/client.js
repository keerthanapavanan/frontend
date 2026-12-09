const BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

// Turns the backend's { error, fields } body into one readable line.
function messageFrom(body, status) {
  if (!body) return `Request failed (${status})`;
  const fields = body.fields ? Object.entries(body.fields).map(([k, v]) => `${k} ${v}`).join('; ') : '';
  return [body.error, fields].filter(Boolean).join(': ') || `Request failed (${status})`;
}

export async function request(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(messageFrom(data, res.status), res.status);
  return data;
}
