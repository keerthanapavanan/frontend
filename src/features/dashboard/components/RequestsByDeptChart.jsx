import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DEPTS } from '../../../config/constants';
import ChartCard from './ChartCard';
import { PALETTE, axisTick, tooltipStyle } from './chartTheme';

// Live data: counts the requests currently loaded from the API.
export default function RequestsByDeptChart({ items }) {
  const data = useMemo(() => {
    const rows = DEPTS.map(name => ({ name, Draft: 0, Submitted: 0 }));
    const other = { name: 'Unspecified', Draft: 0, Submitted: 0 };
    items.forEach(x => { (rows[x.dept] || other)[x.status] += 1; });
    return (other.Draft + other.Submitted ? [...rows, other] : rows).filter(r => r.Draft + r.Submitted);
  }, [items]);

  return (
    <ChartCard title="Requests by department" subtitle="Live from the request list">
      {data.length ? (
        <ResponsiveContainer width="100%" height={Math.max(220, data.length * 44 + 60)}>
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
            <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={axisTick} stroke="var(--line)" />
            <YAxis type="category" dataKey="name" width={150} tick={axisTick} stroke="var(--line)" />
            <Tooltip {...tooltipStyle} />
            <Legend formatter={v => <span style={{ color: 'var(--ink)' }}>{v}</span>} />
            <Bar dataKey="Draft" stackId="s" fill={PALETTE[3]} />
            <Bar dataKey="Submitted" stackId="s" fill={PALETTE[4]} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      ) : <div className="msg">No requests yet.</div>}
    </ChartCard>
  );
}
