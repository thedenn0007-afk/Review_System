export function requireEnv(name) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`)
  }
  return value
}

export function apiError(res, status, error) {
  const message = error instanceof Error ? error.message : String(error)
  return res.status(status).json({ error: message })
}

export function withErrorHandling(handler) {
  return async function wrapped(req, res) {
    try {
      return await handler(req, res)
    } catch (error) {
      console.error(error)
      return apiError(res, 500, error)
    }
  }
}

export function generateRecoveryCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return `${code.slice(0, 4)}-${code.slice(4)}`
}

export async function readJsonResponse(res) {
  const text = await res.text()
  let data = null

  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { error: text.slice(0, 200) }
    }
  }

  if (!res.ok) {
    throw new Error(data?.error || `Request failed with ${res.status}`)
  }

  return data
}
