import { useRef, useState } from 'react';

// Browser speech recognition (Chrome/Edge). `onFinal` gets the transcript when listening ends.
export default function useSpeechInput({ lang, onInterim, onFinal, onStateChange, toast }) {
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);
  const cb = useRef({});
  cb.current = { onInterim, onFinal, onStateChange, toast };

  const toggle = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { cb.current.toast('Voice input is not supported in this browser. Try Chrome or Edge.'); return; }
    if (listening) { recRef.current.stop(); return; }
    const rec = new SR();
    rec.lang = lang;
    rec.interimResults = true;
    let fin = '';
    rec.onstart = () => { setListening(true); cb.current.onStateChange('listening', 'Listening...'); };
    rec.onresult = e => {
      let t = '';
      for (const r of e.results) t += r[0].transcript;
      fin = t;
      cb.current.onInterim(t);
    };
    rec.onerror = e => cb.current.toast(e.error === 'not-allowed'
      ? 'Microphone access is blocked. Allow it in the browser settings.'
      : `Voice input stopped (${e.error})`);
    rec.onend = () => {
      setListening(false);
      cb.current.onStateChange('idle', 'Ready');
      if (fin.trim()) cb.current.onFinal(fin);
    };
    recRef.current = rec;
    rec.start();
  };
  return { listening, toggle };
}
