import { useEffect, useState } from 'react';
import Header from './components/layout/Header';
import ModeSwitch from './components/layout/ModeSwitch';
import { RequestsProvider } from './context/RequestsContext';
import { ToastProvider } from './context/ToastContext';
import AssistantPage from './features/assistant/AssistantPage';
import { FACE_LOGIN_ENABLED } from './api/face';
import FaceSettingsModal from './features/auth/FaceSettingsModal';
import LoginPage from './features/auth/LoginPage';
import LoginPageClassic from './features/auth/LoginPageClassic';

// VITE_LOGIN_UI=classic brings back the previous sign-in screen (kept as a backup).
const SignIn = import.meta.env.VITE_LOGIN_UI === 'classic' ? LoginPageClassic : LoginPage;
import ThapalPage from './features/thapal/ThapalPage';
import { getSession, logout } from './services/auth';

// Add or remove entries here to add or remove an interface mode.
const MODES = [
  { key: 'std', label: 'Standard', Page: ThapalPage },
  { key: 'ai', label: 'Assistant', Page: AssistantPage },
];

export default function App() {
  const [user, setUser] = useState(() => getSession()?.user || null);
  const [mode, setMode] = useState('std');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const signOut = () => { logout(); setUser(null); setMode('std'); };

  // An expired or revoked token sends the user back to the sign-in screen.
  useEffect(() => {
    const onUnauth = () => { setUser(null); setMode('std'); };
    window.addEventListener('thapal-unauth', onUnauth);
    return () => window.removeEventListener('thapal-unauth', onUnauth);
  }, []);

  return (
    <ToastProvider>
      {!user ? <SignIn onSignedIn={setUser} /> : (
        // Mounted only after sign-in, so requests are not loaded for a signed-out user.
        <RequestsProvider>
          <Header
            title="ADMIRE"
            subtitle="Information & Public Relations Dept, Kerala · Print Section"
            actions={<ModeSwitch modes={MODES} value={mode} onChange={setMode} />}
            user={user}
            onSignOut={signOut}
            onSettings={FACE_LOGIN_ENABLED ? () => setSettingsOpen(true) : undefined}
          />
          {settingsOpen && <FaceSettingsModal onClose={() => setSettingsOpen(false)} />}
          {/* Every mode stays mounted so an unsaved form or chat survives a switch. */}
          {MODES.map(({ key, Page }) => (
            <div key={key} className={key === mode ? undefined : 'hide'}><Page /></div>
          ))}
        </RequestsProvider>
      )}
    </ToastProvider>
  );
}
