import { useEffect, useRef, useState } from 'react';
import { FIELDS, matchColumns } from '../reportFields';

const HELLO = 'Tell me which columns to include, for example "subject, department, priority". '
  + 'I will build a report of the submitted files with those columns and summarise each one. Say "all columns" for everything.';

export default function ReportChat({ onBuild, fileCount }) {
  const [log, setLog] = useState([{ t: HELLO }]);
  const [text, setText] = useState('');
  const logRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { logRef.current.scrollTop = 1e9; }, [log]);

  const addColumn = label => {
    setText(t => (t.trim() ? `${t.trim().replace(/,$/, '')}, ${label}` : label));
    inputRef.current.focus();
  };

  const send = e => {
    e.preventDefault();
    const v = text.trim();
    if (!v) return;
    setText('');
    const { fields, unknown } = matchColumns(v);
    let reply;
    if (!fields.length) {
      reply = `I could not find any column names in that. Available columns: ${FIELDS.map(f => f.label).join(', ')}.`;
    } else {
      onBuild(fields.map(f => f.key));
      reply = `Built a report of ${fileCount} submitted file${fileCount === 1 ? '' : 's'} with ${fields.length} column${fields.length === 1 ? '' : 's'}: `
        + `${fields.map(f => f.label).join(', ')}. The summary is at the top of the report.`;
      if (unknown.length) reply += ` I did not recognise: ${unknown.join(', ')}.`;
    }
    setLog(l => [...l, { t: v, u: true }, { t: reply }]);
  };

  return (
    <aside className="card rp-chat no-print" aria-label="Report assistant">
      <div className="h">Report assistant<small>Ask for a report by column names</small></div>
      <div className="rp-log" ref={logRef} aria-live="polite">
        {log.map((m, i) => <div key={i} className={'m' + (m.u ? ' u' : '')}>{m.t}</div>)}
      </div>
      <div className="rp-chips" aria-label="Add a column">
        {FIELDS.map(f => <button key={f.key} type="button" onClick={() => addColumn(f.label)}>{f.label}</button>)}
      </div>
      <form onSubmit={send}>
        <input ref={inputRef} value={text} onChange={e => setText(e.target.value)} placeholder="e.g. subject, department, priority" aria-label="Columns for the report" />
        <button className="btn">Send</button>
      </form>
    </aside>
  );
}
