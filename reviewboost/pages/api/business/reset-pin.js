import { getBusiness, hashPin, normalizeRecoveryCode, updateBusiness } from '../../../lib/db'
import { withErrorHandling } from '../../../lib/server'

export default withErrorHandling(async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { businessId, recoveryCode, newPin } = req.body

  if (!businessId || !recoveryCode || !newPin) {
    return res.status(400).json({ error: 'Missing fields' })
  }

  if (!/^\d{4}$/.test(newPin)) {
    return res.status(400).json({ error: 'PIN must be exactly 4 digits' })
  }

  const business = await getBusiness(businessId)
  if (!business) return res.status(404).json({ error: 'Not found' })

  if (normalizeRecoveryCode(business.recovery_code) !== normalizeRecoveryCode(recoveryCode)) {
    return res.status(401).json({ error: 'Invalid recovery code' })
  }

  const { error } = await updateBusiness(businessId, { pin: hashPin(newPin) })
  if (error) return res.status(500).json({ error: error.message })

  return res.status(200).json({ ok: true })
})
