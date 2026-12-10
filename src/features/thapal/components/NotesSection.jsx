import { useEffect, useRef, useState } from 'react';
import { addNote, listNotes } from '../../../api/notes';
import { CURRENT_USER } from '../../../config/currentUser';

const initials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const stamp = iso => new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function NoteMessage({ note }) {
  const mine = note.authorName === CURRENT_USER.name;
  return (
    <li className={'nm' + (mine ? ' mine' : '')}>
      <span className="av" aria-hidden="true">{initials(note.authorName)}</span>
      <div className="nb">
        <div className="nh">
          <b>{note.authorName}</b>
          {note.authorDesignation && <span>{note.authorDesignation}</span>}
          <time dateTime={note.createdAt}>{stamp(note.createdAt)}</time>
        </div>
        <p>{note.content}</p>
      </div>
    </li>
  );
}

// Notes on a request, shown as chat-style messages. `ensureSaved` resolves to the request id,
// saving a brand-new request first so the note has something to belong to.
export default function NotesSection({ requestId, ensureSaved, toast, onNotes }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const areaRef = useRef(null);
  useEffect(() => { onNotes?.(notes); }, [notes]);

  useEffect(() => {
    if (requestId == null) return;
    let live = true;
    setLoading(true);
    listNotes(requestId)
      // Merge, so a note saved while this load was in flight is not dropped.
      .then(n => live && setNotes(prev => {
        const ids = new Set(n.map(x => x.id));
        return [...n, ...prev.filter(x => !ids.has(x.id))];
      }))
      .catch(e => live && toast(`Could not load notes: ${e.message}`))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [requestId]);

  useEffect(() => { if (open) areaRef.current?.focus(); }, [open]);

  const cancel = () => { setOpen(false); setText(''); };
  const save = async () => {
    const content = text.trim();
    if (!content) { toast('Write a note before saving'); return; }
    setSaving(true);
    try {
      const id = await ensureSaved();
      if (id == null) return; // the request could not be saved; the page already showed why
      const note = await addNote(id, { content, authorName: CURRENT_USER.name, authorDesignation: CURRENT_USER.designation });
      setNotes(n => [...n, note]);
      cancel();
    } catch (e) {
      toast(`Could not save note: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="notes">
      <h3>Notes</h3>
      {loading ? <div className="msg">Loading notes...</div>
        : notes.length ? <ul className="nl" aria-live="polite">{notes.map(n => <NoteMessage key={n.id} note={n} />)}</ul>
        : <div className="msg">No notes yet.</div>}

      <div className="nadd">
        <button type="button" className="btn alt" aria-expanded={open} onClick={() => setOpen(o => !o)}>+ Add notes</button>
      </div>
      {open && (
        <div className="nform">
          <label htmlFor="note_text">Note as {CURRENT_USER.name}, {CURRENT_USER.designation}</label>
          <textarea id="note_text" ref={areaRef} rows={4} maxLength={4000} value={text}
            onChange={e => setText(e.target.value)} placeholder="Write a note for this request" />
          <div className="nact">
            <button type="button" className="btn alt" disabled={saving} onClick={cancel}>Cancel</button>
            <button type="button" className="btn" disabled={saving} onClick={save}>{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
