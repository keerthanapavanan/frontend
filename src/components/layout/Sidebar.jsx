import { useEffect, useState } from 'react';

// items: [{ key, label, count? }] or a group { key, label, children: [{ key, label, count? }] }.
// A group is a dropdown; it opens by itself when one of its children is active.
export default function Sidebar({ items, activeKey, onSelect }) {
  return (
    <aside className="side" aria-label="Sections">
      {items.map(n => (n.children
        ? <NavGroup key={n.key} group={n} activeKey={activeKey} onSelect={onSelect} />
        : <NavItem key={n.key} item={n} active={activeKey === n.key} onSelect={onSelect} />))}
    </aside>
  );
}

function NavItem({ item, active, onSelect, sub }) {
  return (
    <button className={'nav' + (sub ? ' sub' : '') + (active ? ' on' : '')} aria-current={active ? 'page' : undefined}
      onClick={() => onSelect(item.key)}>
      <span>{item.label}</span>
      {item.count != null && <b>{item.count}</b>}
    </button>
  );
}

function NavGroup({ group, activeKey, onSelect }) {
  const hasActive = group.children.some(c => c.key === activeKey);
  const [open, setOpen] = useState(hasActive);
  useEffect(() => { if (hasActive) setOpen(true); }, [hasActive]);
  const id = `navgrp-${group.key}`;
  return (
    <div className="navgrp">
      <button className={'nav grp' + (hasActive && !open ? ' on' : '')} aria-expanded={open} aria-controls={id}
        onClick={() => setOpen(o => !o)}>
        <span>{group.label}</span>
        <i className={'chev' + (open ? ' open' : '')} aria-hidden="true">▸</i>
      </button>
      {open && (
        <div id={id} role="group" aria-label={group.label}>
          {group.children.map(c => <NavItem key={c.key} item={c} sub active={activeKey === c.key} onSelect={onSelect} />)}
        </div>
      )}
    </div>
  );
}
