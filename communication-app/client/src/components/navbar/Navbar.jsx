import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Video, LogOut, Settings, WifiOff } from 'lucide-react';

export const Navbar = ({ onOpenAuth, onOpenSettings }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <header style={{
      width: '100%',
      height: '64px',
      backgroundColor: 'var(--bg-secondary)',
      borderBottom: '1px solid var(--border-subtle)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      position: 'sticky',
      top: 0,
      zIndex: 50
    }}>
      {/* Brand */}
      <div 
        onClick={() => window.location.hash = ''} 
        style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
      >
        <div style={{
          width: '38px',
          height: '38px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--accent-gradient)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ffffff',
          boxShadow: '0 2px 10px rgba(2, 132, 199, 0.4)'
        }}>
          <Video size={22} />
        </div>
        <div>
          <span style={{ fontSize: '18px', fontWeight: '700', letterSpacing: '-0.3px', color: '#ffffff' }}>
            Sync<span style={{ color: '#38bdf8' }}>Sphere</span>
          </span>
          <span style={{
            fontSize: '10px',
            color: 'var(--text-muted)',
            display: 'block',
            lineHeight: 1,
            letterSpacing: '0.4px',
            textTransform: 'uppercase'
          }}>
            Real-Time Collaboration
          </span>
        </div>
      </div>

      {/* Center status pill */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '4px 10px',
        borderRadius: 'var(--radius-full)',
        backgroundColor: 'var(--bg-tertiary)',
        fontSize: '12px',
        color: isOnline ? 'var(--text-secondary)' : 'var(--danger)',
        border: '1px solid var(--border-subtle)'
      }}>
        {isOnline ? (
          <>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)' }} />
            <span>Connected</span>
          </>
        ) : (
          <>
            <WifiOff size={14} />
            <span>Offline</span>
          </>
        )}
      </div>

      {/* Right controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {isAuthenticated ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={onOpenSettings}
              className="btn btn-ghost"
              style={{ padding: '8px 12px', fontSize: '13px' }}
              title="Settings & Devices"
            >
              <Settings size={17} />
              <span className="hidden-mobile">Settings</span>
            </button>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '4px 10px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-tertiary)',
              border: '1px solid var(--border-subtle)'
            }}>
              <img
                src={user.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`}
                alt={user.name}
                style={{ width: '28px', height: '28px', borderRadius: '50%', backgroundColor: 'var(--bg-hover)' }}
              />
              <span style={{ fontSize: '13px', fontWeight: '500', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.name}
              </span>
            </div>

            <button
              onClick={logout}
              className="btn btn-ghost"
              style={{ padding: '8px', color: 'var(--text-muted)' }}
              title="Sign Out"
            >
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => onOpenAuth('login')} className="btn btn-ghost">
              Sign In
            </button>
            <button onClick={() => onOpenAuth('register')} className="btn btn-primary">
              Get Started
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
