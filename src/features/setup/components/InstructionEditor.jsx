import { useEffect, useRef, useState } from 'react';

const slug = t => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);

// Task key for a new set, made from the title and unique among `taken`.
// Titles with no Latin letters (e.g. Malayalam) get a generic key.
function keyFor(title, taken) {
  const base = slug(title) || 'task';
  let key = base;
  for (let n = 2; taken.has(key); n++) key = `${base}-${n}`;
  return key;
}

// Add / edit dialog. `set` is null for a new one. onSave resolves on success, rejects with an Error.
// The task key (made from the title on create) and the role are not edited here; an edit keeps them.
export default function InstructionEditor({ set, existingKeys = [], onSave, onClose }) {
  const isNew = !set;
  const [f, setF] = useState(() => ({
    title: set?.title || '',
    description: set?.description || '',
    rules: (set?.rules || []).join('\n'),
    maxInputChars: set?.maxInputChars ?? 12000,
  }));
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const firstRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    firstRef.current?.focus();
    const k = e => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, []);

  const set_ = k => e => {
    const v = e.target.value;
    setF(s => ({ ...s, [k]: v }));
    setErr('');
  };

  const save = async e => {
    e.preventDefault();
    const rules = f.rules.split('\n').map(r => r.trim()).filter(Boolean);
    if (!f.title.trim()) return setErr('Give the set a title.');
    if (!rules.length) return setErr('Add at least one rule (one per line).');
    const max = Number(f.maxInputChars);
    if (!Number.isInteger(max) || max < 500 || max > 100000) return setErr('Max input must be a whole number from 500 to 100000.');
    setSaving(true);
    try {
      const taskKey = isNew ? keyFor(f.title, new Set(existingKeys)) : set.taskKey;
      await onSave({ ...f, taskKey, role: set?.role ?? null, title: f.title.trim(), rules, maxInputChars: max });
    } catch (ex) {
      setErr(ex.message);
      setSaving(false);
    }
  };

  return (
    <div className="ov" role="dialog" aria-modal="true" aria-labelledby="ie-t" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <form className="md kedit" onSubmit={save}>
        <div className="h">
          <h3 id="ie-t">{isNew ? 'New AI instruction set' : `Edit: ${set.title}`}</h3>
          <p>{set?.taskKey === 'common' ? 'These rules are added to every task.' : 'The AI follows these rules for this task.'}</p>
        </div>
        <div className="kbody">
          <label htmlFor="ie-title">Title</label>
          <input id="ie-title" ref={firstRef} value={f.title} onChange={set_('title')} maxLength={250} placeholder="e.g. Tender summary" />


          <label htmlFor="ie-desc">Description</label>
          <input id="ie-desc" value={f.description} onChange={set_('description')} maxLength={500} placeholder="What this set is for" />


          <label htmlFor="ie-rules">Rules (one per line)</label>
          <textarea id="ie-rules" rows={9} value={f.rules} onChange={set_('rules')}
            placeholder={'Keep every reference number and date exactly as written.\nKeep it under 120 words.'} />

          {set?.taskKey !== 'common' && (
            <>
              <label htmlFor="ie-max">Max input (characters sent to the AI)</label>
              <input id="ie-max" type="number" min={500} max={100000} step={500} value={f.maxInputChars} onChange={set_('maxInputChars')} />
            </>
          )}
        </div>
        <div className="f">
          <span className="s" role="alert">{err}</span>
          <button type="button" className="btn alt" disabled={saving} onClick={onClose}>Cancel</button>
          <button className="btn" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}
