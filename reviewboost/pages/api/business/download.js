import { checkDownload, markDownload } from '../../../lib/db'
import { withErrorHandling } from '../../../lib/server'

export default withErrorHandling(async function handler(req, res) {
  if (req.method === 'GET') {
    const { businessId, phone } = req.query
    const used = await checkDownload(businessId, phone)
    return res.status(200).json({ used })
  }

  if (req.method === 'POST') {
    const { businessId, phone } = req.body
    await markDownload(businessId, phone)
    return res.status(200).json({ ok: true })
  }

  return res.status(405).end()
})
