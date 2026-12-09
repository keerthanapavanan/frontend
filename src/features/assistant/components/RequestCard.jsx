import { useState } from 'react';
import { AD_TYPES, DEPTS, MEDIA, PRIORITIES } from '../../../config/constants';
import { htmlToText } from '../../../utils/text';
import AdTextAssist from '../../thapal/components/AdTextAssist';
import AttachmentField from '../../thapal/components/AttachmentField';
import FilePreview from '../../thapal/components/FilePreview';
import ForwardModal from '../../thapal/components/ForwardModal';
import NotesSection from '../../thapal/components/NotesSection';
import RichTextEditor from '../../thapal/components/RichTextEditor';
import { keyFacts, missing } from '../nlp';

const FACT_HEAD = 'Check against the letter';

function Facts({ draft }) {
  const k = keyFacts(draft);
  if (!k) return null;
  return k.lost.length
    ? <span className="no">{FACT_HEAD}: {k.total - k.lost.length} of {k.total} key facts kept. Missing: {k.lost.slice(0, 4).join(', ')}</span>
    : <span className="ok">✓ {FACT_HEAD}: all {k.total} key facts are in the advertisement text.</span>;
}

// The request being built or edited in the chat: every field, rich-text body with writing help,
// attachment with preview, notes, and Save / Submit. `disabled` shows a frozen, read-only copy
// once it has been sent, saved or discarded. `a` is the object returned by useAssistant.
export default function RequestCard({ cardId, draft: d, disabled, a }) {
  const [pvOpen, setPvOpen] = useState(false);
  const [pvFile, setPvFile] = useState(null);
  const [loadingPv, setLoadingPv] = useState(false);
  const [modal, setModal] = useState(false);
  const m = missing(d);
  const need = f => (!disabled && m.some(x => x.startsWith(f)) ? ' need' : '');
  const set = k => e => a.editDraft({ [k]: k === 'dept' ? +e.target.value : e.target.value });
  const busy = !!a.working;
  const localFile = d.file || d.storedFile || null;

  const togglePreview = async () => {
    if (pvOpen) { setPvOpen(false); return; }
    setLoadingPv(true);
    try {
      const f = await a.loadStoredFile();
      if (!f) return;
      setPvFile(f);
      setPvOpen(true);
    } catch (e) {
      a.notify(`Could not load the document: ${e.message}`);
    } finally {
      setLoadingPv(false);
    }
  };
  const attach = f => { setPvFile(f); setPvOpen(true); a.attachFile(f); };
  const openSubmit = () => {
    if (m.length) { a.notify(`Still needed: ${m.join(', ')}`); return; }
    setModal(true);
  };
  const confirm = (section, users) => { setModal(false); a.submitTo(section, users); };

  return (
    <>
      <div className="cg">
        <div className={'fw' + need('subject')} style={{ gridColumn: '1/-1' }}>
          <label>Subject</label><input disabled={disabled} value={d.sub} onChange={set('sub')} />
        </div>
        <div className="fw"><label>Reference no.</label><input disabled value={d.ref} readOnly /></div>
        <div className="fw">
          <label>Advertisement type</label>
          <select disabled={disabled} value={d.type} onChange={set('type')}>{AD_TYPES.map(t => <option key={t}>{t}</option>)}</select>
        </div>
        <div className={'fw' + need('department')}>
          <label>Issuing department</label>
          <select disabled={disabled} value={d.dept} onChange={set('dept')}>
            <option value={-1}>Select department</option>
            {DEPTS.map((t, i) => <option key={t} value={i}>{t}</option>)}
          </select>
        </div>
        <div className="fw">
          <label>Priority</label>
          <select disabled={disabled} value={d.pri} onChange={set('pri')}>{PRIORITIES.map(t => <option key={t}>{t}</option>)}</select>
        </div>
        <div className={'fw' + need('publication date')}><label>Publication from</label><input disabled={disabled} type="date" value={d.d1} onChange={set('d1')} /></div>
        <div className={'fw' + need('publication date')}><label>Publication to</label><input disabled={disabled} type="date" value={d.d2} onChange={set('d2')} /></div>
        <div className={'fw' + need('media category')} style={{ gridColumn: '1/-1' }}>
          <label>Media category</label>
          <div className="mchips">
            {MEDIA.map(x => (
              <button key={x} type="button" disabled={disabled} className={'mc' + (d.med.includes(x) ? ' on' : '')} onClick={() => a.toggleMedia(x)}>{x}</button>
            ))}
          </div>
        </div>

        <div className={'fw' + need('advertisement text')} style={{ gridColumn: '1/-1' }}>
          {disabled ? (
            <>
              <label>Advertisement text</label>
              <div className="ed ro">{htmlToText(d.html ?? '') || d.text}</div>
            </>
          ) : (
            <>
              <RichTextEditor key={`${cardId}-${d.bodyRev}`} id={`ed-${cardId}`} initialHtml={d.html} onChange={a.editBody} />
              <AdTextAssist busy={a.working} canUndo={d.prevHtml != null}
                onSummarise={() => a.assist('summarise')} onUseLetter={() => a.assist('letter')} onUndo={a.undoAssist} />
            </>
          )}
        </div>

        <div className="fw" style={{ gridColumn: '1/-1' }}>
          {disabled ? (
            <><label>Attachment</label><div className="fn">{d.file?.name || d.docName || 'None'}</div></>
          ) : (
            <AttachmentField
              file={localFile} savedName={d.docName} onChange={attach}
              status={a.working} busy={busy} loadingPreview={loadingPv}
              previewOpen={pvOpen} onTogglePreview={togglePreview}
            />
          )}
        </div>
      </div>

      {!disabled && pvOpen && (d.file || pvFile) && (
        <div className="cpv"><FilePreview file={d.file || pvFile} onClose={() => setPvOpen(false)} /></div>
      )}

      <div className="chk"><Facts draft={d} /></div>
      <div className="acts">
        <button className="btn alt" type="button" disabled={disabled || busy} onClick={a.saveDraft}>Save as draft</button>
        <button className="btn alt" type="button" disabled={disabled || busy} onClick={a.discard}>Discard</button>
        <button className="btn" type="button" disabled={disabled || busy} onClick={openSubmit}>Submit…</button>
      </div>

      {!disabled && <NotesSection requestId={d.editId ?? null} ensureSaved={a.ensureSaved} toast={a.notify} />}
      {modal && <ForwardModal onCancel={() => setModal(false)} onConfirm={confirm} />}
    </>
  );
}
