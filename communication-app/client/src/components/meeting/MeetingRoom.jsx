import React, { useState, useEffect, useRef, useCallback } from 'react';
import { getSocket } from '../../services/socket.js';
import { api } from '../../services/api.js';
import { VideoTile } from './VideoTile.jsx';
import { ControlToolbar } from './ControlToolbar.jsx';
import { Whiteboard } from './Whiteboard.jsx';
import { ChatPanel } from './ChatPanel.jsx';
import { ParticipantsPanel } from './ParticipantsPanel.jsx';
import { FilesPanel } from './FilesPanel.jsx';
import { SettingsModal } from '../settings/SettingsModal.jsx';
import {
  Clock,
  Lock,
  ArrowLeft,
  Share2,
  Check,
  AlertCircle,
  Sparkles
} from 'lucide-react';

export const MeetingRoom = ({ roomCode, currentUser, onLeave }) => {
  // Meeting metadata
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roomError, setRoomError] = useState('');
  const [socket, setSocket] = useState(null);
  const [selfSocketId, setSelfSocketId] = useState('');

  // Passcode gate state
  const [requiresPasscode, setRequiresPasscode] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState('');

  // Waiting Room state
  const [isWaitingInLobby, setIsWaitingInLobby] = useState(false);
  const [waitingList, setWaitingList] = useState([]);

  // Self media state
  const [localStream, setLocalStream] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isSpeakingSelf, setIsSpeakingSelf] = useState(false);

  // Peers & WebRTC state
  // Map of socketId -> participant info
  const [peers, setPeers] = useState(new Map());
  // Map of socketId -> remote MediaStream
  const [remoteStreams, setRemoteStreams] = useState(new Map());
  // Map of socketId -> isSpeaking boolean
  const [speakingPeers, setSpeakingPeers] = useState(new Map());

  // WebRTC PeerConnections map: socketId -> RTCPeerConnection
  const peerConnectionsRef = useRef(new Map());
  const pendingCandidatesRef = useRef(new Map());
  const localStreamRef = useRef(null);
  const screenTrackRef = useRef(null);
  const iceServersRef = useRef([{ urls: 'stun:stun.l.google.com:19302' }]);

  // Collaboration UI views
  const [isWhiteboardOpen, setIsWhiteboardOpen] = useState(false);
  const [activeSidePanel, setActiveSidePanel] = useState(null); // 'chat' | 'participants' | 'files' | null
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [pinnedParticipantId, setPinnedParticipantId] = useState(null);
  const [screenSharer, setScreenSharer] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const socketRef = useRef(null);
  const audioContextRef = useRef(null);
  const audioMeterIntervalRef = useRef(null);

  // Clean up all streams and socket connections
  const cleanupMeeting = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (screenTrackRef.current) {
      screenTrackRef.current.stop();
    }
    for (const [, pc] of peerConnectionsRef.current.entries()) {
      pc.close();
    }
    peerConnectionsRef.current.clear();
    pendingCandidatesRef.current.clear();

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
    }
    if (audioMeterIntervalRef.current) {
      clearInterval(audioMeterIntervalRef.current);
    }

    if (socketRef.current) {
      socketRef.current.emit('leave-room');
      socketRef.current.disconnect();
    }
  }, []);

  // 1. Initial Room Inspection (Check exists, passcode, waiting room)
  useEffect(() => {
    const inspectRoom = async () => {
      try {
        setLoading(true);
        const data = await api.getMeeting(roomCode);
        setMeeting(data.meeting);

        // Fetch STUN/TURN configuration
        const ice = await api.getRtcConfig();
        if (ice) iceServersRef.current = ice;

        if (data.meeting.requiresPasscode) {
          setRequiresPasscode(true);
          setLoading(false);
          return;
        }

        // Initialize Call
        initMediaAndConnect(data.meeting.requiresWaitingRoom);
      } catch (err) {
        setRoomError(err.message || 'Could not load meeting');
        setLoading(false);
      }
    };

    inspectRoom();

    return () => {
      cleanupMeeting();
    };
  }, [roomCode, cleanupMeeting]);

  // 2. Initialize Camera & Mic and Socket
  const initMediaAndConnect = async (requiresWait) => {
    try {
      let stream = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: { width: { ideal: 1280 }, height: { ideal: 720 } }
        });
      } catch (permErr) {
        console.warn('[WebRTC] Camera/Mic access denied or unavailable, proceeding with blank track:', permErr);
        // Fallback: create empty MediaStream so user can still listen and view peers
        stream = new MediaStream();
        setIsVideoOff(true);
        setIsMuted(true);
      }

      setLocalStream(stream);
      localStreamRef.current = stream;

      // Setup audio level analyser for active speaker detection
      setupAudioMeter(stream);

      // Connect Socket.IO
      const s = getSocket();
      socketRef.current = s;
      setSocket(s);
      if (!s.connected) {
        s.connect();
      }
      setSelfSocketId(s.id || '');
      s.on('connect', () => setSelfSocketId(s.id));

      setupSocketListeners(s);

      if (requiresWait) {
        setIsWaitingInLobby(true);
        s.emit('request-join', {
          roomId: roomCode,
          user: currentUser
        });
      } else {
        s.emit('join-room', {
          roomId: roomCode,
          user: currentUser,
          role: meeting?.isHost ? 'host' : 'participant'
        });
      }

      setLoading(false);
    } catch (err) {
      console.error('[WebRTC] Init failed:', err);
      setRoomError('Failed to initialize communication devices');
      setLoading(false);
    }
  };

  // Setup local audio meter
  const setupAudioMeter = (stream) => {
    const audioTrack = stream.getAudioTracks()[0];
    if (!audioTrack) return;

    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const buffer = new Uint8Array(analyser.frequencyBinCount);
      let wasSpeaking = false;

      audioMeterIntervalRef.current = setInterval(() => {
        if (!audioTrack.enabled) {
          if (wasSpeaking) {
            wasSpeaking = false;
            setIsSpeakingSelf(false);
            socketRef.current?.emit('active-speaker', { isSpeaking: false });
          }
          return;
        }

        analyser.getByteFrequencyData(buffer);
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) sum += buffer[i];
        const average = sum / buffer.length;
        const speakingNow = average > 32;

        if (speakingNow !== wasSpeaking) {
          wasSpeaking = speakingNow;
          setIsSpeakingSelf(speakingNow);
          socketRef.current?.emit('active-speaker', { isSpeaking: speakingNow });
        }
      }, 250);
    } catch (e) {
      console.warn('[AudioMeter] Could not setup analyser:', e);
    }
  };

  // Flush any ICE candidates queued before remote description was set
  const flushPendingCandidates = async (peerSocketId, pc) => {
    const queued = pendingCandidatesRef.current.get(peerSocketId) || [];
    if (queued.length > 0) {
      for (const candidate of queued) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {
          console.warn('[WebRTC] Error adding queued ICE candidate:', e.message);
        }
      }
      pendingCandidatesRef.current.delete(peerSocketId);
    }
  };

  // Create RTCPeerConnection for a remote peer
  const createPeerConnection = useCallback((peerSocketId) => {
    const pc = new RTCPeerConnection({
      iceServers: iceServersRef.current
    });

    // Add local tracks to peer connection
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    // Handle remote tracks
    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteStream) {
        setRemoteStreams((prev) => {
          const next = new Map(prev);
          next.set(peerSocketId, remoteStream);
          return next;
        });
      }
    };

    // Trickle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit('signal-ice', {
          targetSocketId: peerSocketId,
          candidate: event.candidate
        });
      }
    };

    peerConnectionsRef.current.set(peerSocketId, pc);
    return pc;
  }, []);

  // 3. Socket.IO Signaling & Room Event Handlers
  const setupSocketListeners = (socket) => {
    // Room joined successfully
    socket.on('room-joined', async ({ meeting: joinedMeeting, existingPeers, screenSharer: activeScreenSharer }) => {
      setIsWaitingInLobby(false);
      setMeeting(joinedMeeting);
      if (activeScreenSharer) setScreenSharer(activeScreenSharer);

      const peersMap = new Map();
      for (const peer of existingPeers) {
        peersMap.set(peer.socketId, peer);
        // We are the new peer joining, initiate connection with offer
        const pc = createPeerConnection(peer.socketId);
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('signal-offer', {
            targetSocketId: peer.socketId,
            offer
          });
        } catch (err) {
          console.error('[WebRTC] Error initiating offer to peer:', err);
        }
      }
      setPeers(peersMap);
    });

    // Another peer joined our room
    socket.on('peer-joined', ({ peer }) => {
      setPeers((prev) => {
        const next = new Map(prev);
        next.set(peer.socketId, peer);
        return next;
      });
      // Existing peer prepares peer connection to receive offer
      createPeerConnection(peer.socketId);
    });

    // Signaling Offer
    socket.on('signal-offer', async ({ senderSocketId, offer }) => {
      let pc = peerConnectionsRef.current.get(senderSocketId);
      if (!pc) {
        pc = createPeerConnection(senderSocketId);
      }
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        await flushPendingCandidates(senderSocketId, pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('signal-answer', {
          targetSocketId: senderSocketId,
          answer
        });
      } catch (err) {
        console.error('[WebRTC] Handle offer failed:', err);
      }
    });

    // Signaling Answer
    socket.on('signal-answer', async ({ senderSocketId, answer }) => {
      const pc = peerConnectionsRef.current.get(senderSocketId);
      if (pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
          await flushPendingCandidates(senderSocketId, pc);
        } catch (err) {
          console.error('[WebRTC] Handle answer failed:', err);
        }
      }
    });

    // Signaling ICE candidate
    socket.on('signal-ice', async ({ senderSocketId, candidate }) => {
      const pc = peerConnectionsRef.current.get(senderSocketId);
      if (!pc || !pc.remoteDescription) {
        // Queue candidate until remote description is set
        if (!pendingCandidatesRef.current.has(senderSocketId)) {
          pendingCandidatesRef.current.set(senderSocketId, []);
        }
        pendingCandidatesRef.current.get(senderSocketId).push(candidate);
        return;
      }

      if (candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.warn('[WebRTC] Add ICE candidate warning:', err.message);
        }
      }
    });

    // Peer media toggle update (mic / cam)
    socket.on('peer-media-updated', ({ socketId, isMuted: peerMuted, isVideoOff: peerVideoOff }) => {
      setPeers((prev) => {
        const next = new Map(prev);
        const peer = next.get(socketId);
        if (peer) {
          next.set(socketId, {
            ...peer,
            isMuted: peerMuted,
            isVideoOff: peerVideoOff
          });
        }
        return next;
      });
    });

    // Active speaker status from peers
    socket.on('peer-speaker-status', ({ socketId, isSpeaking }) => {
      setSpeakingPeers((prev) => {
        const next = new Map(prev);
        next.set(socketId, isSpeaking);
        return next;
      });
    });

    // Screen sharing changed
    socket.on('screen-share-changed', ({ isSharing, sharer }) => {
      setScreenSharer(isSharing ? sharer : null);
    });

    // Peer Left
    socket.on('peer-left', ({ socketId }) => {
      const pc = peerConnectionsRef.current.get(socketId);
      if (pc) {
        pc.close();
        peerConnectionsRef.current.delete(socketId);
      }

      setPeers((prev) => {
        const next = new Map(prev);
        next.delete(socketId);
        return next;
      });

      setRemoteStreams((prev) => {
        const next = new Map(prev);
        next.delete(socketId);
        return next;
      });

      setSpeakingPeers((prev) => {
        const next = new Map(prev);
        next.delete(socketId);
        return next;
      });

      if (pinnedParticipantId === socketId) {
        setPinnedParticipantId(null);
      }
    });

    // Waiting Room Events
    socket.on('waiting-room-queued', () => {
      setIsWaitingInLobby(true);
    });

    socket.on('waiting-room-request', ({ applicant }) => {
      setWaitingList((prev) => [...prev.filter(a => a.socketId !== applicant.socketId), applicant]);
    });

    socket.on('waiting-room-list', ({ waitingList: list }) => {
      setWaitingList(list || []);
    });

    socket.on('admitted-by-host', () => {
      setIsWaitingInLobby(false);
      socket.emit('join-room', {
        roomId: roomCode,
        user: currentUser,
        role: 'participant'
      });
    });

    socket.on('rejected-by-host', ({ message }) => {
      alert(message || 'Your join request was declined by the host.');
      onLeave();
    });

    // Host moderation commands
    socket.on('force-mute-by-host', () => {
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach(t => t.enabled = false);
        setIsMuted(true);
        socket.emit('media-toggle', { isMuted: true, isVideoOff });
      }
      alert('You have been muted by the host.');
    });

    socket.on('kicked-by-host', ({ message }) => {
      alert(message || 'You have been removed from the meeting by the host.');
      onLeave();
    });

    socket.on('meeting-ended-all', ({ message }) => {
      alert(message || 'The meeting has ended.');
      onLeave();
    });

    // Unread chat counter when chat panel is closed
    socket.on('chat-message', (msg) => {
      if (msg.senderId !== currentUser?.id && activeSidePanel !== 'chat') {
        setUnreadChatCount((prev) => prev + 1);
      }
    });
  };

  // Verify Passcode Action
  const handlePasscodeSubmit = async (e) => {
    e.preventDefault();
    setPasscodeError('');
    try {
      const res = await api.verifyMeetingAccess(roomCode, passcodeInput);
      if (res.authorized) {
        setRequiresPasscode(false);
        initMediaAndConnect(res.requiresWaitingRoom);
      }
    } catch (err) {
      setPasscodeError(err.message || 'Incorrect passcode');
    }
  };

  // Media Controls: Mic Mute / Unmute
  const toggleMic = () => {
    if (!localStreamRef.current) return;
    const audioTrack = localStreamRef.current.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      const nextMuted = !audioTrack.enabled;
      setIsMuted(nextMuted);
      socketRef.current?.emit('media-toggle', { isMuted: nextMuted, isVideoOff });
    }
  };

  // Media Controls: Video On / Off
  const toggleVideo = () => {
    if (!localStreamRef.current) return;
    const videoTrack = localStreamRef.current.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      const nextVideoOff = !videoTrack.enabled;
      setIsVideoOff(nextVideoOff);
      socketRef.current?.emit('media-toggle', { isMuted, isVideoOff: nextVideoOff });
    }
  };

  // Screen Sharing Toggle
  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      stopScreenShare();
      return;
    }

    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: false
      });

      const screenTrack = screenStream.getVideoTracks()[0];
      screenTrackRef.current = screenTrack;

      // Replace video track in all active RTCPeerConnections
      for (const [, pc] of peerConnectionsRef.current.entries()) {
        const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
        if (sender) {
          sender.replaceTrack(screenTrack);
        }
      }

      // Handle user stopping share from browser UI banner
      screenTrack.onended = () => {
        stopScreenShare();
      };

      setIsScreenSharing(true);
      socketRef.current?.emit('screen-share-toggle', { isSharing: true });
    } catch (err) {
      console.warn('[ScreenShare] Cancelled or failed:', err);
    }
  };

  const stopScreenShare = () => {
    if (screenTrackRef.current) {
      screenTrackRef.current.stop();
      screenTrackRef.current = null;
    }

    // Revert back to webcam video track in all peer connections
    const camVideoTrack = localStreamRef.current?.getVideoTracks()[0];
    if (camVideoTrack) {
      for (const [, pc] of peerConnectionsRef.current.entries()) {
        const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
        if (sender) {
          sender.replaceTrack(camVideoTrack);
        }
      }
    }

    setIsScreenSharing(false);
    socketRef.current?.emit('screen-share-toggle', { isSharing: false });
  };

  // Host Actions
  const handleAdmitUser = (targetSocketId) => {
    socketRef.current?.emit('admit-user', { roomId: roomCode, targetSocketId });
    setWaitingList((prev) => prev.filter(a => a.socketId !== targetSocketId));
  };

  const handleRejectUser = (targetSocketId) => {
    socketRef.current?.emit('reject-user', { roomId: roomCode, targetSocketId });
    setWaitingList((prev) => prev.filter(a => a.socketId !== targetSocketId));
  };

  const handleMuteParticipant = (targetSocketId) => {
    socketRef.current?.emit('mute-participant', { targetSocketId });
  };

  const handleKickParticipant = (targetSocketId) => {
    if (window.confirm('Remove this participant from the meeting?')) {
      socketRef.current?.emit('kick-participant', { targetSocketId });
    }
  };

  const handleLeaveOrEnd = () => {
    if (meeting?.isHost) {
      if (window.confirm('Do you want to end the meeting for all participants? Click Cancel to just leave.')) {
        socketRef.current?.emit('end-meeting-all');
        onLeave();
        return;
      }
    }
    onLeave();
  };

  const copyInviteLink = () => {
    const url = `${window.location.origin}/#${roomCode}`;
    navigator.clipboard.writeText(url);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  // Loading Screen
  if (loading) {
    return (
      <div style={{
        width: '100%',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-primary)',
        gap: '16px'
      }}>
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '50%',
          border: '3px solid var(--border-default)',
          borderTopColor: 'var(--accent-primary)',
          animation: 'spin 1s linear infinite'
        }} />
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Connecting to secure room...</p>
      </div>
    );
  }

  // Room Error Screen
  if (roomError) {
    return (
      <div style={{
        width: '100%',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-primary)',
        padding: '20px'
      }}>
        <div className="glass-card" style={{ maxWidth: '420px', padding: '32px', textAlign: 'center' }}>
          <AlertCircle size={42} style={{ color: 'var(--danger)', margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#ffffff', marginBottom: '8px' }}>
            Meeting Unavailable
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
            {roomError}
          </p>
          <button onClick={onLeave} className="btn btn-primary" style={{ width: '100%' }}>
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Passcode Protection Screen
  if (requiresPasscode) {
    return (
      <div style={{
        width: '100%',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-primary)',
        padding: '20px'
      }}>
        <div className="glass-card" style={{ maxWidth: '400px', width: '100%', padding: '28px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '50%', backgroundColor: 'rgba(2, 132, 199, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38bdf8', margin: '0 auto 16px' }}>
            <Lock size={22} />
          </div>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#ffffff', textAlign: 'center', marginBottom: '6px' }}>
            Passcode Protected Room
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center', marginBottom: '20px' }}>
            Please enter the room PIN to join <strong>{meeting?.title}</strong>
          </p>

          {passcodeError && (
            <div style={{ padding: '8px 12px', backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-sm)', fontSize: '12px', marginBottom: '14px' }}>
              {passcodeError}
            </div>
          )}

          <form onSubmit={handlePasscodeSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input
              type="password"
              required
              placeholder="Enter Room PIN"
              className="input-field"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Unlock & Join
            </button>
            <button type="button" onClick={onLeave} className="btn btn-ghost" style={{ width: '100%' }}>
              Cancel
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Waiting Room Lobby Screen
  if (isWaitingInLobby) {
    return (
      <div style={{
        width: '100%',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-primary)',
        padding: '20px'
      }}>
        <div className="glass-card" style={{ maxWidth: '440px', width: '100%', padding: '36px', textAlign: 'center' }}>
          <div style={{ position: 'relative', width: '64px', height: '64px', margin: '0 auto 20px' }}>
            <div style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              border: '3px solid rgba(245, 158, 11, 0.3)',
              borderTopColor: 'var(--warning)',
              animation: 'spin 1.5s linear infinite'
            }} />
            <Clock size={24} style={{ position: 'absolute', top: '20px', left: '20px', color: 'var(--warning)' }} />
          </div>

          <h3 style={{ fontSize: '20px', fontWeight: '600', color: '#ffffff', marginBottom: '8px' }}>
            Waiting for the host to admit you
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '24px' }}>
            The meeting host (<strong>{meeting?.hostName || 'Host'}</strong>) has been notified. You will be admitted automatically once approved.
          </p>

          <button onClick={onLeave} className="btn btn-secondary" style={{ width: '100%' }}>
            Leave Waiting Room
          </button>
        </div>
      </div>
    );
  }

  // Active Call Screen
  const allParticipantsList = [
    {
      socketId: selfSocketId || 'self',
      userId: currentUser?.id,
      userName: currentUser?.name || 'You',
      userAvatar: currentUser?.avatarUrl,
      role: meeting?.isHost ? 'host' : 'participant',
      isMuted,
      isVideoOff,
      isScreenSharing
    },
    ...Array.from(peers.values())
  ];

  // Participant tiles count calculation
  const totalTiles = 1 + peers.size;
  const gridClass = totalTiles === 1
    ? 'video-grid-1'
    : totalTiles === 2
    ? 'video-grid-2'
    : totalTiles <= 4
    ? 'video-grid-4'
    : 'video-grid-many';

  return (
    <div style={{
      width: '100%',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#090d16',
      overflow: 'hidden',
      position: 'relative'
    }}>
      {/* Top Meeting Info Bar */}
      <header style={{
        height: '52px',
        backgroundColor: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 18px',
        zIndex: 20
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button onClick={handleLeaveOrEnd} className="btn btn-ghost" style={{ padding: '6px' }} title="Leave Room">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h2 style={{ fontSize: '14px', fontWeight: '600', color: '#ffffff', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>{meeting?.title || 'Meeting'}</span>
              <code style={{ fontSize: '11px', color: '#38bdf8', backgroundColor: 'var(--bg-tertiary)', padding: '2px 6px', borderRadius: '4px' }}>
                {roomCode}
              </code>
            </h2>
          </div>
        </div>

        {/* Screen share status banner */}
        {screenSharer && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '3px 10px',
            backgroundColor: 'rgba(2, 132, 199, 0.15)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: 'var(--radius-full)',
            fontSize: '12px',
            color: '#38bdf8'
          }}>
            <Sparkles size={13} />
            <span>{screenSharer.userName} is presenting</span>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button onClick={copyInviteLink} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }}>
            {isCopied ? <Check size={14} style={{ color: 'var(--success)' }} /> : <Share2 size={14} />}
            <span>{isCopied ? 'Copied' : 'Invite'}</span>
          </button>
        </div>
      </header>

      {/* Main Content Area (Video Grid / Whiteboard / Spotlight + Side Panel) */}
      <div style={{
        flex: 1,
        display: 'flex',
        minHeight: 0,
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Left / Center: Media Canvas / Video View */}
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          minWidth: 0,
          height: '100%'
        }}>
          {isWhiteboardOpen ? (
            /* Whiteboard Canvas View */
            <div style={{ width: '100%', height: '100%', position: 'relative' }}>
              <Whiteboard
                socket={socket}
                roomId={roomCode}
                currentUser={currentUser}
              />
            </div>
          ) : (
            /* Video Grid View */
            <div className={`video-grid ${gridClass}`} style={{ overflowY: 'auto' }}>
              {/* Local User Tile */}
              <VideoTile
                stream={localStream}
                participant={{
                  userId: currentUser?.id,
                  userName: currentUser?.name || 'You',
                  userAvatar: currentUser?.avatarUrl,
                  role: meeting?.isHost ? 'host' : 'participant',
                  isMuted,
                  isVideoOff,
                  isScreenSharing
                }}
                isSelf={true}
                isHost={meeting?.isHost}
                isPinned={pinnedParticipantId === 'self'}
                isSpeaking={isSpeakingSelf}
                onPin={() => setPinnedParticipantId(pinnedParticipantId === 'self' ? null : 'self')}
              />

              {/* Remote Peer Tiles */}
              {Array.from(peers.values()).map((peer) => {
                const stream = remoteStreams.get(peer.socketId);
                const isSpeaking = !!speakingPeers.get(peer.socketId);
                return (
                  <VideoTile
                    key={peer.socketId}
                    stream={stream}
                    participant={peer}
                    isSelf={false}
                    isHost={meeting?.isHost}
                    isPinned={pinnedParticipantId === peer.socketId}
                    isSpeaking={isSpeaking}
                    onPin={() => setPinnedParticipantId(pinnedParticipantId === peer.socketId ? null : peer.socketId)}
                    onMuteParticipant={() => handleMuteParticipant(peer.socketId)}
                    onKickParticipant={() => handleKickParticipant(peer.socketId)}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side Panel: Chat, Participants, Files */}
        {activeSidePanel === 'chat' && (
          <ChatPanel
            socket={socket}
            roomId={roomCode}
            currentUser={currentUser}
            onClose={() => setActiveSidePanel(null)}
          />
        )}

        {activeSidePanel === 'participants' && (
          <ParticipantsPanel
            participants={allParticipantsList}
            waitingList={waitingList}
            currentUser={currentUser}
            isHost={meeting?.isHost}
            onAdmitUser={handleAdmitUser}
            onRejectUser={handleRejectUser}
            onMuteParticipant={handleMuteParticipant}
            onKickParticipant={handleKickParticipant}
            onClose={() => setActiveSidePanel(null)}
          />
        )}

        {activeSidePanel === 'files' && (
          <FilesPanel
            socket={socket}
            roomId={roomCode}
            currentUser={currentUser}
            onClose={() => setActiveSidePanel(null)}
          />
        )}
      </div>

      {/* Bottom Control Toolbar */}
      <ControlToolbar
        isMuted={isMuted}
        isVideoOff={isVideoOff}
        isScreenSharing={isScreenSharing}
        isWhiteboardOpen={isWhiteboardOpen}
        activeSidePanel={activeSidePanel}
        unreadMessagesCount={unreadChatCount}
        participantsCount={totalTiles}
        waitingCount={waitingList.length}
        onToggleMic={toggleMic}
        onToggleVideo={toggleVideo}
        onToggleScreenShare={toggleScreenShare}
        onToggleWhiteboard={() => setIsWhiteboardOpen(!isWhiteboardOpen)}
        onToggleSidePanel={(panel) => {
          if (activeSidePanel === panel) {
            setActiveSidePanel(null);
          } else {
            setActiveSidePanel(panel);
            if (panel === 'chat') setUnreadChatCount(0);
          }
        }}
        onOpenSettings={() => setShowSettings(true)}
        onLeaveMeeting={handleLeaveOrEnd}
        onCopyInvite={copyInviteLink}
        isCopied={isCopied}
      />

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
};
