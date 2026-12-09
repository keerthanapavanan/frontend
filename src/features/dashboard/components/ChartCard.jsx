// Frame shared by every chart. `actions` is an optional slot for the chart's own controls.
export default function ChartCard({ title, subtitle, actions, children }) {
  return (
    <section className="card chartcard">
      <div className="ch">
        <div><h3>{title}</h3>{subtitle && <small>{subtitle}</small>}</div>
        {actions}
      </div>
      <div className="cb2">{children}</div>
    </section>
  );
}
