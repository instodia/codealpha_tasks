import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { X, Mic, Video, Volume2, Check, RefreshCw } from 'lucide-react';

export const SettingsModal = ({ onClose }) => {
  const { user, updateProfile, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('devices'); // 'devices' | 'profile'
  
  // Device lists
  const [audioInputs, setAudioInputs] = useState([]);
  const [videoInputs, setVideoInputs] = useState([]);
  const [audioOutputs, setAudioOutputs] = useState([]);

  const [selectedAudioInput, setSelectedAudioInput] = useState('');
  const [selectedVideoInput, setSelectedVideoInput] = useState('');
  const [selectedAudioOutput, setSelectedAudioOutput] = useState('');

  // Live test preview
  const [micVolume, setMicVolume] = useState(0);
  const videoPreviewRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioContextRef = useRef(null);
  const animFrameRef = useRef(null);

  // Profile fields
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarSeed, setAvatarSeed] = useState(user?.name || 'User');
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Enumerate devices
  const loadDevices = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const aInputs = devices.filter(d => d.kind === 'audioinput');
      const vInputs = devices.filter(d => d.kind === 'videoinput');
      const aOutputs = devices.filter(d => d.kind === 'audiooutput');

      setAudioInputs(aInputs);
      setVideoInputs(vInputs);
      setAudioOutputs(aOutputs);

      if (aInputs.length > 0 && !selectedAudioInput) setSelectedAudioInput(aInputs[0].deviceId);
      if (vInputs.length > 0 && !selectedVideoInput) setSelectedVideoInput(vInputs[0].deviceId);
      if (aOutputs.length > 0 && !selectedAudioOutput) setSelectedAudioOutput(aOutputs[0].deviceId);
    } catch (err) {
      console.warn('[Devices] Error enumerating devices:', err);
    }
  };

  // Start test stream
  const startTestStream = async () => {
    try {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(t => t.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: selectedAudioInput ? { deviceId: { exact: selectedAudioInput } } : true,
        video: selectedVideoInput ? { deviceId: { exact: selectedVideoInput }, width: 640, height: 360 } : true
      });

      mediaStreamRef.current = stream;

      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
      }

      // Audio volume meter
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const checkVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        setMicVolume(Math.min(100, Math.round((avg / 128) * 100)));
        animFrameRef.current = requestAnimationFrame(checkVolume);
      };
      checkVolume();
    } catch (err) {
      console.warn('[Devices] Could not open preview media devices:', err.message);
    }
  };

  useEffect(() => {
    loadDevices();
    startTestStream();

    return () => {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(t => t.stop());
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
      }
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [selectedAudioInput, selectedVideoInput]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setSaveSuccess(false);
    try {
      const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(avatarSeed)}&backgroundColor=0284c7,3b82f6,6366f1`;
      await updateProfile({ name, bio, avatarUrl });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '580px', padding: '24px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#ffffff' }}>Settings & Preferences</h2>
          <button onClick={onClose} className="btn btn-ghost" style={{ padding: '6px' }}>
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex',
          backgroundColor: 'var(--bg-tertiary)',
          padding: '4px',
          borderRadius: 'var(--radius-md)',
          marginBottom: '20px'
        }}>
          <button
            type="button"
            onClick={() => setActiveTab('devices')}
            style={{
              flex: 1,
              padding: '8px 12px',
              fontSize: '13px',
              fontWeight: '500',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              backgroundColor: activeTab === 'devices' ? 'var(--bg-elevated)' : 'transparent',
              color: activeTab === 'devices' ? '#ffffff' : 'var(--text-secondary)'
            }}
          >
            Audio & Video Devices
          </button>
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              style={{
                flex: 1,
                padding: '8px 12px',
                fontSize: '13px',
                fontWeight: '500',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                backgroundColor: activeTab === 'profile' ? 'var(--bg-elevated)' : 'transparent',
                color: activeTab === 'profile' ? '#ffffff' : 'var(--text-secondary)'
              }}
            >
              Profile & Account
            </button>
          )}
        </div>

        {activeTab === 'devices' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Live Video Preview */}
            <div style={{
              width: '100%',
              height: '180px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: '#000000',
              overflow: 'hidden',
              position: 'relative',
              border: '1px solid var(--border-default)'
            }}>
              <video
                ref={videoPreviewRef}
                autoPlay
                playsInline
                muted
                style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
              />
              <span style={{
                position: 'absolute',
                bottom: '10px',
                left: '12px',
                fontSize: '11px',
                backgroundColor: 'rgba(0,0,0,0.6)',
                padding: '2px 8px',
                borderRadius: 'var(--radius-sm)'
              }}>
                Camera Preview
              </span>
            </div>

            {/* Microphone Selector */}
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '500', marginBottom: '6px' }}>
                <Mic size={15} style={{ color: 'var(--accent-primary)' }} />
                Microphone
              </label>
              <select
                className="input-field"
                value={selectedAudioInput}
                onChange={(e) => setSelectedAudioInput(e.target.value)}
              >
                {audioInputs.length === 0 && <option value="">Default Microphone</option>}
                {audioInputs.map((d, i) => (
                  <option key={d.deviceId || i} value={d.deviceId}>
                    {d.label || `Microphone ${i + 1}`}
                  </option>
                ))}
              </select>

              {/* Volume Test Bar */}
              <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Input Level:</span>
                <div style={{
                  flex: 1,
                  height: '6px',
                  backgroundColor: 'var(--bg-tertiary)',
                  borderRadius: 'var(--radius-full)',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    height: '100%',
                    width: `${micVolume}%`,
                    backgroundColor: micVolume > 60 ? 'var(--warning)' : 'var(--success)',
                    transition: 'width 60ms linear'
                  }} />
                </div>
              </div>
            </div>

            {/* Camera Selector */}
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '500', marginBottom: '6px' }}>
                <Video size={15} style={{ color: 'var(--accent-primary)' }} />
                Camera
              </label>
              <select
                className="input-field"
                value={selectedVideoInput}
                onChange={(e) => setSelectedVideoInput(e.target.value)}
              >
                {videoInputs.length === 0 && <option value="">Default Camera</option>}
                {videoInputs.map((d, i) => (
                  <option key={d.deviceId || i} value={d.deviceId}>
                    {d.label || `Camera ${i + 1}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Speakers / Audio Output Selector */}
            {audioOutputs.length > 0 && (
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '500', marginBottom: '6px' }}>
                  <Volume2 size={15} style={{ color: 'var(--accent-primary)' }} />
                  Audio Output / Speakers
                </label>
                <select
                  className="input-field"
                  value={selectedAudioOutput}
                  onChange={(e) => setSelectedAudioOutput(e.target.value)}
                >
                  {audioOutputs.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>
                      {d.label || `Speaker ${i + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && isAuthenticated && (
          <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '8px' }}>
              <img
                src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(avatarSeed)}&backgroundColor=0284c7,3b82f6,6366f1`}
                alt="Avatar Preview"
                style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: 'var(--bg-tertiary)' }}
              />
              <button
                type="button"
                onClick={() => setAvatarSeed(`Seed_${Math.floor(Math.random() * 9999)}`)}
                className="btn btn-secondary"
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                <RefreshCw size={13} />
                Randomize Avatar
              </button>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '6px' }}>
                Display Name
              </label>
              <input
                type="text"
                required
                className="input-field"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '6px' }}>
                About / Bio
              </label>
              <textarea
                rows={3}
                className="input-field"
                placeholder="Software Engineer, Product Designer..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            {saveSuccess && (
              <div style={{ color: 'var(--success)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Check size={16} /> Profile updated successfully!
              </div>
            )}

            <button type="submit" disabled={savingProfile} className="btn btn-primary" style={{ marginTop: '8px' }}>
              {savingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
