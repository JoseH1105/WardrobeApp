import { supabase } from './supabase'
import type { Garment, Mannequin, Outfit, Profile, Style, WearEntry } from './types'

const BUCKET = 'garments'

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

async function uid() {
  const { data } = await supabase.auth.getSession()
  const id = data.session?.user.id
  if (!id) throw new Error('Sesión expirada')
  return id
}

// ===== Perfil =====
export async function getProfile(): Promise<Profile> {
  const id = await uid()
  const p = check(await supabase.from('profiles').select('*').eq('id', id).maybeSingle())
  if (p) return p as Profile
  return check(await supabase.from('profiles').insert({ id }).select().single()) as Profile
}

export async function setMannequin(mannequin: Mannequin) {
  check(await supabase.from('profiles').update({ mannequin }).eq('id', await uid()))
}

// ===== Prendas =====
const urlCache = new Map<string, { url: string; exp: number }>()

async function attachUrls(list: Garment[]): Promise<Garment[]> {
  const now = Date.now()
  const missing = list.filter((g) => (urlCache.get(g.image_path)?.exp ?? 0) < now).map((g) => g.image_path)
  if (missing.length) {
    const signed = check(await supabase.storage.from(BUCKET).createSignedUrls(missing, 60 * 60 * 24))
    for (const s of signed ?? []) if (s.signedUrl && s.path) urlCache.set(s.path, { url: s.signedUrl, exp: now + 23 * 3600e3 })
  }
  return list.map((g) => ({ ...g, url: urlCache.get(g.image_path)?.url }))
}

export async function listGarments(): Promise<Garment[]> {
  const rows = check(await supabase.from('garments').select('*').order('created_at', { ascending: false })) as Garment[]
  return attachUrls(rows)
}

export interface NewGarment {
  blob: Blob
  category: Garment['category']
  color_hex: string
  color_name: string
  styles: Style[]
  tags: string[]
}

export async function createGarment(g: NewGarment): Promise<void> {
  const user = await uid()
  const ext = g.blob.type === 'image/webp' ? 'webp' : 'png'
  const path = `${user}/${crypto.randomUUID()}.${ext}`
  check(await supabase.storage.from(BUCKET).upload(path, g.blob, { contentType: g.blob.type, cacheControl: '31536000' }))
  const { blob: _b, ...fields } = g
  void _b
  check(await supabase.from('garments').insert({ ...fields, image_path: path }))
}

export async function updateGarment(id: string, patch: Partial<Pick<Garment, 'category' | 'color_hex' | 'color_name' | 'styles' | 'tags' | 'available'>>) {
  check(await supabase.from('garments').update(patch).eq('id', id))
}

export async function deleteGarment(g: Garment) {
  check(await supabase.from('garments').delete().eq('id', g.id))
  await supabase.storage.from(BUCKET).remove([g.image_path])
}

// ===== Outfits =====
export async function listOutfits(): Promise<Outfit[]> {
  return check(await supabase.from('outfits').select('*').order('created_at', { ascending: false })) as Outfit[]
}

export async function saveOutfit(garment_ids: string[], occasion: Style | null, favorite: boolean): Promise<Outfit> {
  return check(await supabase.from('outfits').insert({ garment_ids, occasion, favorite }).select().single()) as Outfit
}

export async function setFavorite(id: string, favorite: boolean) {
  check(await supabase.from('outfits').update({ favorite }).eq('id', id))
}

export async function deleteOutfit(id: string) {
  check(await supabase.from('outfits').delete().eq('id', id))
}

// ===== Historial =====
export async function listWear(limit = 60): Promise<WearEntry[]> {
  return check(
    await supabase.from('wear_log').select('*').order('worn_on', { ascending: false }).limit(limit),
  ) as WearEntry[]
}

export async function logWear(garment_ids: string[], outfit_id: string | null) {
  const d = new Date()
  const worn_on = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  check(await supabase.from('wear_log').insert({ garment_ids, outfit_id, worn_on }))
}

/** id de prenda -> días desde el último uso */
export function lastWornMap(entries: WearEntry[]): Map<string, number> {
  const m = new Map<string, number>()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (const e of entries) {
    const days = Math.round((today.getTime() - new Date(e.worn_on + 'T00:00:00').getTime()) / 86400e3)
    for (const id of e.garment_ids) if (!m.has(id) || m.get(id)! > days) m.set(id, days)
  }
  return m
}
