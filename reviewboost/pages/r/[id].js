import { useState, useRef, useEffect } from 'react'
import Head from 'next/head'
import { getPublicBusiness } from '../../lib/db'
import { generateReview, generateCode, getExpiry, buildCardCanvas } from '../../lib/utils'
import { readJsonResponse } from '../../lib/server'
import RewardInterstitial from '../../components/RewardInterstitial'
import html2canvas from 'html2canvas'

// ── Shared styles ─────────────────────────────────────────────
const card = { background: '#fff', borderRadius: '24px', padding: '28px 22px', width: '100%', maxWidth: '380px', boxShadow: '0 8px 40px rgba(0,200,150,0.1),0 2px 12px rgba(0,0,0,0.06)' }
const primaryBtn = (disabled) => ({ width: '100%', padding: '14px', background: disabled ? '#f0f0f0' : 'linear-gradient(135deg,#00C896,#00A0C4)', color: disabled ? '#bbb' : '#fff', border: 'none', borderRadius: '14px', fontSize: '15px', fontWeight: '700', cursor: disabled ? 'not-allowed' : 'pointer', transition: 'all 0.2s' })
const goldBtn = (disabled) => ({ width: '100%', padding: '15px', border: 'none', borderRadius: '14px', background: disabled ? '#2a2a2a' : 'linear-gradient(135deg,#C9A84C,#F5D07A)', color: disabled ? '#666' : '#5a3e00', fontSize: '15px', fontWeight: '800', cursor: disabled ? 'not-allowed' : 'pointer', transition: 'all 0.3s' })

function ProgressDots({ current, total }) {
  return (
    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', marginBottom: '24px' }}>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} style={{ width: i === current ? '20px' : '6px', height: '6px', borderRadius: '3px', background: i <= current ? '#00C896' : '#e0e0e0', transition: 'all 0.3s ease' }} />
      ))}
    </div>
  )
}

function StarRating({ value, onChange }) {
  const [hover, setHover] = useState(0)
  return (
    <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', margin: '8px 0' }}>
      {[1,2,3,4,5].map(s => (
        <button key={s} onClick={() => onChange(s)} onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(0)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '38px', padding: '0', filter: (hover||value) >= s ? 'none' : 'grayscale(1) opacity(0.3)', transform: hover === s ? 'scale(1.25)' : (hover||value) >= s ? 'scale(1.1)' : 'scale(1)', transition: 'all 0.15s ease' }}>⭐</button>
      ))}
    </div>
  )
}

const TAG_OPTIONS = [
  { value: 'Food',    emoji: '🍽️', label: 'Food/Product' },
  { value: 'Speed',   emoji: '⚡',  label: 'Fast Service' },
  { value: 'Ambiance',emoji: '✨',  label: 'Ambiance' },
  { value: 'Value',   emoji: '💰',  label: 'Great Value' },
  { value: 'Hygiene', emoji: '🧼',  label: 'Cleanliness' },
  { value: 'Staff',   emoji: '😊',  label: 'Friendly Staff' },
]

export default function ReviewPage({ business }) {
  const [step, setStep]     = useState(0)
  const [rating, setRating] = useState(0)
  const [tags, setTags]     = useState([])
  const [isReturn, setIsReturn] = useState(false)
  const [review, setReview] = useState('')
  const [phone, setPhone]   = useState('')
  const [copied, setCopied] = useState(false)
  const [dlState, setDlState] = useState('idle') // idle | ready | downloading | done | used
  const [waClicked, setWaClicked] = useState(false)
  const [googleOpened, setGoogleOpened] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [showInterstitial, setShowInterstitial] = useState(false)
  const cardDivRef = useRef(null)
  const textareaRef = useRef(null)

  // Auto-select textarea content when step 3 is reached
  useEffect(() => {
    if (step === 3 && textareaRef.current && review) {
      textareaRef.current.select()
    }
  }, [step, review])

  if (!business) return <div style={{ padding: '40px', textAlign: 'center', fontFamily: 'sans-serif' }}>Business not found.</div>

  const toggleTag = (v) => setTags(t => t.includes(v) ? t.filter(x => x !== v) : t.length < 3 ? [...t, v] : t)

  const handleGenerate = async (ret) => {
    setIsReturn(ret)
    const generatedReview = generateReview(business.name, rating, tags, ret)
    setReview(generatedReview)
    
    // Auto-copy to clipboard immediately
    try {
      await navigator.clipboard.writeText(generatedReview)
      setCopied(true)
    } catch (err) {
      // Fallback - textarea selection will be the manual copy path
      console.log('Clipboard write failed, user can copy manually')
    }
    
    setStep(3)
  }

  function openInMaps(rawUrl) {
  // Never modify the URL — pass as-is to preserve #lrd= fragment
  // which opens the review panel directly on Google
  const isAndroid = /Android/.test(navigator.userAgent);
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

  if (isAndroid) {
    // Opens Google Maps app directly on Android — always signed in
    window.location.href = rawUrl;
  } else {
    // iOS + Desktop — open in browser so user can sign into Google
    window.open(rawUrl, '_blank');
  }
}

  const handleOpenGoogle = () => {
    if (business.google_url) {
      openInMaps(business.google_url)
    } else {
      openInMaps('https://search.google.com/local/writereview')
    }
    setGoogleOpened(true)
    // Auto-advance to confirmation gate after opening Google
    setTimeout(() => setStep(4), 500)
  }

  const handleConfirmAndProceed = () => {
    if (!confirmed) return
    setShowInterstitial(true)
  }

  const handleShowCard = async () => {
    if (!phone || phone.length !== 10) return
    
    // Save review to DB
    const reviewRes = await fetch('/api/business/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ businessId: business.id, rating, tags, reviewText: review, phone }),
    })
    await readJsonResponse(reviewRes)
    
    // Check if already downloaded
    const res = await fetch(`/api/business/download?businessId=${business.id}&phone=${phone}`)
    const { used } = await readJsonResponse(res)
    setDlState(used ? 'used' : 'ready')
  }

  const handleDownload = async () => {
  try {
    setDlState('downloading');

    const element = cardDivRef.current;
    if (!element) {
      setDlState('ready');
      return;
    }

    const canvas = await html2canvas(element, {
      scale: 3,           // 3x resolution — high quality
      useCORS: true,
      backgroundColor: null,
      logging: false
    });

    canvas.toBlob((blob) => {
      if (!blob) {
        setDlState('ready');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `discount-card-${business.name.replace(/\s+/g, '-')}.png`;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }, 500);
      setDlState('done');
    }, 'image/png', 1.0);

  } catch (err) {
    console.error('Download error:', err);
    setDlState('ready');
  }
}

  const handleOwnerWhatsApp = () => {
    if (!business.owner_phone) return
    const code = generateCode(phone)
    const expiry = getExpiry(business.expiry_days)
    const msg = encodeURIComponent(`🌟 New Review!\n\nBusiness: ${business.name}\nCustomer: +91 ${phone}\nRating: ${'⭐'.repeat(rating)}\nDiscount Code: ${code}\nValid Till: ${expiry}\n\nReview posted on Google ✅`)
    window.open(`https://wa.me/91${business.owner_phone}?text=${msg}`, '_blank')
    setWaClicked(true)
  }

  const code = phone && phone.length === 10 ? generateCode(phone) : '----'
  const formattedPhone = phone && phone.length === 10 ? phone.replace(/(\d{3})(\d{4})(\d{3})/, '$1 $2 $3') : '-- --- ----'
  const expiry = getExpiry(business.expiry_days)

  return (
    <>
      {showInterstitial && (
        <RewardInterstitial
          business={business}
          onContinue={(phone) => {
            setPhone(phone);
            setShowInterstitial(false);
            handleShowCard(); // Save review and set download state
            setStep(6); // Go directly to card display
          }}
        />
      )}
      
      <Head>
        <title>Leave a Review — {business.name}</title>
        <meta name="theme-color" content="#f0fff8" />
      </Head>
      <div style={{ minHeight: '100vh', background: 'linear-gradient(160deg,#f0fff8 0%,#fff 50%,#f5f0ff 100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: "'Outfit',sans-serif", padding: '20px' }}>

        {/* Business header */}
        <div style={{ textAlign: 'center', marginBottom: '10px' }}>
          <div style={{ fontSize: '34px', marginBottom: '4px' }}>{business.emoji}</div>
          <div style={{ fontSize: '18px', fontWeight: '700', color: '#1a1a2e' }}>{business.name}</div>
          <div style={{ fontSize: '12px', color: '#aaa', marginTop: '2px' }}>Quick Review • 30 seconds</div>
        </div>

        <div style={card}>
          {step < 6 && <ProgressDots current={step} total={6} />}

          {/* STEP 0 — Star rating */}
          {step === 0 && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '20px', fontWeight: '700', color: '#1a1a2e', marginBottom: '6px' }}>How was your experience?</div>
              <div style={{ fontSize: '13px', color: '#999', marginBottom: '18px' }}>Tap a star to rate</div>
              <StarRating value={rating} onChange={setRating} />
              {rating > 0 && <div style={{ marginTop: '12px', fontSize: '13px', color: '#00A87A', fontWeight: '600' }}>{['','😕 Sorry to hear that','😐 Could be better','🙂 Pretty good!','😄 Great!','🤩 Excellent!'][rating]}</div>}
              <button style={{ ...primaryBtn(!rating), marginTop: '22px' }} onClick={() => rating && setStep(1)} disabled={!rating}>Continue →</button>
            </div>
          )}

          {/* STEP 1 — Tags */}
          {step === 1 && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '20px', fontWeight: '700', color: '#1a1a2e', marginBottom: '4px' }}>What stood out? ✨</div>
              <div style={{ fontSize: '13px', color: '#999', marginBottom: '18px' }}>Pick up to 3</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginBottom: '20px' }}>
                {TAG_OPTIONS.map(opt => {
                  const active = tags.includes(opt.value)
                  return (
                    <button key={opt.value} onClick={() => toggleTag(opt.value)}
                      style={{ padding: '8px 14px', borderRadius: '100px', border: '1.5px solid', borderColor: active ? '#00C896' : '#e0e0e0', background: active ? '#00C89615' : '#fafafa', color: active ? '#00A87A' : '#666', fontSize: '13px', fontWeight: active ? '600' : '400', cursor: 'pointer', transform: active ? 'scale(1.04)' : 'scale(1)', transition: 'all 0.15s' }}>
                      {opt.emoji} {opt.label}
                    </button>
                  )
                })}
              </div>
              <button style={primaryBtn(false)} onClick={() => setStep(2)}>{tags.length ? 'Continue →' : 'Skip →'}</button>
            </div>
          )}

          {/* STEP 2 — Return customer */}
          {step === 2 && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '20px', fontWeight: '700', color: '#1a1a2e', marginBottom: '6px' }}>First time here? 🙋</div>
              <div style={{ fontSize: '13px', color: '#999', marginBottom: '20px' }}>Helps personalise your review</div>
              <div style={{ display: 'flex', gap: '12px' }}>
                {[{ v: true, icon: '🔁', label: 'Returning' }, { v: false, icon: '✨', label: 'First time' }].map(opt => (
                  <button key={opt.label} onClick={() => handleGenerate(opt.v)}
                    style={{ flex: 1, padding: '16px', borderRadius: '16px', border: '2px solid #e8e8e8', background: '#fafafa', fontSize: '15px', fontWeight: '600', cursor: 'pointer', color: '#444' }}>
                    {opt.icon} {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3 — Review copied with confirmation gate */}
          {step === 3 && (
            <div>
              <div style={{ fontSize: '18px', fontWeight: '700', color: '#1a1a2e', marginBottom: '12px', textAlign: 'center' }}>Your review is ready 🎉</div>
              
              {/* Copied badge */}
              {copied && (
                <div style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  background: '#00C896', 
                  color: '#fff', 
                  padding: '6px 12px', 
                  borderRadius: '100px', 
                  fontSize: '12px', 
                  fontWeight: '700', 
                  margin: '0 auto 16px',
                  justifyContent: 'center'
                }}>
                  ✅ Copied!
                </div>
              )}
              
              <div style={{ fontSize: '12px', color: '#999', marginBottom: '12px', textAlign: 'center' }}>Feel free to edit it</div>
              
              <textarea 
                ref={textareaRef}
                value={review} 
                onChange={e => setReview(e.target.value)}
                readOnly
                style={{ 
                  width: '100%', 
                  minHeight: '130px', 
                  padding: '14px', 
                  borderRadius: '14px', 
                  border: '1.5px solid #e8e8e8', 
                  fontFamily: 'inherit', 
                  fontSize: '14px', 
                  lineHeight: '1.6', 
                  color: '#333', 
                  resize: 'vertical', 
                  outline: 'none', 
                  boxSizing: 'border-box',
                  background: '#f8f8f8'
                }} 
              />
              
              {/* 3-step instruction strip */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '16px 0', padding: '12px', background: '#f8f8f8', borderRadius: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                  <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#00C896', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>✓</div>
                  <div style={{ fontSize: '10px', color: '#666', textAlign: 'center' }}>Review copied</div>
                </div>
                <div style={{ width: '20px', height: '2px', background: '#e0e0e0' }} />
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                  <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: googleOpened ? '#00C896' : '#e0e0e0', color: googleOpened ? '#fff' : '#999', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>2</div>
                  <div style={{ fontSize: '10px', color: '#666', textAlign: 'center' }}>Post on Google</div>
                </div>
                <div style={{ width: '20px', height: '2px', background: '#e0e0e0' }} />
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                  <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#e0e0e0', color: '#999', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>3</div>
                  <div style={{ fontSize: '10px', color: '#666', textAlign: 'center' }}>Get reward</div>
                </div>
              </div>
              
              <button onClick={handleOpenGoogle} style={{
                width: '100%',
                padding: '20px 24px',
                background: 'linear-gradient(135deg, #00C896, #00A0C4)',
                color: '#fff',
                border: 'none',
                borderRadius: '16px',
                fontSize: '18px',
                fontWeight: '700',
                cursor: 'pointer',
                marginTop: '16px',
                boxShadow: '0 6px 24px rgba(0,200,150,0.3)',
                transition: 'all 0.2s'
              }}>
                <div style={{ fontSize: '18px', fontWeight: '700' }}>
                  📍 Tap to open Google Maps & post your review
                </div>
                <div style={{ fontSize: '13px', fontWeight: '400', opacity: 0.8, marginTop: '4px' }}>
                  Come back after posting to collect your reward 🎁
                </div>
              </button>
              
              <div style={{ fontSize: '11px', color: '#aaa', textAlign: 'center', marginTop: '8px' }}>
                {copied ? 'Review copied to clipboard' : 'Review copied automatically • Open Google to post'}
              </div>
            </div>
          )}

          {/* STEP 4 — Confirmation gate */}
          {step === 4 && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '20px', fontWeight: '700', color: '#1a1a2e', marginBottom: '6px' }}>Did you post on Google? 🤔</div>
              <div style={{ fontSize: '13px', color: '#999', marginBottom: '20px' }}>Honor system - please confirm you posted your review</div>
              
              {/* Custom checkbox */}
              <div 
                onClick={() => setConfirmed(!confirmed)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  padding: '16px',
                  borderRadius: '14px',
                  border: '2px solid',
                  borderColor: confirmed ? '#00C896' : '#e0e0e0',
                  background: confirmed ? '#00C89615' : '#fafafa',
                  cursor: 'pointer',
                  marginBottom: '16px',
                  transition: 'all 0.2s',
                  transform: confirmed ? 'scale(1.02)' : 'scale(1)',
                  animation: confirmed ? 'bounce 0.3s ease' : 'none'
                }}
              >
                <div style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '6px',
                  border: '2px solid',
                  borderColor: confirmed ? '#00C896' : '#ccc',
                  background: confirmed ? '#00C896' : '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s'
                }}>
                  {confirmed && <span style={{ color: '#fff', fontSize: '14px', fontWeight: '700' }}>✓</span>}
                </div>
                <span style={{ fontSize: '15px', color: confirmed ? '#00A87A' : '#666', fontWeight: confirmed ? '600' : '400' }}>
                  Yes, I posted my review on Google
                </span>
              </div>
              
              <div style={{ fontSize: '11px', color: '#999', marginBottom: '16px', fontStyle: 'italic' }}>
                We trust our customers to be honest • This helps us keep offering rewards
              </div>
              
              {!googleOpened && (
                <div style={{ 
                  background: '#fff5f5', 
                  border: '1px solid #fed7d7', 
                  borderRadius: '10px', 
                  padding: '10px', 
                  marginBottom: '16px',
                  fontSize: '12px',
                  color: '#e05555'
                }}>
                  ⚠️ Please make sure you've opened Google and posted your review before continuing
                </div>
              )}
              
              <button 
                style={{
                  ...goldBtn(!confirmed),
                  opacity: !confirmed ? 0.6 : (!googleOpened ? 0.7 : 1),
                  background: !confirmed ? '#2a2a2a' : (!googleOpened ? '#f0f0f0' : 'linear-gradient(135deg,#C9A84C,#F5D07A)'),
                  color: !confirmed ? '#666' : (!googleOpened ? '#999' : '#5a3e00')
                }} 
                onClick={handleConfirmAndProceed} 
                disabled={!confirmed}
              >
                {!confirmed ? 'Please confirm first' : (!googleOpened ? '⚠️ Post on Google first' : '🎁 Unlock My Discount →')}
              </button>
            </div>
          )}
          
          {/* STEP 5 — Enter phone to get card */}
          {step === 5 && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '38px', marginBottom: '10px' }}>🎁</div>
              <div style={{ fontSize: '20px', fontWeight: '800', color: '#1a1a2e', marginBottom: '6px' }}>Your reward is waiting!</div>
              <div style={{ background: 'linear-gradient(135deg,#00C89618,#00A0C415)', border: '1.5px solid #00C89640', borderRadius: '14px', padding: '12px', marginBottom: '18px' }}>
                <div style={{ fontSize: '24px', fontWeight: '800', color: '#00A87A' }}>{business.discount}</div>
                <div style={{ fontSize: '12px', color: '#666' }}>on your next visit</div>
              </div>
              <div style={{ fontSize: '13px', color: '#666', marginBottom: '10px' }}>Enter your number to generate your discount card</div>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                <div style={{ padding: '13px 14px', background: '#f5f5f5', borderRadius: '12px', fontSize: '14px', fontWeight: '700', color: '#333', whiteSpace: 'nowrap' }}>+91</div>
                <input type="tel" maxLength={10} value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g,''))}
                  placeholder="98765 43210"
                  style={{ flex: 1, padding: '13px 14px', borderRadius: '12px', border: '1.5px solid #e0e0e0', fontFamily: 'inherit', fontSize: '15px', outline: 'none', letterSpacing: '2px', fontWeight: '600' }} />
              </div>
              <button style={goldBtn(phone.length < 10)} onClick={handleShowCard} disabled={phone.length < 10}>✨ Generate My Discount Card</button>
              <button onClick={() => setStep(7)} style={{ background: 'none', border: 'none', color: '#ccc', fontSize: '12px', cursor: 'pointer', marginTop: '10px', fontFamily: 'inherit' }}>Skip</button>
            </div>
          )}

          {/* STEP 6 — Show card + download */}
          {step === 6 && (
            <div style={{ textAlign: 'center' }}>
              {/* Card visual */}
              <div 
  ref={cardDivRef}
  style={{ background: 'linear-gradient(145deg,#C9A84C,#F5D07A,#E8B84B,#FFF0A0,#C9A84C)', borderRadius: '22px', padding: '3px', boxShadow: '0 10px 40px rgba(201,168,76,0.4)', marginBottom: '16px', position: 'relative', overflow: 'hidden' }}
>
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(108deg,transparent 28%,rgba(255,255,255,0.35) 50%,transparent 72%)', animation: 'shimmer 3s ease-in-out infinite', pointerEvents: 'none' }} />
                <div style={{ background: 'linear-gradient(160deg,#140e00,#2a1a00,#140e00)', borderRadius: '20px', padding: '20px 18px 16px', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', inset: 0, opacity: 0.045, backgroundImage: 'radial-gradient(circle,#F5D07A 1px,transparent 1px)', backgroundSize: '20px 20px', pointerEvents: 'none' }} />
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <div>
                      <div style={{ fontSize: '9px', color: '#C9A84C', fontWeight: '700', letterSpacing: '3px', textTransform: 'uppercase' }}>✦ Reward Card ✦</div>
                      <div style={{ fontSize: '16px', fontWeight: '800', color: '#F5D07A', marginTop: '3px' }}>{business.name}</div>
                    </div>
                    <div style={{ width: '42px', height: '42px', borderRadius: '11px', background: 'rgba(201,168,76,0.12)', border: '1.5px solid rgba(201,168,76,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>{business.emoji}</div>
                  </div>
                  <div style={{ background: 'rgba(201,168,76,0.09)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: '14px', padding: '14px 12px', marginBottom: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '9px', color: 'rgba(201,168,76,0.55)', letterSpacing: '2px', marginBottom: '5px', textTransform: 'uppercase' }}>Your Exclusive Discount</div>
                    <div style={{ fontSize: '40px', fontWeight: '900', color: '#F5D07A', lineHeight: 1 }}>{business.discount}</div>
                    <div style={{ fontSize: '11px', color: 'rgba(201,168,76,0.5)', marginTop: '4px' }}>on your next visit</div>
                  </div>
                  <div style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '9px', color: 'rgba(201,168,76,0.45)', letterSpacing: '2px', marginBottom: '6px', textTransform: 'uppercase', textAlign: 'center' }}>Discount Code</div>
                    <div style={{ background: 'rgba(0,0,0,0.4)', border: '1.5px dashed rgba(201,168,76,0.32)', borderRadius: '11px', padding: '10px', fontSize: '20px', fontWeight: '800', color: '#FFF0A0', letterSpacing: '6px', textAlign: 'center', fontFamily: 'monospace' }}>{code}</div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(201,168,76,0.1)', paddingTop: '10px' }}>
                    <div>
                      <div style={{ fontSize: '9px', color: 'rgba(201,168,76,0.4)', letterSpacing: '1px', textTransform: 'uppercase' }}>Issued to</div>
                      <div style={{ fontSize: '12px', color: 'rgba(245,208,122,0.7)', fontWeight: '600', marginTop: '2px' }}>+91 {formattedPhone}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '9px', color: 'rgba(201,168,76,0.4)', letterSpacing: '1px', textTransform: 'uppercase' }}>Valid till</div>
                      <div style={{ fontSize: '12px', color: 'rgba(245,208,122,0.7)', fontWeight: '600', marginTop: '2px' }}>{expiry}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Download button */}
              <button style={{ ...goldBtn(dlState !== 'ready' && dlState !== 'idle'), marginBottom: '10px' }} onClick={handleDownload} disabled={dlState === 'downloading' || dlState === 'used' || dlState === 'done'}>
                {dlState === 'done' ? '✅ Downloaded!' : dlState === 'used' ? '🔒 Already Claimed' : dlState === 'downloading' ? '⏳ Generating...' : '⬇️ Download Card'}
              </button>
              {dlState === 'ready' && <div style={{ fontSize: '11px', color: '#888', marginBottom: '10px' }}>One-time only • Saves as image</div>}
              {dlState === 'used' && <div style={{ fontSize: '11px', color: '#e07070', marginBottom: '10px' }}>This number already claimed a card for this business</div>}

              {/* WhatsApp notify */}
              {business.owner_phone && (
                <button onClick={handleOwnerWhatsApp}
                  style={{ width: '100%', padding: '13px', border: '1.5px solid rgba(37,211,102,0.35)', borderRadius: '14px', background: waClicked ? 'rgba(37,211,102,0.12)' : 'rgba(37,211,102,0.08)', color: waClicked ? '#1a8a40' : '#1a6b35', fontSize: '14px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '10px' }}>
                  <span style={{ fontSize: '18px' }}>💬</span>{waClicked ? 'Notified! Check WhatsApp ✓' : 'Notify business on WhatsApp'}
                </button>
              )}

              <button onClick={() => setStep(7)} style={{ background: 'none', border: 'none', color: '#bbb', fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit' }}>Done ✕</button>
            </div>
          )}

          {/* STEP 7 — Thank you */}
          {step === 7 && (
            <div style={{ textAlign: 'center', padding: '10px 0' }}>
              <div style={{ fontSize: '52px', marginBottom: '12px' }}>🌟</div>
              <div style={{ fontSize: '22px', fontWeight: '800', color: '#1a1a2e', marginBottom: '8px' }}>Thank you so much!</div>
              <div style={{ fontSize: '14px', color: '#666', lineHeight: '1.6', marginBottom: '18px' }}>Your review means the world to us.</div>
              <div style={{ background: '#fffbf0', border: '1px solid #f0e0a0', borderRadius: '14px', padding: '14px', fontSize: '13px', color: '#7a5c00' }}>
                See you again soon at <strong>{business.name}</strong> ❤️
              </div>
            </div>
          )}
        </div>

        
        <style>{`@keyframes shimmer{0%{transform:translateX(-120%)}60%{transform:translateX(120%)}100%{transform:translateX(120%)}} @keyframes bounce{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}`}</style>
      </div>
    </>
  )
}

export async function getServerSideProps({ params }) {
  const business = await getPublicBusiness(params.id)
  return { props: { business: business || null } }
}
