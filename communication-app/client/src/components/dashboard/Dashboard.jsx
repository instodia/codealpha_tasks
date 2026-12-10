import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import {
  Video,
  LogIn,
  Calendar,
  Copy,
  Check,
  Clock,
  FileText,
  Shield,
  Layers,
  Sparkles
} from 'lucide-react';

export const Dashboard = ({ onJoinMeeting, onOpenAuth }) => {
  const { user, isAuthenticated } = useAuth();
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [meetingHistory, setMeetingHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [meetingTitle, setMeetingTitle] = useState('');
  const [accessType, setAccessType] = useState('public'); // 'public' | 'passcode' | 'waiting_room'
  const [passcode, setPasscode] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const data = await api.getUserMeetings();
      setMeetingHistory(data.meetings || []);
    } catch (err) {
      console.warn('[Dashboard] Error fetching history:', err.message);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Load user meeting history if authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadHistory();
    }
  }, [isAuthenticated]);

  const handleInstantMeeting = async () => {
    if (!isAuthenticated) {
      onOpenAuth('guest');
      return;
    }

    setCreating(true);
    try {
      const res = await api.createMeeting({
        title: `${user.name}'s Quick Meeting`,
        accessType: 'public'
      });
      onJoinMeeting(res.meeting.code);
    } catch (err) {
      alert(err.message || 'Failed to create meeting');
    } finally {
      setCreating(false);
    }
  };

  const handleCustomMeetingSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onOpenAuth('login');
      return;
    }

    setCreating(true);
    setCreateError('');
    try {
      const res = await api.createMeeting({
        title: meetingTitle || `${user.name}'s Meeting`,
        accessType,
        passcode: accessType === 'passcode' ? passcode : null
      });
      setShowCreateModal(false);
      onJoinMeeting(res.meeting.code);
    } catch (err) {
      setCreateError(err.message || 'Failed to create meeting');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinWithCode = (e) => {
    e.preventDefault();
    if (!roomCodeInput.trim()) return;
    // Extract code from full url or hash if user pasted invitation URL
    let cleanCode = roomCodeInput.trim();
    if (cleanCode.includes('/#') || cleanCode.includes('/meeting/')) {
      const parts = cleanCode.split('/');
      cleanCode = parts[parts.length - 1];
    }
    cleanCode = cleanCode.replace(/^#+/, '').trim().toLowerCase();
    onJoinMeeting(cleanCode);
  };

  const copyInviteLink = (code) => {
    const url = `${window.location.origin}/#${code}`;
    navigator.clipboard.writeText(url);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  return (
    <div style={{
      width: '100%',
      maxWidth: '1280px',
      margin: '0 auto',
      padding: '32px 20px',
      display: 'flex',
      flexDirection: 'column',
      gap: '40px'
    }}>
      {/* Hero Banner */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.9) 0%, rgba(30, 41, 59, 0.6) 100%)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-xl)',
        padding: '40px 32px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '24px',
        boxShadow: 'var(--shadow-lg)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Subtle decorative glow */}
        <div style={{
          position: 'absolute',
          top: '-50px',
          right: '-50px',
          width: '250px',
          height: '250px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.15) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ maxWidth: '620px', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 12px',
            borderRadius: 'var(--radius-full)',
            backgroundColor: 'rgba(2, 132, 199, 0.15)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            color: '#38bdf8',
            fontSize: '12px',
            fontWeight: '600',
            marginBottom: '16px'
          }}>
            <Sparkles size={14} /> Next-Gen Video & Collaborative Whiteboard
          </div>

          <h1 style={{ fontSize: '36px', fontWeight: '800', lineHeight: 1.2, letterSpacing: '-0.8px', color: '#ffffff', margin: '0 0 12px' }}>
            Seamless Collaboration for High-Performing Teams
          </h1>
          <p style={{ fontSize: '16px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
            Crystal-clear WebRTC video conferencing, low-latency screen sharing, real-time interactive canvas, secure file transfers, and instant team chat—all united in one platform.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '28px' }}>
            <button
              onClick={handleInstantMeeting}
              disabled={creating}
              className="btn btn-primary"
              style={{ padding: '12px 22px', fontSize: '15px' }}
            >
              <Video size={18} />
              <span>{creating ? 'Starting...' : 'Start Instant Meeting'}</span>
            </button>

            <button
              onClick={() => {
                if (!isAuthenticated) onOpenAuth('login');
                else setShowCreateModal(true);
              }}
              className="btn btn-secondary"
              style={{ padding: '12px 20px', fontSize: '15px' }}
            >
              <Calendar size={18} />
              <span>Schedule or Customize</span>
            </button>
          </div>
        </div>

        {/* Join Meeting Quick Card */}
        <div className="glass-card" style={{
          padding: '24px',
          width: '100%',
          maxWidth: '380px',
          zIndex: 1,
          border: '1px solid var(--border-default)'
        }}>
          <h3 style={{ fontSize: '17px', fontWeight: '600', color: '#ffffff', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <LogIn size={18} style={{ color: 'var(--accent-primary)' }} />
            Join with a Code
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Have a meeting link or room ID? Paste it below to jump in.
          </p>

          <form onSubmit={handleJoinWithCode} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input
              type="text"
              placeholder="e.g. sync-482-a9b"
              className="input-field"
              value={roomCodeInput}
              onChange={(e) => setRoomCodeInput(e.target.value)}
            />
            <button
              type="submit"
              disabled={!roomCodeInput.trim()}
              className="btn btn-primary"
              style={{ width: '100%' }}
            >
              Join Room
            </button>
          </form>
        </div>
      </div>

      {/* Feature Pillars Highlights */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '20px'
      }}>
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(2, 132, 199, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38bdf8', marginBottom: '12px' }}>
            <Video size={20} />
          </div>
          <h4 style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff', marginBottom: '6px' }}>Low-Latency WebRTC</h4>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Peer-to-peer DTLS-SRTP encrypted audio and video with adaptive resolution and active speaker indication.
          </p>
        </div>

        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#34d399', marginBottom: '12px' }}>
            <Layers size={20} />
          </div>
          <h4 style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff', marginBottom: '6px' }}>Collaborative Whiteboard</h4>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Multi-user drawing canvas with normalized vector geometry, shape tools, undo/redo, and PNG export.
          </p>
        </div>

        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(245, 158, 11, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fbbf24', marginBottom: '12px' }}>
            <FileText size={20} />
          </div>
          <h4 style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff', marginBottom: '6px' }}>Secure In-Room Files</h4>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Drag & drop PDFs, spreadsheets, and design assets up to 25MB with instant participant download access.
          </p>
        </div>

        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(139, 92, 246, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a78bfa', marginBottom: '12px' }}>
            <Shield size={20} />
          </div>
          <h4 style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff', marginBottom: '6px' }}>Lobby & Host Controls</h4>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Passcode locks, waiting room admissions, remote participant mute, and meeting termination.
          </p>
        </div>
      </div>

      {/* Meeting History Section */}
      {isAuthenticated && (
        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#ffffff' }}>Your Recent Meetings</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Quickly rejoin past spaces or copy invitation links.
              </p>
            </div>
            <button onClick={loadHistory} className="btn btn-ghost" style={{ fontSize: '12px', padding: '6px 12px' }}>
              Refresh
            </button>
          </div>

          {loadingHistory ? (
            <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
              Loading meeting history...
            </div>
          ) : meetingHistory.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              border: '1px dashed var(--border-default)',
              borderRadius: 'var(--radius-md)'
            }}>
              <Calendar size={32} style={{ color: 'var(--text-muted)', marginBottom: '8px' }} />
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>No meetings recorded yet.</p>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Start an instant meeting above to test audio, video, whiteboard, and screen sharing.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {meetingHistory.slice(0, 10).map((m) => {
                const dateStr = new Date(m.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                });
                return (
                  <div
                    key={m.id}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 18px',
                      backgroundColor: 'var(--bg-tertiary)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-subtle)',
                      gap: '12px'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff' }}>
                          {m.title}
                        </span>
                        <span className={`badge ${m.accessType === 'passcode' ? 'badge-host' : 'badge-participant'}`}>
                          {m.accessType}
                        </span>
                        {m.isEnded && (
                          <span style={{ fontSize: '11px', color: 'var(--danger)', backgroundColor: 'rgba(239,68,68,0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                            Ended
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px', fontSize: '12px', color: 'var(--text-muted)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={12} /> {dateStr}
                        </span>
                        <span>Code: <code style={{ color: '#38bdf8' }}>{m.code}</code></span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        onClick={() => copyInviteLink(m.code)}
                        className="btn btn-secondary"
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                        title="Copy Invitation Link"
                      >
                        {copiedCode === m.code ? (
                          <>
                            <Check size={14} style={{ color: 'var(--success)' }} />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy size={14} />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => onJoinMeeting(m.code)}
                        className="btn btn-primary"
                        style={{ padding: '6px 14px', fontSize: '12px' }}
                      >
                        Enter Room
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Schedule / Custom Meeting Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#ffffff', marginBottom: '6px' }}>
              Create Custom Meeting
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '18px' }}>
              Configure meeting title and security policies.
            </p>

            {createError && (
              <div style={{ padding: '10px', backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-sm)', fontSize: '13px', marginBottom: '14px' }}>
                {createError}
              </div>
            )}

            <form onSubmit={handleCustomMeetingSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '6px' }}>
                  Meeting Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Design Sprint & Whiteboard Review"
                  className="input-field"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '6px' }}>
                  Access Security
                </label>
                <select
                  className="input-field"
                  value={accessType}
                  onChange={(e) => setAccessType(e.target.value)}
                >
                  <option value="public">Public (Anyone with link can join directly)</option>
                  <option value="passcode">Passcode Protected (Requires PIN to join)</option>
                  <option value="waiting_room">Waiting Room (Host must admit each participant)</option>
                </select>
              </div>

              {accessType === 'passcode' && (
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '6px' }}>
                    Room Passcode PIN
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Enter 4+ digit PIN"
                    className="input-field"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="btn btn-primary"
                >
                  {creating ? 'Creating...' : 'Create & Launch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
