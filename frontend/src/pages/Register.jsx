import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const [form, setForm]       = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login }             = useAuth();
  const navigate              = useNavigate();

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', form);
      login(data.token, data.user);
      toast.success('Account created!');
      navigate('/chat');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%', padding: '11px 14px',
    border: '0.5px solid var(--border-input)', borderRadius: 10,
    background: 'var(--bg-input)',
    fontSize: 14, color: 'var(--text-p)', outline: 'none',
    fontFamily: "'DM Sans', sans-serif",
    transition: 'border-color 0.15s',
  };

  const labelStyle = {
    fontSize: 12, fontWeight: 500, color: 'var(--text-s)',
    fontFamily: "'DM Mono', monospace",
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 420 }}>

        {/* Brand mark */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center', marginBottom: 32 }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            background: '#5B21F5',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 700, fontSize: 16,
          }}>O</div>
          <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-p)', letterSpacing: '-0.5px' }}>Axiom</span>
        </div>

        {/* Card */}
        <div style={{
          background: 'var(--bg-card)',
          borderRadius: 20,
          border: '0.5px solid var(--border)',
          padding: '32px 32px 28px',
          boxShadow: 'var(--card-shadow)',
        }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-p)', marginBottom: 6, letterSpacing: '-0.3px' }}>
            Create account
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-s)', marginBottom: 28 }}>
            Join Axiom and start chatting
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={labelStyle}>FULL NAME</label>
              <input
                name="name" type="text" value={form.name}
                onChange={handleChange} required placeholder="Your name"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#5B21F5'}
                onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={labelStyle}>EMAIL</label>
              <input
                name="email" type="email" value={form.email}
                onChange={handleChange} required placeholder="you@example.com"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#5B21F5'}
                onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={labelStyle}>PASSWORD</label>
              <input
                name="password" type="password" value={form.password}
                onChange={handleChange} required placeholder="••••••••"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#5B21F5'}
                onBlur={e => e.target.style.borderColor = 'var(--border-input)'}
              />
            </div>

            <button
              type="submit" disabled={loading}
              style={{
                marginTop: 8,
                background: loading ? '#7C4FFB' : '#5B21F5',
                color: '#fff', border: 'none', borderRadius: 10,
                padding: '12px 0', fontSize: 14, fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                fontFamily: "'DM Sans', sans-serif",
                opacity: loading ? 0.75 : 1,
                transition: 'opacity 0.15s',
              }}
            >
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <div style={{ marginTop: 20, textAlign: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--text-s)' }}>Already have an account? </span>
            <Link
              to="/login"
              style={{ fontSize: 13, color: '#5B21F5', fontWeight: 600, textDecoration: 'none' }}
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
