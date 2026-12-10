import React from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Monitor,
  MonitorOff,
  PenTool,
  MessageSquare,
  Users,
  FolderOpen,
  Settings,
  PhoneOff,
  Share2,
  Check
} from 'lucide-react';

export const ControlToolbar = ({
  isMuted,
  isVideoOff,
  isScreenSharing,
  isWhiteboardOpen,
  activeSidePanel, // 'chat' | 'participants' | 'files' | null
  unreadMessagesCount = 0,
  participantsCount = 1,
  waitingCount = 0,
  filesCount = 0,
  onToggleMic,
  onToggleVideo,
  onToggleScreenShare,
  onToggleWhiteboard,
  onToggleSidePanel,
  onOpenSettings,
  onLeaveMeeting,
  onCopyInvite,
  isCopied
}) => {
  return (
    <footer style={{
      width: '100%',
      height: '76px',
      backgroundColor: 'var(--bg-secondary)',
      borderTop: '1px solid var(--border-default)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 20px',
      position: 'relative',
      zIndex: 40
    }}>
      {/* Left: Meeting Share & Room Info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button
          onClick={onCopyInvite}
          className="btn btn-secondary"
          style={{ padding: '8px 14px', fontSize: '13px' }}
          title="Copy Invitation Link"
        >
          {isCopied ? (
            <>
              <Check size={16} style={{ color: 'var(--success)' }} />
              <span className="hidden-mobile">Link Copied!</span>
            </>
          ) : (
            <>
              <Share2 size={16} />
              <span className="hidden-mobile">Invite</span>
            </>
          )}
        </button>
      </div>

      {/* Center: Core Audio, Video & Screen Media Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {/* Mic Toggle */}
        <button
          onClick={onToggleMic}
          className={`btn btn-icon ${isMuted ? 'btn-danger' : 'btn-secondary'}`}
          title={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
        >
          {isMuted ? <MicOff size={19} /> : <Mic size={19} />}
        </button>

        {/* Camera Toggle */}
        <button
          onClick={onToggleVideo}
          className={`btn btn-icon ${isVideoOff ? 'btn-danger' : 'btn-secondary'}`}
          title={isVideoOff ? 'Start Camera' : 'Stop Camera'}
        >
          {isVideoOff ? <VideoOff size={19} /> : <Video size={19} />}
        </button>

        {/* Screen Share */}
        <button
          onClick={onToggleScreenShare}
          className={`btn btn-icon ${isScreenSharing ? 'btn-primary' : 'btn-secondary'}`}
          title={isScreenSharing ? 'Stop Screen Sharing' : 'Share Your Screen'}
        >
          {isScreenSharing ? <MonitorOff size={19} /> : <Monitor size={19} />}
        </button>

        {/* Whiteboard Canvas */}
        <button
          onClick={onToggleWhiteboard}
          className={`btn btn-icon ${isWhiteboardOpen ? 'btn-primary' : 'btn-secondary'}`}
          title={isWhiteboardOpen ? 'Hide Whiteboard' : 'Open Collaborative Whiteboard'}
        >
          <PenTool size={19} />
        </button>

        {/* Leave / End Call */}
        <button
          onClick={onLeaveMeeting}
          className="btn btn-danger btn-icon"
          style={{ marginLeft: '6px' }}
          title="Leave Meeting"
        >
          <PhoneOff size={19} />
        </button>
      </div>

      {/* Right: Collaboration Panels & Settings */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {/* Chat Panel */}
        <button
          onClick={() => onToggleSidePanel('chat')}
          className={`btn btn-icon ${activeSidePanel === 'chat' ? 'btn-primary' : 'btn-ghost'}`}
          style={{ position: 'relative' }}
          title="Meeting Chat"
        >
          <MessageSquare size={19} />
          {unreadMessagesCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '-2px',
              right: '-2px',
              backgroundColor: 'var(--danger)',
              color: '#ffffff',
              fontSize: '10px',
              fontWeight: '700',
              borderRadius: 'var(--radius-full)',
              width: '18px',
              height: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid var(--bg-secondary)'
            }}>
              {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
            </span>
          )}
        </button>

        {/* Participants Panel */}
        <button
          onClick={() => onToggleSidePanel('participants')}
          className={`btn btn-icon ${activeSidePanel === 'participants' ? 'btn-primary' : 'btn-ghost'}`}
          style={{ position: 'relative' }}
          title="Participants List"
        >
          <Users size={19} />
          <span style={{
            position: 'absolute',
            top: '-2px',
            right: '-2px',
            backgroundColor: waitingCount > 0 ? 'var(--warning)' : 'var(--bg-elevated)',
            color: '#ffffff',
            fontSize: '10px',
            fontWeight: '700',
            borderRadius: 'var(--radius-full)',
            minWidth: '18px',
            height: '18px',
            padding: '0 4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '2px solid var(--bg-secondary)'
          }}>
            {waitingCount > 0 ? `!${participantsCount}` : participantsCount}
          </span>
        </button>

        {/* Files Panel */}
        <button
          onClick={() => onToggleSidePanel('files')}
          className={`btn btn-icon ${activeSidePanel === 'files' ? 'btn-primary' : 'btn-ghost'}`}
          style={{ position: 'relative' }}
          title="Shared Meeting Files"
        >
          <FolderOpen size={19} />
          {filesCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '-2px',
              right: '-2px',
              backgroundColor: 'var(--bg-elevated)',
              color: '#38bdf8',
              fontSize: '10px',
              fontWeight: '700',
              borderRadius: 'var(--radius-full)',
              minWidth: '18px',
              height: '18px',
              padding: '0 4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid var(--bg-secondary)'
            }}>
              {filesCount}
            </span>
          )}
        </button>

        {/* Device Settings Modal */}
        <button
          onClick={onOpenSettings}
          className="btn btn-ghost btn-icon"
          title="Audio & Video Settings"
        >
          <Settings size={19} />
        </button>
      </div>
    </footer>
  );
};
