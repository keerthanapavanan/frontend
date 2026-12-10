import { useRef } from 'react';

const UploadIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="currentColor">
    <path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z" />
  </svg>
);
const EyeIcon = ({ off }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="currentColor">
    {off
      ? <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46A11.804 11.804 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78 3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z" />
      : <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />}
  </svg>
);

// Material-style buttons: "Browse" (contained) and "Preview" (outlined).
// `savedName` is the document stored on the server; Preview fetches it when there is no local file.
export default function AttachmentField({ file, savedName, onChange, previewOpen, onTogglePreview, status, busy, loadingPreview, onExtract, extracting }) {
  const fileRef = useRef(null);
  const attach = e => { const x = e.target.files[0]; if (x) onChange(x); e.target.value = ''; };
  const showing = previewOpen && !!file;
  return (
    <>
      <label>Attachment (the original thapal)</label>
      <div className="file">
        <input ref={fileRef} type="file" className="hide" onChange={attach} />
        <button className="mbtn contained" type="button" disabled={busy} onClick={() => fileRef.current.click()}>
          <UploadIcon />Browse
        </button>
        <button className="mbtn outlined" type="button" disabled={(!file && !savedName) || loadingPreview} aria-pressed={showing} onClick={onTogglePreview}>
          <EyeIcon off={showing} />{loadingPreview ? 'Loading...' : showing ? 'Hide preview' : 'Preview'}
        </button>
        {onExtract && (
          <button className="mbtn outlined" type="button" disabled={!file || extracting} onClick={onExtract}
            title="Read the text in the attached file and summarise it">
            {extracting ? 'Extracting…' : 'Extract and summarise'}
          </button>
        )}
        <span className="fn">{file ? `${file.name} (${Math.ceil(file.size / 1024)} KB)` : savedName ? `${savedName} (stored on the server)` : 'No file chosen'}</span>
        {status && <span className="fn" aria-live="polite">{status}</span>}
      </div>
    </>
  );
}
