// Supabase handles browser authentication; workout data still goes through our Express backend.
import { createClient } from '@supabase/supabase-js'

// Vite exposes VITE_ variables to the browser; these must contain public settings only.
// ?.trim() removes surrounding spaces if the variable exists.
const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

// Reject missing settings, example values, and keys without the publishable prefix.
// Boolean(...) turns the combined checks into true or false. This is a setup check,
// not proof that a key is valid; Supabase checks real requests.
const isConfigured = Boolean(
  url && /^https?:\/\//.test(url) && !url.includes('your-project-id') &&
  key?.startsWith('sb_publishable_') && !key.includes('your-publishable-key')
)

// Never initialize a browser client with a backend secret key.
// Create one shared client for login and session storage. If setup is incomplete,
// return null so App can show instructions instead of crashing. The ! assertions
// tell TypeScript the preceding checks have established that url and key exist.
export const supabase = isConfigured ? createClient(url!, key!) : null
