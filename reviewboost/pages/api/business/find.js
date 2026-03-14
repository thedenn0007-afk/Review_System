import { findBusinessesByOwnerPhone } from '../../../lib/db'
import { apiError, withErrorHandling } from '../../../lib/server'

export default withErrorHandling(async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { phone } = req.body
  if (!phone || !/^\d{10}$/.test(phone)) {
    return res.status(400).json({ error: 'Invalid number' })
  }

  const { data, error } = await findBusinessesByOwnerPhone(phone)
  if (error) return apiError(res, 500, error.message)
  if (!data || data.length === 0) {
    return res.status(404).json({ error: 'No business found with that number' })
  }

  return res.status(200).json({ businesses: data })
})
