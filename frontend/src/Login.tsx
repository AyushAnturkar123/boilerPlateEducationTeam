// Shared email/password screen for existing users and new accounts.
import { useState, type FormEvent } from 'react'
import { supabase } from './supabase'
import { IconPulse } from './icons'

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
    <main className="auth-layout">
      {/* Gym photo: above the form on phones, beside it on desktop. alt="" because it's decorative. */}
      <figure className="auth-photo">
        <img src="/images/login-gym.jpg" alt="" />
        <figcaption className="photo-credit">
          Photo: <a href="https://unsplash.com/photos/exercise-equipments-in-grayscale-photography-U2q73PfHFpM"
            target="_blank" rel="noopener noreferrer">Brett Jordan / Unsplash</a>
        </figcaption>
      </figure>
      <div className="auth-screen">
      {/* App mark: small green icon plus the app name. */}
      <div className="brand">
        <span className="icon-chip"><IconPulse /></span>
        <span className="brand-name">Training log</span>
      </div>
      <div className="auth-intro">
        <h1>{isSignUp ? 'Create your account' : <>Let’s get <span className="accent-text">moving</span></>}</h1>
        <p className="muted">{isSignUp ? 'Start tracking workouts, sets, and streaks.' : 'Log in to keep your training on track.'}</p>
      </div>
      {/* Submitting via the button or Enter calls handleSubmit. */}
      <form className="stack" onSubmit={handleSubmit}>
        {/* htmlFor matches the input ID. value/onChange keep inputs connected to state. */}
        <div className="field">
          <label htmlFor="login-email">Email</label>
          <input id="login-email" type="email" autoComplete="email" required placeholder="you@example.com"
            value={email} onChange={(event) => setEmail(event.target.value)} disabled={isBusy} />
        </div>
        <div className="field">
          <label htmlFor="login-password">Password</label>
          <input id="login-password" type="password" required
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            value={password} onChange={(event) => setPassword(event.target.value)} disabled={isBusy} />
        </div>
        {/* && renders feedback only when it exists; alert/status help screen readers. */}
        {error && <p className="error" role="alert">{error}</p>}
        {message && <p className="status" role="status">{message}</p>}
        <button className="button-primary" type="submit" disabled={isBusy}>
          {isBusy ? 'Please wait…' : isSignUp ? 'Sign up' : 'Log in'}
        </button>
        {/* Switch modes without submitting; clear feedback and the password for a fresh attempt. */}
        <div className="auth-switch">
          <span className="muted">{isSignUp ? 'Already have an account?' : 'New here?'}</span>
          <button className="button-link" type="button" disabled={isBusy} onClick={() => {
            setIsSignUp(!isSignUp)
            setError(null)
            setMessage(null)
            setPassword('')
          }}>
            {isSignUp ? 'Log in' : 'Create an account'}
          </button>
        </div>
      </form>
      </div>
    </main>
  )
}
