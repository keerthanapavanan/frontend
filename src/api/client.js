import { dropSession, getToken } from '../services/auth';

export const BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

// Turns the backend's { error, fields } body into one readable line.
function messageFrom(body, status) {
  if (!body) return `Request failed (${status})`;
  const fields = body.fields ? Object.entries(body.fields).map(([k, v]) => `${k} ${v}`).join('; ') : '';
  return [body.error, fields].filter(Boolean).join(': ') || `Request failed (${status})`;
}

// The backend can require a login token. There is no login screen yet; when one stores the token
// under TOKEN_KEY in sessionStorage, every request sends it.
export const TOKEN_KEY = 'admire.token';
const headers = extra => {
  const t = typeof sessionStorage !== 'undefined' && sessionStorage.getItem(TOKEN_KEY);
  return t ? { ...extra, Authorization: `Bearer ${t}` } : extra;
};

// `body` is sent as JSON, except FormData, which the browser encodes as multipart.
// Adds the session token. A 401 on any call except login ends the session.
export function authHeaders(extra = {}) {
  const token = getToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : extra;
}
export function checkUnauthorized(res, path) {
  if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/face/identify')
      && !path.startsWith('/face/verify-passphrase')) dropSession();
}

// `body` is sent as JSON, except FormData, which the browser encodes as multipart.
export async function request(path, { method = 'GET', body } = {}) {
  const form = body instanceof FormData;
  let res;
  try {
    res = await fetch(BASE + path, {
      method,

      headers: authHeaders(body && !form ? { 'Content-Type': 'application/json' } : {}),
      body: form ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0);
  }
  checkUnauthorized(res, path);
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(messageFrom(data, res.status), res.status);
  return data;
}
