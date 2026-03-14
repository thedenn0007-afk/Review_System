import { createClient } from '@supabase/supabase-js'
import { requireEnv } from './server'

function getSupabase() {
  const supabaseUrl = requireEnv('NEXT_PUBLIC_SUPABASE_URL')
  const supabaseAnonKey = requireEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY')
  return createClient(supabaseUrl, supabaseAnonKey)
}

function getSupabaseAdmin() {
  const supabaseUrl = requireEnv('NEXT_PUBLIC_SUPABASE_URL')
  const supabaseAnonKey = requireEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY')
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  return createClient(supabaseUrl, supabaseServiceRoleKey || supabaseAnonKey)
}

export default getSupabase

// ── Helpers ──────────────────────────────────────────────────

export async function getBusiness(id) {
  const { data, error } = await getSupabaseAdmin()
    .from('businesses')
    .select('*')
    .eq('id', id)
    .single()
  if (error) return null
  return data
}

export async function createBusiness(fields) {
  const { data, error } = await getSupabaseAdmin()
    .from('businesses')
    .insert([fields])
    .select()
    .single()
  return { data, error }
}

export async function updateBusiness(id, fields) {
  const { error } = await getSupabaseAdmin()
    .from('businesses')
    .update(fields)
    .eq('id', id)
  return { error }
}

export async function getPublicBusiness(id) {
  const { data, error } = await getSupabase()
    .from('businesses')
    .select('id,name,emoji,discount,expiry_days,google_url,owner_phone')
    .eq('id', id)
    .single()
  if (error) return null
  return data
}

export async function findBusinessesByOwnerPhone(phone) {
  const { data, error } = await getSupabaseAdmin()
    .from('businesses')
    .select('id,name,emoji')
    .eq('owner_phone', phone)
    .order('created_at', { ascending: true })

  if (error) return { data: null, error }
  return { data: data || [], error: null }
}

export function sanitizeBusinessForOwner(business) {
  if (!business) return null

  const {
    pin,
    downloads,
    ...safeBusiness
  } = business

  return safeBusiness
}

export function normalizeRecoveryCode(code) {
  return String(code || '').trim().toUpperCase()
}

export async function appendReview(id, review) {
  // Fetch current reviews then append — simple, no triggers needed
  const biz = await getBusiness(id)
  if (!biz) return { error: 'Not found' }
  const updated = [review, ...(biz.reviews || [])].slice(0, 500) // cap at 500
  return updateBusiness(id, { reviews: updated })
}

export async function checkDownload(businessId, phone) {
  const biz = await getBusiness(businessId)
  if (!biz) return false
  const downloads = biz.downloads || []
  return downloads.includes(phone)
}

export async function markDownload(businessId, phone) {
  const biz = await getBusiness(businessId)
  if (!biz) return
  const downloads = biz.downloads || []
  if (!downloads.includes(phone)) {
    await updateBusiness(businessId, { downloads: [...downloads, phone] })
  }
}

// Simple slug generator from business name
export function makeSlug(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 30)
    + '-' + Math.random().toString(36).slice(2, 6)
}

// Hash PIN (simple, no bcrypt needed for 4-digit)
export function hashPin(pin) {
  let h = 0
  const s = pin + 'rb_salt_2024'
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(31, h) + s.charCodeAt(i) | 0
  }
  return Math.abs(h).toString(36)
}
