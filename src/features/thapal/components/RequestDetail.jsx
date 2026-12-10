import { useRef, useState } from 'react';
import { fetchDocument, saveDocumentText } from '../../../api/documents';
import { useRequests } from '../../../context/RequestsContext';
import { EXTRACT_LABEL, UNSUPPORTED_MSG, extractText, fileKind } from '../../../services/textExtract';
import { AD_TYPES, DEPTS, MEDIA, PRIORITIES } from '../../../config/constants';
import { summarise } from '../../../services/summarise';
import AttachmentField from './AttachmentField';
import ExtractPanel from './ExtractPanel';
import FilePreview from './FilePreview';
import ForwardModal from './ForwardModal';
import MediaCategoryPicker from './MediaCategoryPicker';
import NotesSection from './NotesSection';
import RichTextEditor from './RichTextEditor';
import AdTextAssist from './AdTextAssist';
import { assistStatus, letterText, summariseAd } from '../../../services/adAssist';
import { textToHtml } from '../../../utils/text';
import { DEPTS as DEPT_NAMES } from '../../../config/constants';

export default function RequestDetail({ item, onBack, onPersist, toast }) {
  const [f, setF] = useState({ sub: item.sub, type: item.type, dept: item.dept, pri: item.pri, d1: item.d1, d2: item.d2, med: item.med });
  const [file, setFile] = useState(item.file);
  const [assistBusy, setAssistBusy] = useState('');
  const [assistMsg, setAssistMsg] = useState('');
  const [prevHtml, setPrevHtml] = useState(null); // body before the last assist, for Undo
  const [pvOpen, setPvOpen] = useState(!!item.file); // a file opens in preview by default
  const [modal, setModal] = useState(false);
  const [pvWidth, setPvWidth] = useState(0); // preview width in px; 0 = default half
  const [dragging, setDragging] = useState(false);
  const splitRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [extract, setExtract] = useState(null); // ExtractPanel result, or null when closed
  const [extractMsg, setExtractMsg] = useState('');
  const [uploadMsg, setUploadMsg] = useState('');
  const [uploading, setUploading] = useState(false);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const { uploadDocument } = useRequests();
  const editorRef = useRef(null);
  const subRef = useRef(null);
  const d2Ref = useRef(null);
  const d1Ref = useRef(null);
  const typeRef = useRef(null);
  const deptRef = useRef(null);
  const priRef = useRef(null);
  const submitted = item.status === 'Submitted';

  const set = k => e => {
    const v = e.target.value;
    setF(s => ({ ...s, [k]: k === 'dept' && v !== '' ? +v : v }));
  };
  const toggleMed = m => setF(s => {
    const on = s.med.includes(m);
    return { ...s, med: MEDIA.filter(x => (x === m ? !on : s.med.includes(x))) };
  });
  const collect = () => ({ ...f, sub: f.sub.trim() || 'Untitled request', html: editorRef.current.getHtml(), file });
  const isPristine = () => !f.sub.trim() && !file && !editorRef.current.getText().trim();

  // Runs a save; the buttons stay disabled until the request finishes.
  const run = async fn => { setSaving(true); try { return await fn(); } finally { setSaving(false); } };
  const saveAndClose = () => run(() => onBack(collect(), { discardIfEmpty: isPristine() }));

  // Attach: upload the file and save its text for search. The text goes into the
  // editor only when the user asks, through "Extract and summarise".
  const attachFile = async f => {
    setFile(f);
    setExtract(null);
    setPvOpen(true);
    upload(f);
    const kind = fileKind(f);
    if (!kind) { setExtractMsg(''); return; }
    try {
      const text = await extractText(f);
      if (!text) { setExtractMsg(''); return; }
      const saved = await saveDocumentText(f.name, text, item.id ?? null);
      setExtractMsg(saved.duplicate ? 'Already saved for search.' : 'Saved for search.');
    } catch (e) {
      setExtractMsg(`Not saved for search: ${e.message}`);
    }
  };

  // "Extract and summarise": read the file's text, then summarise it in the panel below.
  const fileNow = useRef(file);
  fileNow.current = file;
  const extractAndSummarise = async () => {
    const target = file;
    if (!target) return;
    const kind = fileKind(target);
    if (!kind) { setExtract({ state: 'error', name: target.name, msg: UNSUPPORTED_MSG }); return; }
    setExtract({ state: 'busy', name: target.name, msg: EXTRACT_LABEL[kind] });
    let next;
    try {
      const text = await extractText(target);
      next = text
        ? { state: 'done', name: target.name, text, ...summarise(text) }
        : { state: 'error', name: target.name, msg: 'No selectable text found. This may be a scanned file, which needs OCR.' };
    } catch {
      next = { state: 'error', name: target.name, msg: 'Could not read text from this file.' };
    }
    if (fileNow.current === target) setExtract(next); // ignore if the file was replaced meanwhile
  };
  const insertText = text => { editorRef.current?.appendText(text); toast('Added to the advertisement text. Please review it.'); };

  // Stores the file on the server. A new request is saved as a draft first so the file has an owner.
  const upload = async f => {
    setUploading(true);
    setUploadMsg('Uploading...');
    try {
      const id = await ensureSaved();
      if (id == null) { setUploadMsg('Not uploaded: the request could not be saved.'); return; }
      await uploadDocument(id, f);
      setUploadMsg('Stored on the server.');
    } catch (e) {
      setUploadMsg(`Upload failed: ${e.message}`);
    } finally {
      setUploading(false);
    }
  };

  // Preview: show the local file, or fetch the stored copy from the server the first time.
  const togglePreview = async () => {
    if (pvOpen) { setPvOpen(false); return; }
    if (!file && item.id != null && item.docName) {
      setLoadingDoc(true);
      try {
        setFile(await fetchDocument(item.id, item.docName, item.docType));
      } catch (e) {
        toast(`Could not load the document: ${e.message}`);
        return;
      } finally {
        setLoadingDoc(false);
      }
    }
    setPvOpen(true);
  };

  // ----- Assist (same behaviour as the Assistant card) -----
  // The letter is the local attachment, or the stored copy fetched from the server.
  const getLetterFile = async () => {
    if (file) return file;
    if (item.id != null && item.docName) {
      const f = await fetchDocument(item.id, item.docName, item.docType);
      setFile(f);
      return f;
    }
    return null;
  };
  const replaceBody = html => {
    setPrevHtml(editorRef.current.getHtml());
    editorRef.current.setHtml(html);
  };
  const runAssist = async (label, fn) => {
    setAssistBusy(label); setAssistMsg('');
    try { setAssistMsg(await fn()); }
    catch (e) { setAssistMsg(e.message); }
    finally { setAssistBusy(''); }
  };
  const summarise = () => runAssist('Summarising...', async () => {
    const letter = await letterText(await getLetterFile());
    const r = await summariseAd(letter || editorRef.current.getText(), { department: DEPT_NAMES[f.dept], advertisementType: f.type });
    replaceBody(textToHtml(r.text));
    return assistStatus(r) + (letter ? '' : ' (Summarised the current text: no readable letter attached.)');
  });
  const useLetter = () => runAssist('Reading the letter...', async () => {
    const letter = await letterText(await getLetterFile());
    if (!letter) throw new Error('There is no letter text to use. Attach a PDF, Word or text file first.');
    replaceBody(textToHtml(letter));
    return 'Replaced the body with the full letter text.';
  });
  const undoAssist = () => {
    if (prevHtml == null) return;
    editorRef.current.setHtml(prevHtml);
    setPrevHtml(null);
    setAssistMsg('Undone.');
  };

  // A note needs a saved request. Existing requests are used as-is; a new one is saved as a draft first.
  const ensureSaved = async () => {
    if (item.id != null) return item.id;
    const saved = await onPersist(collect());
    return saved ? saved.id : null;
  };

  // Drag the divider to resize the preview. The form keeps at least MIN_FORM px.
  const MIN_PV = 280, MIN_FORM = 360;
  const limit = w => {
    const total = splitRef.current.getBoundingClientRect().width;
    return Math.round(Math.min(Math.max(w, MIN_PV), Math.max(MIN_PV, total - MIN_FORM - 16)));
  };
  const startResize = e => { setDragging(true); e.currentTarget.setPointerCapture(e.pointerId); };
  const moveResize = e => { if (dragging) setPvWidth(limit(splitRef.current.getBoundingClientRect().right - e.clientX - 5)); };
  const endResize = () => setDragging(false);
  const keyResize = e => {
    const d = { ArrowLeft: 24, ArrowRight: -24 }[e.key];
    if (!d) return;
    e.preventDefault();
    const cur = pvWidth || splitRef.current.getBoundingClientRect().width / 2;
    setPvWidth(limit(cur + d));
  };

  const openModal = () => {
    const required = [
      [!f.sub.trim(), subRef, 'Add a subject before submitting'],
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
      <div ref={splitRef} className={'split' + (pvOpen && file ? ' two' : '')} style={pvOpen && file && pvWidth ? { '--pvw': `${pvWidth}px` } : undefined}>
        <div className="card pad">
          <div className="g">
            <div className="full-row">
              <label htmlFor="f_sub">Subject</label>
              <input id="f_sub" ref={subRef} value={f.sub} onChange={set('sub')} placeholder="Short title of the request" />
            </div>
            {/* The server assigns the reference number on first save, so a new request does not show it. */}
            {item.id != null && (
              <div><label htmlFor="f_ref">Reference no.</label><input id="f_ref" value={item.ref} readOnly /></div>
            )}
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
              <MediaCategoryPicker value={f.med} onToggle={toggleMed} />
            </div>
          </div>

          <RichTextEditor ref={editorRef} initialHtml={item.html} />
          <AdTextAssist busy={assistBusy} status={assistMsg} canUndo={prevHtml != null}
            onSummarise={summarise} onUseLetter={useLetter} onUndo={undoAssist} />
          <AttachmentField file={file} savedName={item.docName} onChange={attachFile}
            status={[uploadMsg, extractMsg].filter(Boolean).join(' · ')}
            busy={uploading} loadingPreview={loadingDoc}
            previewOpen={pvOpen} onTogglePreview={togglePreview}
            onExtract={extractAndSummarise} extracting={extract?.state === 'busy'} />
          {extract && <ExtractPanel result={extract} onInsert={insertText} onClose={() => setExtract(null)} />}

          <div className="acts">
            <button className="btn alt" disabled={saving} onClick={saveAndClose}>{saving ? 'Saving...' : 'Save draft'}</button>
            {!submitted && <button className="btn" disabled={saving} onClick={openModal}>Submit</button>}
            {submitted && <span className="fn">Already submitted to {item.to}</span>}
          </div>

          <NotesSection requestId={item.id} ensureSaved={ensureSaved} toast={toast} />
        </div>
        {pvOpen && file && (
          <>
            <div className={'splitter' + (dragging ? ' drag' : '')} role="separator" aria-orientation="vertical" tabIndex={0}
              aria-label="Resize preview. Drag, or use the left and right arrow keys."
              onPointerDown={startResize} onPointerMove={moveResize} onPointerUp={endResize} onPointerCancel={endResize} onKeyDown={keyResize} />
            <FilePreview file={file} onClose={() => setPvOpen(false)} />
          </>
        )}
      </div>
      {modal && <ForwardModal onCancel={() => setModal(false)} onConfirm={confirm} />}
    </section>
  );
}
