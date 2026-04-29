import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useTheme } from '../context/ThemeContext';
import api from '../api/axios';

const MessageBubble = ({ role, message, timestamp, messageId }) => {
  const isUser = role === 'user';
  const { isDark } = useTheme();
  const time = new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const [hovered, setHovered]   = useState(false);
  const [reaction, setReaction] = useState(null);

  const mdComponents = {
    code({ inline, className, children, ...props }) {
      const match = /language-(\w+)/.exec(className || '');
      const lang = match ? match[1] : '';

      if (!inline && lang) {
        return (
          <div style={{ borderRadius: 8, overflow: 'hidden', margin: '8px 0', fontSize: 12 }}>
            <div style={{
              background: isDark ? '#1e1e2e' : '#f0f0f0',
              padding: '4px 12px',
              fontSize: 10,
              color: isDark ? '#a0a0b0' : '#666',
              fontFamily: "'DM Mono', monospace",
              letterSpacing: '0.04em',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span>{lang.toUpperCase()}</span>
              <CopyButton text={String(children).replace(/\n$/, '')} />
            </div>
            <div style={{ overflowX: 'auto' }}>
              <SyntaxHighlighter
                style={isDark ? oneDark : oneLight}
                language={lang}
                PreTag="div"
                customStyle={{ margin: 0, borderRadius: 0, fontSize: 12, lineHeight: 1.55 }}
                {...props}
              >
                {String(children).replace(/\n$/, '')}
              </SyntaxHighlighter>
            </div>
          </div>
        );
      }

      return (
        <code style={{
          background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.07)',
          borderRadius: 4, padding: '1px 5px',
          fontFamily: "'DM Mono', monospace", fontSize: '0.88em',
        }} {...props}>
          {children}
        </code>
      );
    },

    p: ({ children }) => <p style={{ margin: '4px 0', lineHeight: 1.55 }}>{children}</p>,
    ul: ({ children }) => <ul style={{ margin: '4px 0', paddingLeft: 18 }}>{children}</ul>,
    ol: ({ children }) => <ol style={{ margin: '4px 0', paddingLeft: 18 }}>{children}</ol>,
    li: ({ children }) => <li style={{ margin: '2px 0' }}>{children}</li>,
    strong: ({ children }) => <strong style={{ fontWeight: 700 }}>{children}</strong>,
    a: ({ href, children }) => (
      <a href={href} target="_blank" rel="noreferrer"
        style={{ color: isUser ? 'rgba(255,255,255,0.9)' : '#7C4FFB', textDecoration: 'underline' }}>
        {children}
      </a>
    ),
    blockquote: ({ children }) => (
      <blockquote style={{
        borderLeft: '3px solid var(--border)',
        paddingLeft: 10, margin: '6px 0',
        color: 'var(--text-s)', fontStyle: 'italic',
      }}>{children}</blockquote>
    ),
    h1: ({ children }) => <h1 style={{ fontSize: 15, fontWeight: 700, margin: '6px 0 2px' }}>{children}</h1>,
    h2: ({ children }) => <h2 style={{ fontSize: 14, fontWeight: 700, margin: '6px 0 2px' }}>{children}</h2>,
    h3: ({ children }) => <h3 style={{ fontSize: 13, fontWeight: 600, margin: '4px 0 2px' }}>{children}</h3>,
  };

  const sendReaction = async (r) => {
    if (!messageId) return;
    const next = reaction === r ? null : r;
    setReaction(next);
    if (next) {
      try { await api.post('/chat/feedback', { messageId, reaction: next }); } catch { /* ignore */ }
    }
  };

  return (
    <div
      className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
      onMouseEnter={() => !isUser && setHovered(true)}
      onMouseLeave={() => !isUser && setHovered(false)}
    >

      {/* Bot avatar */}
      {!isUser && (
        <div style={{
          width: 28, height: 28, borderRadius: '50%',
          background: 'var(--avatar-bg)', flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 13, alignSelf: 'flex-start', marginTop: 2,
        }}>
          🤖
        </div>
      )}

      <div style={{ maxWidth: 'min(480px, 100%)', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4, alignItems: isUser ? 'flex-end' : 'flex-start' }}>
        <div style={{
          background:   isUser ? '#3AB075' : 'var(--bot-bg)',
          color:        isUser ? '#FFFFFF' : 'var(--bot-text)',
          borderRadius: isUser ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
          border:       isUser ? 'none' : '1px solid var(--bot-border)',
          boxShadow:    isUser ? 'none' : '0 1px 4px rgba(0,0,0,0.06)',
          padding:      '8px 14px',
          fontSize:     13,
          fontFamily:   "'DM Sans', sans-serif",
          wordBreak:    'break-word',
          maxWidth:     '100%',
          minWidth:     0,
          overflow:     'hidden',
        }}>
          {isUser ? (
            <span style={{ lineHeight: 1.5 }}>{message}</span>
          ) : (
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
              {message}
            </ReactMarkdown>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 10, color: 'var(--text-t)', fontFamily: "'DM Mono', monospace" }}>
            {time}
          </span>
          {!isUser && (hovered || reaction) && (
            <div style={{ display: 'flex', gap: 2 }}>
              {[{ r: 'up', emoji: '👍' }, { r: 'down', emoji: '👎' }].map(({ r, emoji }) => (
                <button
                  key={r}
                  onClick={() => sendReaction(r)}
                  title={r === 'up' ? 'Helpful' : 'Not helpful'}
                  style={{
                    background: reaction === r ? (r === 'up' ? 'rgba(58,176,117,0.15)' : 'rgba(229,62,62,0.12)') : 'var(--bg-surface)',
                    border: `0.5px solid ${reaction === r ? (r === 'up' ? 'rgba(58,176,117,0.4)' : 'rgba(229,62,62,0.3)') : 'var(--border)'}`,
                    borderRadius: 6, cursor: 'pointer',
                    padding: '2px 5px', fontSize: 11,
                    transition: 'all 0.15s',
                    lineHeight: 1,
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const CopyButton = ({ text }) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button onClick={copy} style={{
      background: 'none', border: 'none', cursor: 'pointer',
      fontSize: 10, color: 'inherit', opacity: 0.7,
      fontFamily: "'DM Mono', monospace", padding: 0,
    }}>
      {copied ? '✓ copied' : 'copy'}
    </button>
  );
};

export default MessageBubble;
