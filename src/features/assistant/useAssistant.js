import { useRef, useState } from 'react';
import { SECTIONS } from '../../config/constants';
import { fetchDocument, saveDocumentText } from '../../api/documents';
import { extractText } from '../../services/textExtract';
import { htmlToText, textToHtml } from '../../utils/text';
import { today } from '../../utils/format';
import { NEW_REF } from '../thapal/data/blank';
import { DEPTS } from '../../config/constants';
import { assistStatus, summariseAd } from '../../services/adAssist';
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
  const [working, setWorking] = useState(''); // card-level progress text (attach, assist, upload)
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

  const showCard = raw => {
    const d = { bodyRev: 0, docName: '', docType: '', storedFile: null, prevHtml: null, ...raw };
    if (d.html == null) d.html = textToHtml(d.text);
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
        file: d.file || old?.file || null, docName: old?.docName || '', docType: old?.docType || '', html: d.html ?? textToHtml(d.text), d1: d.d1, d2: d.d2,
        med: d.med.slice(), to: to || '',
      });
      // Link the file's text to this request, so the same file attached later is recognised.
      if (d.file && d.file !== old?.file && d.src?.trim()) saveDocumentText(d.file.name, d.src, saved.id).catch(() => {});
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

  // If the same file text is already on a saved request, tell the user which one and who used it.
  const noteDuplicate = (res, ownId) => {
    const x = res?.duplicate ? res.existingRequest : null;
    if (!x || x.requestId === ownId) return;
    const used = x.status === 'Submitted'
      ? `It was issued${x.assignee ? ` to ${x.assignee}` : ''}`
      : 'It is in Drafts';
    bot(`This file was already processed. ${used} under reference ${x.referenceNumber} (“${x.subject}”)${x.createdBy ? `, created by ${x.createdBy}` : ''}.`,
      { heading: '⚠ Already used. ', chips: [{ label: `Open ${x.referenceNumber}`, type: 'open', id: x.requestId }] });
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
      let dup = null;
      if (text.trim()) {
        try { dup = await saveDocumentText(f.name, text); } catch (e) { console.error('Could not save document text', e); }
      }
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
      noteDuplicate(dup, null);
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
    const x = req.current.getItems().find(i => i.id === id); // ids come from the database, not list positions
    if (!x) return;
    if (x.status !== 'Draft') return push({ role: 'bot', kind: 'view', item: x });
    if (draftRef.current && draftRef.current.editId === id) return bot('That draft is already open above.');
    await parkCurrent();
    bot(`Opened “${x.sub}”. Edit it here, or tell me what to change.`);
    showCard({
      sub: x.sub, ref: x.ref, type: x.type, dept: x.dept, pri: x.pri, d1: x.d1, d2: x.d2,
      med: x.med.slice(), html: x.html, text: htmlToText(x.html), file: x.file, src: '', editId: id,
      docName: x.docName, docType: x.docType,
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
      if (changes.includes('advertisement text')) { nd.html = textToHtml(nd.text); nd.bodyRev = (d.bodyRev || 0) + 1; }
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
    else if (c.type === 'assist') assist(c.mode);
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

  // ----- Full editing inside the card -----

  // Typing in the rich-text editor. Keeps plain text in step for the checks and the rules.
  const editBody = (html, text) => setDraft({ ...draftRef.current, html, text });

  // Replaces the body from outside the editor (assist, typed instructions). The editor remounts
  // with the new content; the previous body is kept so the change can be undone.
  const replaceBody = (html, { undoable = true } = {}) => {
    const d = draftRef.current;
    setDraft({ ...d, html, text: htmlToText(html), bodyRev: (d.bodyRev || 0) + 1, prevHtml: undoable ? d.html : null });
  };
  const undoAssist = () => {
    const d = draftRef.current;
    if (d?.prevHtml != null) replaceBody(d.prevHtml, { undoable: false });
  };

  // The stored copy of the attachment, downloaded once and cached on the draft (it is not re-uploaded).
  const loadStoredFile = async () => {
    const d = draftRef.current;
    if (!d) return null;
    if (d.file) return d.file;
    if (d.storedFile) return d.storedFile;
    if (d.editId == null || !d.docName) return null;
    const f = await fetchDocument(d.editId, d.docName, d.docType);
    if (draftRef.current === d || draftRef.current?.editId === d.editId) setDraft({ ...draftRef.current, storedFile: f });
    return f;
  };

  // Text of the original letter: from the parse, or read from the attachment on demand.
  const sourceText = async () => {
    const d = draftRef.current;
    if (d.src?.trim()) return d.src;
    const f = await loadStoredFile();
    if (!f) return '';
    let t = '';
    try { t = await extractText(f); } catch { return ''; }
    if (draftRef.current) setDraft({ ...draftRef.current, src: t });
    return t;
  };

  const withWork = async (label, fn) => {
    setWorking(label); setOrb('thinking', label);
    try { return await fn(); } finally { setWorking(''); setOrb('idle', 'Ready'); }
  };

  // Attach (or replace) the file from the card. Saved drafts upload straight away; new ones upload on save.
  const attachFile = f => withWork('Reading the file...', async () => {
    let d = { ...draftRef.current, file: f, storedFile: null, src: '' };
    setDraft(d);
    let text = '';
    try { text = await extractText(f); } catch { /* not readable: still attached */ }
    d = { ...draftRef.current, src: text };
    setDraft(d);
    let dup = null;
    if (text.trim()) {
      try { dup = await saveDocumentText(f.name, text, d.editId ?? null); } catch (e) { console.error('Could not save document text', e); }
    }
    if (d.editId != null) {
      setWorking('Uploading...');
      try {
        const saved = await req.current.uploadDocument(d.editId, f);
        setDraft({ ...draftRef.current, docName: saved.docName, docType: saved.docType });
      } catch (e) {
        bot(`The file is attached here but could not be uploaded: ${e.message}. It will be tried again when you save.`);
      }
    }
    noteDuplicate(dup, d.editId ?? null);
    bot(text.trim()
      ? `I read the text of ${f.name}. Do you want to use it for the advertisement?`
      : `Attached ${f.name}. I could not read any text from it (it may be a scan or a photo).`,
    text.trim() ? { chips: [
      { label: 'Prune into the body', type: 'assist', mode: 'summarise' },
      { label: 'Use the full letter text', type: 'assist', mode: 'letter' },
    ] } : undefined);
  });

  // Writing help for the advertisement body. Rule-based for the demo (see nlp.js).
  const assist = mode => withWork(mode === 'summarise' ? 'Pruning...' : 'Reading the letter...', async () => {
    const d = draftRef.current;
    if (!d) return bot('Open a draft or start a request first.');
    let src = '';
    try { src = await sourceText(); } catch (e) { return bot(`Could not read the attachment: ${e.message}`); }
    if (mode === 'letter') {
      if (!src.trim()) return bot('There is no letter text to use. Attach the thapal first.');
      replaceBody(textToHtml(src));
      return bot('Replaced the body with the full letter text. Use Undo in the card to go back.');
    }
    let r;
    try {
      r = await summariseAd(src.trim() || d.text, { department: DEPTS[d.dept], advertisementType: d.type });
    } catch (e) { return bot(e.message); }
    replaceBody(textToHtml(r.text));
    bot(`${assistStatus(r)} ${src.trim() ? 'I used the attached letter.' : 'I used the current text (no readable letter attached).'} Use Undo in the card to go back.`);
  });

  // Notes need a saved request: a new card is saved as a draft first and keeps editing.
  const ensureSaved = async () => {
    const d = draftRef.current;
    if (!d) return null;
    if (d.editId != null) return d.editId;
    const saved = await toItem(d, 'Draft');
    if (!saved) return null;
    setDraft({ ...draftRef.current, editId: saved.id, ref: saved.ref, docName: saved.docName, docType: saved.docType });
    return saved.id;
  };

  return {
    messages, draft, activeCard, orb, setOrb, busy, working,
    send, chip, editDraft, toggleMedia, saveDraft, discard, askSection, viewFile,
    editBody, undoAssist, assist, attachFile, loadStoredFile, ensureSaved, submitTo: doSend,
    notify: toast,
  };
}
