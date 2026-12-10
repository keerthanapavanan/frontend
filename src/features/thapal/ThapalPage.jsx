import { Suspense, lazy, useState } from 'react';
import { NAV } from '../../config/constants';
import { useRequests } from '../../context/RequestsContext';
import { useToast } from '../../context/ToastContext';
import AppLayout from '../../components/layout/AppLayout';
import Sidebar from '../../components/layout/Sidebar';
import HelpChat from '../helpchat/HelpChat';
import ReportsPage from '../reports/ReportsPage';
import RequestList from './components/RequestList';
import RequestDetail from './components/RequestDetail';
import { blankItem } from './data/blank';

// Charts are only downloaded when the Dashboard is opened.
const DashboardPage = lazy(() => import('../dashboard/DashboardPage'));
const AiInstructionsPage = lazy(() => import('../setup/AiInstructionsPage'));
const DASHBOARD = 'Dashboard';
const REPORTS = 'Reports';
const AI_INSTRUCTIONS = 'Setup/AiInstructions';

export default function ThapalPage() {
  const { items, status: loadStatus, error, reload, save } = useRequests();
  const toast = useToast();
  const [status, setStatus] = useState('Draft');
  const [q, setQ] = useState('');
  const [curId, setCurId] = useState(null);
  const [fresh, setFresh] = useState(null); // unsaved new request
  const [viewKey, setViewKey] = useState(0); // keeps the form mounted when a new request gets its id
  const cur = fresh || (curId == null ? null : items.find(x => x.id === curId));

  const openItem = id => { setViewKey(k => k + 1); setCurId(id); window.scrollTo(0, 0); };
  const newReq = () => { setViewKey(k => k + 1); setFresh(blankItem()); window.scrollTo(0, 0); };
  const close = () => { setFresh(null); setCurId(null); };

  // Saves to the API and returns to the list. Resolves false (and stays put) if the save fails.
  const back = async (patch, { discardIfEmpty = false } = {}) => {
    if (!cur) return true;
    if (!cur.id && discardIfEmpty) { close(); return true; }
    try {
      await save({ ...cur, ...patch });
      close();
      return true;
    } catch (e) {
      toast(`Could not save: ${e.message}`);
      return false;
    }
  };
  // Saves without leaving the form (used when a note is added to a new request).
  // Resolves to the saved item, or null after showing the error.
  const persist = async patch => {
    try {
      const saved = await save({ ...cur, ...patch });
      if (!cur.id) { setFresh(null); setCurId(saved.id); }
      return saved;
    } catch (e) {
      toast(`Could not save: ${e.message}`);
      return null;
    }
  };
  const selectNav = key => { setStatus(key); setQ(''); setCurId(null); setFresh(null); };

  const navItems = [
    { key: DASHBOARD, label: 'Dashboard' },
    ...NAV.map(n => ({ ...n, count: items.filter(x => x.status === n.key).length })),
    { key: REPORTS, label: 'Reports' },
    { key: 'Setup', label: 'Setup', children: [{ key: AI_INSTRUCTIONS, label: 'AI instruction sets' }] },
  ];

  return (
    <AppLayout
      fullWidth={!!cur}
      sidebar={<Sidebar items={navItems} activeKey={status} onSelect={selectNav} />}
      overlays={<HelpChat context={cur ? cur.sub : null} />}
    >
      {!cur && status === DASHBOARD
        ? <Suspense fallback={<div className="msg">Loading dashboard...</div>}><DashboardPage /></Suspense>
        : !cur && status === AI_INSTRUCTIONS
        ? <Suspense fallback={<div className="msg">Loading…</div>}><AiInstructionsPage /></Suspense>
        : !cur && status === REPORTS
        ? <ReportsPage />
        : cur
        ? <RequestDetail key={viewKey} item={cur} onBack={back} onPersist={persist} toast={toast} />
        : <RequestList items={items} status={status} q={q} setQ={setQ} onOpen={openItem} onNew={newReq}
            loadStatus={loadStatus} error={error} onRetry={reload} />}
    </AppLayout>
  );
}
