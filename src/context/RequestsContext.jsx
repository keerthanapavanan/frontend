import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { uploadDocument as apiUpload } from '../api/documents';
import { createRequest, listDrafts, listSubmitted, updateRequest } from '../api/fileRequests';

const Ctx = createContext(null);
export const useRequests = () => useContext(Ctx);

// Requests live on the server. This keeps a local copy for the UI and shares it
// between Standard and Assistant modes. The browser File object is kept per session.
export function RequestsProvider({ children }) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const ref = useRef(items);
  const commit = fn => { ref.current = fn(ref.current); setItems(ref.current); };

  const reload = useCallback(async () => {
    setStatus('loading');
    try {
      const [drafts, submitted] = await Promise.all([listDrafts(), listSubmitted()]);
      const files = new Map(ref.current.map(x => [x.id, x.file]));
      commit(() => [...drafts, ...submitted].map(x => ({ ...x, file: files.get(x.id) || null })));
      setStatus('ready');
    } catch (e) {
      setError(e.message);
      setStatus('error');
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const api = useMemo(() => ({
    getItems: () => ref.current,
    // Creates (id null) or updates (id set) on the server. Resolves to the saved item, rejects with ApiError.
    save: async item => {
      const saved = item.id == null ? await createRequest(item) : await updateRequest(item.id, item);
      const stored = { ...saved, file: item.file || null };
      commit(s => (s.some(x => x.id === stored.id) ? s.map(x => (x.id === stored.id ? stored : x)) : [...s, stored]));
      return stored;
    },
    // Uploads the document for a saved request and keeps the local File for previews.
    uploadDocument: async (id, file) => {
      const saved = await apiUpload(id, file);
      const stored = { ...saved, file };
      commit(s => s.map(x => (x.id === id ? stored : x)));
      return stored;
    },
  }), []);

  const value = useMemo(() => ({ items, status, error, reload, ...api }), [items, status, error, reload, api]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
