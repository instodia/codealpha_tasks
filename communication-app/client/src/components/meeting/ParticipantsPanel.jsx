import React from 'react';
import {
  X,
  Mic,
  MicOff,
  Video,
  VideoOff,
  UserCheck,
  UserX,
  VolumeX,
  Clock
} from 'lucide-react';

export const ParticipantsPanel = ({
  participants = [],
  waitingList = [],
  currentUser,
  isHost,
  onAdmitUser,
  onRejectUser,
  onMuteParticipant,
  onKickParticipant,
  onClose
}) => {
  return (
    <div style={{
      width: '340px',
      height: '100%',
      backgroundColor: 'var(--bg-secondary)',
      borderLeft: '1px solid var(--border-default)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 30
    }}>
      {/* Header */}
      <div style={{
        padding: '16px',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <h3 style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff' }}>
          Participants ({participants.length})
        </h3>
        <button onClick={onClose} className="btn btn-ghost" style={{ padding: '4px' }}>
          <X size={18} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Waiting Room Section (Host Only) */}
        {isHost && waitingList.length > 0 && (
          <div style={{
            backgroundColor: 'rgba(245, 158, 11, 0.08)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
            borderRadius: 'var(--radius-md)',
            padding: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ fontSize: '12px', fontWeight: '700', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Clock size={13} /> Waiting Lobby ({waitingList.length})
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {waitingList.map((app) => (
                <div
                  key={app.socketId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px',
                    backgroundColor: 'var(--bg-secondary)',
                    borderRadius: 'var(--radius-sm)'
                  }}
                >
                  <span style={{ fontSize: '13px', fontWeight: '500', color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '120px' }}>
                    {app.userName}
                  </span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      onClick={() => onAdmitUser(app.socketId)}
                      className="btn btn-primary"
                      style={{ padding: '4px 8px', fontSize: '11px' }}
                      title="Admit into call"
                    >
                      <UserCheck size={13} /> Admit
                    </button>
                    <button
                      onClick={() => onRejectUser(app.socketId)}
                      className="btn btn-ghost"
                      style={{ padding: '4px 8px', fontSize: '11px', color: 'var(--danger)' }}
                      title="Decline"
                    >
                      <UserX size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active Participants List */}
        <div>
          <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '8px' }}>
            In This Meeting
          </span>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {participants.map((p) => {
              const isSelf = p.userId === currentUser?.id;
              return (
                <div
                  key={p.socketId || p.userId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    backgroundColor: 'var(--bg-tertiary)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <img
                      src={p.userAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(p.userName)}`}
                      alt={p.userName}
                      style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--bg-hover)' }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '13px', fontWeight: '500', color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.userName} {isSelf && '(You)'}
                        </span>
                        {p.role === 'host' && (
                          <span className="badge badge-host" style={{ fontSize: '9px', padding: '1px 5px' }}>
                            Host
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions & Status */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: p.isMuted ? 'var(--danger)' : 'var(--text-muted)' }} title={p.isMuted ? 'Muted' : 'Unmuted'}>
                      {p.isMuted ? <MicOff size={15} /> : <Mic size={15} />}
                    </span>

                    <span style={{ color: p.isVideoOff ? 'var(--text-muted)' : 'var(--success)' }} title={p.isVideoOff ? 'Camera Off' : 'Camera On'}>
                      {p.isVideoOff ? <VideoOff size={15} /> : <Video size={15} />}
                    </span>

                    {/* Host Moderation */}
                    {isHost && !isSelf && (
                      <div style={{ display: 'flex', gap: '2px', marginLeft: '6px' }}>
                        <button
                          onClick={() => onMuteParticipant(p.socketId)}
                          className="btn btn-ghost"
                          style={{ padding: '4px', color: 'var(--text-muted)' }}
                          title="Mute user"
                        >
                          <VolumeX size={14} />
                        </button>
                        <button
                          onClick={() => onKickParticipant(p.socketId)}
                          className="btn btn-ghost"
                          style={{ padding: '4px', color: 'var(--danger)' }}
                          title="Remove user"
                        >
                          <UserX size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
