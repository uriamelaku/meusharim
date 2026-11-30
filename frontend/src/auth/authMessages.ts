import type { AuthError } from '@supabase/supabase-js'
import { tr } from '@/lib/i18n'

export const MIN_PASSWORD_LENGTH = 8

export const FAILED = tr({
  he: 'הפעולה לא הצליחה. בדקו את החיבור ונסו שוב.',
  en: 'Something went wrong. Check your connection and try again.',
})

const errorMessages: Record<string, string> = tr({
  he: {
    invalid_credentials: 'המייל או הסיסמה שגויים.',
    email_not_confirmed: 'צריך לאשר את המייל לפני ההתחברות. כדאי לבדוק את תיבת הדואר.',
    user_already_exists: 'כבר יש חשבון עם המייל הזה. אפשר פשוט להתחבר.',
    weak_password: 'הסיסמה חלשה מדי. צריך סיסמה ארוכה יותר.',
    over_email_send_rate_limit: 'נשלחו יותר מדי מיילים. אפשר לנסות שוב מאוחר יותר.',
    over_request_rate_limit: 'יותר מדי ניסיונות. אפשר לנסות שוב בעוד כמה דקות.',
    same_password: 'זו הסיסמה הנוכחית. צריך לבחור סיסמה אחרת.',
  },
  en: {
    invalid_credentials: 'Incorrect email or password.',
    email_not_confirmed: 'Please confirm your email before signing in. Check your inbox.',
    user_already_exists: 'There is already an account with this email. You can just sign in.',
    weak_password: 'This password is too weak. Please choose a longer one.',
    over_email_send_rate_limit: 'Too many emails were sent. Please try again later.',
    over_request_rate_limit: 'Too many attempts. Please try again in a few minutes.',
    same_password: 'This is your current password. Please choose a different one.',
  },
})

export function describeError(error: AuthError): string {
  return (error.code && errorMessages[error.code]) || FAILED
}

/** Validates a password being set (sign-up or reset). */
export function validateNewPassword(password: string): string | undefined {
  if (!password) return tr({ he: 'צריך למלא סיסמה.', en: 'Please enter your password.' })
  if (password.length < MIN_PASSWORD_LENGTH)
    return tr({
      he: `הסיסמה צריכה להכיל לפחות ${MIN_PASSWORD_LENGTH} תווים.`,
      en: `The password must have at least ${MIN_PASSWORD_LENGTH} characters.`,
    })
  return undefined
}
