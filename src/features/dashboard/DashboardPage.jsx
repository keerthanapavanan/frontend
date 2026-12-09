import { useMemo, useState } from 'react';
import { useRequests } from '../../context/RequestsContext';
import { fmtInr } from '../../utils/format';
import MediaSplitChart from './components/MediaSplitChart';
import ReleaseOrdersChart from './components/ReleaseOrdersChart';
import RequestsByDeptChart from './components/RequestsByDeptChart';
import SpendTrendChart from './components/SpendTrendChart';
import StatCard from './components/StatCard';
import { FINANCIAL_YEARS, getDashboard } from './data/mockDashboard';

const pct = (a, b) => (b ? (a / b) * 100 : 0);

export default function DashboardPage() {
  const { items } = useRequests();
  const [fy, setFy] = useState(FINANCIAL_YEARS[0]);
  const d = useMemo(() => getDashboard(fy), [fy]);

  return (
    <section>
      <div className="top">
        <h2>Dashboard</h2>
        <label className="fy">Financial year
          <select value={fy} onChange={e => setFy(e.target.value)} aria-label="Financial year">
            {FINANCIAL_YEARS.map(y => <option key={y}>{y}</option>)}
          </select>
        </label>
      </div>
      <p className="note">Budget, billing and release-order figures are sample data until the backend provides them. The department chart uses live requests.</p>

      <div className="stats">
        <StatCard label="Total budget" value={fmtInr(d.budget)} note={`Financial year ${fy}`} />
        <StatCard label="Budget utilised" value={fmtInr(d.utilised)} progress={pct(d.utilised, d.budget)}
          note={`${pct(d.utilised, d.budget).toFixed(1)}% of budget · ${fmtInr(d.budget - d.utilised)} left`} />
        <StatCard label="Total billed amount" value={fmtInr(d.billed)} progress={pct(d.billed, d.utilised)}
          note={`${pct(d.billed, d.utilised).toFixed(1)}% of utilised amount`} />
        <StatCard label="Release orders issued" value={d.orders.toLocaleString('en-IN')}
          note={`Average ${fmtInr(d.utilised / (d.orders || 1))} per order`} />
      </div>

      <div className="charts">
        <div className="wide"><SpendTrendChart months={d.months} budget={d.budget} /></div>
        <MediaSplitChart data={d.media} />
        <ReleaseOrdersChart months={d.months} />
        <div className="wide"><RequestsByDeptChart items={items} /></div>
      </div>
    </section>
  );
}
