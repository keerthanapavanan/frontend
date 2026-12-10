import ProfileMenu from './ProfileMenu';

// `actions` is an optional slot on the right (e.g. the mode switch).
// `user` + `onSignOut` show the signed-in account (avatar, name, Sign out).
// `onSettings` (optional) adds a Face Login settings item to the profile menu.
export default function Header({ title, subtitle, actions, user, onSignOut, onSettings }) {
  return (
    <header>
      <div>
        <h1>{title}</h1>
        {subtitle && <small>{subtitle}</small>}
      </div>
      <div className="hright">
        {actions}
        {user && <ProfileMenu user={user} onSignOut={onSignOut} onSettings={onSettings} />}
      </div>
    </header>
  );
}
