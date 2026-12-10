import { useRef } from 'react';
import MessageTools from './MessageTools';
import RequestCard from './RequestCard';

// A chat bubble with Listen / language tools under its text. `after` (e.g. chips) is not read aloud.
function Bubble({ className = 'bb', children, after }) {
  const ref = useRef(null);
  return (
    <div className={className}>
      <div ref={ref} className="bb-t">{children}</div>
      {after}
      <MessageTools getText={() => ref.current?.innerText || ''} />
    </div>
  );
}

const Chips = ({ chips, onChip }) => chips?.length ? (
  <div className="chips">
    {chips.map(c => <button key={c.label} className="chip" onClick={() => onChip(c)}>{c.label}</button>)}
  </div>
) : null;

function Hint({ missing }) {
  return missing.length
    ? <>Still needed: <b>{missing.join(', ')}</b>. Fill it in the card, or say it, for example “publish on 20.12.2026 in Malayalam and English dailies”.</>
    : <>Everything is filled in. Say “send this to Anitha”, or tap Send.</>;
}

// Renders one chat message. `a` is the object returned by useAssistant.
export default function AssistantMessage({ m, a }) {
  const onChip = a.chip;

  if (m.role === 'user') {
    return <Bubble className="bb u">{m.fileName && <>📎 {m.fileName}<br /></>}{m.text}</Bubble>;
  }

  if (m.kind === 'steps') {
    return (
      <div className="bb">
        <b>{m.title}</b>
        <div className="steps">
          {m.steps.map((s, i) => (
            <div key={s} className={'st' + (i < m.done ? ' done' : '')}><span className="sp">{i < m.done ? '✓' : ''}</span>{s}</div>
          ))}
        </div>
      </div>
    );
  }

  if (m.kind === 'card') {
    const active = a.activeCard === m.id;
    const d = active ? a.draft : m.snapshot;
    if (!d) return null;
    return (
      <div className={'bb cardb' + (active ? '' : ' old')}>
        <RequestCard cardId={m.id} draft={d} disabled={!active} a={a} />
      </div>
    );
  }

  if (m.kind === 'list') {
    return (
      <Bubble>
        <b>{m.title}</b> ({m.items.length}){m.items.length ? ' · tap one to open it' : ''}
        {m.items.length ? (
          <div className="ls">
            {m.items.map(x => (
              <div key={x.id} className="li k" tabIndex={0} role="button"
                onClick={() => onChip({ type: 'open', id: x.id })}
                onKeyDown={e => e.key === 'Enter' && onChip({ type: 'open', id: x.id })}>
                {x.sub}<small>{x.ref}{x.to ? ` · sent to ${x.to}` : ''}</small>
              </div>
            ))}
          </div>
        ) : <><br />Nothing here yet.</>}
      </Bubble>
    );
  }

  if (m.kind === 'view') {
    const x = m.item;
    return (
      <Bubble>
        <b>{x.sub}</b><br />{x.ref} · {x.type} · {x.dept >= 0 ? a.deptName(x.dept) : ''}<br />
        Publish {x.d1}{x.d2 && x.d2 !== x.d1 ? ` to ${x.d2}` : ''} · {x.med.join(', ')}
        {x.to && <><br />Sent to {x.to}</>}
      </Bubble>
    );
  }

  return (
    <Bubble after={<Chips chips={m.chips} onChip={onChip} />}>
      {m.heading && <b>{m.heading}</b>}
      {m.text}
      {m.missingBeforeSend && <>Before sending I still need: <b>{m.missingBeforeSend.join(', ')}</b>. Add it in the card or tell me.</>}
      {m.hint && <Hint missing={m.hint} />}
    </Bubble>
  );
}
