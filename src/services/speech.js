// Text to speech with the browser's built-in voices (Web Speech API). One message plays at a time.
// Languages: 'en' -> en-IN, 'ml' -> ml-IN. Which voices exist depends on the device and browser.

const LOCALE = { en: 'en-IN', ml: 'ml-IN' };
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
export const speechSupported = !!synth && typeof SpeechSynthesisUtterance !== 'undefined';

let current = null; // id of the message being read
const listeners = new Set();
const notify = () => listeners.forEach(l => l(current));
export const subscribeSpeaking = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const speakingId = () => current;

const voices = () => new Promise(resolve => {
  const v = synth.getVoices();
  if (v.length) return resolve(v);
  const done = () => { synth.removeEventListener('voiceschanged', done); resolve(synth.getVoices()); };
  synth.addEventListener('voiceschanged', done);
  setTimeout(done, 1500); // some browsers never fire the event
});

// Best voice for the language: exact locale, then same language; null when the device has none.
async function voiceFor(lang) {
  const all = await voices();
  const loc = LOCALE[lang].toLowerCase();
  return all.find(v => v.lang.toLowerCase().replace('_', '-') === loc)
    || all.find(v => v.lang.toLowerCase().startsWith(lang))
    || null;
}

// Chrome stops long utterances after ~15 s, so speak sentence-sized pieces in a row.
const chunks = text => text.replace(/\s+/g, ' ').trim()
  .match(/[^.!?।]+[.!?।]*\s*|.+$/g)?.flatMap(s => (s.length > 220 ? s.match(/.{1,220}(\s|$)/g) : [s]))
  .map(s => s.trim()).filter(Boolean) || [];

export function stopSpeaking() {
  if (!synth) return;
  current = null;
  synth.cancel();
  notify();
}

// Reads `text` aloud. Resolves when it finishes or is stopped; rejects with a readable message.
export async function speak(id, text, lang) {
  if (!speechSupported) throw new Error('This browser cannot read text aloud.');
  stopSpeaking();
  const voice = await voiceFor(lang);
  if (!voice && lang !== 'en') {
    throw new Error(lang === 'ml'
      ? 'No Malayalam voice is installed on this device. Add one in the system text-to-speech settings, or listen in English.'
      : 'No voice is installed for this language.');
  }
  const parts = chunks(text);
  if (!parts.length) return;
  current = id;
  notify();
  for (const part of parts) {
    if (current !== id) return; // stopped or replaced
    await new Promise(resolve => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = LOCALE[lang];
      if (voice) u.voice = voice;
      u.rate = 0.95;
      u.onend = u.onerror = resolve;
      synth.speak(u);
    });
  }
  if (current === id) { current = null; notify(); }
}
