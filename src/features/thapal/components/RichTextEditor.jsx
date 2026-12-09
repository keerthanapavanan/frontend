import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { textToHtml } from '../../../utils/text';

// Toolbar layout: each group is a row of buttons. `cmd` is a document.execCommand name.
const GROUPS = [
  [
    { cmd: 'bold', label: <b>B</b>, title: 'Bold (Ctrl+B)' },
    { cmd: 'italic', label: <i>I</i>, title: 'Italic (Ctrl+I)' },
    { cmd: 'underline', label: <u>U</u>, title: 'Underline (Ctrl+U)' },
    { cmd: 'strikeThrough', label: <s>S</s>, title: 'Strikethrough' },
  ],
  [
    { cmd: 'insertUnorderedList', label: '•≡', title: 'Bulleted list' },
    { cmd: 'insertOrderedList', label: '1.≡', title: 'Numbered list' },
    { cmd: 'outdent', label: '⇤', title: 'Decrease indent' },
    { cmd: 'indent', label: '⇥', title: 'Increase indent' },
  ],
  [
    { cmd: 'justifyLeft', label: '⯇', title: 'Align left' },
    { cmd: 'justifyCenter', label: '≡', title: 'Align centre' },
    { cmd: 'justifyRight', label: '⯈', title: 'Align right' },
    { cmd: 'justifyFull', label: '☰', title: 'Justify' },
  ],
  [
    { cmd: 'undo', label: '↶', title: 'Undo (Ctrl+Z)' },
    { cmd: 'redo', label: '↷', title: 'Redo (Ctrl+Y)' },
    { cmd: 'removeFormat', label: 'Tx', title: 'Clear formatting' },
  ],
];

const BLOCKS = [['p', 'Paragraph'], ['h1', 'Heading 1'], ['h2', 'Heading 2'], ['h3', 'Heading 3'], ['blockquote', 'Quote']];
const SAFE_URL = /^(https?:\/\/|mailto:)/i;

// Demo rich-text editor on contentEditable. Uncontrolled: loads `initialHtml` once and is read
// through the ref: getHtml(), getText(), setHtml(), appendText(). `onChange(html, text)` fires after every edit.
// `id` must be unique on the page when more than one editor is mounted.
// Pasted content is inserted as plain text so foreign markup never reaches the saved HTML.
const RichTextEditor = forwardRef(function RichTextEditor({ initialHtml = '', label = 'Advertisement text', id = 'el', onChange }, ref) {
  const edRef = useRef(null);
  const changeRef = useRef(onChange);
  changeRef.current = onChange;
  const [count, setCount] = useState({ words: 0, chars: 0 });

  const refreshCount = () => {
    const t = edRef.current.textContent.trim();
    setCount({ words: t ? t.split(/\s+/).length : 0, chars: t.length });
  };
  const changed = () => { refreshCount(); changeRef.current?.(edRef.current.innerHTML, edRef.current.innerText); };

  useImperativeHandle(ref, () => ({
    getHtml: () => edRef.current.innerHTML,
    getText: () => edRef.current.textContent,
    // Replaces the whole body (assist actions).
    setHtml: html => { edRef.current.innerHTML = html; changed(); },
    // Adds plain text below any existing content, separated by a rule.
    appendText: text => {
      const ed = edRef.current;
      ed.innerHTML = (ed.textContent.trim() ? ed.innerHTML + '<hr>' : '') + textToHtml(text);
      changed();
    },
  }));
  useEffect(() => { edRef.current.innerHTML = initialHtml; refreshCount(); }, []);

  const run = (cmd, value) => { edRef.current.focus(); document.execCommand(cmd, false, value); changed(); };
  // Keep the text selection while a toolbar control is clicked.
  const keepFocus = e => { if (e.target.tagName !== 'SELECT' && e.target.tagName !== 'INPUT') e.preventDefault(); };

  const addLink = () => {
    const url = window.prompt('Link address (https://…)');
    if (!url) return;
    if (!SAFE_URL.test(url.trim())) { window.alert('Only http, https and mailto links are allowed.'); return; }
    run('createLink', url.trim());
  };
  const onPaste = e => {
    e.preventDefault();
    run('insertText', e.clipboardData.getData('text/plain'));
  };

  return (
    <>
      <label id={id}>{label}</label>
      <div className="tb" role="toolbar" aria-label="Text formatting" onMouseDown={keepFocus}>
        <select aria-label="Text style" defaultValue="p" onChange={e => { run('formatBlock', e.target.value); e.target.value = 'p'; }}>
          {BLOCKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {GROUPS.map((g, i) => (
          <span key={i} className="tg">
            {g.map(b => <button key={b.cmd} type="button" title={b.title} aria-label={b.title} onClick={() => run(b.cmd)}>{b.label}</button>)}
          </span>
        ))}
        <span className="tg">
          <button type="button" title="Insert link" aria-label="Insert link" onClick={addLink}>🔗</button>
          <label className="cp" title="Text colour">A<input type="color" defaultValue="#000000" aria-label="Text colour" onChange={e => run('foreColor', e.target.value)} /></label>
          <label className="cp" title="Highlight">▮<input type="color" defaultValue="#ffff00" aria-label="Highlight colour" onChange={e => run('hiliteColor', e.target.value)} /></label>
        </span>
      </div>
      <div className="ed" ref={edRef} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true"
        aria-labelledby={id} data-ph="Type the advertisement text here" onInput={changed} onPaste={onPaste} />
      <div className="edf">{count.words} words · {count.chars} characters</div>
    </>
  );
});
export default RichTextEditor;
