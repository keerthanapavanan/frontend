import { useEffect, useState } from 'react';

export default function FilePreview({ file, onClose }) {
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
