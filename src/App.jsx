import { useState } from 'react';
import Header from './components/layout/Header';
import ModeSwitch from './components/layout/ModeSwitch';
import { RequestsProvider } from './context/RequestsContext';
import { ToastProvider } from './context/ToastContext';
import AssistantPage from './features/assistant/AssistantPage';
import ThapalPage from './features/thapal/ThapalPage';

// Add or remove entries here to add or remove an interface mode.
const MODES = [
  { key: 'std', label: 'Standard', Page: ThapalPage },
  { key: 'ai', label: 'Assistant', Page: AssistantPage },
];

export default function App() {
  const [mode, setMode] = useState('std');
  return (
    <ToastProvider>
      <RequestsProvider>
        <Header
          title="Thapal listing"
          subtitle="Information & Public Relations Dept, Kerala · Print Section · demo with sample data"
          actions={<ModeSwitch modes={MODES} value={mode} onChange={setMode} />}
        />
        {/* Every mode stays mounted so an unsaved form or chat survives a switch. */}
        {MODES.map(({ key, Page }) => (
          <div key={key} className={key === mode ? undefined : 'hide'}><Page /></div>
        ))}
      </RequestsProvider>
    </ToastProvider>
  );
}
