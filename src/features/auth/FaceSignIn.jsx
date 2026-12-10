import { useEffect, useRef, useState } from 'react';
import { ScanFace } from 'lucide-react';
import FaceCapture from '../../components/face/FaceCapture';
import { identifyFace } from '../../api/face';
import { faceLogin } from '../../services/auth';

// Every failure shows the same message, so nothing reveals which step failed or whether a face matched.
const FAILED = 'Face sign-in did not work. Try again, or use your password.';
const STEPS = ['Look at the camera and blink', 'Enter your passphrase', 'Signed in'];

// Inline face sign-in: camera + blink check -> face match -> passphrase -> session.
// The camera starts only when the user presses Start, and stops when this unmounts.
export default function FaceSignIn({ onSignedIn, onUsePassword }) {
  const [stage, setStage] = useState('idle'); // idle | capture | matching | passphrase | busy | failed
  const [token, setToken] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [attempt, setAttempt] = useState(0);
  const passRef = useRef(null);

  useEffect(() => { if (stage === 'passphrase') passRef.current?.focus(); }, [stage]);

  const start = () => { setToken(''); setPassphrase(''); setAttempt(a => a + 1); setStage('capture'); };
  const fail = () => { setToken(''); setPassphrase(''); setStage('failed'); };

  const captured = async ([descriptor]) => {
    setStage('matching');
    try {
      const r = await identifyFace(descriptor);
      setToken(r.preAuthToken);
      setStage('passphrase');
    } catch { fail(); }
  };
  const submit = async e => {
    e.preventDefault();
    setStage('busy');
    try { onSignedIn(await faceLogin(token, passphrase)); } catch { fail(); }
  };

  const step = stage === 'passphrase' || stage === 'busy' ? 1 : 0;

  return (
    <div className="fsi">
      <ol className="fsi-steps" aria-label="Face sign-in steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i < step ? 'done' : i === step && stage !== 'idle' && stage !== 'failed' ? 'cur' : ''}>
            <b>{i < step ? '✓' : i + 1}</b><span>{s}</span>
          </li>
        ))}
      </ol>

      <div className={'fsi-cam' + (stage === 'capture' ? ' live' : '') + (stage === 'failed' ? ' bad' : '')}>
        {stage === 'capture' ? (
          <FaceCapture key={attempt} mode="login" onComplete={captured} onFail={fail} />
        ) : (
          <div className="fsi-ph" aria-hidden="true">
            <ScanFace size={72} strokeWidth={1.25} />
          </div>
        )}
      </div>

      {stage === 'idle' && (
        <>
          <button type="button" className="btn fsi-go" onClick={start}>Start face sign-in</button>
          <p className="fsi-note">Your camera turns on only after you press Start. Only face measurements are sent to the server, never a photo.</p>
        </>
      )}
      {stage === 'capture' && <p className="fsi-note">Face the camera in good light, then blink once.</p>}
      {stage === 'matching' && <p className="fsi-note" role="status">Checking your face…</p>}
      {(stage === 'passphrase' || stage === 'busy') && (
        <form className="fsi-pass" onSubmit={submit}>
          <p className="fsi-ok" role="status">Face recognised. Enter your passphrase to finish.</p>
          <label htmlFor="fsi-pp">Passphrase</label>
          <input id="fsi-pp" ref={passRef} type="password" autoComplete="current-password"
            value={passphrase} onChange={e => setPassphrase(e.target.value)} required disabled={stage === 'busy'} />
          <button className="btn" type="submit" disabled={stage === 'busy'}>{stage === 'busy' ? 'Signing in…' : 'Sign in'}</button>
        </form>
      )}
      {stage === 'failed' && (
        <>
          <p className="fsi-err" role="alert">{FAILED}</p>
          <div className="fsi-row">
            <button type="button" className="btn" onClick={start}>Try again</button>
            <button type="button" className="btn alt" onClick={onUsePassword}>Use password</button>
          </div>
        </>
      )}
      {stage !== 'idle' && stage !== 'failed' && (
        <button type="button" className="tlink fsi-cancel" onClick={() => setStage('idle')}>Cancel</button>
      )}
    </div>
  );
}
