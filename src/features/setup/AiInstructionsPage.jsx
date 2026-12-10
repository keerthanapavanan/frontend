import { useEffect, useMemo, useState } from 'react';
import { createInstructionSet, deleteInstructionSet, listInstructionSets, updateInstructionSet } from '../../api/aiInstructions';
import { SUMMARY_TASK_BY_TYPE } from '../../config/aiTasks';
import { useToast } from '../../context/ToastContext';
import InstructionCard from './components/InstructionCard';
import InstructionEditor from './components/InstructionEditor';

// Setup > AI instruction sets: Keep-style tiles of the rules the AI follows per task.
export default function AiInstructionsPage() {
  const toast = useToast();
  const [sets, setSets] = useState([]);
  const [state, setState] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new, object = edit
  const [deletingId, setDeletingId] = useState(null);

  const load = async () => {
    setState('loading');
    try { setSets(await listInstructionSets()); setState('ready'); }
    catch (e) { setError(e.message); setState('error'); }
  };
  useEffect(() => { load(); }, []);

  // Advertisement types whose Prune button uses each task key.
  const usedBy = useMemo(() => {
    const m = {};
    Object.entries(SUMMARY_TASK_BY_TYPE).forEach(([type, key]) => { (m[key] ||= []).push(type); });
    m['advertisement-summary'] = [...(m['advertisement-summary'] || []), 'Other types'];
    m.chat = ['Help chat'];
    return m;
  }, []);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = s ? sets.filter(x => [x.title, x.taskKey, x.description, x.role, ...x.rules].join(' ').toLowerCase().includes(s)) : sets;
    return [...list].sort((a, b) => (a.taskKey === 'common' ? -1 : b.taskKey === 'common' ? 1 : a.title.localeCompare(b.title)));
  }, [sets, q]);

  const save = async data => {
    if (editing) {
      const saved = await updateInstructionSet(editing.id, data);
      setSets(s => s.map(x => (x.id === saved.id ? saved : x)));
      toast(`Saved “${saved.title}”`);
    } else {
      const saved = await createInstructionSet(data);
      setSets(s => [...s, saved]);
      toast(`Added “${saved.title}”`);
    }
    setEditing(undefined);
  };

  const remove = async set => {
    setDeletingId(set.id);
    try {
      await deleteInstructionSet(set.id);
      setSets(s => s.filter(x => x.id !== set.id));
      toast(`Deleted “${set.title}”`);
    } catch (e) {
      toast(`Could not delete: ${e.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section>
      <div className="top">
        <h2>AI instruction sets</h2>
        <button className="btn" style={{ marginLeft: 'auto' }} onClick={() => setEditing(null)}>+ Add new</button>
      </div>
      <p className="note">The rules the AI follows for each task. Changes apply to the next AI call. The common rules are added to every task.</p>
      <div className="bar">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search instruction sets" aria-label="Search instruction sets" />
      </div>

      {state === 'loading' && <div className="msg">Loading…</div>}
      {state === 'error' && <div className="msg">Could not load: {error} <button className="btn alt" onClick={load}>Retry</button></div>}
      {state === 'ready' && (shown.length ? (
        <div className="kgrid">
          {shown.map(s => (
            <InstructionCard key={s.id} set={s} usedBy={usedBy[s.taskKey] || []}
              deleting={deletingId === s.id} onEdit={setEditing} onDelete={remove} />
          ))}
        </div>
      ) : <div className="msg">{q ? 'No set matches the search.' : 'No instruction sets yet. Add one to get started.'}</div>)}

      {editing !== undefined && <InstructionEditor set={editing} existingKeys={sets.map(x => x.taskKey)} onSave={save} onClose={() => setEditing(undefined)} />}
    </section>
  );
}
