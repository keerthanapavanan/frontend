import { useEffect, useRef, useState } from 'react';
import FaceCapture from '../../components/face/FaceCapture';
import { identifyFace } from '../../api/face';
import { faceLogin } from '../../services/auth';

// Every failure shows this one message, so nothing reveals which step failed or whether a user matched.
const FAILED = 'Face login failed. Use password instead.';

// Steps: capture (camera + liveness) -> passphrase (after a face match) -> signed in.
export default function FaceLoginModal({ onClose, onSignedIn }) {
  const [stage, setStage] = useState('capture'); // capture | passphrase | busy | failed
  const [token, setToken] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const inputRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const h = e => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);
  useEffect(() => { if (stage === 'passphrase') inputRef.current?.focus(); }, [stage]);

  const fail = () => setStage('failed');

  const captured = async ([descriptor]) => {
    setStage('busy');
    try {
      const r = await identifyFace(descriptor);
      setToken(r.preAuthToken);
      setStage('passphrase');
    } catch { fail(); }
  };

  const submit = async e => {
    e.preventDefault();
    setStage('busy');
    try { onSignedIn(await faceLogin(token, passphrase)); } catch { setToken(''); setPassphrase(''); fail(); }
  };

  return (
    <div className="ov" role="dialog" aria-modal="true" aria-labelledby="flt">
      <div className="md fm">
        <div className="h"><h3 id="flt">Face login</h3></div>
        <div className="fb">
          {stage === 'capture' && <FaceCapture mode="login" onComplete={captured} onFail={fail} />}
          {stage === 'busy' && <p className="fc-status" role="status">Please wait…</p>}
          {stage === 'passphrase' && (
            <form onSubmit={submit} className="fp">
              <label htmlFor="fpp">Passphrase</label>
              <input id="fpp" ref={inputRef} type="password" autoComplete="current-password"
                value={passphrase} onChange={e => setPassphrase(e.target.value)} required />
              <button className="btn" type="submit">Continue</button>
            </form>
          )}
          {stage === 'failed' && <p className="fc-status no" role="alert">{FAILED}</p>}
        </div>
        <div className="f"><button className="btn alt" type="button" onClick={onClose}>{stage === 'failed' ? 'Close' : 'Cancel'}</button></div>
      </div>
    </div>
  );
}
