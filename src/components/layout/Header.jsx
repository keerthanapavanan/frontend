// `actions` is an optional slot on the right (e.g. the mode switch).
// `user` + `onSignOut` show the signed-in account and a Sign out button.
export default function Header({ title, subtitle, actions, user, onSignOut }) {
  return (
    <header>
      <div>
        <h1>{title}</h1>
        {subtitle && <small>{subtitle}</small>}
      </div>
      {/* {actions} */}
      {user && (
        <div className="who">
          <span>{user.name} · {user.username}</span>
          <button className="btn out" onClick={onSignOut}>Sign out</button>
        </div>
      )}
    </header>
  );
}
