import { AD_TYPES, DEPTS, MEDIA, PRIORITIES } from '../../../config/constants';
import { keyFacts, missing } from '../nlp';

const FACT_HEAD = 'Check against the letter';

function Facts({ draft }) {
  const k = keyFacts(draft);
  if (!k) return null;
  return k.lost.length
    ? <span className="no">{FACT_HEAD}: {k.total - k.lost.length} of {k.total} key facts kept. Missing: {k.lost.slice(0, 4).join(', ')}</span>
    : <span className="ok">✓ {FACT_HEAD}: all {k.total} key facts are in the advertisement text.</span>;
}

// Editable summary of the request being built. `disabled` freezes it once sent, saved or discarded.
export default function RequestCard({ draft: d, disabled, onChange, onToggleMedia, onSave, onDiscard, onSend, onViewFile }) {
  const m = missing(d);
  const need = f => (!disabled && m.some(x => x.startsWith(f)) ? ' need' : '');
  const set = k => e => onChange({ [k]: k === 'dept' ? +e.target.value : e.target.value });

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
              <button key={x} type="button" disabled={disabled} className={'mc' + (d.med.includes(x) ? ' on' : '')} onClick={() => onToggleMedia(x)}>{x}</button>
            ))}
          </div>
        </div>
        <div className={'fw' + need('advertisement text')} style={{ gridColumn: '1/-1' }}>
          <label>Advertisement text</label>
          <textarea disabled={disabled} rows={5} value={d.text} onChange={set('text')} />
        </div>
      </div>
      <div className="chk"><Facts draft={d} /></div>
      <div className="acts">
        {d.file && <button className="btn alt" type="button" disabled={disabled} onClick={onViewFile}>View file</button>}
        <button className="btn alt" type="button" disabled={disabled} onClick={onSave}>Save as draft</button>
        <button className="btn alt" type="button" disabled={disabled} onClick={onDiscard}>Discard</button>
        <button className="btn" type="button" disabled={disabled} onClick={onSend}>Send to...</button>
      </div>
    </>
  );
}
