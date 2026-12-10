import React, { useRef, useEffect, useState } from 'react';
import {
  Mic,
  MicOff,
  Pin,
  MoreVertical,
  UserX,
  VolumeX
} from 'lucide-react';

export const VideoTile = ({
  stream,
  participant,
  isSelf = false,
  isHost = false,
  isPinned = false,
  isSpeaking = false,
  onPin,
  onMuteParticipant,
  onKickParticipant
}) => {
  const videoRef = useRef(null);
  const [showMenu, setShowMenu] = useState(false);

  // Bind media stream to HTML5 video element
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const hasVideoTrack = stream && stream.getVideoTracks().some(t => t.enabled && t.readyState === 'live');
  const showVideo = hasVideoTrack && !participant.isVideoOff;

  return (
    <div
      className={`glass-card ${isSpeaking ? 'speaking-active' : ''}`}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: '180px',
        backgroundColor: '#0f172a',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        border: isPinned ? '2px solid var(--accent-primary)' : '1px solid var(--border-default)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'all 200ms ease'
      }}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isSelf} // Self must always be muted to prevent local audio feedback loop!
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: showVideo ? 'block' : 'none',
          transform: isSelf && !participant.isScreenSharing ? 'scaleX(-1)' : 'none'
        }}
      />

      {/* Avatar Fallback when camera is disabled */}
      {!showVideo && (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px'
        }}>
          <div style={{
            position: 'relative',
            width: '84px',
            height: '84px',
            borderRadius: '50%',
            backgroundColor: 'var(--bg-tertiary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--shadow-md)',
            border: isSpeaking ? '3px solid var(--success)' : '2px solid var(--border-default)'
          }}>
            <img
              src={participant.userAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(participant.userName)}`}
              alt={participant.userName}
              style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
            />
          </div>
          <span style={{ fontSize: '15px', fontWeight: '500', color: 'var(--text-secondary)' }}>
            {participant.userName} {isSelf && '(You)'}
          </span>
        </div>
      )}

      {/* Top Left: Role badge and pin indicator */}
      <div style={{
        position: 'absolute',
        top: '12px',
        left: '12px',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        zIndex: 5
      }}>
        {participant.role === 'host' && (
          <span className="badge badge-host">
            Host
          </span>
        )}
        {isPinned && (
          <span style={{
            backgroundColor: 'rgba(2, 132, 199, 0.8)',
            color: '#ffffff',
            padding: '2px 6px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '10px',
            display: 'flex',
            alignItems: 'center',
            gap: '3px'
          }}>
            <Pin size={10} /> Pinned
          </span>
        )}
      </div>

      {/* Top Right: Pin trigger & Host Moderation Menu */}
      <div style={{
        position: 'absolute',
        top: '12px',
        right: '12px',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        zIndex: 10
      }}>
        <button
          onClick={onPin}
          className="btn btn-ghost"
          style={{
            padding: '6px',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            borderRadius: 'var(--radius-full)',
            color: isPinned ? '#38bdf8' : '#ffffff'
          }}
          title={isPinned ? 'Unpin' : 'Pin to spotlight'}
        >
          <Pin size={14} />
        </button>

        {isHost && !isSelf && (
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="btn btn-ghost"
              style={{
                padding: '6px',
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
                backdropFilter: 'blur(4px)',
                borderRadius: 'var(--radius-full)',
                color: '#ffffff'
              }}
              title="Moderation options"
            >
              <MoreVertical size={14} />
            </button>

            {showMenu && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: '32px',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-lg)',
                  padding: '4px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                  minWidth: '150px',
                  zIndex: 20
                }}
              >
                <button
                  onClick={() => { setShowMenu(false); onMuteParticipant(); }}
                  className="btn btn-ghost"
                  style={{ justifyContent: 'flex-start', padding: '6px 10px', fontSize: '12px', width: '100%' }}
                >
                  <VolumeX size={14} /> Mute Audio
                </button>
                <button
                  onClick={() => { setShowMenu(false); onKickParticipant(); }}
                  className="btn btn-ghost"
                  style={{ justifyContent: 'flex-start', padding: '6px 10px', fontSize: '12px', color: 'var(--danger)', width: '100%' }}
                >
                  <UserX size={14} /> Remove User
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Bar: Name tag and mic mute status */}
      <div style={{
        position: 'absolute',
        bottom: '12px',
        left: '12px',
        right: '12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 5
      }}>
        <div style={{
          backgroundColor: 'rgba(15, 23, 42, 0.8)',
          backdropFilter: 'blur(6px)',
          padding: '4px 10px',
          borderRadius: 'var(--radius-sm)',
          fontSize: '12px',
          fontWeight: '500',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          maxWidth: '80%',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}>
          <span>{participant.userName} {isSelf && '(You)'}</span>
        </div>

        {/* Mic Status Icon */}
        <div style={{
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          backgroundColor: participant.isMuted ? 'rgba(239, 68, 68, 0.85)' : 'rgba(15, 23, 42, 0.8)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ffffff'
        }}>
          {participant.isMuted ? <MicOff size={14} /> : <Mic size={14} />}
        </div>
      </div>
    </div>
  );
};
