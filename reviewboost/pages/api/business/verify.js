import { getBusiness, hashPin, sanitizeBusinessForOwner } from '../../../lib/db'
import { withErrorHandling } from '../../../lib/server'

export default withErrorHandling(async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { businessId, pin } = req.body
  if (!businessId || !pin) return res.status(400).json({ error: 'Missing fields' })

  const business = await getBusiness(businessId)
  if (!business) return res.status(404).json({ error: 'Not found' })

  if (business.pin !== hashPin(pin)) {
    return res.status(401).json({ error: 'Wrong PIN' })
  }

  return res.status(200).json({
    ok: true,
    business: sanitizeBusinessForOwner(business),
  })
})
