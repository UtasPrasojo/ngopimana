import { createClient } from '@supabase/supabase-js'
import { resolveMaps, validateSubmission, emptySubmission, type SubmissionInput } from '../_shared/submission-validation.ts'
import { sanitizePhoto } from '../_shared/photo-validation.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' }
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: cors })
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method === 'GET') return json({ captchaConfigured: !!Deno.env.get('TURNSTILE_SECRET_KEY') })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'))[0] as string
    const publicKey = Deno.env.get('SUPABASE_ANON_KEY') || Object.values(JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}'))[0] as string
    const authorization = req.headers.get('authorization') || ''
    if (!authorization.startsWith('Bearer ')) return json({ error: 'Silakan masuk dengan email terverifikasi.' }, 401)
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data: auth, error: authError } = await admin.auth.getUser(authorization.slice(7))
    if (authError || !auth.user || auth.user.is_anonymous || !auth.user.email_confirmed_at) return json({ error: 'Email terverifikasi diperlukan.' }, 401)
    const actor = auth.user.id
    const user = createClient(url, publicKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } })
    if (req.headers.get('content-type')?.includes('application/json')) {
      const { data: allowed, error: roleError } = await user.rpc('is_admin')
      if (roleError || !allowed) return json({ error: 'Administrator required' }, 403)
      const payload = await req.json()
      if (!uuid(payload.id) || !['approve','reject','request_changes'].includes(payload.action)) return json({ error: 'Aksi tidak valid' }, 400)
      const { data, error } = await user.rpc('review_submission', { p_id: payload.id, p_action: payload.action, p_feedback: payload.feedback || '', p_slug: payload.slug || '' })
      if (error) throw error
      return json({ cafe_id: data })
    }
    const secret = Deno.env.get('TURNSTILE_SECRET_KEY')
    if (!secret) return json({ error: 'Pengajuan belum dibuka: administrator perlu mengatur CAPTCHA server.' }, 503)
    // Bound the stream, including clients omitting or forging Content-Length.
    const reader = req.body?.getReader()
    if (!reader) return json({ error: 'Form kosong' }, 400)
    const chunks: Uint8Array[] = []; let total = 0
    while (true) {
      const { done, value } = await reader.read(); if (done) break
      total += value.length
      if (total > 4 * 1024 * 1024 + 100_000) { await reader.cancel(); return json({ error: 'Form terlalu besar' }, 413) }
      chunks.push(value)
    }
    const body = new Uint8Array(total); let cursor = 0
    for (const chunk of chunks) { body.set(chunk,cursor); cursor += chunk.length }
    const form = await new Response(body, { headers: { 'Content-Type': req.headers.get('content-type') || '' } }).formData()
    const captcha = form.get('captcha')
    if (typeof captcha !== 'string' || !captcha || captcha.length > 2048) throw new Error('Selesaikan CAPTCHA terlebih dahulu')
    const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret, response: captcha }), signal: AbortSignal.timeout(8000) }).then(r => r.json())
    if (!verification.success) throw new Error('CAPTCHA tidak valid atau kedaluwarsa')
    const raw = JSON.parse(String(form.get('data')))
    const input = Object.fromEntries(Object.keys(emptySubmission()).map(k => [k, raw[k]])) as unknown as SubmissionInput
    const errors = validateSubmission(input)
    if (errors.length) throw new Error(errors.join(' '))
    const identity = await resolveMaps(input.maps_url)
    const request = form.get('request_id'), revision = form.get('revision_id')
    if (!uuid(request) || (revision && !uuid(revision))) throw new Error('Request ID tidak valid')
    const { data: reserved, error: reserveError } = await admin.rpc('reserve_submission', { p_user: actor, p_request: request, p_data: { ...input, ...identity }, p_revision: revision || null })
    if (reserveError) throw reserveError
    if (reserved.status !== 'uploading') return json({ id: reserved.id })
    const hashes: string[] = []
    for (const slot of ['front','interior']) {
      const file = form.get(slot)
      if (!(file instanceof File)) throw new Error('Dua foto wajib diunggah')
      const sanitized = await sanitizePhoto(new Uint8Array(await file.arrayBuffer()),file.type)
      if (hashes.includes(sanitized.hash)) throw new Error('Foto depan dan area kedai harus berbeda')
      hashes.push(sanitized.hash)
      const path = `${actor}/${request}/${slot}.jpg`
      const { error } = await admin.storage.from('cafe-submissions').upload(path,sanitized.bytes,{ contentType: 'image/jpeg', upsert: false })
      if (error) {
        // Safe retries cannot replace bytes after a concurrent request has validated them.
        const existing = await admin.storage.from('cafe-submissions').download(path)
        if (existing.error || !existing.data) throw error
        const digest = await crypto.subtle.digest('SHA-256', await existing.data.arrayBuffer())
        const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('')
        if (hash !== sanitized.hash) throw new Error('Foto request ini berbeda. Muat ulang untuk pengajuan baru.')
      }
    }
    const { data, error } = await admin.rpc('finalize_submission', { p_user: actor, p_request: request, p_front_hash: hashes[0], p_interior_hash: hashes[1] })
    if (error) throw error
    return json({ id: data })
  } catch (error) {
    const message = error instanceof Error ? error.message : (error as { message?: string })?.message || 'Pengajuan gagal. Silakan coba lagi.'
    return json({ error: message },400)
  }
})
