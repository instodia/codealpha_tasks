import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { Navbar } from './components/navbar/Navbar.jsx';
import { Dashboard } from './components/dashboard/Dashboard.jsx';
import { MeetingRoom } from './components/meeting/MeetingRoom.jsx';
import { AuthModal } from './components/auth/AuthModal.jsx';
import { SettingsModal } from './components/settings/SettingsModal.jsx';

function MainApp() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [activeRoomCode, setActiveRoomCode] = useState(null);
  const [authModalMode, setAuthModalMode] = useState(null); // 'login' | 'register' | 'guest' | null
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Sync state with URL hash (e.g. /#sync-492-abc)
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '').trim();
      if (hash) {
        setActiveRoomCode(hash);
      } else {
        setActiveRoomCode(null);
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleJoinMeeting = (code) => {
    if (!code) return;
    window.location.hash = code;
    setActiveRoomCode(code);
  };

  const handleLeaveMeeting = () => {
    window.location.hash = '';
    setActiveRoomCode(null);
  };

  if (isLoading) {
    return (
      <div style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-secondary)'
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          border: '3px solid var(--border-default)',
          borderTopColor: 'var(--accent-primary)',
          animation: 'spin 1s linear infinite'
        }} />
      </div>
    );
  }

  // Active Call View (hides navbar to maximize video conferencing space)
  if (activeRoomCode) {
    // If not authenticated, prompt guest or login before entering room
    if (!isAuthenticated) {
      return (
        <div style={{
          width: '100vw',
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg-primary)',
          padding: '20px'
        }}>
          <div className="glass-card" style={{ maxWidth: '420px', width: '100%', padding: '32px', textAlign: 'center' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#ffffff', marginBottom: '8px' }}>
              Join Meeting
            </h2>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
              Please enter your name or sign in to join <strong>{activeRoomCode}</strong>
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                onClick={() => setAuthModalMode('guest')}
                className="btn btn-primary"
                style={{ width: '100%', padding: '12px' }}
              >
                Join as Guest
              </button>
              <button
                onClick={() => setAuthModalMode('login')}
                className="btn btn-secondary"
                style={{ width: '100%', padding: '12px' }}
              >
                Sign In with Account
              </button>
              <button
                onClick={handleLeaveMeeting}
                className="btn btn-ghost"
                style={{ width: '100%' }}
              >
                Cancel
              </button>
            </div>
          </div>

          {authModalMode && (
            <AuthModal
              initialMode={authModalMode}
              onClose={() => setAuthModalMode(null)}
              onSuccess={() => setAuthModalMode(null)}
            />
          )}
        </div>
      );
    }

    return (
      <MeetingRoom
        roomCode={activeRoomCode}
        currentUser={user}
        onLeave={handleLeaveMeeting}
      />
    );
  }

  // Dashboard View
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        onOpenAuth={(mode) => setAuthModalMode(mode)}
        onOpenSettings={() => setShowSettingsModal(true)}
      />

      <main style={{ flex: 1 }}>
        <Dashboard
          onJoinMeeting={handleJoinMeeting}
          onOpenAuth={(mode) => setAuthModalMode(mode)}
        />
      </main>

      {/* Footer */}
      <footer style={{
        padding: '24px',
        borderTop: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-secondary)',
        textAlign: 'center',
        fontSize: '13px',
        color: 'var(--text-muted)'
      }}>
        SyncSphere Collaboration Platform • Real-Time WebRTC, Whiteboard & Secure File Exchange
      </footer>

      {/* Modals */}
      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalMode(null)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
