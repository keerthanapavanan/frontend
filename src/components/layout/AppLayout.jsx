// Sidebar + content shell. Every region except `children` is optional.
export default function AppLayout({ sidebar, fullWidth = false, overlays, children }) {
  return (
    <>
      <div className={'layout' + (fullWidth ? ' full' : '')}>
        {sidebar}
        <div className="wrap">{children}</div>
      </div>
      {overlays}
    </>
  );
}
