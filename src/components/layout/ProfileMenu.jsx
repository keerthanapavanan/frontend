import { useEffect, useRef, useState } from 'react';

const initials = name => (name || '?').trim().split(/[\s._-]+/).filter(Boolean).slice(0, 2)
  .map(w => w[0].toUpperCase()).join('') || '?';

const Avatar = ({ name, large }) => (
  <span className={'pav' + (large ? ' lg' : '')} aria-hidden="true">{initials(name)}</span>
);

// Signed-in account in the header: avatar and name in one rounded button.
// Clicking it opens a menu with the account details and Sign out.
// `onSettings` (optional) adds a "Face Login settings" item.
export default function ProfileMenu({ user, onSignOut, onSettings }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const btnRef = useRef(null);
  const name = user.name || user.username;

  useEffect(() => {
    if (!open) return;
    const onDown = e => { if (!boxRef.current?.contains(e.target)) setOpen(false); };
    const onKey = e => { if (e.key === 'Escape') { setOpen(false); btnRef.current?.focus(); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div className="profile" ref={boxRef}>
      <button ref={btnRef} type="button" className="pbtn" aria-haspopup="menu" aria-expanded={open}
        aria-label={`Account: ${name}`} onClick={() => setOpen(o => !o)}>
        <Avatar name={name} />
        <span className="pname">{name}</span>
        <span className="pchev" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="pmenu" role="menu">
          <div className="phead">
            <Avatar name={name} large />
            <div>
              <b>{name}</b>
              <small>@{user.username}</small>
            </div>
          </div>
          {onSettings && (
            <button type="button" role="menuitem" className="pitem" onClick={() => { setOpen(false); onSettings(); }}>
              ☺ Face Login settings
            </button>
          )}
          <button type="button" role="menuitem" className="pitem" onClick={() => { setOpen(false); onSignOut(); }}>
            ⎋ Sign out
          </button>
        </div>
      )}
    </div>
  );
}
