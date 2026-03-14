import { getBusiness, hashPin, updateBusiness } from '../../../lib/db'
import { apiError, withErrorHandling } from '../../../lib/server'

export default withErrorHandling(async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { businessId, pin, name, emoji, discount, expiryDays, googleUrl, ownerPhone } = req.body

  const business = await getBusiness(businessId)
  if (!business) return res.status(404).json({ error: 'Not found' })
  if (business.pin !== hashPin(pin)) return res.status(401).json({ error: 'Wrong PIN' })

  const { error } = await updateBusiness(businessId, {
    name,
    emoji,
    discount,
    expiry_days: parseInt(expiryDays, 10) || 7,
    google_url: googleUrl,
    owner_phone: ownerPhone,
  })

  if (error) return apiError(res, 500, error.message)
  return res.status(200).json({ ok: true })
})
