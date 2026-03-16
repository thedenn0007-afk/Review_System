import { useState } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import { readJsonResponse } from '../lib/server'

const S = {
  page: { minHeight: '100vh', background: 'linear-gradient(160deg,#0a0a1a 0%,#0d1f2d 100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: "'Outfit',sans-serif" },
  card: { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '36px 32px', width: '100%', maxWidth: '420px' },
  label: { fontSize: '12px', color: 'rgba(255,255,255,0.5)', marginBottom: '6px', display: 'block', letterSpacing: '0.3px' },
  input: { width: '100%', padding: '13px 16px', borderRadius: '12px', border: '1.5px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.06)', color: '#fff', fontSize: '15px', outline: 'none', boxSizing: 'border-box', marginBottom: '16px' },
  btn: { width: '100%', padding: '15px', borderRadius: '14px', border: 'none', background: 'linear-gradient(135deg,#00C896,#00A0C4)', color: '#fff', fontSize: '16px', fontWeight: '700', cursor: 'pointer', marginTop: '8px' },
  secondaryBtn: { width: '100%', padding: '14px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.14)', background: 'rgba(255,255,255,0.05)', color: '#fff', fontSize: '15px', fontWeight: '600', cursor: 'pointer', marginTop: '10px' },
  subtleLink: { background: 'none', border: 'none', color: 'rgba(255,255,255,0.68)', fontSize: '13px', cursor: 'pointer', width: '100%', marginTop: '14px', padding: '4px' },
  err: { fontSize: '13px', color: '#ff7070', marginBottom: '12px', textAlign: 'center' },
}

const EMOJIS = ['🍽', '☕', '🍕', '🍜', '🥗', '🎂', '💈', '🏥', '💪', '🏨', '🛍️', '🍺', '🥩', '🌮', '🍣', '🏪']

export default function Home() {
  const router = useRouter()
  const [step, setStep] = useState('intro')
  const [form, setForm] = useState({ name: '', emoji: '🍽', ownerPhone: '', pin: '', discount: '15% OFF', expiryDays: '7', googleUrl: '' })
  const [loginPhone, setLoginPhone] = useState('')
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)
  const [foundBusinesses, setFoundBusinesses] = useState([])

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const reviewUrl = created && typeof window !== 'undefined'
    ? `${window.location.origin}/r/${created.id}`
    : created
      ? `/r/${created.id}`
      : ''

  async function handleSubmit() {
    if (!form.name.trim()) return setError('Enter your business name')
    if (form.ownerPhone.length !== 10) return setError('Enter a valid 10-digit WhatsApp number')
    if (!/^\d{4}$/.test(form.pin)) return setError('PIN must be exactly 4 digits')

    setError('')
    setStep('creating')

    try {
      const res = await fetch('/api/business/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await readJsonResponse(res)
      setCreated({
        id: data.id,
        recoveryCode: data.recoveryCode || '',
      })
      setStep('success')
    } catch (err) {
      setError(err.message || 'Something went wrong')
      setStep('form')
    }
  }

  async function handleFindDashboard() {
    if (!/^\d{10}$/.test(loginPhone)) {
      setError('Enter a valid 10-digit WhatsApp number')
      return
    }

    setError('')
    setStep('searching')

    try {
      const res = await fetch('/api/business/find', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: loginPhone }),
      })
      const data = await readJsonResponse(res)
      if (data.businesses.length === 1) {
        router.push(`/dashboard/${data.businesses[0].id}`)
        return
      }

      setFoundBusinesses(data.businesses)
      setStep('picker')
    } catch (err) {
      setError(err.message || 'Could not find your dashboard')
      setStep('login')
    }
  }

  async function handleCopyReviewLink() {
    if (!reviewUrl) return
    try {
      await navigator.clipboard.writeText(reviewUrl)
    } catch {}
  }

  return (
    <>
      <Head>
        <title>ReviewBoost - More Google Reviews, Zero Effort</title>
      </Head>
      <div style={S.page}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ fontSize: '52px', marginBottom: '12px' }}>⭐</div>
          <h1 style={{ color: '#fff', fontSize: '34px', fontWeight: '800', margin: '0 0 10px', lineHeight: 1.2 }}>ReviewBoost</h1>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '16px', margin: 0 }}>Turn every customer into a Google review in 30 seconds</p>
        </div>

        {step === 'intro' && (
          <div style={{ ...S.card, textAlign: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '28px' }}>
              {[['⚡', 'Setup in 2 minutes'], ['📱', 'Customer scans QR, leaves review'], ['🎁', 'They get a discount card'], ['📊', 'You see all reviews in dashboard']].map(([icon, label]) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'left' }}>
                  <span style={{ fontSize: '22px', width: '32px' }}>{icon}</span>
                  <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '15px' }}>{label}</span>
                </div>
              ))}
            </div>
            <button style={S.btn} onClick={() => { setError(''); setStep('form') }}>Get Started</button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '18px', marginBottom: '10px' }}>
              <div style={{ height: '1px', flex: 1, background: 'rgba(255,255,255,0.12)' }} />
              <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '12px', letterSpacing: '1px', textTransform: 'uppercase' }}>or</span>
              <div style={{ height: '1px', flex: 1, background: 'rgba(255,255,255,0.12)' }} />
            </div>
            <button style={S.subtleLink} onClick={() => { setError(''); setStep('login') }}>Already set up? Find my dashboard →</button>
          </div>
        )}

        {(step === 'form' || step === 'creating') && (
          <div style={S.card}>
            <h2 style={{ color: '#fff', fontSize: '20px', fontWeight: '700', marginBottom: '24px' }}>Set up your business</h2>
            {error && <div style={S.err}>{error}</div>}

            <label style={S.label}>Business name *</label>
            <input style={S.input} placeholder="e.g. Spice Garden" value={form.name} onChange={(e) => set('name', e.target.value)} />

            <label style={S.label}>Pick an emoji for your card</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => set('emoji', emoji)}
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '10px',
                    border: '2px solid',
                    borderColor: form.emoji === emoji ? '#00C896' : 'rgba(255,255,255,0.1)',
                    background: form.emoji === emoji ? 'rgba(0,200,150,0.15)' : 'rgba(255,255,255,0.04)',
                    fontSize: '22px',
                    cursor: 'pointer',
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>

            <label style={S.label}>Your WhatsApp number *</label>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <div style={{ padding: '13px 14px', background: 'rgba(255,255,255,0.06)', borderRadius: '12px', color: 'rgba(255,255,255,0.6)', fontSize: '14px', fontWeight: '700', border: '1.5px solid rgba(255,255,255,0.12)' }}>+91</div>
              <input style={{ ...S.input, marginBottom: 0, flex: 1 }} placeholder="9876543210" maxLength={10} value={form.ownerPhone} onChange={(e) => set('ownerPhone', e.target.value.replace(/\D/g, ''))} />
            </div>

            <label style={S.label}>Discount offer</label>
            <input style={S.input} placeholder="e.g. 15% OFF, Free Dessert, Rs100 OFF" value={form.discount} onChange={(e) => set('discount', e.target.value)} />

            <label style={S.label}>Card valid for (days)</label>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              {['3', '7', '14', '30'].map((days) => (
                <button
                  key={days}
                  onClick={() => set('expiryDays', days)}
                  style={{
                    flex: 1,
                    padding: '10px 0',
                    borderRadius: '10px',
                    border: '1.5px solid',
                    borderColor: form.expiryDays === days ? '#00C896' : 'rgba(255,255,255,0.12)',
                    background: form.expiryDays === days ? 'rgba(0,200,150,0.12)' : 'rgba(255,255,255,0.04)',
                    color: form.expiryDays === days ? '#00C896' : 'rgba(255,255,255,0.6)',
                    fontWeight: form.expiryDays === days ? '700' : '400',
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  {days}d
                </button>
              ))}
            </div>

            <label style={S.label}>Google review link (optional)</label>
            <input style={S.input} placeholder="https://g.page/r/YOUR_PLACE_ID/review" value={form.googleUrl} onChange={(e) => set('googleUrl', e.target.value)} />
            <p style={{
              fontSize: '12px', color: '#6b7280',
              marginTop: '6px', lineHeight: 1.5
            }}>
              💡 For best results — search your business on Google → click Reviews tab → copy that URL. 
              This opens the review box directly for your customers.
            </p>

            <label style={S.label}>Create a 4-digit PIN *</label>
            <input
              style={{ ...S.input, letterSpacing: '8px', fontSize: '20px', fontWeight: '700', textAlign: 'center' }}
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="••••"
              value={form.pin}
              onChange={(e) => set('pin', e.target.value.replace(/\D/g, ''))}
            />

            <button style={{ ...S.btn, opacity: step === 'creating' ? 0.6 : 1 }} onClick={handleSubmit} disabled={step === 'creating'}>
              {step === 'creating' ? 'Setting up...' : 'Create My Dashboard'}
            </button>
            <button onClick={() => { setError(''); setStep('intro') }} style={S.subtleLink}>← Back</button>
          </div>
        )}

        {step === 'success' && created && (
          <div style={{ ...S.card, textAlign: 'center' }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>🎉</div>
            <h2 style={{ color: '#fff', fontSize: '24px', fontWeight: '800', marginBottom: '8px' }}>You're live!</h2>
            <p style={{ color: 'rgba(255,255,255,0.62)', fontSize: '14px', marginBottom: '18px' }}>Share this review link with your restaurant today.</p>
            <div style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '14px', padding: '14px', color: '#fff', wordBreak: 'break-all', textAlign: 'left', fontSize: '13px', marginBottom: '14px' }}>
              {reviewUrl}
            </div>
            <div style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(0,200,150,0.25)', borderRadius: '14px', padding: '14px', color: '#fff', textAlign: 'left', fontSize: '13px', marginBottom: '10px' }}>
              Save this recovery code now: <strong>{created.recoveryCode}</strong>
            </div>
            <button style={S.btn} onClick={() => router.push(`/dashboard/${created.id}`)}>Go to Dashboard →</button>
            <button style={S.secondaryBtn} onClick={handleCopyReviewLink}>Copy review link</button>
          </div>
        )}

        {(step === 'login' || step === 'searching') && (
          <div style={S.card}>
            <h2 style={{ color: '#fff', fontSize: '20px', fontWeight: '700', marginBottom: '8px' }}>Find your dashboard</h2>
            <p style={{ color: 'rgba(255,255,255,0.62)', fontSize: '14px', marginBottom: '20px' }}>Enter the WhatsApp number you signed up with.</p>
            {error && <div style={S.err}>{error}</div>}
            <label style={S.label}>WhatsApp number *</label>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <div style={{ padding: '13px 14px', background: 'rgba(255,255,255,0.06)', borderRadius: '12px', color: 'rgba(255,255,255,0.6)', fontSize: '14px', fontWeight: '700', border: '1.5px solid rgba(255,255,255,0.12)' }}>+91</div>
              <input style={{ ...S.input, marginBottom: 0, flex: 1 }} placeholder="9876543210" maxLength={10} value={loginPhone} onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, ''))} />
            </div>
            <button style={{ ...S.btn, opacity: step === 'searching' ? 0.6 : 1 }} onClick={handleFindDashboard} disabled={step === 'searching'}>
              {step === 'searching' ? 'Finding...' : 'Find My Dashboard →'}
            </button>
            <button onClick={() => { setError(''); setStep('intro') }} style={S.subtleLink}>← Back</button>
          </div>
        )}

        {step === 'picker' && (
          <div style={S.card}>
            <h2 style={{ color: '#fff', fontSize: '20px', fontWeight: '700', marginBottom: '8px' }}>Which location?</h2>
            <p style={{ color: 'rgba(255,255,255,0.62)', fontSize: '14px', marginBottom: '18px' }}>We found multiple dashboards for this number.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {foundBusinesses.map((business) => (
                <button
                  key={business.id}
                  onClick={() => router.push(`/dashboard/${business.id}`)}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '14px', padding: '14px 16px', color: '#fff', cursor: 'pointer', textAlign: 'left' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '22px' }}>{business.emoji}</span>
                    <span style={{ fontSize: '15px', fontWeight: '600' }}>{business.name}</span>
                  </div>
                  <span style={{ color: 'rgba(255,255,255,0.55)', fontSize: '18px' }}>→</span>
                </button>
              ))}
            </div>
            <button onClick={() => { setError(''); setStep('login') }} style={S.subtleLink}>← Back</button>
          </div>
        )}
      </div>
    </>
  )
}
