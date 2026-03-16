import { useEffect, useState, useRef } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { readJsonResponse } from '../../lib/server'
import QRCode from 'qrcode'

const EMOJIS = ['🍽', '☕', '🍕', '🍜', '🥗', '🎂', '💈', '🏥', '💪', '🏨', '🛍️', '🍺', '🥩', '🌮', '🍣', '🏪']

function StatCard({ icon, value, label, color }) {
  return (
    <div style={{ background: '#fff', borderRadius: '16px', padding: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}>
      <div style={{ fontSize: '20px' }}>{icon}</div>
      <div style={{ fontSize: '24px', fontWeight: '800', color: color || '#1a1a2e', marginTop: '4px' }}>{value}</div>
      <div style={{ fontSize: '12px', color: '#999', fontWeight: '500' }}>{label}</div>
    </div>
  )
}

function PinLogin({ onSuccess }) {
  const router = useRouter()
  const { id } = router.query
  const [mode, setMode] = useState('login')
  const [pin, setPin] = useState('')
  const [recoveryCode, setRecoveryCode] = useState('')
  const [newPin, setNewPin] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function verify() {
    if (pin.length !== 4) return
    setLoading(true)
    setError('')
    setMessage('')

    try {
      const res = await fetch('/api/business/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId: id, pin }),
      })
      const data = await readJsonResponse(res)
      onSuccess(data.business, pin)
    } catch (err) {
      setError(err.message || 'Wrong PIN. Try again.')
      setPin('')
    } finally {
      setLoading(false)
    }
  }

  async function resetPin() {
    if (!/^\d{4}$/.test(newPin)) {
      setError('New PIN must be exactly 4 digits')
      return
    }

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const res = await fetch('/api/business/reset-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId: id, recoveryCode, newPin }),
      })
      await readJsonResponse(res)
      setMessage('PIN reset successful. Sign in with your new PIN.')
      setMode('login')
      setPin(newPin)
      setRecoveryCode('')
      setNewPin('')
    } catch (err) {
      setError(err.message || 'Could not reset PIN')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F4F6FA', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: "'Outfit',sans-serif" }}>
      <div style={{ background: '#fff', borderRadius: '24px', padding: '36px 28px', width: '100%', maxWidth: '360px', boxShadow: '0 4px 24px rgba(0,0,0,0.07)', textAlign: 'center' }}>
        <div style={{ fontSize: '36px', marginBottom: '8px' }}>{mode === 'login' ? '🔐' : '🛟'}</div>
        <div style={{ fontSize: '20px', fontWeight: '700', color: '#1a1a2e', marginBottom: '4px' }}>{mode === 'login' ? 'Owner Dashboard' : 'Recover PIN'}</div>
        <div style={{ fontSize: '13px', color: '#999', marginBottom: '24px' }}>{mode === 'login' ? 'Enter your 4-digit PIN' : 'Use the recovery code you saved during setup'}</div>

        {error && <div style={{ fontSize: '13px', color: '#e05555', marginBottom: '14px', background: '#fff5f5', padding: '10px', borderRadius: '10px' }}>{error}</div>}
        {message && <div style={{ fontSize: '13px', color: '#0f766e', marginBottom: '14px', background: '#f0fdfa', padding: '10px', borderRadius: '10px' }}>{message}</div>}

        {mode === 'login' ? (
          <>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && verify()}
              placeholder="••••"
              autoFocus
              style={{ width: '100%', padding: '16px', borderRadius: '14px', border: '2px solid #e8e8e8', fontSize: '28px', fontWeight: '700', textAlign: 'center', letterSpacing: '14px', outline: 'none', boxSizing: 'border-box', marginBottom: '14px' }}
            />
            <button onClick={verify} disabled={pin.length !== 4 || loading} style={{ width: '100%', padding: '14px', borderRadius: '14px', border: 'none', background: pin.length === 4 ? 'linear-gradient(135deg,#00C896,#00A0C4)' : '#f0f0f0', color: pin.length === 4 ? '#fff' : '#bbb', fontSize: '15px', fontWeight: '700', cursor: pin.length === 4 ? 'pointer' : 'not-allowed' }}>
              {loading ? 'Verifying...' : 'Enter Dashboard →'}
            </button>
            <button onClick={() => { setMode('recover'); setError(''); setMessage('') }} style={{ marginTop: '16px', background: 'none', border: 'none', color: '#0f766e', fontSize: '13px', cursor: 'pointer' }}>
              Forgot your PIN?
            </button>
            <button onClick={() => router.push('/')} style={{ marginTop: '8px', background: 'none', border: 'none', color: '#999', fontSize: '13px', cursor: 'pointer' }}>
              ← Go to homepage
            </button>
          </>
        ) : (
          <>
            <input
              value={recoveryCode}
              onChange={(e) => setRecoveryCode(e.target.value.toUpperCase())}
              placeholder="ABCD-EFGH"
              style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: '1.5px solid #e8e8e8', fontSize: '16px', fontWeight: '700', textAlign: 'center', letterSpacing: '3px', outline: 'none', boxSizing: 'border-box', marginBottom: '12px' }}
            />
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
              placeholder="New 4-digit PIN"
              style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: '1.5px solid #e8e8e8', fontSize: '16px', textAlign: 'center', outline: 'none', boxSizing: 'border-box', marginBottom: '14px' }}
            />
            <button onClick={resetPin} disabled={!recoveryCode || newPin.length !== 4 || loading} style={{ width: '100%', padding: '14px', borderRadius: '14px', border: 'none', background: recoveryCode && newPin.length === 4 ? 'linear-gradient(135deg,#00C896,#00A0C4)' : '#f0f0f0', color: recoveryCode && newPin.length === 4 ? '#fff' : '#bbb', fontSize: '15px', fontWeight: '700', cursor: recoveryCode && newPin.length === 4 ? 'pointer' : 'not-allowed' }}>
              {loading ? 'Resetting...' : 'Reset PIN'}
            </button>
            <button onClick={() => { setMode('login'); setError(''); setMessage('') }} style={{ marginTop: '16px', background: 'none', border: 'none', color: '#666', fontSize: '13px', cursor: 'pointer' }}>
              Back to sign in
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default function Dashboard({ isNew, recoveryCode }) {
  const router = useRouter()
  const { id } = router.query
  const [business, setBusiness] = useState(null)
  const [authed, setAuthed] = useState(false)
  const [pin, setPin] = useState('')
  const [tab, setTab] = useState('reviews')
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [showNewBanner, setShowNewBanner] = useState(isNew)
  const [qrReady, setQrReady] = useState(false)
  const qrCanvasRef = useRef(null)

  const authKey = id ? `rb_auth_${id}` : null
  const businessKey = id ? `rb_business_${id}` : null
  const reviewUrl = typeof window !== 'undefined' 
  ? `${window.location.origin}/r/${id}` 
  : '';

  function persistSession(nextBusiness, enteredPin) {
    if (typeof window === 'undefined' || !authKey || !businessKey) return
    sessionStorage.setItem(authKey, '1')
    sessionStorage.setItem(businessKey, JSON.stringify({ business: nextBusiness, pin: enteredPin }))
  }

  function onLoginSuccess(nextBusiness, enteredPin) {
    setBusiness(nextBusiness)
    setPin(enteredPin)
    setForm({
      name: nextBusiness.name,
      emoji: nextBusiness.emoji,
      discount: nextBusiness.discount,
      expiryDays: String(nextBusiness.expiry_days || 7),
      googleUrl: nextBusiness.google_url || '',
      ownerPhone: nextBusiness.owner_phone || '',
    })
    setAuthed(true)
    persistSession(nextBusiness, enteredPin)
  }

  function handleLogout() {
    setAuthed(false)
    setPin('')
    setForm(null)
    setBusiness(null)
    setSaved(false)
    setError('')
    if (typeof window !== 'undefined' && authKey && businessKey) {
      sessionStorage.removeItem(authKey)
      sessionStorage.removeItem(businessKey)
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined' || !id || !authKey || !businessKey || authed) return

    const wasAuthed = sessionStorage.getItem(authKey)
    const stored = sessionStorage.getItem(businessKey)
    if (!wasAuthed || !stored) return

    try {
      const parsed = JSON.parse(stored)
      if (parsed?.business && parsed?.pin) {
        onLoginSuccess(parsed.business, parsed.pin)
      }
    } catch {}
  }, [authKey, authed, businessKey, id])

  useEffect(() => {
  if (!business?.id || !reviewUrl) return;
  if (tab !== 'qr') return; // only run when QR tab is active
  
  const canvas = qrCanvasRef.current;
  if (!canvas) return;

  const timer = setTimeout(() => {
    QRCode.toCanvas(canvas, reviewUrl, {
      width: 300,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' },
      errorCorrectionLevel: 'H'
    }, (err) => {
      if (err) console.error('QR error:', err);
      else setQrReady(true);
    });
  }, 300);

  return () => clearTimeout(timer);
}, [business?.id, reviewUrl, tab]); // added tab here

  async function downloadHighQualityQR() {
    console.log('Starting high-quality QR download');
    
    try {
      const size = 1200;
      const padding = 80;
      const qrSize = size - (padding * 2);

      console.log('Generating QR data URL for:', reviewUrl);
      const qrDataUrl = await QRCode.toDataURL(reviewUrl, {
        width: qrSize,
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' },
        errorCorrectionLevel: 'H'
      });

      console.log('Creating canvas for high-quality QR');
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size + 180;
      const ctx = canvas.getContext('2d');

      // White background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Border
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 8;
      ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

      // Business name
      ctx.fillStyle = '#111827';
      ctx.font = `bold ${Math.round(size * 0.045)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(
        business.emoji ? `${business.emoji} ${business.name}` : business.name,
        size / 2, 72
      );

      // Instruction
      ctx.fillStyle = '#6b7280';
      ctx.font = `${Math.round(size * 0.025)}px system-ui, sans-serif`;
      ctx.fillText('Scan to leave us a Google review & get a reward 🎁', size / 2, 115);

      // QR code
      console.log('Drawing QR code on canvas');
      const qrImg = new Image();
      await new Promise((resolve, reject) => {
        qrImg.onload = resolve;
        qrImg.onerror = reject;
        qrImg.src = qrDataUrl;
      });
      ctx.drawImage(qrImg, padding, 140, qrSize, qrSize);

      // URL below
      ctx.fillStyle = '#9ca3af';
      ctx.font = `${Math.round(size * 0.018)}px monospace`;
      ctx.fillText(reviewUrl, size / 2, size + 100);

      // Tagline
      ctx.fillStyle = '#d1d5db';
      ctx.font = `${Math.round(size * 0.02)}px system-ui, sans-serif`;
      ctx.fillText('Leave a review — get a reward 🎁', size / 2, size + 148);

      // Download
    console.log('Creating download link');
    canvas.toBlob((blob) => {
      if (!blob) {
        alert('Failed to generate QR image, please try again');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${business.name.replace(/\s+/g, '-')}-review-QR.png`;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }, 500);
    }, 'image/png', 1.0);
    } catch (error) {
      console.error('Error downloading QR:', error);
      alert('Failed to download QR code. Please try again.');
    }
  }

  async function handleSave() {
    setSaving(true)
    setError('')

    try {
      const res = await fetch('/api/business/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId: id, pin, ...form }),
      })
      await readJsonResponse(res)

      const nextBusiness = {
        ...business,
        name: form.name,
        emoji: form.emoji,
        discount: form.discount,
        expiry_days: parseInt(form.expiryDays, 10) || 7,
        google_url: form.googleUrl,
        owner_phone: form.ownerPhone,
      }

      setBusiness(nextBusiness)
      setSaved(true)
      persistSession(nextBusiness, pin)
      setTimeout(() => setSaved(false), 2500)
    } catch (err) {
      setError(err.message || 'Could not save changes')
    } finally {
      setSaving(false)
    }
  }

  function copyLink() {
    navigator.clipboard.writeText(reviewUrl)
  }

  const reviews = business?.reviews || []
  const avgRating = reviews.length ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1) : '—'
  const fiveStars = reviews.filter((review) => review.rating === 5).length

  if (!authed) return <PinLogin onSuccess={onLoginSuccess} />

  return (
    <>
      <Head>
        <title>Dashboard - {business.name}</title>
      </Head>
      <div style={{ minHeight: '100vh', background: '#F4F6FA', fontFamily: "'Outfit',sans-serif" }}>
        <div style={{ background: '#fff', padding: '14px 18px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 10 }}>
          <div>
            <div style={{ fontSize: '17px', fontWeight: '800', color: '#1a1a2e' }}>ReviewBoost</div>
            <div style={{ fontSize: '12px', color: '#999' }}>{business.emoji} {business.name}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '5px 11px', borderRadius: '100px', background: '#00C89618', color: '#00A87A', fontSize: '11px', fontWeight: '700' }}>● Live</div>
            <button onClick={handleLogout} style={{ padding: '8px 12px', background: '#fff', border: '1px solid #e5e7eb', borderRadius: '999px', color: '#666', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
              Lock 🔒
            </button>
          </div>
        </div>

        {showNewBanner && (
          <div style={{ background: 'linear-gradient(135deg,#00C896,#00A0C4)', padding: '16px 18px', color: '#fff' }}>
            <div style={{ fontSize: '14px', fontWeight: '700', marginBottom: '6px' }}>Your business is live</div>
            <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.85)', marginBottom: '8px', wordBreak: 'break-all' }}>{reviewUrl}</div>
            {recoveryCode && (
              <div style={{ background: 'rgba(255,255,255,0.14)', borderRadius: '12px', padding: '10px 12px', fontSize: '12px', marginBottom: '10px' }}>
                Save this PIN recovery code now: <strong>{recoveryCode}</strong>
              </div>
            )}
            <button onClick={() => { copyLink(); setShowNewBanner(false) }} style={{ padding: '8px 14px', background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.4)', borderRadius: '10px', color: '#fff', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
              Copy link
            </button>
          </div>
        )}

        <div style={{ display: 'flex', background: '#fff', borderBottom: '1px solid #f0f0f0', padding: '0 18px' }}>
          {[['reviews', 'Reviews'], ['qr', 'QR & Link'], ['settings', 'Settings']].map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} style={{ padding: '12px 14px', border: 'none', background: 'none', fontSize: '13px', fontWeight: tab === key ? '700' : '400', color: tab === key ? '#00C896' : '#888', borderBottom: tab === key ? '2px solid #00C896' : '2px solid transparent', cursor: 'pointer', fontFamily: 'inherit' }}>
              {label}
            </button>
          ))}
        </div>

        <div style={{ padding: '14px', maxWidth: '480px', margin: '0 auto' }}>
          {tab === 'reviews' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                <StatCard icon="⭐" value={avgRating} label="Avg Rating" color="#F59E0B" />
                <StatCard icon="📝" value={reviews.length} label="Reviews" color="#6366F1" />
                <StatCard icon="🌟" value={fiveStars} label="5-star" color="#00C896" />
              </div>
              {reviews.length === 0 ? (
                <div style={{ background: '#fff', borderRadius: '16px', padding: '32px', textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ fontSize: '36px', marginBottom: '10px' }}>💭</div>
                  <div style={{ fontSize: '15px', fontWeight: '600', color: '#1a1a2e', marginBottom: '6px' }}>No reviews yet</div>
                  <div style={{ fontSize: '13px', color: '#999' }}>Share your QR code or link to get started</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {reviews.map((review) => (
                    <div key={review.id} style={{ background: '#fff', borderRadius: '16px', padding: '14px 16px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <div>{'⭐'.repeat(review.rating)}</div>
                        <div style={{ fontSize: '11px', color: '#bbb' }}>{new Date(review.created_at).toLocaleDateString('en-IN')}</div>
                      </div>
                      <div style={{ fontSize: '13px', color: '#444', lineHeight: '1.5', marginBottom: '10px' }}>"{review.text.slice(0, 120)}..."</div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                        {review.tags.map((tag) => <span key={tag} style={{ padding: '3px 10px', borderRadius: '100px', background: '#f0faf7', color: '#00A87A', fontSize: '11px', fontWeight: '600' }}>{tag}</span>)}
                        <span style={{ marginLeft: 'auto', fontSize: '11px', color: '#bbb' }}>📱 {review.phone}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'qr' && (
            <div style={{ background: '#fff', borderRadius: '20px', padding: '24px', boxShadow: '0 2px 20px rgba(0,0,0,0.06)', textAlign: 'center' }}>
              <div style={{ fontSize: '15px', fontWeight: '700', color: '#1a1a2e', marginBottom: '6px' }}>Your Review Link & QR</div>
              <div style={{ fontSize: '12px', color: '#999', marginBottom: '20px' }}>Share this link or print the QR code</div>
              <canvas
                ref={qrCanvasRef}
                width={300}
                height={300}
                style={{ borderRadius: '8px', display: 'block', margin: '0 auto' }}
              />
              <div style={{ background: '#f8f8f8', borderRadius: '12px', padding: '12px 14px', marginBottom: '14px', fontSize: '13px', color: '#555', wordBreak: 'break-all', textAlign: 'left' }}>{reviewUrl}</div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={copyLink} style={{ flex: 1, padding: '13px', background: 'linear-gradient(135deg,#1a1a2e,#2d2d44)', color: '#fff', border: 'none', borderRadius: '12px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>Copy Link</button>
              </div>
              <button
                onClick={downloadHighQualityQR}
                disabled={!qrReady}
                style={{
                  marginTop: '16px',
                  width: '100%',
                  padding: '12px 24px',
                  background: '#6366f1', color: '#fff',
                  border: 'none', borderRadius: '8px',
                  fontWeight: '600', fontSize: '15px',
                  cursor: qrReady ? 'pointer' : 'not-allowed',
                  opacity: qrReady ? 1 : 0.5
                }}
              >
                ⬇ Download high-quality QR (print-ready PNG)
              </button>
            </div>
          )}

          {tab === 'settings' && form && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ background: '#fff', borderRadius: '16px', padding: '18px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                <div style={{ fontSize: '12px', fontWeight: '600', color: '#aaa', marginBottom: '14px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Business</div>
                <label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '4px' }}>Business name</label>
                <input value={form.name} onChange={(e) => setForm((current) => ({ ...current, name: e.target.value }))} style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #e8e8e8', fontSize: '14px', outline: 'none', boxSizing: 'border-box', marginBottom: '12px', fontFamily: 'inherit' }} />
                <label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '8px' }}>Emoji</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' }}>
                  {EMOJIS.map((emoji) => (
                    <button key={emoji} onClick={() => setForm((current) => ({ ...current, emoji }))} style={{ width: '38px', height: '38px', borderRadius: '9px', border: '2px solid', borderColor: form.emoji === emoji ? '#C9A84C' : '#e8e8e8', background: form.emoji === emoji ? '#fffbf0' : '#fafafa', fontSize: '18px', cursor: 'pointer' }}>
                      {emoji}
                    </button>
                  ))}
                </div>
                <label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '4px' }}>Your WhatsApp</label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                  <div style={{ padding: '10px 12px', background: '#f5f5f5', borderRadius: '10px', fontSize: '13px', fontWeight: '700', color: '#555' }}>+91</div>
                  <input value={form.ownerPhone} onChange={(e) => setForm((current) => ({ ...current, ownerPhone: e.target.value.replace(/\D/g, '') }))} maxLength={10} style={{ flex: 1, padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #e8e8e8', fontSize: '14px', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }} />
                </div>
                <label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '4px' }}>Google review link</label>
                <input value={form.googleUrl} onChange={(e) => setForm((current) => ({ ...current, googleUrl: e.target.value }))} placeholder="https://g.page/r/YOUR_PLACE_ID/review" style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #e8e8e8', fontSize: '13px', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }} />
              </div>

              <div style={{ background: '#fff', borderRadius: '16px', padding: '18px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                <div style={{ fontSize: '12px', fontWeight: '600', color: '#aaa', marginBottom: '14px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Reward Card</div>
                <label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '4px' }}>Discount text</label>
                <input value={form.discount} onChange={(e) => setForm((current) => ({ ...current, discount: e.target.value }))} placeholder="e.g. 15% OFF, Free Dessert, Rs100 OFF" style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #e8e8e8', fontSize: '14px', outline: 'none', boxSizing: 'border-box', marginBottom: '12px', fontFamily: 'inherit' }} />
                <label style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '8px' }}>Card valid for</label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                  {['3', '7', '14', '30'].map((days) => (
                    <button key={days} onClick={() => setForm((current) => ({ ...current, expiryDays: days }))} style={{ flex: 1, padding: '10px 0', borderRadius: '10px', border: '1.5px solid', borderColor: form.expiryDays === days ? '#C9A84C' : '#e8e8e8', background: form.expiryDays === days ? '#fffbf0' : '#fafafa', color: form.expiryDays === days ? '#7a5c00' : '#888', fontWeight: form.expiryDays === days ? '700' : '400', fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit' }}>
                      {days}d
                    </button>
                  ))}
                </div>
                {business.recovery_code && (
                  <div style={{ padding: '12px', background: '#fffbf0', borderRadius: '12px', fontSize: '12px', color: '#7a5c00' }}>
                    Recovery code: <strong>{business.recovery_code}</strong>
                  </div>
                )}
              </div>

              {error && <div style={{ fontSize: '13px', color: '#e05555', background: '#fff5f5', padding: '10px', borderRadius: '10px' }}>{error}</div>}
              <button onClick={handleSave} disabled={saving} style={{ width: '100%', padding: '15px', background: saved ? '#00C896' : 'linear-gradient(135deg,#00C896,#00A0C4)', color: '#fff', border: 'none', borderRadius: '14px', fontSize: '15px', fontWeight: '700', cursor: 'pointer' }}>
                {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export async function getServerSideProps({ query }) {
  return {
    props: {
      isNew: query.new === '1',
      recoveryCode: query.recovery || '',
    },
  }
}
