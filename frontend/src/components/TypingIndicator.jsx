const TypingIndicator = () => (
  <div className="flex items-end gap-2 justify-start">
    {/* Bot avatar */}
    <div
      style={{
        width: 28, height: 28, borderRadius: '50%',
        background: 'var(--avatar-bg)', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 13,
      }}
    >
      🤖
    </div>

    {/* Dot cluster */}
    <div
      style={{
        background: 'var(--bot-bg)',
        border: '1px solid var(--bot-border)',
        borderRadius: '12px 12px 12px 4px',
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        padding: '10px 14px',
        display: 'flex',
        gap: 5,
        alignItems: 'center',
      }}
    >
      <span className="typing-dot" />
      <span className="typing-dot" />
      <span className="typing-dot" />
    </div>
  </div>
);

export default TypingIndicator;
