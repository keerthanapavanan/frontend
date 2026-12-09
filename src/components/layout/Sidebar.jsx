// items: [{ key, label, count? }]
export default function Sidebar({ items, activeKey, onSelect }) {
  return (
    <aside className="side" aria-label="Sections">
      {items.map(n => (
        <button key={n.key} className={'nav' + (activeKey === n.key ? ' on' : '')} onClick={() => onSelect(n.key)}>
          <span>{n.label}</span>
          {n.count != null && <b>{n.count}</b>}
        </button>
      ))}
    </aside>
  );
}
