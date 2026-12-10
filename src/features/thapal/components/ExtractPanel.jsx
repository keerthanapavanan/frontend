// Result of "Extract and summarise" for the attached file.
// result: { state: 'busy'|'error'|'done', msg?, name?, text?, summary?, facts?, wordCount? }
export default function ExtractPanel({ result, onInsert, onClose }) {
  const head = (
    <div className="xp-h">
      <b>Extract and summarise{result.name ? ` · ${result.name}` : ''}</b>
      {result.state !== 'busy' && <button type="button" className="btn alt sm" onClick={onClose}>Close</button>}
    </div>
  );

  if (result.state !== 'done') {
    return <div className="xp" aria-live="polite">{head}<div className="msg">{result.msg}</div></div>;
  }

  const { summary, facts, text, wordCount } = result;
  return (
    <div className="xp" aria-live="polite">
      {head}
      <div className="xp-b">
        <h4>Summary</h4>
        {summary.length
          ? <ul>{summary.map((s, i) => <li key={i}>{s}</li>)}</ul>
          : <p className="fn">The text is too short to summarise. See the full text below.</p>}

        {facts.length > 0 && (
          <>
            <h4>Key details</h4>
            <dl>{facts.map(f => (
              <div key={f.label}><dt>{f.label}</dt><dd>{f.values.join(' · ')}</dd></div>
            ))}</dl>
          </>
        )}

        <details>
          <summary>Full extracted text ({wordCount.toLocaleString('en-IN')} words)</summary>
          <pre>{text}</pre>
        </details>
      </div>
      <div className="xp-f">
        <button type="button" className="btn alt" disabled={!summary.length} onClick={() => onInsert(summary.join('\n\n'))}>
          Insert summary into advertisement text
        </button>
        <button type="button" className="btn alt" onClick={() => onInsert(text)}>Insert full text</button>
        <span className="fn">The summary is made from key sentences in the file. Review it before use.</span>
      </div>
    </div>
  );
}
