export type Category = 'top' | 'bottom' | 'shoes' | 'outerwear' | 'dress'
export type Style = 'casual' | 'formal' | 'deportivo' | 'playa' | 'noche'
export type Mannequin = 'male' | 'female'

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'top', label: 'Superiores' },
  { id: 'bottom', label: 'Pantalones' },
  { id: 'dress', label: 'Vestidos' },
  { id: 'outerwear', label: 'Abrigos' },
  { id: 'shoes', label: 'Calzado' },
]

export const CATEGORY_SINGULAR: Record<Category, string> = {
  top: 'Superior',
  bottom: 'Pantalón',
  dress: 'Vestido',
  outerwear: 'Abrigo',
  shoes: 'Calzado',
}

export const STYLES: { id: Style; label: string }[] = [
  { id: 'casual', label: 'Casual' },
  { id: 'formal', label: 'Formal' },
  { id: 'deportivo', label: 'Deportivo' },
  { id: 'playa', label: 'Playa' },
  { id: 'noche', label: 'Noche' },
]

export const STYLE_LABEL: Record<Style, string> = Object.fromEntries(
  STYLES.map((s) => [s.id, s.label]),
) as Record<Style, string>

export interface Garment {
  id: string
  user_id: string
  category: Category
  color_hex: string
  color_name: string
  styles: Style[]
  tags: string[]
  image_path: string
  available: boolean
  created_at: string
  /** URL firmada, resuelta en cliente */
  url?: string
}

export interface Outfit {
  id: string
  garment_ids: string[]
  occasion: Style | null
  favorite: boolean
  created_at: string
}

export interface WearEntry {
  id: string
  outfit_id: string | null
  garment_ids: string[]
  worn_on: string
}

export interface Profile {
  id: string
  display_name: string | null
  mannequin: Mannequin
}
