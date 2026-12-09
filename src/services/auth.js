// Sign-in for the Thapal console.
//
// UI-only for now: the Spring backend has no login API yet, so credentials are checked
// here against a demo account. This is NOT real security (anything in the bundle can be
// read). When the backend adds POST /api/auth/login, replace the body of `login` with:
//   const r = await request('/auth/login', { method: 'POST', body: { username, password } });
//   setSession(r);  return r.user;
// and send the token as an Authorization header from api/client.js.

const KEY = 'thapal-session';

const DEMO_USER = {
  username: import.meta.env.VITE_DEMO_USERNAME || 'admin',
  password: import.meta.env.VITE_DEMO_PASSWORD || 'admin123',
  name: import.meta.env.VITE_DEMO_NAME || 'Print Section Admin',
};
export const DEMO_HINT = `${DEMO_USER.username} / ${DEMO_USER.password}`;

export function getSession() {
  try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; }
}
function setSession(s) {
  try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

// Resolves to the signed-in user; rejects with a readable message.
export async function login(username, password) {
  await new Promise(r => setTimeout(r, 300)); // same feel as a network call
  if (username.trim().toLowerCase() !== DEMO_USER.username.toLowerCase() || password !== DEMO_USER.password) {
    throw new Error('Username or password is incorrect.');
  }
  const session = { token: 'demo', user: { username: DEMO_USER.username, name: DEMO_USER.name } };
  setSession(session);
  return session.user;
}

export function logout() { setSession(null); }
