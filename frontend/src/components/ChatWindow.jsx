import { useEffect, useRef, useState } from 'react';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';

const ChatWindow = ({ messages, isTyping }) => {
  const bottomRef = useRef(null);
  const containerRef = useRef(null);
  const [showFab, setShowFab] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    setShowFab(el.scrollHeight - el.scrollTop - el.clientHeight > 100);
  };

  return (
    <div style={{ position: 'relative', flex: 1, overflow: 'hidden' }}>
      <div
        ref={containerRef}
        onScroll={handleScroll}
        style={{
          height: '100%',
          overflowY: 'auto',
          background: '#F5F5F8',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {messages.map((msg, i) => (
          <div key={i} className={msg.animating ? 'bubble-launching' : ''}>
            <MessageBubble role={msg.role} message={msg.message} timestamp={msg.timestamp} />
          </div>
        ))}

        {isTyping && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Scroll-to-bottom FAB */}
      {showFab && (
        <button
          onClick={() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' })}
          style={{
            position: 'absolute', bottom: 16, right: 16,
            width: 44, height: 44, borderRadius: '50%',
            background: '#3AB075',
            color: '#fff', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18,
            boxShadow: '0 4px 12px rgba(58,176,117,0.4)',
          }}
        >
          ↓
        </button>
      )}
    </div>
  );
};

export default ChatWindow;
