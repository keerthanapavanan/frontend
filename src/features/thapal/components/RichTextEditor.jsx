import { textToHtml } from '../../../utils/text';
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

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

  const fx = c => { edRef.current.focus(); document.execCommand(c); };

  return (
    <>
      <label id="el">{label}</label>
      <div className="tb">
        <button type="button" title="Bold" onClick={() => fx('bold')}><b>B</b></button>
        <button type="button" title="Italic" onClick={() => fx('italic')}><i>I</i></button>
        <button type="button" title="Underline" onClick={() => fx('underline')}><u>U</u></button>
        <button type="button" title="Bulleted list" onClick={() => fx('insertUnorderedList')}>•</button>
      </div>
      <div className="ed" ref={edRef} contentEditable suppressContentEditableWarning role="textbox"
        aria-labelledby="el" data-ph="Type or paste the advertisement text here" />
    </>
  );
});
export default RichTextEditor;
