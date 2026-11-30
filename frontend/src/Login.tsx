// Shared email/password screen for existing users and new accounts.
import { useState, type FormEvent } from 'react'
import { supabase } from './supabase'

export default function Login() {
  // State remembers the form mode, typed values, pending request, and feedback.
  // Password stays in form state until cleared; never print it or send it to the backend.
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  // Both login and signup use the same form; isSignUp selects the Supabase operation.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Stop the browser’s normal form submission from refreshing the whole page.
    event.preventDefault()
    if (!supabase || isBusy) return
    setIsBusy(true)
    setError(null)
    setMessage(null)
    try {
      // Trim the email, but preserve the password exactly as the user typed it.
      const credentials = { email: email.trim(), password }
      // condition ? first : second chooses signup or login. await waits for its response.
      const { data, error } = isSignUp
        ? await supabase.auth.signUp(credentials)
        : await supabase.auth.signInWithPassword(credentials)
      // Supabase returns errors as data; throw sends failures to our catch block.
      if (error) throw error
      setPassword('')
      // Signup may require email confirmation before a login session can be created.
      // Successful login/session changes are picked up by App’s auth listener.
      if (isSignUp && !data.session) {
        setMessage('Check your email to confirm your account, then return here to log in.')
        setIsSignUp(false)
      }
    // instanceof Error lets TypeScript safely read error.message; otherwise use a fallback.
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to sign in. Please try again.')
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <main className="dashboard auth-page">
      <section className="workout-form auth-card">
        <p className="greeting">Let’s get moving</p>
        <h1>{isSignUp ? 'Create your account' : 'Log in'}</h1>
        {/* Submitting via the button or Enter calls handleSubmit. */}
        <form onSubmit={handleSubmit}>
          {/* htmlFor matches the input ID. value/onChange keep inputs connected to state. */}
          <label htmlFor="login-email">Email</label>
          <input id="login-email" type="email" autoComplete="email" required
            value={email} onChange={(event) => setEmail(event.target.value)} disabled={isBusy} />
          <label htmlFor="login-password">Password</label>
          <input id="login-password" type="password" required
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            value={password} onChange={(event) => setPassword(event.target.value)} disabled={isBusy} />
          {/* && renders feedback only when it exists; alert/status help screen readers. */}
          {error && <p className="save-error" role="alert">{error}</p>}
          {message && <p role="status">{message}</p>}
          <button type="submit" disabled={isBusy}>
            {isBusy ? 'Please wait…' : isSignUp ? 'Sign up' : 'Log in'}
          </button>
          {/* Switch modes without submitting; clear feedback and the password for a fresh attempt. */}
          <button type="button" disabled={isBusy} onClick={() => {
            setIsSignUp(!isSignUp)
            setError(null)
            setMessage(null)
            setPassword('')
          }}>
            {isSignUp ? 'Already have an account? Log in' : 'Create an account'}
          </button>
        </form>
      </section>
    </main>
  )
}
