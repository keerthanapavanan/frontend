import { useRef } from 'react';

export default function AttachmentField({ file, savedName, onChange, previewOpen, onTogglePreview, status }) {
  const fileRef = useRef(null);
  const attach = e => { const x = e.target.files[0]; if (x) onChange(x); };
  return (
    <>
      <label>Attachment (the original thapal)</label>
      <div className="file">
        <input ref={fileRef} type="file" className="hide" onChange={attach} />
        <button className="btn alt" type="button" onClick={() => fileRef.current.click()}>Browse</button>
        <button className="btn" type="button" disabled={!file} onClick={onTogglePreview}>
          {previewOpen && file ? 'Hide preview' : 'Preview'}
        </button>
        <span className="fn">{file ? `${file.name} (${Math.ceil(file.size / 1024)} KB)` : savedName ? `${savedName} (saved name only, re-attach to preview)` : 'No file chosen'}</span>
        {status && <span className="fn" aria-live="polite">{status}</span>}
      </div>
    </>
  );
}
