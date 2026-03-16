import { useState } from 'react';

export default function RewardInterstitial({ business, onContinue }) {
  const [calendarAdded, setCalendarAdded] = useState(false);
  const [phone, setPhone] = useState('');

  function addToCalendar() {
    const now = new Date();
    const reminderTime = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const formatDate = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ReviewReward//EN',
      'BEGIN:VEVENT',
      `DTSTART:${formatDate(reminderTime)}`,
      `DTEND:${formatDate(new Date(reminderTime.getTime() + 30 * 60 * 1000))}`,
      `SUMMARY:Collect your reward from ${business.name}`,
      `DESCRIPTION:You left a Google review for ${business.name}. Come back to collect your ${business.discountValue || 'discount'} reward! Open: ${window.location.href}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT0M',
      'ACTION:DISPLAY',
      `DESCRIPTION:Time to collect your reward from ${business.name}!`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reward-reminder-${business.name.replace(/\s+/g, '-')}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    setCalendarAdded(true);
  }

  const handleContinue = () => {
    if (!phone || phone.length !== 10) {
      alert('Please enter a valid 10-digit phone number');
      return;
    }
    onContinue(phone);
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '24px', textAlign: 'center',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{
        fontSize: '72px', marginBottom: '24px',
        animation: 'bounce 1.5s ease-in-out infinite'
      }}>
        🎁
      </div>

      <h1 style={{
        color: '#fff', fontSize: '28px', fontWeight: '700',
        marginBottom: '12px', lineHeight: 1.2
      }}>
        Your reward is waiting!
      </h1>

      <p style={{
        color: 'rgba(255,255,255,0.75)', fontSize: '16px',
        marginBottom: '8px', maxWidth: '320px', lineHeight: 1.6
      }}>
        Come back to <strong style={{ color: '#fff' }}>{business.name}</strong> and
        show your discount card to the staff.
      </p>

      <div style={{
        background: 'rgba(255,255,255,0.1)',
        border: '1px solid rgba(255,255,255,0.2)',
        borderRadius: '12px', padding: '16px 24px',
        marginBottom: '24px', marginTop: '8px'
      }}>
        <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '13px', marginBottom: '4px' }}>
          Your discount
        </div>
        <div style={{ color: '#fbbf24', fontSize: '32px', fontWeight: '800' }}>
          {business.discountValue || '10% OFF'}
        </div>
        <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '12px', marginTop: '4px' }}>
          Valid for {business.expiryDays || 30} days
        </div>
      </div>

      <div style={{ marginBottom: '24px', textAlign: 'left' }}>
        <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '14px', marginBottom: '8px', fontWeight: '500' }}>
          Enter your phone number to generate your discount card:
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <div style={{ 
            padding: '12px 14px', 
            background: 'rgba(255,255,255,0.1)', 
            borderRadius: '10px', 
            fontSize: '14px', 
            fontWeight: '700', 
            color: '#fff',
            border: '1px solid rgba(255,255,255,0.2)'
          }}>+91</div>
          <input 
            type="tel" 
            maxLength={10} 
            value={phone} 
            onChange={e => setPhone(e.target.value.replace(/\D/g,''))}
            placeholder="98765 43210"
            style={{
              flex: 1, 
              padding: '12px 14px', 
              borderRadius: '10px', 
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(255,255,255,0.1)',
              color: '#fff',
              fontFamily: 'inherit', 
              fontSize: '15px', 
              outline: 'none', 
              letterSpacing: '2px', 
              fontWeight: '600',
              placeholder: { color: 'rgba(255,255,255,0.5)' }
            }} 
          />
        </div>
        <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '11px', marginTop: '4px' }}>
          10-digit number for your unique discount code
        </div>
      </div>

      <button
        onClick={handleContinue}
        style={{
          width: '100%', maxWidth: '320px',
          padding: '16px', borderRadius: '12px',
          background: phone.length === 10 ? '#6366f1' : 'rgba(99,102,241,0.3)',
          color: '#fff',
          border: 'none', fontSize: '17px', fontWeight: '700',
          cursor: phone.length === 10 ? 'pointer' : 'not-allowed',
          marginBottom: '12px',
          boxShadow: phone.length === 10 ? '0 4px 20px rgba(99,102,241,0.5)' : 'none',
          opacity: phone.length === 10 ? 1 : 0.6
        }}
      >
        Get my discount card →
      </button>

      <button
        onClick={addToCalendar}
        style={{
          width: '100%', maxWidth: '320px',
          padding: '14px', borderRadius: '12px',
          background: 'transparent', color: 'rgba(255,255,255,0.8)',
          border: '1px solid rgba(255,255,255,0.25)',
          fontSize: '15px', fontWeight: '500',
          cursor: 'pointer', marginBottom: '24px',
          display: 'flex', alignItems: 'center',
          justifyContent: 'center', gap: '8px'
        }}
      >
        {calendarAdded ? '✅ Reminder added!' : '🗓 Remind me later'}
      </button>

      <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px' }}>
        Screenshot this screen so you don't forget 📱
      </p>

      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-12px) scale(1.05); }
        }
      `}</style>
    </div>
  );
}
