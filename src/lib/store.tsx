import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import * as db from './data'
import type { Garment, Outfit, Profile, WearEntry } from './types'

interface Store {
  session: Session | null
  ready: boolean
  profile: Profile | null
  garments: Garment[]
  outfits: Outfit[]
  wear: WearEntry[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  setProfile: (p: Profile) => void
  byId: Map<string, Garment>
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [garments, setGarments] = useState<Garment[]>([])
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [wear, setWear] = useState<WearEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [p, g, o, w] = await Promise.all([db.getProfile(), db.listGarments(), db.listOutfits(), db.listWear()])
      setProfile(p)
      setGarments(g)
      setOutfits(o)
      setWear(w)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  const userId = session?.user.id
  useEffect(() => {
    if (userId) void refresh()
    else {
      setProfile(null)
      setGarments([])
      setOutfits([])
      setWear([])
    }
  }, [userId, refresh])

  const byId = useMemo(() => new Map(garments.map((g) => [g.id, g])), [garments])

  return (
    <Ctx.Provider
      value={{ session, ready, profile, garments, outfits, wear, loading, error, refresh, setProfile, byId }}
    >
      {children}
    </Ctx.Provider>
  )
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore fuera de StoreProvider')
  return s
}
