import { useRef, useState } from 'react';
import { SECTIONS } from '../../config/constants';
import { saveDocumentText } from '../../api/documents';
import { extractText } from '../../services/textExtract';
import { htmlToText, textToHtml } from '../../utils/text';
import { today } from '../../utils/format';
import { NEW_REF } from '../thapal/data/blank';
import { applyEdits, blankDraft, findTarget, missing, parseThapal } from './nlp';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const SECTION_NAMES = Object.keys(SECTIONS);
const BUILD_STEPS = ['Reading the file', 'Extracting the text', 'Checking type, department and dates', 'Filling in the request'];
const MORE_CHIPS = [
  { label: 'View submitted files', type: 'say', text: 'Show submitted files' },
  { label: 'New request', type: 'say', text: 'Create new request using a file' },
];

let nextMsgId = 0;

// Conversation state and request-building logic for Assistant mode.
// Messages are plain data; AssistantMessage decides how each kind is drawn.
export default function useAssistant({ requests, toast, pickFile }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraftState] = useState(null);
  const [activeCard, setActiveCard] = useState(null);
  const [orb, setOrbState] = useState({ state: 'idle', text: 'Ready' });
  const [busy, setBusy] = useState(false);
  const draftRef = useRef(null);
  const cardRef = useRef(null);
  const busyRef = useRef(false);
  const req = useRef(requests);
  req.current = requests;

  const setOrb = (state, text) => setOrbState({ state, text });
  const setDraft = d => { draftRef.current = d; setDraftState(d); };
  const push = m => { const id = ++nextMsgId; setMessages(s => [...s, { ...m, id }]); return id; };
  const bot = (text, extra) => push({ role: 'bot', kind: 'text', text, ...extra });
  const patchMsg = (id, patch) => setMessages(s => s.map(m => (m.id === id ? { ...m, ...patch } : m)));

  // Freeze the open card (shown dimmed and read-only) and clear the active draft.
  const lock = () => {
    const id = cardRef.current;
    if (id != null) patchMsg(id, { snapshot: draftRef.current });
    cardRef.current = null;
    setActiveCard(null);
    setDraft(null);
  };

  const showCard = d => {
    setDraft(d);
    const id = push({ role: 'bot', kind: 'card' });
    cardRef.current = id;
    setActiveCard(id);
    bot('', { hint: missing(d) });
  };

  // Saves the draft through the API. Resolves to the stored item or null (an error message is posted to the chat).
  const toItem = async (d, status, to) => {
    const old = d.editId != null ? req.current.getItems().find(x => x.id === d.editId) : null;
    try {
      const saved = await req.current.save({
        id: d.editId, sub: d.sub.trim() || 'Untitled request',
        dept: d.dept, ref: d.ref, type: d.type, rec: old?.rec || today(), pri: d.pri, status,
        file: d.file, docName: old?.docName || '', html: textToHtml(d.text), d1: d.d1, d2: d.d2,
        med: d.med.slice(), to: to || '',
      });
      // Store a newly attached file on the server too.
      return d.file && d.file !== old?.file ? await req.current.uploadDocument(saved.id, d.file) : saved;
    } catch (e) {
      bot(`Could not save: ${e.message}`);
      return null;
    }
  };

  // A request that is already open is kept as a draft when something new starts.
  const parkCurrent = async () => {
    const d = draftRef.current;
    if (!d) return;
    if ((d.sub.trim() || d.text.trim()) && await toItem(d, 'Draft')) bot('Your previous open request was saved to Drafts.');
    lock();
  };

  const build = async (f, t) => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true);
    setOrb('thinking', 'Working on it...');
    try {
      await parkCurrent();
      const sid = push({ role: 'bot', kind: 'steps', title: `Creating a request from ${f.name}`, steps: BUILD_STEPS, done: 0 });
      const tick = n => patchMsg(sid, { done: n });
      await sleep(500); tick(1);
      let text = '';
      try { text = await extractText(f); } catch { /* unsupported or unreadable: fill in by hand */ }
      await sleep(600); tick(2);
      // Store the parsed text for search. A failure here must not stop the request from being built.
      if (text.trim()) saveDocumentText(f.name, text).catch(e => console.error('Could not save document text', e));
      let d = parseThapal(text, f, NEW_REF);
      await sleep(700); tick(3);
      await sleep(500); tick(4);
      // Typed instructions sent with the file, e.g. "create this and mark urgent".
      const ins = (t || '').trim();
      const applied = /^create new request using (this|a) file$/i.test(ins) ? { draft: d, changes: [] } : applyEdits(ins.toLowerCase(), ins, d);
      d = applied.draft;
      bot((text.trim()
        ? 'Here is what I found. Check the details, edit anything in the card, or tell me what to change.'
        : 'I could not read any text from this file (it may be a scan or a photo), so please fill in the details below or tell me what they are.')
        + (applied.changes.length ? ` I also applied your note: ${applied.changes.join(', ')}.` : ''));
      showCard(d);
    } catch (e) {
      console.error(e);
      bot('Something went wrong while reading that file.', { chips: [{ label: 'Start a blank request', type: 'say', text: 'Start a blank request' }] });
    } finally {
      busyRef.current = false; setBusy(false);
      setOrb('idle', 'Ready');
    }
  };

  const startBlank = async () => {
    await parkCurrent();
    bot('Started a blank request. Fill in the card, or tell me the details.');
    showCard(blankDraft(NEW_REF));
  };

  const saveDraft = async () => {
    const d = draftRef.current;
    if (!d) return bot('That request was already sent or saved.');
    if (!await toItem(d, 'Draft')) return;
    lock();
    bot('', { heading: '✓ Saved to Drafts.', chips: [
      { label: 'Show my drafts', type: 'say', text: 'Show my drafts' },
      { label: 'New request', type: 'say', text: 'Create new request using a file' },
    ] });
  };

  const discard = () => { lock(); bot('Discarded. Nothing was saved.'); };

  const doSend = async (s, u) => {
    const d = draftRef.current;
    if (!d) return bot('That request was already sent or saved.');
    const m = missing(d);
    if (m.length) return bot('', { missingBeforeSend: m });
    const names = [].concat(u);
    const it = await toItem(d, 'Submitted', `${names.join(', ')} (${s})`);
    if (!it) return;
    lock(); setOrb('idle', 'Sent');
    bot(` “${it.sub}” (${it.ref}) went to ${names.join(', ')} (${s}).`, { heading: '✓ Sent.', chips: MORE_CHIPS });
  };

  const askSection = () => bot('Who should receive it? Pick a section.', {
    chips: SECTION_NAMES.map((s, i) => ({ label: s, type: 'askUser', i })),
  });
  const askUser = i => {
    const s = SECTION_NAMES[i];
    bot(`Which person in ${s}?`, { chips: SECTIONS[s].map((u, j) => ({ label: u, type: 'sendTo', i, j })) });
  };
  const sendTo = async (i, j) => {
    const s = SECTION_NAMES[i];
    push({ role: 'user', text: SECTIONS[s][j] });
    await doSend(s, SECTIONS[s][j]);
  };

  const list = status => {
    const L = req.current.getItems().filter(x => x.status === status)
      .sort((a, b) => b.rec.localeCompare(a.rec) || b.id - a.id);
    push({ role: 'bot', kind: 'list', title: status === 'Draft' ? 'Drafts' : 'Submitted files', items: L });
  };

  const openDraft = async id => {
    if (busyRef.current) return;
    const x = req.current.getItems()[id];
    if (!x) return;
    if (x.status !== 'Draft') return push({ role: 'bot', kind: 'view', item: x });
    if (draftRef.current && draftRef.current.editId === id) return bot('That draft is already open above.');
    await parkCurrent();
    bot(`Opened “${x.sub}”. Edit it here, or tell me what to change.`);
    showCard({
      sub: x.sub, ref: x.ref, type: x.type, dept: x.dept, pri: x.pri, d1: x.d1, d2: x.d2,
      med: x.med.slice(), text: htmlToText(x.html), file: x.file, src: '', editId: id,
    });
  };

  const route = async (t, f) => {
    const q = t.toLowerCase();
    const d = draftRef.current;
    if (f) return build(f, t);
    if (/\b(send|forward|submit)\b/.test(q)) {
      if (!d) return bot('There is no open request to send. Attach a file and I will create one first.');
      const g = findTarget(q);
      if (g && g.us) return doSend(g.s, g.us);
      if (g) return askUser(SECTION_NAMES.indexOf(g.s));
      return askSection();
    }
    if (/\b(discard|cancel)\b/.test(q) && d) return discard();
    if (/blank|without (a )?file/.test(q)) return startBlank();
    if (/draft/.test(q) && /save/.test(q) && d) return saveDraft();
    if (/draft/.test(q) && /show|list|my|open|view/.test(q)) return list('Draft');
    if (/submitted|sent/.test(q) && /show|list|file|view|my/.test(q)) return list('Submitted');
    if (d) {
      const { draft: nd, changes } = applyEdits(q, t, d);
      if (changes.length) { setDraft(nd); return bot(`Updated ${changes.join(', ')}.`, { hint: missing(nd) }); }
    }
    if (/creat|new|start/.test(q)) return bot('Attach the thapal with the paperclip and I will fill in the request for you.', { chips: [{ label: 'Attach a file', type: 'attach' }] });
    bot('I can create a request from a file, change details (“priority urgent”, “publish on 20.12.2026”, “Malayalam and English dailies”), save a draft, or send it (“send this to Anitha”). What would you like?');
  };

  const send = async (text, file) => {
    if (busyRef.current) return;
    push({ role: 'user', text, fileName: file?.name });
    await route(text, file);
  };

  const chip = c => {
    if (c.type === 'say') send(c.text, null);
    else if (c.type === 'attach') pickFile();
    else if (c.type === 'askUser') askUser(c.i);
    else if (c.type === 'sendTo') sendTo(c.i, c.j);
    else if (c.type === 'open') openDraft(c.id);
  };

  const editDraft = patch => setDraft({ ...draftRef.current, ...patch });
  const toggleMedia = m => {
    const d = draftRef.current;
    setDraft({ ...d, med: d.med.includes(m) ? d.med.filter(x => x !== m) : [...d.med, m] });
  };
  const viewFile = () => {
    const f = draftRef.current?.file;
    if (!f) return;
    const u = URL.createObjectURL(f);
    window.open(u, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  };

  return {
    messages, draft, activeCard, orb, setOrb, busy,
    send, chip, editDraft, toggleMedia, saveDraft, discard, askSection, viewFile,
    notify: toast,
  };
}
