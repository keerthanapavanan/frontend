// `progress` (0-100) draws a bar under the value.
export default function StatCard({ label, value, note, progress }) {
  return (
    <div className="card stat">
      <div className="sl">{label}</div>
      <div className="sv">{value}</div>
      {progress != null && (
        <div className="sbar" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
          <i style={{ width: `${Math.min(100, progress)}%` }} />
        </div>
      )}
      <div className="sn">{note}</div>
    </div>
  );
}
