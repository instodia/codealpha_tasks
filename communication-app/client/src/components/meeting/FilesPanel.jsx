import React, { useState, useEffect, useRef } from 'react';
import { X, UploadCloud, Download, FileText, Image, Archive, File } from 'lucide-react';
import { api } from '../../services/api.js';

export const FilesPanel = ({ socket, roomId, onClose }) => {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Load shared files from API
  useEffect(() => {
    const loadFiles = async () => {
      try {
        const data = await api.getRoomFiles(roomId);
        setFiles(data.files || []);
      } catch (err) {
        console.warn('[Files] Could not load room files:', err.message);
      }
    };
    loadFiles();
  }, [roomId]);

  // Socket listener for real-time shared files
  useEffect(() => {
    if (!socket) return;

    const handleFileShared = ({ file }) => {
      setFiles((prev) => [file, ...prev]);
    };

    socket.on('file-shared-broadcast', handleFileShared);
    return () => socket.off('file-shared-broadcast', handleFileShared);
  }, [socket]);

  const handleFileUpload = async (file) => {
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      setUploadError('File size exceeds the 25MB limit.');
      return;
    }

    setUploading(true);
    setUploadError('');
    setUploadProgress(20);

    try {
      const res = await api.uploadFile(roomId, file);
      setUploadProgress(100);

      // Broadcast to room via socket
      if (socket) {
        socket.emit('file-shared', res.file);
      }

      setFiles((prev) => [res.file, ...prev]);
      setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 1200);
    } catch (err) {
      setUploadError(err.message || 'File upload failed');
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getFileIcon = (mimeType) => {
    if (mimeType.startsWith('image/')) return <Image size={18} style={{ color: '#38bdf8' }} />;
    if (mimeType.includes('pdf')) return <FileText size={18} style={{ color: '#f87171' }} />;
    if (mimeType.includes('zip') || mimeType.includes('compressed')) return <Archive size={18} style={{ color: '#fbbf24' }} />;
    return <File size={18} style={{ color: '#94a3b8' }} />;
  };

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
          Shared Files ({files.length})
        </h3>
        <button onClick={onClose} className="btn btn-ghost" style={{ padding: '4px' }}>
          <X size={18} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Upload Drop Zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: isDragging ? '2px dashed var(--accent-primary)' : '2px dashed var(--border-default)',
            borderRadius: 'var(--radius-md)',
            padding: '20px',
            textAlign: 'center',
            cursor: 'pointer',
            backgroundColor: isDragging ? 'rgba(2, 132, 199, 0.08)' : 'var(--bg-tertiary)',
            transition: 'all 150ms'
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            style={{ display: 'none' }}
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFileUpload(e.target.files[0]);
              }
            }}
          />

          <UploadCloud size={28} style={{ color: 'var(--accent-primary)', margin: '0 auto 8px' }} />
          <p style={{ fontSize: '13px', fontWeight: '500', color: '#ffffff', margin: 0 }}>
            {uploading ? 'Uploading File...' : 'Drop files here or click to browse'}
          </p>
          <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Max 25MB • PDF, Images, Docs, Archives
          </p>

          {/* Progress bar */}
          {uploading && (
            <div style={{ marginTop: '12px', height: '4px', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${uploadProgress}%`, backgroundColor: 'var(--accent-primary)', transition: 'width 200ms ease' }} />
            </div>
          )}
        </div>

        {uploadError && (
          <div style={{ padding: '8px 12px', backgroundColor: 'rgba(239,68,68,0.15)', color: '#f87171', borderRadius: 'var(--radius-sm)', fontSize: '12px' }}>
            {uploadError}
          </div>
        )}

        {/* File List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {files.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--text-muted)', fontSize: '13px' }}>
              No files shared in this meeting yet.
            </div>
          ) : (
            files.map((f) => (
              <div
                key={f.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  backgroundColor: 'var(--bg-tertiary)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-elevated)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {getFileIcon(f.mimeType)}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <p style={{
                      fontSize: '13px',
                      fontWeight: '500',
                      color: '#ffffff',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      margin: 0
                    }}>
                      {f.originalName}
                    </p>
                    <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                      {formatFileSize(f.fileSize)} • by {f.uploaderName || 'Someone'}
                    </p>
                  </div>
                </div>

                <a
                  href={api.getDownloadUrl(f.id)}
                  download={f.originalName}
                  className="btn btn-secondary"
                  style={{ padding: '6px 10px', fontSize: '12px', flexShrink: 0 }}
                  title="Download File"
                >
                  <Download size={14} />
                </a>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
