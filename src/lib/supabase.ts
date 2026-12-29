import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const publicKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY

export let isSupabaseConfigured = Boolean(url && publicKey)
export let supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, publicKey!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null

// TIKORA embeds this standalone Marketplace app and injects its account-scoped
// Supabase proxy. That preserves the active TIKORA account switcher and shared
// sign-in/sign-out behavior without creating a second browser auth session.
export function setMarketplaceSupabaseClient(client: SupabaseClient | null) {
  if (!client) return
  supabase = client
  isSupabaseConfigured = true
}
