import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import MessageBubble from '../components/MessageBubble';
import useIsMobile from '../hooks/useIsMobile';

const formatDate = (iso) => {
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.floor((now - d) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7)  return `${diffDays} days ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const ConversationCard = ({ conv, isActive }) => {
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading]   = useState(false);

  const handleExpand = async () => {
    if (expanded) { setExpanded(false); return; }
    setExpanded(true);
    if (messages.length > 0) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/chat/history?conversationId=${conv._id}`);
      setMessages(data);
    } catch {
      toast.error('Could not load messages');
    } finally {
      setLoading(false);
    }
  };

  // First user message as preview
  const preview = conv.firstRole === 'user'
    ? conv.firstMessage
    : conv.lastMessage;

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: isActive ? '1.5px solid #5B21F5' : '0.5px solid var(--border)',
      borderRadius: 16,
      overflow: 'hidden',
      boxShadow: isActive ? '0 0 0 4px rgba(91,33,245,0.08)' : '0 2px 8px rgba(0,0,0,0.04)',
      transition: 'box-shadow 0.2s',
    }}>
      {/* Card header row */}
      <button
        onClick={handleExpand}
        style={{
          width: '100%', background: 'transparent', border: 'none',
          cursor: 'pointer', padding: '16px 18px',
          display: 'flex', alignItems: 'flex-start', gap: 14,
          textAlign: 'left',
        }}
      >
        {/* Icon */}
        <div style={{
          width: 40, height: 40, borderRadius: 12, flexShrink: 0,
          background: isActive ? '#EDE9FE' : 'var(--bg-surface)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18,
        }}>
          {isActive ? '💬' : '🕓'}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Top row: date + active badge + message count */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 10, color: 'var(--text-t)', fontFamily: "'DM Mono', monospace" }}>
              {formatDate(conv.startedAt)} · {formatTime(conv.startedAt)}
            </span>
            {isActive && (
              <span style={{
                marginLeft: 'auto',
                background: '#EDE9FE', color: '#5B21F5',
                fontSize: 10, fontWeight: 600,
                borderRadius: 20, padding: '2px 8px',
                fontFamily: "'DM Mono', monospace",
                border: '0.5px solid #C4B5FD',
              }}>ACTIVE</span>
            )}
            {!isActive && (
              <span style={{
                marginLeft: 'auto',
                background: 'var(--bg-surface)', color: 'var(--text-t)',
                fontSize: 10, borderRadius: 20, padding: '2px 8px',
                fontFamily: "'DM Mono', monospace",
              }}>
                {conv.messageCount} msgs
              </span>
            )}
          </div>

          {/* Title or preview */}
          {conv.conversationTitle ? (
            <div style={{
              fontSize: 13, fontWeight: 600, color: 'var(--text-p)',
              fontFamily: "'DM Sans', sans-serif",
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              marginBottom: 2,
            }}>
              {conv.conversationTitle}
            </div>
          ) : null}
          <p style={{
            fontSize: 12, color: 'var(--text-s)', margin: 0,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            fontFamily: "'DM Sans', sans-serif",
            opacity: conv.conversationTitle ? 0.7 : 1,
          }}>
            {preview || 'No messages'}
          </p>
        </div>

        {/* Chevron */}
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"
          style={{ flexShrink: 0, marginTop: 2, transition: 'transform 0.2s', transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
        >
          <path d="M4 6l4 4 4-4" stroke="#A09DB8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>

      {/* Expanded messages */}
      {expanded && (
        <div style={{
          borderTop: '0.5px solid var(--border-s)',
          background: 'var(--bg-chat)',
          padding: '12px',
          maxHeight: 420,
          overflowY: 'auto',
          overflowX: 'hidden',
          display: 'flex', flexDirection: 'column', gap: 10,
        }}>
          {loading && (
            <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-t)', fontSize: 13 }}>
              Loading…
            </div>
          )}

          {!loading && messages.length === 0 && (
            <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-t)', fontSize: 13 }}>
              No messages in this conversation.
            </div>
          )}

          {messages.map((msg, i) => (
            <MessageBubble key={i} role={msg.role} message={msg.message} timestamp={msg.timestamp} messageId={msg._id} />
          ))}
        </div>
      )}
    </div>
  );
};

const History = () => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading]             = useState(true);
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  useEffect(() => {
    api.get('/chat/conversations')
      .then(({ data }) => setConversations(data))
      .catch(() => toast.error('Could not load conversations'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      <div style={{ flex: 1, maxWidth: 820, width: '100%', margin: '0 auto', padding: isMobile ? '20px 14px' : '32px 20px' }}>

        {/* Page header */}
        <div style={{ marginBottom: 28 }}>
          <button
            onClick={() => navigate('/chat')}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'transparent', border: 'none', cursor: 'pointer',
              color: 'var(--text-s)', fontSize: 13, fontFamily: "'DM Sans', sans-serif",
              marginBottom: 16, padding: 0,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 12L6 8l4-4" stroke="var(--text-s)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Back
          </button>

          <div style={{ display: 'flex', alignItems: isMobile ? 'flex-start' : 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <h1 style={{
                fontSize: isMobile ? 18 : 22, fontWeight: 700, color: 'var(--text-p)',
                letterSpacing: '-0.4px', fontFamily: "'DM Sans', sans-serif", marginBottom: 4,
              }}>
                Chat History
              </h1>
              <p style={{ fontSize: 13, color: 'var(--text-s)', fontFamily: "'DM Sans', sans-serif" }}>
                {conversations.length} conversation{conversations.length !== 1 ? 's' : ''}
              </p>
            </div>

            {/* Stats pill */}
            <div style={{
              background: '#EDE9FE', borderRadius: 12, padding: '8px 16px',
              border: '0.5px solid #C4B5FD', flexShrink: 0,
            }}>
              <div style={{ fontSize: 10, color: '#7C4FFB', fontFamily: "'DM Mono', monospace", marginBottom: 2 }}>
                TOTAL MESSAGES
              </div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#5B21F5', fontFamily: "'DM Sans', sans-serif" }}>
                {conversations.reduce((acc, c) => acc + c.messageCount, 0)}
              </div>
            </div>
          </div>
        </div>

        {/* List */}
        {loading && (
          <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-t)', fontSize: 14 }}>
            Loading conversations…
          </div>
        )}

        {!loading && conversations.length === 0 && (
          <div style={{
            textAlign: 'center', padding: 60,
            background: 'var(--bg-card)', borderRadius: 16,
            border: '0.5px solid var(--border)',
          }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>💬</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-p)', marginBottom: 6 }}>No conversations yet</div>
            <div style={{ fontSize: 13, color: 'var(--text-s)' }}>
              Start chatting using the widget on the main page.
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {conversations.map(conv => (
            <ConversationCard
              key={conv._id}
              conv={conv}
              isActive={conv.isActive}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default History;
