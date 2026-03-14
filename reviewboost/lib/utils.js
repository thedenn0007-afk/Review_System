// ── Smart Review Matrix ───────────────────────────────────────
const MATRIX = {
  opening: [
    "Just had an amazing experience at {name}.",
    "Stopped by {name} today and honestly blown away.",
    "Finally visited {name} — exceeded every expectation.",
    "Been coming to {name} for a while and it keeps getting better.",
    "Quick visit to {name} turned into a highlight of my day.",
    "Tried {name} on a friend's recommendation — so glad I did.",
    "Not usually one to write reviews but {name} genuinely deserves one.",
    "{name} just earned themselves a loyal customer.",
  ],
  service: [
    "The staff were warm, attentive and knew exactly what they were doing.",
    "Service was smooth, quick and genuinely friendly — no fake smiles.",
    "Everyone made you feel like a valued guest, not just another customer.",
    "The team here clearly takes pride in what they do. It shows.",
    "Got helped immediately. Staff were knowledgeable and didn't rush me.",
    "Super professional team. They remembered my preferences without being asked.",
  ],
  quality: [
    "Quality was top-tier — everything felt fresh and thoughtfully done.",
    "The attention to detail here is something else. Nothing felt rushed.",
    "Every single thing was excellent. Zero complaints.",
    "Clearly high standards being maintained here. Impressive consistency.",
    "The value you get here is remarkable. Way above what I expected.",
  ],
  vibe: [
    "The place has such a great vibe — clean, comfortable and well-organized.",
    "Loved the atmosphere. Relaxed but efficient. Hard combination to pull off.",
    "Feels like a well-run operation that genuinely cares about the experience.",
    "Spotlessly clean, great energy. You notice these things.",
  ],
  tagLines: {
    Food:     ["The food was exceptional — every bite felt like care went into it.", "Flavours were bold and balanced. This kitchen knows what it's doing."],
    Speed:    ["Fastest service I've experienced. In and out, zero wait.", "They're efficient without making you feel hurried. That's a skill."],
    Ambiance: ["The ambiance elevated the whole experience — properly thought through.", "Great vibe, great lighting. Small things that add up to a lot."],
    Value:    ["Prices are more than fair for what you're getting here.", "Incredible value. Honestly surprised by how much you get."],
    Hygiene:  ["Hygiene standards here are visibly high. Refreshing to see.", "One of the cleanest places I've been to. Noticeably well maintained."],
    Staff:    ["Friendly staff who genuinely seem to enjoy their work.", "The team here is what sets this place apart."],
  },
  closing: {
    5: ["Will definitely be back. Highly recommend to anyone in the area.",
        "Absolutely coming back. And bringing people with me.",
        "5 stars and I don't give those out easily. Well earned.",
        "Already recommended it to three people. That says everything.",
        "10/10 experience. The kind of place that deserves to be packed every day."],
    4: ["Really solid place. Would recommend without hesitation.",
        "Good experience all round. Will be back."],
    3: ["Decent overall. A few things could be better but worth a visit."],
  }
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)] }

export function generateReview(name, rating, tags, isReturn) {
  const parts = []
  parts.push(pick(MATRIX.opening).replace('{name}', name))

  if (Math.random() > 0.5) {
    parts.push(pick(MATRIX.service))
    if (tags[0] && MATRIX.tagLines[tags[0]]) parts.push(pick(MATRIX.tagLines[tags[0]]))
    parts.push(pick(MATRIX.vibe))
  } else {
    parts.push(pick(MATRIX.quality))
    parts.push(pick(MATRIX.service))
    if (tags[1] && MATRIX.tagLines[tags[1]]) parts.push(pick(MATRIX.tagLines[tags[1]]))
  }

  if (isReturn) parts.push("Not my first time here — and that loyalty speaks for itself.")

  const closings = MATRIX.closing[rating] || MATRIX.closing[4]
  parts.push(pick(closings))
  return parts.join(' ')
}

// ── Discount Code ─────────────────────────────────────────────
export function generateCode(phone) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let code = ""
  for (let i = 0; i < 8; i++) {
    code += chars[(phone.charCodeAt(i % phone.length) * (i + 7) * 13) % chars.length]
  }
  return code.slice(0, 4) + "-" + code.slice(4)
}

export function getExpiry(days = 7) {
  const d = new Date()
  d.setDate(d.getDate() + (days || 7))
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
}

// ── Canvas Card Renderer ───────────────────────────────────────
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export function buildCardCanvas(bizName, emoji, discount, phone, code, expiry) {
  const W = 900, H = 520
  const cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const ctx = cv.getContext('2d')

  // Background
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#140e00'); bg.addColorStop(0.5, '#2a1a00'); bg.addColorStop(1, '#140e00')
  ctx.fillStyle = bg; rrect(ctx, 0, 0, W, H, 36); ctx.fill()

  // Gold border
  const bdr = ctx.createLinearGradient(0, 0, W, H)
  bdr.addColorStop(0, '#C9A84C'); bdr.addColorStop(0.35, '#F5D07A')
  bdr.addColorStop(0.65, '#E8B84B'); bdr.addColorStop(1, '#C9A84C')
  ctx.strokeStyle = bdr; ctx.lineWidth = 7
  rrect(ctx, 3.5, 3.5, W - 7, H - 7, 34); ctx.stroke()

  // Inner border
  ctx.strokeStyle = 'rgba(201,168,76,0.2)'; ctx.lineWidth = 1.5
  rrect(ctx, 16, 16, W - 32, H - 32, 26); ctx.stroke()

  // Dot grid
  ctx.fillStyle = 'rgba(245,208,122,0.045)'
  for (let x = 30; x < W; x += 26) for (let y = 30; y < H; y += 26) {
    ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill()
  }

  // Header
  ctx.font = '700 12px Arial'; ctx.fillStyle = '#C9A84C'
  ctx.fillText('✦  REWARD CARD  ✦', 48, 62)
  ctx.font = 'bold 34px Arial'; ctx.fillStyle = '#F5D07A'
  ctx.fillText(bizName, 48, 104)

  // Emoji badge
  ctx.fillStyle = 'rgba(201,168,76,0.13)'
  rrect(ctx, W - 132, 32, 92, 92, 20); ctx.fill()
  ctx.strokeStyle = 'rgba(201,168,76,0.35)'; ctx.lineWidth = 2
  rrect(ctx, W - 132, 32, 92, 92, 20); ctx.stroke()
  ctx.font = '46px serif'; ctx.fillText(emoji, W - 115, 92)

  // Divider
  const div = ctx.createLinearGradient(48, 0, W - 48, 0)
  div.addColorStop(0, 'transparent'); div.addColorStop(0.5, 'rgba(201,168,76,0.4)'); div.addColorStop(1, 'transparent')
  ctx.strokeStyle = div; ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(48, 124); ctx.lineTo(W - 48, 124); ctx.stroke()

  // Discount box
  ctx.fillStyle = 'rgba(201,168,76,0.09)'
  rrect(ctx, 48, 142, W - 96, 158, 22); ctx.fill()
  ctx.strokeStyle = 'rgba(201,168,76,0.22)'; ctx.lineWidth = 1.5
  rrect(ctx, 48, 142, W - 96, 158, 22); ctx.stroke()

  ctx.font = '600 11px Arial'; ctx.fillStyle = 'rgba(201,168,76,0.6)'
  ctx.textAlign = 'center'; ctx.fillText('YOUR EXCLUSIVE DISCOUNT', W / 2, 170)

  ctx.shadowColor = 'rgba(245,208,122,0.5)'; ctx.shadowBlur = 28
  ctx.font = 'bold 76px Arial'; ctx.fillStyle = '#F5D07A'
  ctx.fillText(discount, W / 2, 265); ctx.shadowBlur = 0

  ctx.font = '400 13px Arial'; ctx.fillStyle = 'rgba(201,168,76,0.5)'
  ctx.fillText('on your next visit', W / 2, 290); ctx.textAlign = 'left'

  // Code box
  ctx.fillStyle = 'rgba(0,0,0,0.38)'
  rrect(ctx, 48, 322, W - 96, 82, 18); ctx.fill()
  ctx.strokeStyle = 'rgba(201,168,76,0.3)'; ctx.lineWidth = 1.5; ctx.setLineDash([8, 6])
  rrect(ctx, 48, 322, W - 96, 82, 18); ctx.stroke(); ctx.setLineDash([])

  ctx.font = '600 11px Arial'; ctx.fillStyle = 'rgba(201,168,76,0.45)'; ctx.textAlign = 'center'
  ctx.fillText('DISCOUNT CODE', W / 2, 347)
  ctx.shadowColor = 'rgba(255,240,160,0.4)'; ctx.shadowBlur = 12
  ctx.font = "bold 38px 'Courier New',monospace"; ctx.fillStyle = '#FFF0A0'
  ctx.fillText(code, W / 2, 388); ctx.shadowBlur = 0; ctx.textAlign = 'left'

  // Footer
  const fy = 434
  ctx.strokeStyle = 'rgba(201,168,76,0.15)'; ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(48, fy); ctx.lineTo(W - 48, fy); ctx.stroke()

  const fmtPhone = '+91 ' + phone.replace(/(\d{3})(\d{4})(\d{3})/, '$1 $2 $3')
  ctx.font = '600 10px Arial'; ctx.fillStyle = 'rgba(201,168,76,0.4)'
  ctx.fillText('ISSUED TO', 48, fy + 22)
  ctx.font = '600 15px Arial'; ctx.fillStyle = 'rgba(245,208,122,0.75)'
  ctx.fillText(fmtPhone, 48, fy + 44)

  ctx.textAlign = 'right'
  ctx.font = '600 10px Arial'; ctx.fillStyle = 'rgba(201,168,76,0.4)'
  ctx.fillText('VALID TILL', W - 48, fy + 22)
  ctx.font = '600 15px Arial'; ctx.fillStyle = 'rgba(245,208,122,0.75)'
  ctx.fillText(expiry, W - 48, fy + 44)
  ctx.textAlign = 'left'

  // Corner stars
  ctx.font = '12px serif'; ctx.fillStyle = 'rgba(201,168,76,0.25)'
  ctx.fillText('★', 34, 34); ctx.fillText('★', W - 46, 34)
  ctx.fillText('★', 34, H - 22); ctx.fillText('★', W - 46, H - 22)

  return cv
}
