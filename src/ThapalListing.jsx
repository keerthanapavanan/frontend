import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AD_TYPES, DEPTS, MEDIA, NAV, PRIORITIES, SECTIONS } from './lib/constants';
import { blankItem, seedItems } from './lib/seed';
import { fmtDate } from './lib/util';
import { answer, GREETING } from './lib/assistant';

export default function ThapalListing() {
  const [items, setItems] = useState(seedItems);
  const [sec, setSec] = useState('Draft');
  const [q, setQ] = useState('');
  const [curId, setCurId] = useState(null);
  const [toasts, setToasts] = useState([]);
  const cur = curId == null ? null : items.find(x => x.id === curId);

  const toast = t => {
    const id = Date.now() + Math.random();
    setToasts(s => [...s, { id, t }]);
    setTimeout(() => setToasts(s => s.filter(x => x.id !== id)), 3500);
  };
  const openItem = id => { setCurId(id); window.scrollTo(0, 0); };
  const newReq = () => {
    const n = items.length;
    setItems(s => [...s, blankItem(n)]);
    openItem(n);
  };
  const back = patch => {
    setItems(s => s.map(x => (x.id === curId ? { ...x, ...patch } : x)));
    setCurId(null);
  };

  return (
    <>
      <header>
        <h1>Thapal listing</h1>
        <small>Information &amp; Public Relations Dept, Kerala · Print Section · demo with sample data</small>
      </header>
      <div className={'layout' + (cur ? ' full' : '')}>
        <aside className="side" aria-label="Sections">
          {NAV.map(n => (
            <button key={n.key} className={'nav' + (sec === n.key ? ' on' : '')} onClick={() => { setSec(n.key); setQ(''); }}>
              <span>{n.label}</span><b>{items.filter(x => x.status === n.key).length}</b>
            </button>
          ))}
        </aside>
        <div className="wrap">
          {cur
            ? <Detail key={cur.id} item={cur} onBack={back} toast={toast} />
            : <List items={items} sec={sec} q={q} setQ={setQ} onOpen={openItem} onNew={newReq} />}
        </div>
      </div>
      <Assistant context={cur ? cur.sub : null} />
      {toasts.map(x => <div key={x.id} className="toast">{x.t}</div>)}
    </>
  );
}

function List({ items, sec, q, setQ, onOpen, onNew }) {
  const rows = useMemo(() => {
    const s = q.toLowerCase();
    return items
      .filter(x => x.status === sec && (x.sub + (DEPTS[x.dept] || '') + x.ref).toLowerCase().includes(s))
      .sort((a, b) => b.rec.localeCompare(a.rec) || b.id - a.id);
  }, [items, sec, q]);

  return (
    <section>
      <div className="top">
        <h2>{sec === 'Draft' ? 'Drafts' : 'Submitted files'}</h2>
        {sec === 'Draft' && <button className="btn" style={{ marginLeft: 'auto' }} onClick={onNew}>New request</button>}
      </div>
      <div className="bar">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by subject, department or reference" aria-label="Search" />
      </div>
      <div className="card">
        <table>
          <thead>
            <tr><th>Subject</th><th>Department</th><th>Reference</th><th>Type</th><th>Received</th><th>Priority</th><th>Status</th></tr>
          </thead>
          <tbody>
            {rows.length ? rows.map(x => (
              <tr key={x.id} tabIndex={0} onClick={() => onOpen(x.id)} onKeyDown={e => e.key === 'Enter' && onOpen(x.id)}>
                <td><b>{x.sub}</b></td>
                <td>{DEPTS[x.dept] || '—'}</td>
                <td>{x.ref || '—'}</td>
                <td>{x.type || '—'}</td>
                <td>{fmtDate(x.rec)}</td>
                <td className={x.pri && x.pri !== 'Normal' ? 'urg' : ''}>{x.pri || '—'}</td>
                <td><span className={'pill' + (x.status === 'Draft' ? '' : ' ok')}>{x.status}</span></td>
              </tr>
            )) : (
              <tr><td colSpan={7} className="msg">Nothing here. Clear the search, switch section, or create a new request.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Detail({ item, onBack, toast }) {
  const [f, setF] = useState({ sub: item.sub, ref: item.ref, type: item.type, dept: item.dept, pri: item.pri, d1: item.d1, d2: item.d2, med: item.med });
  const [file, setFile] = useState(item.file);
  const [pvOpen, setPvOpen] = useState(false);
  const [modal, setModal] = useState(false);
  const edRef = useRef(null);
  const fileRef = useRef(null);
  const subRef = useRef(null);
  const d2Ref = useRef(null);
  const d1Ref = useRef(null);
  const refRef = useRef(null);
  const typeRef = useRef(null);
  const deptRef = useRef(null);
  const priRef = useRef(null);
  const submitted = item.status === 'Submitted';

  // The editor is uncontrolled; load the saved HTML once on mount.
  useEffect(() => { edRef.current.innerHTML = item.html; }, []);

  const set = k => e => {
    const v = e.target.value;
    setF(s => ({ ...s, [k]: k === 'dept' && v !== '' ? +v : v }));
  };
  const toggleMed = m => setF(s => {
    const on = s.med.includes(m);
    return { ...s, med: MEDIA.filter(x => (x === m ? !on : s.med.includes(x))) };
  });
  const collect = () => ({ ...f, sub: f.sub.trim() || 'Untitled request', ref: f.ref.trim(), html: edRef.current.innerHTML, file });
  const rangeRef = useRef(null);
  const saveRange = () => {
    const s = window.getSelection();
    if (s.rangeCount && edRef.current.contains(s.anchorNode)) rangeRef.current = s.getRangeAt(0);
  };
  const fx = (c, v) => {
    edRef.current.focus();
    if (rangeRef.current) {
      const s = window.getSelection();
      s.removeAllRanges();
      s.addRange(rangeRef.current);
    }
    document.execCommand(c, false, v);
    saveRange();
  };
  const attach = e => { const x = e.target.files[0]; if (x) setFile(x); };

  const openModal = () => {
    const required = [
      [!f.sub.trim(), subRef, 'Add a subject before submitting'],
      [!f.ref.trim(), refRef, 'Enter the reference number'],
      [!f.type, typeRef, 'Select an advertisement type'],
      [f.dept === '', deptRef, 'Select the issuing department'],
      [!f.pri, priRef, 'Select a priority'],
      [!f.d1, d1Ref, 'Enter the publication start date'],
      [!f.d2, d2Ref, 'Enter the publication end date'],
    ];
    const miss = required.find(r => r[0]);
    if (miss) { miss[1].current.focus(); toast(miss[2]); return; }
    if (!f.med.length) { toast('Select at least one media category'); return; }
    if (f.d1 && f.d2 && f.d2 < f.d1) { d2Ref.current.focus(); toast('Publication end date is before the start date'); return; }
    setModal(true);
  };
  const confirm = (secName, users) => {
    setModal(false);
    toast(`Submitted to ${secName}: ${users.join(', ')}`);
    onBack({ ...collect(), status: 'Submitted', to: secName });
  };

  return (
    <section>
      <div className="top">
        <button className="btn alt" onClick={() => onBack(collect())}>Back to list</button>
        <h2>{item.sub || 'New request'}</h2>
      </div>
      <div className={'split' + (pvOpen && file ? ' two' : '')}>
        <div className="card pad">
          <div className="g">
            <div className="full-row">
              <label htmlFor="f_sub">Subject</label>
              <input id="f_sub" ref={subRef} value={f.sub} onChange={set('sub')} placeholder="Short title of the request" />
            </div>
            <div>
              <label htmlFor="f_ref">Reference no.</label>
              <input id="f_ref" ref={refRef} value={f.ref} onChange={set('ref')} placeholder="e.g. PWD/TN/214/2026" />
            </div>
            <div>
              <label htmlFor="f_type">Advertisement type</label>
              <select id="f_type" ref={typeRef} value={f.type} onChange={set('type')}>
                <option value="" disabled>Select advertisement type</option>
                {AD_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="f_dept">Issuing department</label>
              <select id="f_dept" ref={deptRef} value={f.dept} onChange={set('dept')}>
                <option value="" disabled>Select department</option>
                {DEPTS.map((d, i) => <option key={d} value={i}>{d}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="f_pri">Priority</label>
              <select id="f_pri" ref={priRef} value={f.pri} onChange={set('pri')}>
                <option value="" disabled>Select priority</option>
                {PRIORITIES.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div><label htmlFor="f_d1">Publication from</label><input id="f_d1" ref={d1Ref} type="date" value={f.d1} onChange={set('d1')} /></div>
            <div><label htmlFor="f_d2">Publication to</label><input id="f_d2" ref={d2Ref} type="date" value={f.d2} onChange={set('d2')} /></div>
            <div className="full-row">
              <label id="ml">Media category (select all that apply)</label>
              <div className="tiles" role="group" aria-labelledby="ml">
                {MEDIA.map(m => (
                  <label key={m} className={'tile' + (f.med.includes(m) ? ' on' : '')}>
                    <input type="checkbox" checked={f.med.includes(m)} onChange={() => toggleMed(m)} />
                    <span>{m}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <label id="el">Advertisement text</label>
          <EditorToolbar fx={fx} />
          <div className="ed" ref={edRef} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true"
            onBlur={saveRange} onKeyUp={saveRange} onMouseUp={saveRange}
            aria-labelledby="el" data-ph="Type or paste the advertisement text here" />

          <label>Attachment (the original thapal)</label>
          <div className="file">
            <input ref={fileRef} type="file" className="hide" onChange={attach} />
            <button className="btn alt" type="button" onClick={() => fileRef.current.click()}>Browse</button>
            <button className="btn" type="button" disabled={!file} onClick={() => setPvOpen(o => !o)}>
              {pvOpen && file ? 'Hide preview' : 'Preview'}
            </button>
            <span className="fn">{file ? `${file.name} (${Math.ceil(file.size / 1024)} KB)` : 'No file chosen'}</span>
          </div>

          <div className="acts">
            <button className="btn alt" onClick={() => onBack(collect())}>Save draft</button>
            {!submitted && <button className="btn" onClick={openModal}>Submit</button>}
            {submitted && <span className="fn">Already submitted to {item.to}</span>}
          </div>
        </div>
        {pvOpen && file && <Preview file={file} onClose={() => setPvOpen(false)} />}
      </div>
      {modal && <ForwardModal onCancel={() => setModal(false)} onConfirm={confirm} />}
    </section>
  );
}

const TOOL_GROUPS = [
  [
    ['bold', 'Bold (Ctrl+B)', <b>B</b>],
    ['italic', 'Italic (Ctrl+I)', <i>I</i>],
    ['underline', 'Underline (Ctrl+U)', <u>U</u>],
    ['strikeThrough', 'Strikethrough', <s>S</s>],
  ],
  [
    ['insertUnorderedList', 'Bulleted list', '•'],
    ['insertOrderedList', 'Numbered list', '1.'],
  ],
  [
    ['justifyLeft', 'Align left', '⇤'],
    ['justifyCenter', 'Align centre', '↔'],
    ['justifyRight', 'Align right', '⇥'],
  ],
  [
    ['undo', 'Undo (Ctrl+Z)', '↶'],
    ['redo', 'Redo (Ctrl+Y)', '↷'],
    ['removeFormat', 'Clear formatting', 'Tx'],
  ],
];

function EditorToolbar({ fx }) {
  // preventDefault on mousedown keeps the text selection inside the editor.
  const keep = e => e.preventDefault();
  return (
    <div className="tb" role="toolbar" aria-label="Text formatting">
      <select
        aria-label="Text style"
        defaultValue=""
        onChange={e => { fx('formatBlock', e.target.value); e.target.value = ''; }}
      >
        <option value="" disabled>Style</option>
        <option value="P">Paragraph</option>
        <option value="H2">Heading</option>
        <option value="H3">Subheading</option>
        <option value="BLOCKQUOTE">Quote</option>
      </select>
      {TOOL_GROUPS.map((group, gi) => (
        <React.Fragment key={gi}>
          <span className="sep" aria-hidden="true" />
          {group.map(([cmd, title, label]) => (
            <button key={cmd} type="button" title={title} aria-label={title} onMouseDown={keep} onClick={() => fx(cmd)}>
              {label}
            </button>
          ))}
        </React.Fragment>
      ))}
    </div>
  );
}

function Preview({ file, onClose }) {
  const [content, setContent] = useState(null);

  useEffect(() => {
    let url = null;
    let live = true;
    setContent(null);
    if (/^image\//.test(file.type)) {
      const r = new FileReader();
      r.onload = () => live && setContent({ kind: 'img', src: r.result });
      r.readAsDataURL(file);
    } else if (file.type === 'application/pdf') {
      url = URL.createObjectURL(file);
      setContent({ kind: 'pdf', src: url });
    } else if (/^text\//.test(file.type) || /\.(txt|md|csv)$/i.test(file.name)) {
      const r = new FileReader();
      r.onload = () => live && setContent({ kind: 'text', text: r.result });
      r.readAsText(file);
    } else {
      setContent({ kind: 'none' });
    }
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [file]);

  return (
    <div className="card pv">
      <div className="h"><span>{file.name}</span><button className="btn alt" onClick={onClose}>Close</button></div>
      <div className="b">
        {content?.kind === 'img' && <img alt="Attached file preview" src={content.src} />}
        {content?.kind === 'pdf' && (
          <>
            <iframe title="PDF preview" src={content.src} />
            <div className="msg">If the PDF does not appear, <a href={content.src} target="_blank" rel="noopener noreferrer">open it in a new tab</a>.</div>
          </>
        )}
        {content?.kind === 'text' && <pre>{content.text}</pre>}
        {content?.kind === 'none' && (
          <div className="msg">This file type cannot be previewed in the browser. The file is still attached ({file.name}).</div>
        )}
      </div>
    </div>
  );
}

function ForwardModal({ onCancel, onConfirm }) {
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

function Assistant({ context }) {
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
