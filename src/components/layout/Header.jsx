// `actions` is an optional slot on the right (e.g. the mode switch).
export default function Header({ title, subtitle, actions }) {
  return (
    <header>
      <div>
        <h1>{title}</h1>
        {subtitle && <small>{subtitle}</small>}
      </div>
      {/* {actions} */}
    </header>
  );
}
