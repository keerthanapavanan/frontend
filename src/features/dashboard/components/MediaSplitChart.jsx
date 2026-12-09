import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Sector, Tooltip } from 'recharts';
import { fmtInr } from '../../../utils/format';
import ChartCard from './ChartCard';
import { PALETTE, tooltipStyle } from './chartTheme';

const Active = p => <Sector {...p} outerRadius={p.outerRadius + 8} />;

// Donut of utilised amount by media category. Hover or click a slice (or a list row) to inspect it.
export default function MediaSplitChart({ data }) {
  const [sel, setSel] = useState(null);
  const total = data.reduce((t, d) => t + d.value, 0);
  const cur = sel == null ? null : data[sel];

  return (
    <ChartCard title="Spend by media category" subtitle="Click a slice to pin it">
      <div className="donut">
        <div className="dc">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={2} stroke="none"
                activeIndex={sel ?? undefined} activeShape={Active}
                onClick={(_, i) => setSel(s => (s === i ? null : i))}>
                {data.map((d, i) => <Cell key={d.name} fill={PALETTE[i % PALETTE.length]} style={{ cursor: 'pointer' }} />)}
              </Pie>
              <Tooltip {...tooltipStyle} formatter={v => fmtInr(v)} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mid">
            <b>{fmtInr(cur ? cur.value : total)}</b>
            <small>{cur ? `${Math.round((cur.value / total) * 100)}% · ${cur.name}` : 'Total utilised'}</small>
          </div>
        </div>
        <ul className="dl">
          {data.map((d, i) => (
            <li key={d.name}>
              <button className={sel === i ? 'on' : ''} onClick={() => setSel(s => (s === i ? null : i))}>
                <i style={{ background: PALETTE[i % PALETTE.length] }} />
                <span>{d.name}</span><b>{Math.round((d.value / total) * 100)}%</b>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </ChartCard>
  );
}
