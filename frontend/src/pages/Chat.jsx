import Navbar from '../components/Navbar';
import ChatWidget from '../components/ChatWidget';

const Chat = () => (
  <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column' }}>
    <Navbar />

    {/* Page content — placeholder background for the demo */}
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 40 }}>
      <div style={{
        width: 64, height: 64, borderRadius: '50%',
        background: '#5B21F5',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 28, boxShadow: '0 4px 20px rgba(91,33,245,0.3)',
        marginBottom: 8,
      }}>🤖</div>
      <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-p)', letterSpacing: '-0.5px' }}>
        Welcome to Axiom
      </h1>
      <p style={{ fontSize: 14, color: 'var(--text-s)', textAlign: 'center', maxWidth: 340, lineHeight: 1.6 }}>
        Your context-aware AI chatbot. Click the <strong style={{ color: '#5B21F5' }}>💬</strong> button at the bottom-right to start a conversation.
      </p>

      {/* Feature pills */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
        {['Dialogflow ES', 'JWT Auth', 'Chat History', 'Context Memory'].map(f => (
          <span key={f} style={{
            background: '#EDE9FE', color: '#5B21F5',
            borderRadius: 9999, padding: '4px 12px',
            fontSize: 12, fontWeight: 500, fontFamily: "'DM Mono', monospace",
          }}>{f}</span>
        ))}
      </div>
    </div>

    {/* Floating chat widget */}
    <ChatWidget />
  </div>
);

export default Chat;
