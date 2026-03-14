import { createBusiness, hashPin, makeSlug } from '../../../lib/db'
import { apiError, generateRecoveryCode, withErrorHandling } from '../../../lib/server'

export default withErrorHandling(async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { name, emoji, ownerPhone, pin, discount, expiryDays, googleUrl } = req.body

  if (!name || !ownerPhone || !pin || pin.length !== 4) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  const recoveryCode = generateRecoveryCode()
  const payload = {
    name: name.trim(),
    emoji: emoji || '🏪',
    owner_phone: ownerPhone.trim(),
    pin: hashPin(pin),
    discount: discount || '15% OFF',
    expiry_days: parseInt(expiryDays, 10) || 7,
    google_url: googleUrl || '',
    reviews: [],
    downloads: [],
    recovery_code: recoveryCode,
    created_at: new Date().toISOString(),
  }

  const { data, error } = await createBusiness({
    id: makeSlug(name),
    ...payload,
  })

  if (error) {
    if (error.code === '23505') {
      const retry = await createBusiness({
        id: makeSlug(name),
        ...payload,
      })
      if (retry.error) return apiError(res, 500, retry.error.message)
      return res.status(200).json({ id: retry.data.id, recoveryCode })
    }

    return apiError(res, 500, error.message)
  }

  return res.status(200).json({ id: data.id, recoveryCode })
})
