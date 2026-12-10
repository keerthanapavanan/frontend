import { useState } from 'react';
import { KeyRound, ScanFace } from 'lucide-react';
import { FACE_LOGIN_ENABLED } from '../../api/face';
import { login } from '../../services/auth';
import FaceSignIn from './FaceSignIn';

const STEPS = ['Receive thapal', 'Prepare advertisement', 'Forward for approval', 'Report'];
const METHOD_KEY = 'admire.signin-method'; // remembers the last method used on this browser

const savedMethod = () => {
  try { return localStorage.getItem(METHOD_KEY); } catch { return null; }
};

// Sign-in screen. Face and password are equal choices; face is shown first when it is enabled.
// The previous design is kept in LoginPageClassic.jsx (VITE_LOGIN_UI=classic).
export default function LoginPage({ onSignedIn }) {
  const [method, setMethodState] = useState(() => (FACE_LOGIN_ENABLED ? (savedMethod() === 'password' ? 'password' : 'face') : 'password'));
  const setMethod = m => { setMethodState(m); try { localStorage.setItem(METHOD_KEY, m); } catch { /* storage blocked */ } };

  return (
    <section className="signin">
      <aside className="si-art">
        <span className="si-tab">ADMIRE</span>
        <div>
          <h1>Every advertisement request, from thapal to release.</h1>
          <p>Print Section console of the Information &amp; Public Relations Department, Kerala.</p>
        </div>
        <ol className="si-flow">{STEPS.map((s, i) => <li key={s}><b>{i + 1}</b>{s}</li>)}</ol>
      </aside>

      <main className="si-main">
        <div className="si-card">
          <h2>Sign in</h2>
          <p className="si-sub">{FACE_LOGIN_ENABLED ? 'Choose how you want to sign in.' : 'Enter your username and password.'}</p>

          {FACE_LOGIN_ENABLED && (
            <div className="si-tabs" role="tablist" aria-label="Sign-in method">
              <button type="button" role="tab" id="si-t-face" aria-controls="si-p-face" aria-selected={method === 'face'}
                className={method === 'face' ? 'on' : ''} onClick={() => setMethod('face')}>
                <ScanFace size={18} aria-hidden="true" />Face
              </button>
              <button type="button" role="tab" id="si-t-pass" aria-controls="si-p-pass" aria-selected={method === 'password'}
                className={method === 'password' ? 'on' : ''} onClick={() => setMethod('password')}>
                <KeyRound size={18} aria-hidden="true" />Password
              </button>
            </div>
          )}

          {method === 'face' && FACE_LOGIN_ENABLED ? (
            <div role="tabpanel" id="si-p-face" aria-labelledby="si-t-face">
              <FaceSignIn onSignedIn={onSignedIn} onUsePassword={() => setMethod('password')} />
              <p className="si-foot">New to face sign-in? Sign in with your password once, then add your face from your profile menu.</p>
            </div>
          ) : (
            <div role="tabpanel" id="si-p-pass" aria-labelledby={FACE_LOGIN_ENABLED ? 'si-t-pass' : undefined}>
              <PasswordForm onSignedIn={onSignedIn} />
            </div>
          )}
        </div>
      </main>
    </section>
  );
}

function PasswordForm({ onSignedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async e => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try { onSignedIn(await login(username, password)); } catch (x) { setErr(x.message); setBusy(false); }
  };

  return (
    <form className="si-form" onSubmit={submit}>
      <label htmlFor="si-u">Username</label>
      <input id="si-u" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} required autoFocus />
      <label htmlFor="si-p">Password</label>
      <div className="si-pw">
        <input id="si-p" type={show ? 'text' : 'password'} autoComplete="current-password"
          value={password} onChange={e => setPassword(e.target.value)} required />
        <button type="button" className="tlink" aria-pressed={show} onClick={() => setShow(s => !s)}>{show ? 'Hide' : 'Show'}</button>
      </div>
      <div className="si-err" role="alert">{err}</div>
      <button className="btn si-submit" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}
