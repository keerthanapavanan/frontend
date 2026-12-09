import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmtInr } from '../../../utils/format';
import ChartCard from './ChartCard';
import { PALETTE, axisTick, tooltipStyle } from './chartTheme';

const SERIES = [
  { key: 'utilised', name: 'Utilised', color: PALETTE[0] },
  { key: 'billed', name: 'Billed', color: PALETTE[3] },
];

// Monthly or running-total view. Click a legend entry to hide or show a series.
export default function SpendTrendChart({ months, budget }) {
  const [cumulative, setCumulative] = useState(false);
  const [hidden, setHidden] = useState([]);

  const data = useMemo(() => {
    if (!cumulative) return months;
    let u = 0, b = 0;
    return months.map(m => {
      if (m.utilised == null) return { month: m.month, utilised: null, billed: null };
      u += m.utilised; b += m.billed;
      return { month: m.month, utilised: u, billed: b };
    });
  }, [months, cumulative]);

  const toggle = key => setHidden(h => (h.includes(key) ? h.filter(x => x !== key) : [...h, key]));

  return (
    <ChartCard
      title="Utilisation and billing"
      subtitle="Click a legend entry to hide or show it"
      actions={
        <div className="seg" role="group" aria-label="View">
          <button className={!cumulative ? 'on' : ''} aria-pressed={!cumulative} onClick={() => setCumulative(false)}>Monthly</button>
          <button className={cumulative ? 'on' : ''} aria-pressed={cumulative} onClick={() => setCumulative(true)}>Cumulative</button>
        </div>
      }
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="month" tick={axisTick} stroke="var(--line)" />
          <YAxis tick={axisTick} stroke="var(--line)" tickFormatter={fmtInr} width={72} />
          <Tooltip {...tooltipStyle} formatter={v => fmtInr(v)} />
          <Legend
            onClick={e => toggle(e.dataKey)}
            formatter={(v, e) => <span style={{ cursor: 'pointer', opacity: hidden.includes(e.dataKey) ? 0.4 : 1, color: 'var(--ink)' }}>{v}</span>}
          />
          {cumulative && <ReferenceLine y={budget} stroke="var(--bad)" strokeDasharray="5 4" label={{ value: 'Budget', fill: 'var(--bad)', position: 'insideTopRight', fontSize: 12 }} />}
          {SERIES.map(s => (
            <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} hide={hidden.includes(s.key)} radius={[4, 4, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
