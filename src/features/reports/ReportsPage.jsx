import { useMemo, useState } from 'react';
import { useRequests } from '../../context/RequestsContext';
import { TEMPLATES, buildReport } from './buildReport';
import ReportChat from './components/ReportChat';
import ReportView from './components/ReportView';

// Reports on submitted files: three templates, an overall summary, and a chat that
// builds a report from the column names the user types.
export default function ReportsPage() {
  const { items, status, error, reload } = useRequests();
  const submitted = useMemo(() => items.filter(x => x.status === 'Submitted'), [items]);
  const [spec, setSpec] = useState(null); // what to build; the report is rebuilt when data changes
  const report = useMemo(() => (spec ? buildReport(spec, submitted) : null), [spec, submitted]);

  return (
    <section>
      <div className="top no-print">
        <h2>Reports</h2>
        <span className="fn">{submitted.length} submitted file{submitted.length === 1 ? '' : 's'}</span>
        <button className="btn" style={{ marginLeft: 'auto' }} aria-pressed={spec?.kind === 'summary'} onClick={() => setSpec({ kind: 'summary' })}>
          Generate report summary
        </button>
      </div>

      {status === 'error' && (
        <div className="card msg no-print">Could not load requests: {error} <button className="btn alt sm" onClick={reload}>Retry</button></div>
      )}

      <div className="rp">
        <div className="rp-main">
          <h4 className="rp-lbl no-print">Templates</h4>
          <div className="rp-tpl no-print">
            {TEMPLATES.map(t => {
              const on = spec?.kind === 'template' && spec.key === t.key;
              return (
                <button key={t.key} className={'rp-card' + (on ? ' on' : '')} aria-pressed={on} onClick={() => setSpec({ kind: 'template', key: t.key })}>
                  <b>{t.name}</b><span>{t.description}</span>
                </button>
              );
            })}
          </div>
          {status === 'loading' && !items.length
            ? <div className="card msg">Loading requests...</div>
            : report
            ? <ReportView report={report} />
            : <div className="card msg no-print">Choose a template, generate the report summary, or type column names in the report assistant.</div>}
        </div>
        <ReportChat fileCount={submitted.length} onBuild={keys => setSpec({ kind: 'custom', keys })} />
      </div>
    </section>
  );
}
