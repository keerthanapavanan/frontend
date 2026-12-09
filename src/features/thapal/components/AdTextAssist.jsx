// "Assist" toolbar under the advertisement editor, shared by Standard and Assistant modes.
export default function AdTextAssist({ busy, canUndo, status, onSummarise, onUseLetter, onUndo }) {
  return (
    <div className="assist" role="group" aria-label="Writing help">
      <span>Assist:</span>
      <button type="button" className="chip" disabled={!!busy} onClick={onSummarise}>✨ Summarise</button>
      <button type="button" className="chip" disabled={!!busy} onClick={onUseLetter}>📄 Use full letter text</button>
      {canUndo && <button type="button" className="chip" disabled={!!busy} onClick={onUndo}>↶ Undo</button>}
      {(busy || status) && <span className="ast" aria-live="polite">{busy || status}</span>}
    </div>
  );
}
