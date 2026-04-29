import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { toast } from 'sonner';
import useIsMobile from '../hooks/useIsMobile';

const Navbar = () => {
  const { user, logout }      = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate               = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLogout = async () => {
    setDropdownOpen(false);
    await api.post('/auth/logout').catch(() => {});
    logout();
    navigate('/login');
    toast.success('Logged out');
  };

  const isMobile = useIsMobile();
  const initials = user?.name
    ?.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?';

  return (
    <nav style={{
      background: 'linear-gradient(135deg, #5B21F5 0%, #7C4FFB 100%)',
      height: 56, width: '100%', flexShrink: 0,
      display: 'flex', alignItems: 'center',
      justifyContent: 'space-between', padding: '0 20px',
      boxShadow: '0 1px 0 rgba(255,255,255,0.08), 0 4px 16px rgba(91,33,245,0.35)',
      position: 'relative', zIndex: 50,
    }}>

      {/* ── Left: Logo ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 9,
          background: 'rgba(255,255,255,0.15)',
          border: '0.5px solid rgba(255,255,255,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 16, flexShrink: 0,
        }}>🤖</div>

        <div>
          <div style={{ color: '#fff', fontWeight: 700, fontSize: 16, letterSpacing: '-0.4px', lineHeight: 1, fontFamily: "'DM Sans', sans-serif" }}>Axiom</div>
          {!isMobile && <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10, fontFamily: "'DM Mono', monospace", letterSpacing: '0.06em', marginTop: 2 }}>AI CHATBOT</div>}
        </div>

        {!isMobile && <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.15)', margin: '0 6px' }} />}

        {!isMobile && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 5,
            background: 'rgba(58,176,117,0.2)', border: '0.5px solid rgba(58,176,117,0.4)',
            borderRadius: 20, padding: '3px 8px',
          }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#3AB075', boxShadow: '0 0 0 2px rgba(58,176,117,0.3)', animation: 'pulse 2s infinite' }} />
            <span style={{ fontSize: 10, color: '#3AB075', fontFamily: "'DM Mono', monospace", fontWeight: 500, letterSpacing: '0.04em' }}>LIVE</span>
          </div>
        )}
      </div>

      {/* ── Center: Nav pills — hidden on mobile ── */}
      {!isMobile && (
        <div style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 2 }}>
          {[{ label: 'Chat', path: '/chat' }, { label: 'History', path: '/history' }].map(item => {
            const active = window.location.pathname === item.path;
            return (
              <div
                key={item.label}
                onClick={() => navigate(item.path)}
                style={{
                  padding: '5px 14px', borderRadius: 8, fontSize: 13,
                  fontWeight: active ? 600 : 400,
                  color: active ? '#fff' : 'rgba(255,255,255,0.5)',
                  background: active ? 'rgba(255,255,255,0.12)' : 'transparent',
                  cursor: 'pointer', fontFamily: "'DM Sans', sans-serif",
                  transition: 'background 0.15s, color 0.15s', userSelect: 'none',
                }}
                onMouseEnter={e => !active && (e.currentTarget.style.color = 'rgba(255,255,255,0.85)')}
                onMouseLeave={e => !active && (e.currentTarget.style.color = 'rgba(255,255,255,0.5)')}
              >
                {item.label}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Right: Theme toggle + User menu ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          style={{
            width: 34, height: 34, borderRadius: 9,
            background: 'rgba(255,255,255,0.1)',
            border: '0.5px solid rgba(255,255,255,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', fontSize: 16,
            transition: 'background 0.15s, transform 0.2s',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.2)'; e.currentTarget.style.transform = 'scale(1.08)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.transform = 'scale(1)'; }}
        >
          {isDark ? '☀️' : '🌙'}
        </button>

        {/* User menu */}
        {user && (
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setDropdownOpen(prev => !prev)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: dropdownOpen ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.1)',
                border: '0.5px solid rgba(255,255,255,0.2)',
                borderRadius: 10, padding: isMobile ? '5px 6px' : '5px 10px 5px 6px',
                cursor: 'pointer', transition: 'background 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.18)'}
              onMouseLeave={e => !dropdownOpen && (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
            >
              <div style={{
                width: 28, height: 28, borderRadius: 8,
                background: 'linear-gradient(135deg, #C4B5FD, #7C4FFB)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 700, color: '#fff', fontFamily: "'DM Sans', sans-serif",
              }}>{initials}</div>

              {!isMobile && (
                <div style={{ textAlign: 'left' }}>
                  <div style={{ color: '#fff', fontSize: 12, fontWeight: 600, fontFamily: "'DM Sans', sans-serif", lineHeight: 1.2, maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user.name}
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10, fontFamily: "'DM Mono', monospace" }}>
                    {user.email?.split('@')[0]}
                  </div>
                </div>
              )}

              {!isMobile && (
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none"
                  style={{ transition: 'transform 0.15s', transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                  <path d="M2 4l4 4 4-4" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </button>

            {dropdownOpen && (
              <>
                <div style={{ position: 'fixed', inset: 0, zIndex: 9 }} onClick={() => setDropdownOpen(false)} />
                <div style={{
                  position: 'absolute', top: 'calc(100% + 8px)', right: 0,
                  background: 'var(--bg-card)',
                  border: '0.5px solid var(--border)',
                  borderRadius: 12,
                  boxShadow: 'var(--widget-shadow)',
                  minWidth: 200, overflow: 'hidden', zIndex: 10,
                  animation: 'widgetOpen 150ms cubic-bezier(0.34,1.56,0.64,1) forwards',
                }}>
                  {/* Header */}
                  <div style={{ padding: '12px 14px', borderBottom: '0.5px solid var(--border-s)', background: 'var(--bg-surface)' }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-p)', fontFamily: "'DM Sans', sans-serif" }}>{user.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-t)', fontFamily: "'DM Mono', monospace", marginTop: 2 }}>{user.email}</div>
                  </div>

                  <div style={{ padding: '6px 0' }}>
                    {[
                      { icon: '💬', label: 'New chat',     action: () => { setDropdownOpen(false); navigate('/chat'); } },
                      { icon: '🕓', label: 'Chat history', action: () => { setDropdownOpen(false); navigate('/history'); } },
                    ].map(item => (
                      <button key={item.label} onClick={item.action} style={{
                        width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                        padding: '9px 14px', border: 'none', background: 'transparent',
                        cursor: 'pointer', fontSize: 13, color: 'var(--text-p)',
                        fontFamily: "'DM Sans', sans-serif", textAlign: 'left',
                      }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-surface)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <span style={{ fontSize: 15 }}>{item.icon}</span>{item.label}
                      </button>
                    ))}

                    <div style={{ height: '0.5px', background: 'var(--divider)', margin: '4px 0' }} />

                    <button onClick={handleLogout} style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                      padding: '9px 14px', border: 'none', background: 'transparent',
                      cursor: 'pointer', fontSize: 13, color: '#E53E3E',
                      fontFamily: "'DM Sans', sans-serif", textAlign: 'left',
                    }}
                      onMouseEnter={e => e.currentTarget.style.background = '#FFF5F5'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <span style={{ fontSize: 15 }}>🚪</span>Sign out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
