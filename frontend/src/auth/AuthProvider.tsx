import { type ReactNode, useEffect, useState } from 'react'
import { openedFromRecoveryLink, supabase } from '@/supabase'
import { AuthContext, type AuthState } from './useAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    session: null,
    isLoading: true,
    isRecovering: openedFromRecoveryLink,
  })

  useEffect(() => {
    // onAuthStateChange also fires INITIAL_SESSION, so it covers the first load.
    // Recovery ends once the new password is saved (USER_UPDATED) or on sign-out.
    const { data } = supabase.auth.onAuthStateChange((event, session) =>
      setState((previous) => ({
        session,
        isLoading: false,
        isRecovering:
          event === 'PASSWORD_RECOVERY' ||
          (previous.isRecovering && event !== 'USER_UPDATED' && event !== 'SIGNED_OUT'),
      })),
    )
    return () => data.subscription.unsubscribe()
  }, [])

  return <AuthContext value={state}>{children}</AuthContext>
}
