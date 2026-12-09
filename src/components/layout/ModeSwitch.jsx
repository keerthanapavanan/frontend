// modes: [{ key, label }]
export default function ModeSwitch({ modes, value, onChange }) {
  return (
    <div className="mode" role="group" aria-label="Interface mode">
      {modes.map(m => (
        <button key={m.key} className={value === m.key ? 'on' : ''} aria-pressed={value === m.key} onClick={() => onChange(m.key)}>
          {m.label}
        </button>
      ))}
    </div>
  );
}
