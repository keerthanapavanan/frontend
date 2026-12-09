import { useRef } from 'react';

export default function Composer({
  text, onText, file, onPickFile, onRemoveFile, onSubmit,
  voiceLang, onToggleLang, listening, onMic, glow,
}) {
  const fileRef = useRef(null);
  return (
    <div className="compw">
      {file && (
        <div className="att">
          <span className="chip">📎 {file.name}<button type="button" className="x" aria-label="Remove file" onClick={onRemoveFile}>×</button></span>
        </div>
      )}
      <form className={'comp' + (glow ? ' glow' : '')} onSubmit={onSubmit}>
        <input ref={fileRef} type="file" className="hide" id="assistant-file" onChange={e => { onPickFile(e.target.files[0]); e.target.value = ''; }} />
        <button type="button" className="ib" onClick={() => fileRef.current.click()} aria-label="Attach a file">📎</button>
        <input id="ci2" value={text} onChange={e => onText(e.target.value)} placeholder="Type, or tap the mic and speak" aria-label="Message" autoComplete="off" />
        <button type="button" className="ib" onClick={onToggleLang} aria-label="Voice language" title="Voice language" style={{ fontSize: 12 }}>
          {voiceLang === 'en-IN' ? 'EN' : 'മല'}
        </button>
        <button type="button" className={'ib' + (listening ? ' on' : '')} onClick={onMic} aria-label="Speak">🎤</button>
        <button className="btn">Send</button>
      </form>
    </div>
  );
}
