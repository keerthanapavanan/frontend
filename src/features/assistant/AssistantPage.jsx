import { useEffect, useRef, useState } from 'react';
import { DEPTS } from '../../config/constants';
import { useRequests } from '../../context/RequestsContext';
import { useToast } from '../../context/ToastContext';
import AssistantMessage from './components/AssistantMessage';
import Composer from './components/Composer';
import Orb from './components/Orb';
import useAssistant from './useAssistant';
import useSpeechInput from './useSpeechInput';

const STARTERS = [
  'Create new request using a file', 'Start a blank request', 'Show my drafts', 'Show submitted files',
];
const STARTER_LABELS = ['Create a request from a file', 'Start a blank request', 'Show my drafts', 'Show submitted files'];

export default function AssistantPage() {
  const requests = useRequests();
  const toast = useToast();
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [lang, setLang] = useState('en-IN');
  const endRef = useRef(null);
  const fileRef = useRef(null);
  fileRef.current = file;

  const a = useAssistant({
    requests, toast,
    pickFile: () => document.getElementById('assistant-file')?.click(),
  });
  a.deptName = i => DEPTS[i];

  const submit = e => {
    e?.preventDefault();
    const t = text.trim();
    const f = file;
    if (a.busy || (!t && !f)) return;
    setText(''); setFile(null);
    a.send(t, f);
  };

  const voice = useSpeechInput({
    lang, toast,
    onInterim: setText,
    onStateChange: a.setOrb,
    onFinal: t => { setText(''); const f = fileRef.current; setFile(null); a.send(t.trim(), f); },
  });

  const pick = f => {
    if (!f) return;
    setFile(f);
    if (!text) setText('Create new request using this file');
  };
  const toggleLang = () => {
    const next = lang === 'en-IN' ? 'ml-IN' : 'en-IN';
    setLang(next);
    toast('Voice language: ' + (next === 'en-IN' ? 'English' : 'Malayalam'));
  };

  const empty = a.messages.length === 0;
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [a.messages.length]);

  return (
    <section>
      <div className={'ai' + (empty ? ' empty' : '')}>
        <Orb state={a.orb.state} text={a.orb.text} />
        <div className="am" aria-live="polite">
          {empty && (
            <div className="hello">
              <h2>What would you like to do?</h2>
              <p>Attach a thapal and say “create new request using this file”, or try one of these.</p>
              <div className="chips">
                {STARTERS.map((s, i) => <button key={s} className="chip" onClick={() => a.send(s, null)}>{STARTER_LABELS[i]}</button>)}
              </div>
            </div>
          )}
          {a.messages.map(m => <AssistantMessage key={m.id} m={m} a={a} />)}
          <div ref={endRef} style={{ scrollMarginBottom: 120 }} />
        </div>
        <Composer
          text={text} onText={setText}
          file={file} onPickFile={pick} onRemoveFile={() => setFile(null)}
          onSubmit={submit}
          voiceLang={lang} onToggleLang={toggleLang}
          listening={voice.listening} onMic={voice.toggle}
          glow={a.orb.state === 'listening' || a.orb.state === 'thinking'}
        />
      </div>
    </section>
  );
}
