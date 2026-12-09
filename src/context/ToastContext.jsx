import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children, duration = 3500 }) {
  const [toasts, setToasts] = useState([]);
  const toast = useCallback(t => {
    const id = Date.now() + Math.random();
    setToasts(s => [...s, { id, t }]);
    setTimeout(() => setToasts(s => s.filter(x => x.id !== id)), duration);
  }, [duration]);
  const value = useMemo(() => toast, [toast]);
  return (
    <ToastCtx.Provider value={value}>
      {children}
      {toasts.map(x => <div key={x.id} className="toast">{x.t}</div>)}
    </ToastCtx.Provider>
  );
}
