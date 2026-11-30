import { AlertCircle, Eye, EyeOff, Loader2, MailCheck, Users } from 'lucide-react'
import { type FormEvent, type ReactNode, useId, useState } from 'react'
import { RingsMark, Wordmark } from '@/components/RingsMark'
import { LanguageToggle } from '@/components/LanguageToggle'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { hasPendingInvitation } from '@/household/pendingInvitation'
import {
  describeError,
  FAILED,
  MIN_PASSWORD_LENGTH,
  validateNewPassword,
} from '@/auth/authMessages'
import { tr } from '@/lib/i18n'
import { openedFromFailedAuthLink, supabase } from '@/supabase'

type Mode = 'signIn' | 'signUp'

// The same loose check browsers apply to type="email"; Supabase has the final word.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const TAGLINE = tr({
  he: 'התקציב של שניכם, במקום אחד.',
  en: 'Your shared budget, in one place.',
})

/** The sign-in screen frame: brand panel on desktop and a centered card. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[1.1fr_1fr]">
      <BrandPanel />
      <main className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-10">
        <LanguageToggle className="absolute end-4 top-4" />
        <div className="mb-8 flex flex-col items-center gap-3 text-center lg:hidden">
          <Wordmark />
          <p className="font-heading text-xl text-muted-foreground">{TAGLINE}</p>
        </div>
        <div className="w-full max-w-sm rounded-3xl border bg-card p-6 shadow-xl shadow-primary/5 sm:p-8">
          {children}
        </div>
      </main>
    </div>
  )
}

export function AuthPage() {
  const invited = hasPendingInvitation()
  // Set while the "forgot password" form is open, prefilled with the typed email.
  const [resetEmail, setResetEmail] = useState<string | null>(null)

  if (resetEmail !== null) {
    return (
      <AuthLayout>
        <ForgotPasswordForm initialEmail={resetEmail} onBack={() => setResetEmail(null)} />
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      {openedFromFailedAuthLink && (
        <FormAlert
          kind="error"
          message={tr({
            he: 'הקישור מהמייל כבר לא תקף. אפשר לבקש קישור חדש.',
            en: 'The link from the email is no longer valid. You can request a new one.',
          })}
          className="mb-5"
        />
      )}
      {invited && (
        <Alert className="mb-5 border-brass/40 bg-accent text-accent-foreground">
          <Users aria-hidden />
          <AlertDescription className="text-accent-foreground">
            {tr({
              he: 'הוזמנת להצטרף לבית משותף. כדי להמשיך, צריך להירשם או להתחבר.',
              en: "You've been invited to join a shared household. To continue, sign up or sign in.",
            })}
          </AlertDescription>
        </Alert>
      )}
      {/* Someone opening an invitation link most likely has no account yet. */}
      <Tabs defaultValue={invited ? 'signUp' : 'signIn'}>
        <TabsList className="h-11 w-full rounded-xl">
          <TabsTrigger value="signIn" className="rounded-lg text-base">
            {tr({ he: 'התחברות', en: 'Sign in' })}
          </TabsTrigger>
          <TabsTrigger value="signUp" className="rounded-lg text-base">
            {tr({ he: 'הרשמה', en: 'Sign up' })}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="signIn" className="pt-4">
          <CredentialsForm mode="signIn" onForgotPassword={setResetEmail} />
        </TabsContent>
        <TabsContent value="signUp" className="pt-4">
          <CredentialsForm mode="signUp" />
        </TabsContent>
      </Tabs>
    </AuthLayout>
  )
}

function BrandPanel() {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex">
      <span className="inline-flex items-center gap-2.5">
        <RingsMark className="h-7" firstRing="#ffffff" />
        <span className="font-heading text-2xl font-semibold">
          {tr({ he: 'מאושרים', en: 'Meusharim' })}
        </span>
      </span>
      <div className="relative z-10 max-w-md">
        <h1 className="font-heading text-5xl leading-tight font-semibold text-balance">{TAGLINE}</h1>
        <p className="mt-5 text-lg leading-relaxed text-primary-foreground/75">
          {tr({
            he: 'הכנסות, הוצאות ותקציב חודשי – משותף, שקוף ופשוט לשניכם.',
            en: 'Income, expenses and a monthly budget – shared, clear and simple for both of you.',
          })}
        </p>
      </div>
      <RingsMark
        className="pointer-events-none absolute -end-32 -top-28 h-[28rem] opacity-15"
        firstRing="#ffffff"
      />
    </aside>
  )
}

function validateEmail(email: string): string | undefined {
  if (!email) return tr({ he: 'צריך למלא מייל.', en: 'Please enter your email.' })
  if (!EMAIL_PATTERN.test(email))
    return tr({ he: 'כתובת המייל לא תקינה.', en: 'This email address is invalid.' })
  return undefined
}

function CredentialsForm({
  mode,
  onForgotPassword,
}: {
  mode: Mode
  onForgotPassword?: (email: string) => void
}) {
  const isSignIn = mode === 'signIn'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const trimmedEmail = email.trim()
  const emailError = validateEmail(trimmedEmail)
  const passwordError = !isSignIn
    ? validateNewPassword(password)
    : !password
      ? tr({ he: 'צריך למלא סיסמה.', en: 'Please enter your password.' })
      : undefined

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (emailError || passwordError) return
    setSubmitting(true)
    setError(null)
    setNotice(null)
    try {
      if (isSignIn) {
        const { error } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password })
        if (error) setError(describeError(error))
        return
      }
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: { emailRedirectTo: window.location.origin },
      })
      if (error) setError(describeError(error))
      // No session means Supabase requires email confirmation first.
      else if (!data.session) {
        setNotice(
          tr({
            he: 'שלחנו מייל אישור. אחרי שמאשרים אותו, אפשר להתחבר.',
            en: "We've sent you a confirmation email. Once you confirm it, you can sign in.",
          }),
        )
      }
    } catch {
      setError(FAILED)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <EmailField value={email} onChange={setEmail} error={submitted ? emailError : undefined} />
      <div className="flex flex-col gap-2">
        <PasswordField
          isNew={!isSignIn}
          value={password}
          onChange={setPassword}
          error={submitted ? passwordError : undefined}
        />
        {onForgotPassword && (
          <button
            type="button"
            onClick={() => onForgotPassword(trimmedEmail)}
            className="self-start rounded text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {tr({ he: 'שכחתי סיסמה', en: 'Forgot password?' })}
          </button>
        )}
      </div>
      {error && <FormAlert kind="error" message={error} />}
      {notice && <FormAlert kind="notice" message={notice} />}
      <SubmitButton submitting={submitting}>
        {isSignIn
          ? submitting
            ? tr({ he: 'מתחברים…', en: 'Signing in…' })
            : tr({ he: 'התחברות', en: 'Sign in' })
          : submitting
            ? tr({ he: 'יוצרים חשבון…', en: 'Creating account…' })
            : tr({ he: 'יצירת חשבון', en: 'Create account' })}
      </SubmitButton>
    </form>
  )
}

function ForgotPasswordForm({ initialEmail, onBack }: { initialEmail: string; onBack: () => void }) {
  const [email, setEmail] = useState(initialEmail)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const trimmedEmail = email.trim()
  const emailError = validateEmail(trimmedEmail)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (emailError) return
    setSubmitting(true)
    setError(null)
    try {
      // The link signs the user in and fires PASSWORD_RECOVERY, which opens the new password screen.
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: window.location.origin,
      })
      if (error) setError(describeError(error))
      else setSent(true)
    } catch {
      setError(FAILED)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-heading text-2xl font-semibold">
          {tr({ he: 'איפוס סיסמה', en: 'Reset password' })}
        </h2>
        <p className="text-sm text-muted-foreground">
          {tr({
            he: 'נשלח קישור למייל, ודרכו אפשר לבחור סיסמה חדשה.',
            en: "We'll email you a link for choosing a new password.",
          })}
        </p>
      </div>
      <EmailField value={email} onChange={setEmail} error={submitted ? emailError : undefined} />
      {error && <FormAlert kind="error" message={error} />}
      {/* Supabase does not reveal whether an account exists, so neither do we. */}
      {sent && (
        <FormAlert
          kind="notice"
          message={tr({
            he: 'אם יש חשבון עם המייל הזה, שלחנו אליו קישור לאיפוס הסיסמה. כדאי לבדוק גם בספאם.',
            en: "If there's an account with this email, we've sent it a password reset link. Check your spam folder too.",
          })}
        />
      )}
      <SubmitButton submitting={submitting}>
        {submitting
          ? tr({ he: 'שולחים…', en: 'Sending…' })
          : sent
            ? tr({ he: 'שליחה חוזרת', en: 'Send again' })
            : tr({ he: 'שליחת קישור', en: 'Send link' })}
      </SubmitButton>
      <Button type="button" variant="ghost" onClick={onBack}>
        {tr({ he: 'חזרה להתחברות', en: 'Back to sign in' })}
      </Button>
    </form>
  )
}

function EmailField({
  value,
  onChange,
  error,
}: {
  value: string
  onChange: (value: string) => void
  error?: string
}) {
  const fieldId = useId()
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={fieldId}>{tr({ he: 'מייל', en: 'Email' })}</Label>
      <Input
        id={fieldId}
        type="email"
        inputMode="email"
        dir="ltr"
        autoComplete="email"
        placeholder="name@example.com"
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && (
        <p id={`${fieldId}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

/** A password input with a show/hide toggle. `isNew` marks a password being chosen. */
export function PasswordField({
  isNew,
  value,
  onChange,
  error,
  label = tr({ he: 'סיסמה', en: 'Password' }),
}: {
  isNew: boolean
  value: string
  onChange: (value: string) => void
  error?: string
  label?: string
}) {
  const fieldId = useId()
  const [shown, setShown] = useState(false)
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={fieldId}>{label}</Label>
      <div className="relative">
        <Input
          id={fieldId}
          type={shown ? 'text' : 'password'}
          dir="ltr"
          autoComplete={isNew ? 'new-password' : 'current-password'}
          minLength={isNew ? MIN_PASSWORD_LENGTH : undefined}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error || isNew ? `${fieldId}-hint` : undefined}
          className="pe-12"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          onClick={() => setShown((current) => !current)}
          aria-label={
            shown
              ? tr({ he: 'הסתרת הסיסמה', en: 'Hide password' })
              : tr({ he: 'הצגת הסיסמה', en: 'Show password' })
          }
          aria-pressed={shown}
          className="absolute inset-y-0 end-0 flex w-11 items-center justify-center rounded-e-xl text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {shown ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </div>
      {error ? (
        <p id={`${fieldId}-hint`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : (
        isNew && (
          <p id={`${fieldId}-hint`} className="text-sm text-muted-foreground">
            {tr({
              he: `לפחות ${MIN_PASSWORD_LENGTH} תווים.`,
              en: `At least ${MIN_PASSWORD_LENGTH} characters.`,
            })}
          </p>
        )
      )}
    </div>
  )
}

export function FormAlert({
  kind,
  message,
  className,
}: {
  kind: 'error' | 'notice'
  message: string
  className?: string
}) {
  return kind === 'error' ? (
    <Alert variant="destructive" className={className}>
      <AlertCircle aria-hidden />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  ) : (
    <Alert role="status" className={className}>
      <MailCheck aria-hidden />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

export function SubmitButton({ submitting, children }: { submitting: boolean; children: ReactNode }) {
  return (
    <Button type="submit" size="lg" className="w-full" disabled={submitting}>
      {submitting && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </Button>
  )
}
