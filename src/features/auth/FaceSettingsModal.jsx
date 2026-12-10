import { useEffect, useRef, useState } from 'react';
import FaceCapture from '../../components/face/FaceCapture';
import { enrollFace, faceStatus, removeFace } from '../../api/face';

// Set up or remove Face Login for the signed-in user. Only 128-number descriptors leave the browser.
export default function FaceSettingsModal({ onClose }) {
  const [status, setStatus] = useState(null);   // { enrolled, samples } | null while loading
  const [consent, setConsent] = useState(false);
  const [stage, setStage] = useState('idle');   // idle | capture | busy
  const [msg, setMsg] = useState('');
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const h = e => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);
  useEffect(() => {
    faceStatus().then(setStatus).catch(e => { setStatus({ enrolled: false, samples: 0 }); setMsg(e.message); });
  }, []);

  const captured = async descriptors => {
    setStage('busy');
    try {
      setStatus(await enrollFace(descriptors));
      setMsg('Face Login is set up.');
    } catch (e) { setMsg(e.message || 'Could not save your face data.'); }
    setStage('idle');
  };
  const failed = reason => {
    setStage('idle');
    setMsg(reason || 'Could not capture your face. Check the camera and lighting, then try again.');
  };
  const remove = async () => {
    setStage('busy');
    try { await removeFace(); setStatus({ enrolled: false, samples: 0 }); setMsg('Face data removed.'); } catch (e) { setMsg(e.message); }
    setStage('idle');
  };
  const start = () => { setMsg(''); setStage('capture'); };

  return (
    <div className="ov" role="dialog" aria-modal="true" aria-labelledby="fst">
      <div className="md fm">
        <div className="h"><h3 id="fst">Face Login</h3>
          <p>{status ? (status.enrolled ? `Set up (${status.samples} samples).` : 'Not set up.') : 'Loading…'}</p></div>
        <div className="fb">
          {stage === 'capture' ? <FaceCapture mode="enroll" onComplete={captured} onFail={failed} /> : (
            <>
              <label className="cb">
                <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
                <span>I agree to store a numeric template of my face (no photos) on this server for signing in.
                  I can remove it at any time.</span>
              </label>
              <p className="fc-status" role="status">{msg}</p>
            </>
          )}
        </div>
        <div className="f">
          {stage !== 'capture' && status?.enrolled && (
            <button className="btn alt" type="button" onClick={remove} disabled={stage === 'busy'}>Remove face data</button>
          )}
          {stage !== 'capture' && (
            <button className="btn" type="button" onClick={start} disabled={!consent || !status || stage === 'busy'}>
              {status?.enrolled ? 'Set up again' : 'Set up Face Login'}
            </button>
          )}
          <button className="btn alt" type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
