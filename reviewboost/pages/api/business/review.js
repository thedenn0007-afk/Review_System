import { appendReview } from '../../../lib/db'
import { apiError, withErrorHandling } from '../../../lib/server'

export default withErrorHandling(async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { businessId, rating, tags, reviewText, phone } = req.body

  if (!businessId || !rating || !reviewText) {
    return res.status(400).json({ error: 'Missing fields' })
  }

  const review = {
    id: Date.now().toString(),
    rating,
    tags: tags || [],
    text: reviewText,
    phone: phone ? phone.replace(/(\d{3})(\d{4})(\d{3})/, '$1****$3') : 'Anonymous',
    raw_phone: phone || '',
    created_at: new Date().toISOString(),
  }

  const { error } = await appendReview(businessId, review)
  if (error) return apiError(res, 500, error)

  return res.status(200).json({ ok: true })
})
