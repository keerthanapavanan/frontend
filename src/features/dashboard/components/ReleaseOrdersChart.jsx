import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartCard from './ChartCard';
import { PALETTE, axisTick, tooltipStyle } from './chartTheme';

export default function ReleaseOrdersChart({ months }) {
  return (
    <ChartCard title="Release orders issued" subtitle="Per month, hover for the count">
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={months} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="roFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={PALETTE[1]} stopOpacity={0.45} />
              <stop offset="100%" stopColor={PALETTE[1]} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="month" tick={axisTick} stroke="var(--line)" />
          <YAxis tick={axisTick} stroke="var(--line)" allowDecimals={false} />
          <Tooltip {...tooltipStyle} cursor={{ stroke: 'var(--line)' }} formatter={v => [v, 'Release orders']} />
          <Area type="monotone" dataKey="orders" stroke={PALETTE[1]} strokeWidth={2} fill="url(#roFill)" activeDot={{ r: 6 }} connectNulls={false} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
