import { client, demoMode } from '../lib/supabase'
import type { ProposalPage, SubmissionInput, DuplicateCafe } from '../types/submission.types'
export async function proposals(page = 1, admin = false, status = ''): Promise<ProposalPage> {
  if (demoMode) return { items: [], total: 0 }
  const { data, error } = await client().rpc('list_submissions', {
    p_page: page,
    p_admin: admin,
    p_status: status,
  })
  if (error) throw error
  return data as unknown as ProposalPage
}
async function invoke(body: FormData | Record<string, string>) {
  const { data, error } = await client().functions.invoke('cafe-submissions', { body })
  if (error) {
    if ('context' in error && error.context instanceof Response) {
      const details = (await error.context.json().catch(() => null)) as { error?: string } | null
      if (details?.error) throw new Error(details.error)
    }
    throw error
  }
  if (data?.error) throw new Error(data.error)
  return data as { id?: string; cafe_id?: string }
}
export async function submissionReady(): Promise<boolean> {
  if (demoMode) return false
  const { data, error } = await client().functions.invoke('cafe-submissions', { method: 'GET' })
  if (error) throw error
  return data?.captchaConfigured === true
}
export async function submitProposal(
  input: SubmissionInput,
  front: File,
  interior: File,
  captcha: string,
  request: string,
  revision?: string,
) {
  const form = new FormData()
  form.set('data', JSON.stringify(input))
  form.set('front', front)
  form.set('interior', interior)
  form.set('captcha', captcha)
  form.set('request_id', request)
  if (revision) form.set('revision_id', revision)
  return invoke(form)
}
export function reviewProposal(id: string, action: string, feedback: string, slug: string) {
  return invoke({ id, action, feedback, slug })
}
export async function proposalPhotos(front: string | null, interior: string | null) {
  return Promise.all(
    [front, interior].map(async (path) => {
      if (!path) return ''
      const { data, error } = await client()
        .storage.from('cafe-submissions')
        .createSignedUrl(path, 600)
      if (error) throw error
      return data.signedUrl
    }),
  )
}
export async function duplicates(
  input: SubmissionInput & { maps_key?: string },
): Promise<DuplicateCafe[]> {
  const { data, error } = await client().rpc('submission_duplicates', {
    p_name: input.name,
    p_district: input.district,
    p_latitude: input.latitude ?? 0,
    p_longitude: input.longitude ?? 0,
    p_maps_key: input.maps_key ?? '',
  })
  if (error) throw error
  return data as unknown as DuplicateCafe[]
}
