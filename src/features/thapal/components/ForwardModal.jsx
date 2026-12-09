import { useEffect, useRef, useState } from 'react';
import { SECTIONS } from '../../../config/constants';

export default function ForwardModal({ onCancel, onConfirm }) {
  const [secSel, setSecSel] = useState(null);
  const [usr, setUsr] = useState([]);
  const [err, setErr] = useState('');
  const firstRef = useRef(null);
  const cancelRef = useRef(onCancel);
  cancelRef.current = onCancel;

  useEffect(() => {
    firstRef.current?.focus();
    const h = e => e.key === 'Escape' && cancelRef.current();
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);

  const users = secSel ? SECTIONS[secSel] : [];
  const pick = s => { setSecSel(s); setUsr([]); setErr(''); };
  const toggleUser = (u, on) => { setErr(''); setUsr(s => users.filter(x => (x === u ? on : s.includes(x)))); };
  const selAll = on => { setErr(''); setUsr(on ? [...users] : []); };
  const submit = () => {
    if (!secSel) return setErr('Choose a section first');
    if (!usr.length) return setErr('Choose at least one user');
    onConfirm(secSel, usr);
  };

  return (
    <div className="ov" role="dialog" aria-modal="true" aria-labelledby="mt">
      <div className="md">
        <div className="h"><h3 id="mt">Forward for action</h3><p>Pick a section, then the people who should receive it.</p></div>
        <div className="c">
          <div className="col">
            <h4>Section</h4>
            {Object.keys(SECTIONS).map((s, i) => (
              <label key={s} className={'cb' + (secSel === s ? ' on' : '')}>
                <input ref={i === 0 ? firstRef : null} type="radio" name="sec" checked={secSel === s} onChange={() => pick(s)} />
                <span>{s}</span><small>{SECTIONS[s].length} users</small>
              </label>
            ))}
          </div>
          <div className="col">
            <h4>{secSel ? `Users in ${secSel}` : 'Users'}</h4>
            {!secSel ? (
              <div className="msg" style={{ padding: '8px 0' }}>Select a section to see its users.</div>
            ) : (
              <>
                <label className="cb">
                  <input type="checkbox" checked={usr.length === users.length} onChange={e => selAll(e.target.checked)} />
                  <b>Select all</b>
                </label>
                {users.map(u => (
                  <label key={u} className={'cb' + (usr.includes(u) ? ' on' : '')}>
                    <input type="checkbox" checked={usr.includes(u)} onChange={e => toggleUser(u, e.target.checked)} />
                    <span>{u}</span>
                  </label>
                ))}
              </>
            )}
          </div>
        </div>
        <div className="f">
          <span className="s">{err || (usr.length ? `${usr.length} selected` : '')}</span>
          <button className="btn alt" onClick={onCancel}>Cancel</button>
          <button className="btn" onClick={submit}>Submit</button>
        </div>
      </div>
    </div>
  );
}
