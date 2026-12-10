import { useMemo } from 'react';
import { DEPTS } from '../../../config/constants';
import { fmtDate } from '../../../utils/format';

export default function RequestList({ items, status, q, setQ, onOpen, onNew, loadStatus, error, onRetry }) {
  const rows = useMemo(() => {
    const s = q.toLowerCase();
    return items
      .filter(x => x.status === status && (x.sub + (DEPTS[x.dept] ?? '') + x.ref).toLowerCase().includes(s))
      .sort((a, b) => b.rec.localeCompare(a.rec) || b.id - a.id);
  }, [items, status, q]);

  return (
    <section>
      <div className="top">
        <h2>{status === 'Draft' ? 'Drafts' : 'Submitted files'}</h2>
        {status === 'Draft' && <button className="btn" style={{ marginLeft: 'auto' }} onClick={onNew}>New request</button>}
      </div>
      <div className="bar">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by subject, department or reference" aria-label="Search" />
      </div>
      <div className="card">
        <table>
          <thead>
            <tr><th>Subject</th><th>Department</th><th>Reference</th><th>Type</th><th>Received</th><th>Priority</th><th>Status</th></tr>
          </thead>
          <tbody>
            {loadStatus === 'loading' && !items.length ? (
              <tr><td colSpan={7} className="msg">Loading requests...</td></tr>
            ) : loadStatus === 'error' ? (
              <tr><td colSpan={7} className="msg">
                Could not load requests: {error} <button className="btn alt" onClick={onRetry}>Retry</button>
              </td></tr>
            ) : rows.length ? rows.map(x => (
              <tr key={x.id} tabIndex={0} onClick={() => onOpen(x.id)} onKeyDown={e => e.key === 'Enter' && onOpen(x.id)}>
                <td><b>{x.sub}</b></td>
                <td>{DEPTS[x.dept] ?? '—'}</td>
                <td>{x.ref || '—'}</td>
                <td>{x.type || '—'}</td>
                <td>{fmtDate(x.rec)}</td>
                <td className={x.pri && x.pri !== 'Normal' ? 'urg' : ''}>{x.pri || '—'}</td>
                <td><span className={'pill' + (x.status === 'Draft' ? '' : ' ok')}>{x.status}</span></td>
              </tr>
            )) : (
              <tr><td colSpan={7} className="msg">Nothing here. Clear the search, switch section, or create a new request.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
