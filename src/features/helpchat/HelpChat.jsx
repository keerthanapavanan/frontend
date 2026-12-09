import { useEffect, useRef, useState } from 'react';
import { answer, GREETING } from './replies';

export default function HelpChat({ context }) {
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState([]);
  const [text, setText] = useState('');
  const logRef = useRef(null);

  useEffect(() => { if (logRef.current) logRef.current.scrollTop = 1e9; }, [log, open]);

  const toggle = () => {
    if (!open && !log.length) setLog([{ t: GREETING }]);
    setOpen(o => !o);
  };
  const ask = e => {
    e.preventDefault();
    const v = text.trim();
    if (!v) return;
    setText('');
    setLog(l => [...l, { t: v, u: true }]);
    const a = answer(v) + (context ? ` (You are on "${context}".)` : '');
    setTimeout(() => setLog(l => [...l, { t: a }]), 350);
  };

  return (
    <div id="fab">
      {open && (
        <div className="card" id="chat">
          <div className="h">Print Section assistant</div>
          <div id="log" ref={logRef} aria-live="polite">
            {log.map((m, i) => <div key={i} className={'m' + (m.u ? ' u' : '')}>{m.t}</div>)}
          </div>
          <form onSubmit={ask}>
            <input value={text} onChange={e => setText(e.target.value)} placeholder="Ask about this page" aria-label="Message" />
            <button className="btn">Send</button>
          </form>
        </div>
      )}
      <button onClick={toggle} aria-label="Open assistant">💬</button>
    </div>
  );
}
