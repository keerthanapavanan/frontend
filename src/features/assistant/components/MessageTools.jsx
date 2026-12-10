import { useEffect, useState } from 'react';
import { Languages, Square, Volume2 } from 'lucide-react';
import { translateText } from '../../../api/assist';
import { speak, speakingId, speechSupported, stopSpeaking, subscribeSpeaking } from '../../../services/speech';

const MALAYALAM = /[\u0D00-\u0D7F]/;
const LABEL = { en: 'English', ml: 'മലയാളം' };
let nextId = 0;

// Accessibility tools under a chat message: read it aloud, and switch it to the other language.
// `getText` returns the message's plain text when called.
export default function MessageTools({ getText }) {
  const [id] = useState(() => `msg-${++nextId}`);
  const [speaking, setSpeaking] = useState(false);
  const [lang, setLang] = useState(null);        // shown language; null = the message's own
  const [translation, setTranslation] = useState({}); // { en?: text, ml?: text }
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [errDetail, setErrDetail] = useState(''); // technical reason, shown on hover

  useEffect(() => {
    const off = subscribeSpeaking(cur => setSpeaking(cur === id));
    return () => { off(); if (speakingId() === id) stopSpeaking(); }; // stop only this message, on unmount
  }, [id]);

  const source = () => (MALAYALAM.test(getText()) ? 'ml' : 'en');
  const shown = lang || source();
  const other = shown === 'en' ? 'ml' : 'en';

  // Text in a language: the message itself, or its translation (fetched once).
  const textIn = async target => {
    const original = getText().trim();
    if (target === source()) return original;
    if (translation[target]) return translation[target];
    const t = await translateText(original, target);
    setTranslation(s => ({ ...s, [target]: t }));
    return t;
  };

  const switchLang = async () => {
    setErr(''); setErrDetail('');
    stopSpeaking();
    if (other === source()) { setLang(null); return; }
    setBusy(true);
    try { await textIn(other); setLang(other); }
    catch (e) {
      setErr(e.status === 0 ? e.message : 'Translation is not available right now. Please try again later.');
      setErrDetail(e.message);
    }
    finally { setBusy(false); }
  };

  const listen = async () => {
    setErr('');
    if (speaking) { stopSpeaking(); return; }
    try { await speak(id, await textIn(shown), shown); }
    catch (e) { setErr(e.message); }
  };

  const showTranslation = lang && lang !== source() && translation[lang];

  return (
    <>
      {showTranslation && (
        <div className="mt-tr" lang={lang}>
          <small>{LABEL[lang]}</small>
          <p>{translation[lang]}</p>
        </div>
      )}
      <div className="mt" role="group" aria-label="Message tools">
        {speechSupported && (
          <button type="button" className={'mt-b' + (speaking ? ' on' : '')} onClick={listen}
            aria-pressed={speaking} aria-label={speaking ? 'Stop reading' : `Read aloud in ${LABEL[shown]}`}
            title={speaking ? 'Stop' : `Listen (${LABEL[shown]})`}>
            {speaking ? <Square size={13} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
            <span>{speaking ? 'Stop' : 'Listen'}</span>
          </button>
        )}
        <button type="button" className="mt-b" onClick={switchLang} disabled={busy}
          aria-label={`Show in ${LABEL[other]}`} title={`Show in ${LABEL[other]}`}>
          <Languages size={14} aria-hidden="true" />
          <span>{busy ? 'Translating…' : other === 'ml' ? 'മലയാളം' : 'English'}</span>
        </button>
        {err && <span className="mt-err" role="alert" title={errDetail || undefined}>{err}</span>}
      </div>
    </>
  );
}
