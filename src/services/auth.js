import { request } from '../api/client';

// Sign-in against the backend (POST /api/auth/login). The token is kept for this tab only
// and sent as "Authorization: Bearer <token>" by api/client.js.

const KEY = 'thapal-session';

export function getSession() {
  try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; }
}
export const getToken = () => getSession()?.token || null;

function setSession(s) {
  try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

// Resolves to the signed-in user; rejects with a readable message.
export async function login(username, password) {
  let r;
  try {
    r = await request('/auth/login', { method: 'POST', body: { username: username.trim(), password } });
  } catch (e) {
    throw new Error(e.status === 401 || e.status === 400 ? 'Username or password is incorrect.' : e.message);
  }
  if (!r?.success || !r.token) throw new Error('Username or password is incorrect.');
  const user = { username: r.username, name: r.username };
  setSession({ token: r.token, user });
  return user;
}

// Second step of face login: exchanges the pre-auth token and passphrase for the same session as login().
export async function faceLogin(preAuthToken, passphrase) {
  const r = await request('/face/verify-passphrase', { method: 'POST', body: { preAuthToken, passphrase } });
  if (!r?.success || !r.token) throw new Error('Face login failed');
  const user = { username: r.username, name: r.username };
  setSession({ token: r.token, user });
  return user;
}
export async function logout() {
  if (getToken()) await request('/auth/logout', { method: 'POST' }).catch(() => {});
  setSession(null);
}

// Called by api/client.js when the server rejects the token (expired or revoked).
export function dropSession() {
  setSession(null);
  window.dispatchEvent(new Event('thapal-unauth'));
}
