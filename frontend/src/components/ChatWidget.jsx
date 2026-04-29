import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'sonner';
import api from '../api/axios';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';
import useIsMobile from '../hooks/useIsMobile';

const makeGreeting = () => ({
  role: 'bot',
  message: "👋 Hello! I'm Axiom, your AI assistant. How can I help you today?",
  timestamp: new Date(),
  animating: false,
});

const ChatWidget = () => {
  const [open, setOpen]         = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput]       = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sending, setSending]   = useState(false);
  const [loaded, setLoaded]     = useState(false);
  const [confirming, setConfirming]   = useState(false);
  const [suggestion, setSuggestion]   = useState('');
  const [streaming, setStreaming]     = useState(false);
  const [pendingFile, setPendingFile] = useState(null);  // { file, preview }
  const bottomRef    = useRef(null);
  const inputRef     = useRef(null);
  const fileRef      = useRef(null);
  const abortRef     = useRef(null);
  const streamAbort  = useRef(null);

  useEffect(() => {
    if (open && !loaded) {
      api.get('/chat/history')
        .then(({ data }) => {
          const history = data.map(m => ({ ...m, animating: false }));
          setMessages(history.length === 0 ? [makeGreeting()] : history);
          setLoaded(true);
        })
        .catch(() => toast.error('Could not load history'));
    }
  }, [open, loaded]);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, open]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 150);
  }, [open]);

  useEffect(() => {
    setSuggestion('');
    if (!input.trim() || input.trim().length < 4) return;

    const timer = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const { data } = await api.post('/chat/complete', { text: input }, { signal: controller.signal });
        if (data.completion) setSuggestion(data.completion);
      } catch {
        /* aborted or failed — ignore */
      }
    }, 420);

    return () => clearTimeout(timer);
  }, [input]);

  const acceptSuggestion = useCallback(() => {
    if (!suggestion) return;
    const joined = input.trimEnd() + ' ' + suggestion.trimStart();
    setInput(joined);
    setSuggestion('');
    setTimeout(() => {
      const el = inputRef.current;
      if (el) el.setSelectionRange(joined.length, joined.length);
    }, 0);
  }, [input, suggestion]);

  const CHIPS = [
    { label: 'Node.js',     text: 'Tell me about Node.js' },
    { label: 'React',       text: 'Tell me about React' },
    { label: 'MongoDB',     text: 'Tell me about MongoDB' },
    { label: 'Express.js',  text: 'Tell me about Express.js' },
    { label: 'JavaScript',  text: 'JavaScript tips' },
    { label: 'What can you do?', text: 'What can you do?' },
  ];

  const stopStream = () => {
    streamAbort.current?.abort();
  };

  const handleSend = async (overrideText) => {
    const text = (overrideText ?? input).trim();
    if (!text || sending) return;

    setInput('');
    setSuggestion('');
    setSending(true);

    const userMsg = { role: 'user', message: text, timestamp: new Date(), animating: true };
    setMessages(prev => [...prev, userMsg]);
    setTimeout(() => setMessages(prev => prev.map((m, i) => i === prev.length - 1 ? { ...m, animating: false } : m)), 460);

    const token = localStorage.getItem('token');
    const controller = new AbortController();
    streamAbort.current = controller;

    try {
      setIsTyping(true);
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: text }),
        signal: controller.signal,
      });

      if (!res.ok) throw new Error('Stream failed');

      setIsTyping(false);
      setStreaming(true);

      // Insert empty bot bubble
      const botPlaceholder = { role: 'bot', message: '', timestamp: new Date(), animating: true, suggestions: [], usedGemini: false, _streaming: true };
      setMessages(prev => [...prev, botPlaceholder]);
      setTimeout(() => setMessages(prev => prev.map((m, i) => i === prev.length - 1 ? { ...m, animating: false } : m)), 460);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      let lastEvent = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          // Track the event type
          if (line.startsWith('event: ')) { lastEvent = line.slice(7).trim(); continue; }
          if (!line.startsWith('data: ')) continue;

          try {
            const parsed = JSON.parse(line.slice(6));

            // Server-side error sent over SSE after headers were flushed
            if (lastEvent === 'error') {
              toast.error(parsed.message || 'Something went wrong');
              // Remove the empty bot placeholder
              setMessages(prev => prev.filter((_, i) => i !== prev.length - 1 || prev[i].message));
              lastEvent = '';
              continue;
            }

            if (parsed.chunk !== undefined) {
              setMessages(prev => {
                const next = [...prev];
                next[next.length - 1] = { ...next[next.length - 1], message: next[next.length - 1].message + parsed.chunk };
                return next;
              });
            }
            if (parsed.suggestions !== undefined) {
              setMessages(prev => {
                const next = [...prev];
                next[next.length - 1] = {
                  ...next[next.length - 1],
                  suggestions: parsed.suggestions,
                  usedGemini: parsed.usedGemini,
                  _id: parsed.messageId,
                  _streaming: false,
                };
                return next;
              });
            }
          } catch { /* ignore malformed JSON */ }
          lastEvent = '';
        }
      }
    } catch (err) {
      setIsTyping(false);
      if (err.name !== 'AbortError') toast.error('Something went wrong');
    } finally {
      setStreaming(false);
      setSending(false);
      streamAbort.current = null;
      inputRef.current?.focus();
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Only image files are supported'); return; }
    const preview = URL.createObjectURL(file);
    setPendingFile({ file, preview });
    e.target.value = '';
  };

  const handleFileSend = async () => {
    if (!pendingFile || sending) return;
    const prompt = input.trim() || 'Describe this image in detail.';
    setInput('');
    setSuggestion('');
    setSending(true);

    const userMsg = {
      role: 'user',
      message: `[Image: ${pendingFile.file.name}] ${prompt}`,
      timestamp: new Date(),
      animating: true,
    };
    setMessages(prev => [...prev, userMsg]);
    setTimeout(() => setMessages(prev => prev.map((m, i) => i === prev.length - 1 ? { ...m, animating: false } : m)), 460);
    setPendingFile(null);

    try {
      setIsTyping(true);
      const formData = new FormData();
      formData.append('file', pendingFile.file);
      formData.append('prompt', prompt);
      const { data } = await api.post('/chat/vision', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setIsTyping(false);
      const botMsg = {
        role: 'bot', message: data.botReply, timestamp: new Date(),
        animating: true, suggestions: data.suggestions || [], usedGemini: true, _id: data.messageId,
      };
      setMessages(prev => [...prev, botMsg]);
      setTimeout(() => setMessages(prev => prev.map((m, i) => i === prev.length - 1 ? { ...m, animating: false } : m)), 460);
    } catch (err) {
      setIsTyping(false);
      toast.error(err.response?.data?.message || 'Could not analyze image');
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleNewChat = async () => {
    if (!confirming) {
      // First click — show confirm state
      setConfirming(true);
      setTimeout(() => setConfirming(false), 3000); // auto-cancel after 3s
      return;
    }
    // Second click — confirmed
    setConfirming(false);
    try {
      await api.post('/chat/new');
      setMessages([makeGreeting()]);
      setLoaded(true); // mark loaded so it won't re-fetch old history
      setInput('');
      toast.success('New chat started');
      inputRef.current?.focus();
    } catch {
      toast.error('Could not start new chat');
    }
  };

  const handleKeyDown = e => {
    if (e.key === 'Tab' && suggestion) { e.preventDefault(); acceptSuggestion(); return; }
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(undefined); }
  };

  const isMobile = useIsMobile();
  const showChips = messages.length === 1 && messages[0].role === 'bot' && !sending;
  const hasText = input.trim().length > 0;

  const panelStyle = isMobile
    ? {
        position: 'fixed',
        bottom: 0, left: 0, right: 0,
        height: '92dvh',
        background: 'var(--bg-card)',
        borderRadius: '20px 20px 0 0',
        boxShadow: '0 -4px 32px rgba(91,33,245,0.18)',
        border: '0.5px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
        zIndex: 1001,
        animation: 'slideUp 280ms cubic-bezier(0.34,1.56,0.64,1) forwards',
      }
    : {
        width: 460, height: 620,
        background: 'var(--bg-card)',
        borderRadius: 20,
        boxShadow: 'var(--widget-shadow)',
        border: '0.5px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
        animation: 'widgetOpen 220ms cubic-bezier(0.34,1.56,0.64,1) forwards',
      };

  return (
    <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>

      {/* ── Mobile backdrop ── */}
      {open && isMobile && (
        <div
          onClick={() => { setOpen(false); setConfirming(false); }}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000 }}
        />
      )}

      {/* ── Chat panel ── */}
      {open && (
        <div style={panelStyle}>

          {/* ── Header ── */}
          <div style={{
            background: 'linear-gradient(135deg, #5B21F5 0%, #7C4FFB 100%)',
            padding: '12px 14px',
            display: 'flex', alignItems: 'center', gap: 10,
            flexShrink: 0,
            boxShadow: '0 1px 0 rgba(255,255,255,0.08)',
          }}>
            {/* Bot avatar */}
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: 'rgba(255,255,255,0.18)',
              border: '0.5px solid rgba(255,255,255,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, flexShrink: 0,
            }}>🤖</div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: '#fff', fontWeight: 600, fontSize: 14, lineHeight: 1.2, fontFamily: "'DM Sans', sans-serif" }}>
                Axiom
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#3AB075', animation: 'pulse 2s infinite' }} />
                <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 10, fontFamily: "'DM Mono', monospace" }}>Online</span>
              </div>
            </div>

            {/* New chat button */}
            <button
              onClick={handleNewChat}
              title={confirming ? 'Click again to confirm' : 'Start new chat'}
              style={{
                background: confirming ? 'rgba(255,180,0,0.25)' : 'rgba(255,255,255,0.12)',
                border: confirming ? '0.5px solid rgba(255,180,0,0.5)' : '0.5px solid rgba(255,255,255,0.2)',
                borderRadius: 8, cursor: 'pointer',
                width: 30, height: 30,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 14, transition: 'all 0.2s',
                color: confirming ? '#FFD700' : '#fff',
              }}
              onMouseEnter={e => !confirming && (e.currentTarget.style.background = 'rgba(255,255,255,0.22)')}
              onMouseLeave={e => !confirming && (e.currentTarget.style.background = 'rgba(255,255,255,0.12)')}
            >
              {confirming ? '⚠️' : '✏️'}
            </button>

            {/* Close button */}
            <button
              onClick={() => { setOpen(false); setConfirming(false); }}
              style={{
                background: 'rgba(255,255,255,0.12)',
                border: '0.5px solid rgba(255,255,255,0.2)',
                borderRadius: 8, cursor: 'pointer',
                width: 30, height: 30,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff', fontSize: 15, transition: 'background 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.22)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.12)'}
            >
              ✕
            </button>
          </div>

          {/* Confirm banner */}
          {confirming && (
            <div style={{
              background: '#FFF8E1',
              borderBottom: '0.5px solid #FFE082',
              padding: '8px 14px',
              fontSize: 12,
              color: '#795548',
              fontFamily: "'DM Sans', sans-serif",
              display: 'flex', alignItems: 'center', gap: 8,
              flexShrink: 0,
            }}>
              <span>⚠️</span>
              <span>Current chat will be saved to history. <strong>Click ✏️ again</strong> to confirm.</span>
            </div>
          )}

          {/* ── Messages ── */}
          <div style={{
            flex: 1, overflowY: 'auto',
            background: 'var(--bg-chat)',
            padding: '12px 12px 8px',
            display: 'flex', flexDirection: 'column', gap: 10,
          }}>
            {messages.map((msg, i) => {
              const isLastBot = msg.role === 'bot' && i === messages.length - 1;
              const hasFollowUps = isLastBot && !sending && msg.suggestions?.length > 0;
              return (
                <div key={i}>
                  <div className={msg.animating ? 'bubble-launching' : ''}>
                    <MessageBubble role={msg.role} message={msg.message} timestamp={msg.timestamp} messageId={msg._id} />
                  </div>
                  {/* Gemini badge */}
                  {msg.usedGemini && (
                    <div style={{ paddingLeft: 36, marginTop: 3 }}>
                      <span style={{
                        fontSize: 9, color: 'var(--text-t)', fontFamily: "'DM Mono', monospace",
                        background: 'var(--bg-surface)', borderRadius: 4, padding: '2px 6px',
                        border: '0.5px solid var(--border)',
                      }}>✦ Groq</span>
                    </div>
                  )}
                  {/* Follow-up suggestion chips */}
                  {hasFollowUps && (
                    <div style={{
                      display: 'flex', flexWrap: 'wrap', gap: 5, paddingLeft: 36, marginTop: 6,
                      animation: 'widgetOpen 250ms cubic-bezier(0.34,1.56,0.64,1) forwards',
                    }}>
                      {msg.suggestions.map((s, si) => (
                        <button
                          key={si}
                          onClick={() => handleSend(s)}
                          style={{
                            padding: '4px 10px', borderRadius: 9999,
                            border: '1px solid var(--border-muted)',
                            background: 'var(--bg-card)', color: 'var(--text-s)',
                            fontSize: 11, fontFamily: "'DM Sans', sans-serif",
                            cursor: 'pointer', transition: 'all 0.15s', whiteSpace: 'nowrap',
                          }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor = '#7C4FFB'; e.currentTarget.style.color = '#5B21F5'; }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-muted)'; e.currentTarget.style.color = 'var(--text-s)'; }}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {showChips && (
              <div style={{
                display: 'flex', flexWrap: 'wrap', gap: 6,
                paddingLeft: 36,
                animation: 'widgetOpen 250ms cubic-bezier(0.34,1.56,0.64,1) forwards',
              }}>
                {CHIPS.map(chip => (
                  <button
                    key={chip.label}
                    onClick={() => handleSend(chip.text)}
                    style={{
                      padding: '5px 11px',
                      borderRadius: 9999,
                      border: '1px solid #C4B5FD',
                      background: 'var(--bg-card)',
                      color: '#5B21F5',
                      fontSize: 12,
                      fontFamily: "'DM Sans', sans-serif",
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'background 0.15s, transform 0.1s',
                      whiteSpace: 'nowrap',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#EDE9FE'; e.currentTarget.style.transform = 'scale(1.04)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.transform = 'scale(1)'; }}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            {isTyping && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>

          {/* ── Autocomplete hint ── */}
          {suggestion && (
            <div
              onClick={acceptSuggestion}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '5px 14px',
                background: 'var(--bg-surface)',
                borderTop: '0.5px solid var(--border-s)',
                cursor: 'pointer',
                flexShrink: 0,
                gap: 8,
                transition: 'background 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-input)'}
              onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-surface)'}
            >
              <span style={{
                fontSize: 12, color: 'var(--text-t)',
                fontFamily: "'DM Sans', sans-serif",
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                <span style={{ color: 'var(--text-s)' }}>{input}</span>
                <span style={{ opacity: 0.6 }}>{suggestion}</span>
              </span>
              <span style={{
                flexShrink: 0,
                fontSize: 10, color: 'var(--text-t)',
                fontFamily: "'DM Mono', monospace",
                background: 'var(--bg-card)',
                border: '0.5px solid var(--border)',
                borderRadius: 4, padding: '2px 5px',
              }}>Tab ↹</span>
            </div>
          )}

          {/* ── Input bar ── */}
          <div style={{
            background: 'var(--bg-card)',
            borderTop: '0.5px solid var(--border-s)',
            padding: '10px 12px',
            flexShrink: 0,
          }}>
            {/* Image preview */}
            {pendingFile && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <img src={pendingFile.preview} alt="preview" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 8, border: '0.5px solid var(--border)' }} />
                <span style={{ flex: 1, fontSize: 11, color: 'var(--text-s)', fontFamily: "'DM Mono', monospace", overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {pendingFile.file.name}
                </span>
                <button onClick={() => setPendingFile(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: 'var(--text-t)' }}>✕</button>
                <button
                  onClick={handleFileSend}
                  disabled={sending}
                  style={{ background: '#5B21F5', border: 'none', borderRadius: 8, color: '#fff', padding: '5px 10px', fontSize: 12, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", fontWeight: 600, opacity: sending ? 0.5 : 1 }}
                >
                  Analyze
                </button>
              </div>
            )}

            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--bg-input)', borderRadius: 9999,
              padding: '7px 10px',
            }}>
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileSelect} />
              <button
                onClick={() => fileRef.current?.click()}
                style={{
                  width: 30, height: 30, borderRadius: '50%',
                  background: 'var(--bg-icon)', border: '0.5px solid var(--border-input)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, flexShrink: 0, cursor: 'pointer',
                  transition: 'background 0.15s',
                }}
                title="Upload image"
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-surface)'}
                onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-icon)'}
              >📷</button>

              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a message…"
                style={{
                  flex: 1, background: 'transparent', border: 'none', outline: 'none',
                  fontSize: 13, color: 'var(--text-p)', fontFamily: "'DM Sans', sans-serif",
                }}
              />

              {streaming ? (
                <button
                  onClick={stopStream}
                  className="send-btn-enter"
                  style={{
                    width: 30, height: 30, borderRadius: '50%',
                    background: '#E53E3E', border: 'none', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontSize: 13, flexShrink: 0,
                  }}
                  title="Stop generating"
                >
                  ⏹
                </button>
              ) : hasText && (
                <button
                  onClick={() => handleSend(undefined)}
                  disabled={sending}
                  className="send-btn-enter"
                  style={{
                    width: 30, height: 30, borderRadius: '50%',
                    background: '#7B6CF6', border: 'none', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontSize: 13, flexShrink: 0,
                    opacity: sending ? 0.5 : 1,
                  }}
                >
                  ➤
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── FAB — hidden on mobile when panel is open ── */}
      {(!isMobile || !open) && (
        <button
          onClick={() => { setOpen(prev => !prev); setConfirming(false); }}
          style={{
            width: 56, height: 56, borderRadius: '50%',
            background: 'linear-gradient(135deg, #5B21F5, #7C4FFB)',
            border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 20px rgba(91,33,245,0.45)',
            fontSize: 24, transition: 'transform 0.2s, box-shadow 0.2s',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.08)'; e.currentTarget.style.boxShadow = '0 6px 24px rgba(91,33,245,0.55)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(91,33,245,0.45)'; }}
        >
          {open ? '✕' : '💬'}
        </button>
      )}
    </div>
  );
};

export default ChatWidget;
