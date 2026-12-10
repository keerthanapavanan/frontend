import { toCsv } from '../buildReport';

const clip = (s, n = 160) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

function downloadCsv(report) {
  // BOM so Excel opens Malayalam and other non-ASCII text correctly.
  const blob = new Blob(['\ufeff' + toCsv(report)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: report.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() + '.csv',
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ReportView({ report }) {
  const { title, subtitle, narrative, summary, columns, groups, empty } = report;
  const hasTable = columns.length > 0 && !empty;

  return (
    <article className="card rp-doc" aria-label={title}>
      <div className="rp-dh">
        <div><h3>{title}</h3><p>{subtitle}</p></div>
        <div className="rp-act no-print">
          <button className="btn alt sm" onClick={() => window.print()}>Print</button>
          {hasTable && <button className="btn alt sm" onClick={() => downloadCsv(report)}>Download CSV</button>}
        </div>
      </div>

      {empty ? <div className="msg">{empty}</div> : (
        <>
          {narrative.length > 0 && <ul className="rp-nar">{narrative.map((l, i) => <li key={i}>{l}</li>)}</ul>}
          {summary.length > 0 && (
            <div className="rp-sum">
              {summary.map(s => (
                <div key={s.label} className="rp-stat">
                  <h4>{s.label}</h4>
                  <ul>{s.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
                </div>
              ))}
            </div>
          )}
          {hasTable && groups.map((g, gi) => (
            <div key={g.title ?? gi} className="rp-grp">
              {g.title && <h4>{g.title} <small>({g.rows.length})</small></h4>}
              <div className="rp-tw">
                <table>
                  <thead><tr>{columns.map(c => <th key={c.key}>{c.label}</th>)}</tr></thead>
                  <tbody>
                    {g.rows.map(r => (
                      <tr key={r.id}>
                        {columns.map(c => {
                          const v = String(c.get(r) ?? '');
                          return <td key={c.key} className={c.kind === 'longtext' ? 'long' : undefined}>
                            {c.kind === 'longtext' ? clip(v) : v || '—'}
                          </td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </>
      )}
    </article>
  );
}
