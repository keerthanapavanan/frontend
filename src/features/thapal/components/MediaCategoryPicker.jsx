import { MEDIA } from '../../../config/constants';

export default function MediaCategoryPicker({ value, onToggle }) {
  return (
    <>
      <label id="ml">Media category (select all that apply)</label>
      <div className="tiles" role="group" aria-labelledby="ml">
        {MEDIA.map(m => (
          <label key={m} className={'tile' + (value.includes(m) ? ' on' : '')}>
            <input type="checkbox" checked={value.includes(m)} onChange={() => onToggle(m)} />
            <span>{m}</span>
          </label>
        ))}
      </div>
    </>
  );
}
