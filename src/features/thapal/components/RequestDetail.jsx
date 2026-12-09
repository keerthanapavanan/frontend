import { useRef, useState } from 'react';
import { saveDocumentText } from '../../../api/documents';
import { EXTRACT_LABEL, UNSUPPORTED_MSG, extractText, fileKind } from '../../../services/textExtract';
import { AD_TYPES, DEPTS, MEDIA, PRIORITIES } from '../../../config/constants';
import AttachmentField from './AttachmentField';
import FilePreview from './FilePreview';
import ForwardModal from './ForwardModal';
import MediaCategoryPicker from './MediaCategoryPicker';
import RichTextEditor from './RichTextEditor';

export default function RequestDetail({ item, onBack, toast }) {
  const [f, setF] = useState({ sub: item.sub, type: item.type, dept: item.dept, pri: item.pri, d1: item.d1, d2: item.d2, med: item.med });
  const [file, setFile] = useState(item.file);
  const [pvOpen, setPvOpen] = useState(false);
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [extractMsg, setExtractMsg] = useState('');
  const editorRef = useRef(null);
  const subRef = useRef(null);
  const d2Ref = useRef(null);
  const submitted = item.status === 'Submitted';

  const set = k => e => setF(s => ({ ...s, [k]: k === 'dept' ? +e.target.value : e.target.value }));
  const toggleMed = m => setF(s => {
    const on = s.med.includes(m);
    return { ...s, med: MEDIA.filter(x => (x === m ? !on : s.med.includes(x))) };
  });
  const collect = () => ({ ...f, sub: f.sub.trim() || 'Untitled request', html: editorRef.current.getHtml(), file });
  const isPristine = () => !f.sub.trim() && !file && !editorRef.current.getText().trim();

  // Runs a save; the buttons stay disabled until the request finishes.
  const run = async fn => { setSaving(true); try { return await fn(); } finally { setSaving(false); } };
  const saveAndClose = () => run(() => onBack(collect(), { discardIfEmpty: isPristine() }));

  // Attach a file and, when it has readable text, add that text to the editor.
  const attachFile = async f => {
    setFile(f);
    const kind = fileKind(f);
    if (!kind) { setExtractMsg(UNSUPPORTED_MSG); return; }
    setExtractMsg(EXTRACT_LABEL[kind]);
    try {
      const text = await extractText(f);
      if (!text) { setExtractMsg('No selectable text found. This may be a scanned file, which needs OCR.'); return; }
      editorRef.current?.appendText(text);
      try {
        const saved = await saveDocumentText(f.name, text, item.id ?? null);
        setExtractMsg(saved.duplicate
          ? 'Text extracted and added to the editor. This file was already saved for search. Please review it.'
          : 'Text extracted, added to the editor and saved for search. Please review it.');
      } catch (e) {
        setExtractMsg(`Text extracted and added to the editor, but not saved for search: ${e.message}`);
      }
    } catch {
      setExtractMsg('Could not read text from this file.');
    }
  };

  const openModal = () => {
    if (!f.sub.trim()) { subRef.current.focus(); toast('Add a subject before submitting'); return; }
    if (!f.med.length) { toast('Select at least one media category'); return; }
    if (f.d1 && f.d2 && f.d2 < f.d1) { d2Ref.current.focus(); toast('Publication end date is before the start date'); return; }
    setModal(true);
  };
  const confirm = async (secName, users) => {
    setModal(false);
    const ok = await run(() => onBack({ ...collect(), status: 'Submitted', to: `${users.join(', ')} (${secName})` }));
    if (ok) toast(`Submitted to ${secName}: ${users.join(', ')}`);
  };

  return (
    <section>
      <div className="top">
        <button className="btn alt" disabled={saving} onClick={saveAndClose}>Back to list</button>
        <h2>{item.sub || 'New request'}</h2>
      </div>
      <div className={'split' + (pvOpen && file ? ' two' : '')}>
        <div className="card pad">
          <div className="g">
            <div className="full-row">
              <label htmlFor="f_sub">Subject</label>
              <input id="f_sub" ref={subRef} value={f.sub} onChange={set('sub')} placeholder="Short title of the request" />
            </div>
            <div><label htmlFor="f_ref">Reference no.</label><input id="f_ref" value={item.ref} readOnly /></div>
            <div>
              <label htmlFor="f_type">Advertisement type</label>
              <select id="f_type" value={f.type} onChange={set('type')}>{AD_TYPES.map(t => <option key={t}>{t}</option>)}</select>
            </div>
            <div>
              <label htmlFor="f_dept">Issuing department</label>
              <select id="f_dept" value={f.dept} onChange={set('dept')}>{DEPTS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
            </div>
            <div>
              <label htmlFor="f_pri">Priority</label>
              <select id="f_pri" value={f.pri} onChange={set('pri')}>{PRIORITIES.map(p => <option key={p}>{p}</option>)}</select>
            </div>
            <div><label htmlFor="f_d1">Publication from</label><input id="f_d1" type="date" value={f.d1} onChange={set('d1')} /></div>
            <div><label htmlFor="f_d2">Publication to</label><input id="f_d2" ref={d2Ref} type="date" value={f.d2} onChange={set('d2')} /></div>
            <div className="full-row">
              <MediaCategoryPicker value={f.med} onToggle={toggleMed} />
            </div>
          </div>

          <RichTextEditor ref={editorRef} initialHtml={item.html} />
          <AttachmentField file={file} savedName={item.docName} onChange={attachFile} status={extractMsg} previewOpen={pvOpen} onTogglePreview={() => setPvOpen(o => !o)} />

          <div className="acts">
            <button className="btn alt" disabled={saving} onClick={saveAndClose}>{saving ? 'Saving...' : 'Save draft'}</button>
            {!submitted && <button className="btn" disabled={saving} onClick={openModal}>Submit</button>}
            {submitted && <span className="fn">Already submitted to {item.to}</span>}
          </div>
        </div>
        {pvOpen && file && <FilePreview file={file} onClose={() => setPvOpen(false)} />}
      </div>
      {modal && <ForwardModal onCancel={() => setModal(false)} onConfirm={confirm} />}
    </section>
  );
}
