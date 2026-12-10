import React, { useState, useEffect, useRef } from 'react';
import { X, Send } from 'lucide-react';
import { api } from '../../services/api.js';

export const ChatPanel = ({ socket, roomId, currentUser, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [typingUsers, setTypingUsers] = useState(new Set());
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Load chat history from API
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const data = await api.getRoomMessages(roomId);
        setMessages(data.messages || []);
      } catch (err) {
        console.warn('[Chat] Could not load message history:', err.message);
      }
    };
    loadHistory();
  }, [roomId]);

  // Socket listener for new messages & typing
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
    };

    const handlePeerTyping = ({ userName, isTyping }) => {
      setTypingUsers((prev) => {
        const next = new Set(prev);
        if (isTyping) next.add(userName);
        else next.delete(userName);
        return next;
      });
    };

    socket.on('chat-message', handleNewMessage);
    socket.on('peer-typing', handlePeerTyping);

    return () => {
      socket.off('chat-message', handleNewMessage);
      socket.off('peer-typing', handlePeerTyping);
    };
  }, [socket]);

  // Scroll to bottom on message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  const handleInputChange = (e) => {
    setInputText(e.target.value);

    // Emit typing indicator
    if (socket) {
      socket.emit('chat-typing', { isTyping: true });
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('chat-typing', { isTyping: false });
      }, 2000);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    if (socket) {
      socket.emit('chat-send', { content: inputText.trim() });
      socket.emit('chat-typing', { isTyping: false });
    }
    setInputText('');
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
        <h3 style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff' }}>In-Call Messages</h3>
        <button onClick={onClose} className="btn btn-ghost" style={{ padding: '4px' }}>
          <X size={18} />
        </button>
      </div>

      {/* Message List */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', margin: 'auto 0', color: 'var(--text-muted)', fontSize: '13px' }}>
            No messages yet. Send a greeting to everyone in the room!
          </div>
        ) : (
          messages.map((m, idx) => {
            const isSelf = m.senderId === currentUser?.id;
            const timeStr = new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            return (
              <div
                key={m.id || idx}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isSelf ? 'flex-end' : 'flex-start'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px', fontSize: '11px', color: 'var(--text-muted)' }}>
                  {!isSelf && <span style={{ fontWeight: '600', color: '#38bdf8' }}>{m.senderName}</span>}
                  <span>{timeStr}</span>
                </div>
                <div style={{
                  maxWidth: '85%',
                  padding: '9px 13px',
                  borderRadius: '12px',
                  fontSize: '13.5px',
                  lineHeight: 1.4,
                  wordBreak: 'break-word',
                  backgroundColor: isSelf ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                  color: isSelf ? '#ffffff' : 'var(--text-primary)',
                  boxShadow: 'var(--shadow-sm)'
                }}>
                  {m.content}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing indicator */}
      {typingUsers.size > 0 && (
        <div style={{ padding: '4px 16px', fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
          {Array.from(typingUsers).join(', ')} is typing...
        </div>
      )}

      {/* Send Input */}
      <form onSubmit={handleSendMessage} style={{
        padding: '12px 16px',
        borderTop: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
      }}>
        <input
          type="text"
          placeholder="Send a message to everyone..."
          className="input-field"
          style={{ padding: '9px 12px', fontSize: '13px' }}
          value={inputText}
          onChange={handleInputChange}
        />
        <button
          type="submit"
          disabled={!inputText.trim()}
          className="btn btn-primary"
          style={{ padding: '9px 12px' }}
        >
          <Send size={15} />
        </button>
      </form>
    </div>
  );
};
