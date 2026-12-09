export default function Orb({ state, text }) {
  return (
    <div className="orbbar">
      <div className="orb" data-s={state} aria-hidden="true"><i /><i /><i /></div>
      <div className="ost" aria-live="polite">{text}</div>
    </div>
  );
}
