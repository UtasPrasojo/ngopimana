import { client } from '../lib/supabase'
import type { Analytics, CafeInput, PageResult } from '../types/cafe.types'
import { validateCafe, validateImage } from '../utils/validators'
export async function adminCafes(page = 1, search = '', active = ''): Promise<PageResult> {
  const { data, error } = await client().rpc('admin_cafes', {
    p_page: page,
    p_search: search,
    p_active: active,
  })
  if (error) throw error
  return data as unknown as PageResult
}
export async function analytics(): Promise<Analytics> {
  const { data, error } = await client().rpc('admin_analytics')
  if (error) throw error
  return data as unknown as Analytics
}
export async function saveCafe(input: CafeInput, id?: string) {
  const errors = validateCafe(input)
  if (errors.length) throw new Error(errors.join(' '))
  const { data, error } = await client().rpc('admin_save_cafe', { p_data: { ...input }, p_id: id })
  if (error) throw error
  return data
}
export async function uploadImage(file: File) {
  validateImage(file)
  const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.type]
  const path = `cafes/${crypto.randomUUID()}.${extension}`
  const { error } = await client()
    .storage.from('cafe-images')
    .upload(path, file, { contentType: file.type, upsert: false })
  if (error) throw error
  return path
}
export async function removeImage(path: string) {
  if (!path.startsWith('cafes/')) return
  const { error } = await client().storage.from('cafe-images').remove([path])
  if (error) throw error
}
