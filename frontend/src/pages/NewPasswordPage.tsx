import { type FormEvent, useState } from 'react'
import { describeError, FAILED, validateNewPassword } from '@/auth/authMessages'
import { tr } from '@/lib/i18n'
import { AuthLayout, FormAlert, PasswordField, SubmitButton } from '@/pages/AuthPage'
import { supabase } from '@/supabase'

/**
 * Shown after opening a password reset link. Saving fires USER_UPDATED, which ends
 * the recovery state and lets the app open normally.
 */
export function NewPasswordPage() {
  const [password, setPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const passwordError = validateNewPassword(password)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (passwordError) return
    setSubmitting(true)
    setError(null)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) setError(describeError(error))
    } catch {
      setError(FAILED)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h2 className="font-heading text-2xl font-semibold">
            {tr({ he: 'בחירת סיסמה חדשה', en: 'Choose a new password' })}
          </h2>
          <p className="text-sm text-muted-foreground">
            {tr({
              he: 'אחרי השמירה, הכניסה תהיה עם הסיסמה החדשה.',
              en: "After saving, you'll sign in with the new password.",
            })}
          </p>
        </div>
        <PasswordField
          isNew
          label={tr({ he: 'סיסמה חדשה', en: 'New password' })}
          value={password}
          onChange={setPassword}
          error={submitted ? passwordError : undefined}
        />
        {error && <FormAlert kind="error" message={error} />}
        <SubmitButton submitting={submitting}>
          {submitting
            ? tr({ he: 'שומרים…', en: 'Saving…' })
            : tr({ he: 'שמירת הסיסמה', en: 'Save password' })}
        </SubmitButton>
      </form>
    </AuthLayout>
  )
}
