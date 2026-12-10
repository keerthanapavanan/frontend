import { useState } from 'react';

const MAX_RULES = 5;
const when = iso => (iso ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

// One tile. `usedBy` lists the advertisement types whose Prune button uses this set.
export default function InstructionCard({ set, usedBy, onEdit, onDelete, deleting }) {
  const [confirm, setConfirm] = useState(false);
  const common = set.taskKey === 'common';
  const extra = set.rules.length - MAX_RULES;

  return (
    <article className={'kcard' + (common ? ' common' : '')}>
      <div className="kh">
        <h3>{set.title}</h3>
        <code>{set.taskKey}</code>
      </div>
      {set.description && <p className="kdesc">{set.description}</p>}
      {set.role && <p className="krole">{set.role}</p>}
      {set.rules.length ? (
        <ul className="krules">
          {set.rules.slice(0, MAX_RULES).map((r, i) => <li key={i}>{r}</li>)}
          {extra > 0 && <li className="kmore">+ {extra} more rule{extra > 1 ? 's' : ''}</li>}
        </ul>
      ) : <p className="kdesc">No rules yet.</p>}
      <div className="kmeta">
        {common ? <span className="ktag">Applies to every task</span>
          : usedBy.length > 0 && <span className="ktag">Used by: {usedBy.join(', ')}</span>}
        <span>Updated {when(set.updatedAt)}{set.updatedBy ? ` by ${set.updatedBy}` : ''}</span>
      </div>
      <div className="kacts">
        {confirm ? (
          <>
            <span className="kask">Delete this set?</span>
            <button type="button" className="tlink danger" disabled={deleting} onClick={() => onDelete(set)}>{deleting ? 'Deleting…' : 'Yes, delete'}</button>
            <button type="button" className="tlink" disabled={deleting} onClick={() => setConfirm(false)}>Cancel</button>
          </>
        ) : (
          <>
            <button type="button" className="tlink" onClick={() => onEdit(set)}>Edit</button>
            {!common && <button type="button" className="tlink danger" onClick={() => setConfirm(true)}>Delete</button>}
          </>
        )}
      </div>
    </article>
  );
}
