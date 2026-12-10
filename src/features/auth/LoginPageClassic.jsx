import { useState } from 'react';
import { ScanFace } from 'lucide-react';
import { FACE_LOGIN_ENABLED } from '../../api/face';
import { login } from '../../services/auth';
import FaceLoginModal from './FaceLoginModal';

const STEPS = ['Receive thapal', 'Prepare advertisement', 'Forward for approval', 'Report'];

// BACKUP of the original sign-in screen. Use it with VITE_LOGIN_UI=classic in .env.
export default function LoginPageClassic({ onSignedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [faceOpen, setFaceOpen] = useState(false);

  const submit = async e => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try { onSignedIn(await login(username, password)); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  return (
    <section className="login">
      <div className="art">
        <span className="tab">ADMIRE</span>
        <div>
          <h1>Every advertisement request, from thapal to release.</h1>
          <p>Print Section console of the Information &amp; Public Relations Department, Kerala. Register incoming thapal,
            prepare the advertisement text, forward it for approval and report on what was submitted.</p>
        </div>
        <div className="flow">{STEPS.map((s, i) => <div key={s}><b>{i + 1}</b>{s}</div>)}</div>
      </div>
      <form onSubmit={submit}>
        {FACE_LOGIN_ENABLED && (
          <button type="button" className="face-btn" title="Face login" aria-label="Face login" onClick={() => setFaceOpen(true)}>
            <ScanFace size={18} aria-hidden="true" />
          </button>
        )}
        <h2>Sign in</h2>
        <div>
          <label htmlFor="lu">Username</label>
          <input id="lu" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} required autoFocus />
        </div>
        <div>
          <label htmlFor="lp">Password</label>
          <input id="lp" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
        </div>
        <div className="err" role="alert">{err}</div>
        <button className="btn" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <div className="hint">Accounts are set in the backend's application.properties (app.auth.users).</div>
      </form>
      {faceOpen && <FaceLoginModal onClose={() => setFaceOpen(false)} onSignedIn={u => { setFaceOpen(false); onSignedIn(u); }} />}
    </section>
  );
}
