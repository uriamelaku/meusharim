import { createClient } from '@supabase/supabase-js'

// Read before createClient, which consumes the auth redirect and clears the URL fragment.
const authRedirect = new URLSearchParams(window.location.hash.slice(1))
/** The page was opened from a password reset email. */
export const openedFromRecoveryLink = authRedirect.get('type') === 'recovery'
/** The page was opened from an email link that Supabase rejected (e.g. expired or used). */
export const openedFromFailedAuthLink = authRedirect.has('error_code')

// Used only for authentication. All app data goes through the FastAPI backend.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)
