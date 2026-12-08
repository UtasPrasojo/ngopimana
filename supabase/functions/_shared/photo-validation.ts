// Kept runtime-neutral so the exact production sanitizer is also exercised by Vitest.
import { Image } from 'imagescript'
export async function sanitizePhoto(bytes: Uint8Array, mime: string) {
  if (!bytes.length || bytes.length > 2 * 1024 * 1024) throw new Error('Setiap foto maksimal 2 MB.')
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v)
  const webp =
    new TextDecoder().decode(bytes.slice(0, 4)) === 'RIFF' &&
    new TextDecoder().decode(bytes.slice(8, 12)) === 'WEBP'
  if (!(
    (jpeg && mime === 'image/jpeg') ||
    (png && mime === 'image/png') ||
    (webp && mime === 'image/webp')
  ))
    throw new Error('Isi file harus sesuai format JPEG, PNG, atau WebP.')
  const image = await Image.decode(bytes, { maxPixels: 8_000_000 })
  if (image.width < 400 || image.height < 300) throw new Error('Foto minimal 400 × 300 piksel.')
  if (image.width > 1600 || image.height > 1600)
    image.resize({ width: 1600, height: 1600, fit: 'inside' })
  // Copy only decoded pixels into a fresh image: no EXIF, GPS, profiles or original metadata.
  const clean = new Image(image.width, image.height)
  clean.bitmap = new Uint8Array(image.bitmap)
  const output = await clean.encodeJPEG({ quality: 82 })
  if (output.length > 2 * 1024 * 1024) throw new Error('Foto terlalu besar setelah diproses.')
  const digest = await crypto.subtle.digest('SHA-256', output)
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  return { bytes: output, hash }
}
