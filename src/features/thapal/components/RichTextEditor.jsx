import { textToHtml } from '../../../utils/text';
import { Fragment, forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

// Uncontrolled editor. Loads `initialHtml` once; use ref.getHtml() / ref.appendText().
const RichTextEditor = forwardRef(function RichTextEditor({ initialHtml = '', label = 'Advertisement text' }, ref) {
  const edRef = useRef(null);
  useImperativeHandle(ref, () => ({
    getHtml: () => edRef.current.innerHTML,
    getText: () => edRef.current.textContent,
    // Adds plain text below any existing content, separated by a rule.
    appendText: text => {
      const ed = edRef.current;
      ed.innerHTML = (ed.textContent.trim() ? ed.innerHTML + '<hr>' : '') + textToHtml(text);
    },
  }));
  useEffect(() => { edRef.current.innerHTML = initialHtml; }, []);

  // Remember the selection so toolbar controls (especially the style dropdown,
  // which takes focus) apply to the text the user highlighted.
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
  const keep = e => e.preventDefault(); // keeps the selection when a button is pressed

  return (
    <>
      <label id="el">{label}</label>
      <div className="tb" role="toolbar" aria-label="Text formatting">
        <select aria-label="Text style" defaultValue=""
          onChange={e => { fx('formatBlock', e.target.value); e.target.value = ''; }}>
          <option value="" disabled>Style</option>
          <option value="P">Paragraph</option>
          <option value="H2">Heading</option>
          <option value="H3">Subheading</option>
          <option value="BLOCKQUOTE">Quote</option>
        </select>
        {TOOL_GROUPS.map((group, gi) => (
          <Fragment key={gi}>
            <span className="sep" aria-hidden="true" />
            {group.map(([cmd, title, content]) => (
              <button key={cmd} type="button" title={title} aria-label={title} onMouseDown={keep} onClick={() => fx(cmd)}>
                {content}
              </button>
            ))}
          </Fragment>
        ))}
      </div>
      <div className="ed" ref={edRef} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true"
        onBlur={saveRange} onKeyUp={saveRange} onMouseUp={saveRange}
        aria-labelledby="el" data-ph="Type or paste the advertisement text here" />
    </>
  );
});
export default RichTextEditor;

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
