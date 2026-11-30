// Authentication wrapper: keeps login concerns separate from workout tracking.
import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import './App.css'
import { supabase } from './supabase'
import Login from './Login'
import WorkoutApp from './WorkoutApp'
import { IconLogout } from './icons'

// App is the login gate. WorkoutApp is mounted only while a session exists.
// The backend remains responsible for checking the token and enforcing ownership.
export default function App() {
  // State holds the current login session and the progress/error messages for this screen.
  // Session | null means either a session object or no signed-in user.
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  // Subscribe when App mounts; the empty [] below means no dependency-triggered reruns.
  useEffect(() => {
    if (!supabase) return
    // INITIAL_SESSION restores saved login; later events handle login, logout,
    // and token refresh. Keep this callback synchronous.
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setIsLoading(false)
      setAuthError(null)
    })
    // Unsubscribe when this component is removed so listeners do not accumulate.
    return () => data.subscription.unsubscribe()
  }, [])

  // Log out in this browser. Other devices keep their own sessions.
  async function handleLogout() {
    // Guard against missing configuration and repeated clicks during a request.
    if (!supabase || isLoggingOut) return
    setIsLoggingOut(true)
    setAuthError(null)
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) throw error
      setSession(null)
    // A failure stays visible; finally re-enables the button after either outcome.
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Unable to log out.')
    } finally {
      setIsLoggingOut(false)
    }
  }

  // Early returns choose one screen: missing setup, loading, login, or the main app.
  if (!supabase) {
    return <main className="screen-message"><h1>Login setup needed</h1>
      <p className="muted">Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to frontend/.env,
        then restart the frontend. Use the public sb_publishable_ key.</p></main>
  }
  if (isLoading) return <main className="screen-message"><p className="status" role="status">Checking login…</p></main>
  if (!session) return <Login />

  // Two letters from the email stand in for a profile photo.
  const email = session.user.email ?? ''
  const initials = email.slice(0, 2).toUpperCase()

  return <>
    {/* Account header: avatar, greeting, signed-in email, and a log-out icon button. */}
    <header className="app-header">
      <span className="avatar" aria-hidden="true">{initials}</span>
      <div className="app-header-text">
        <span className="note">Welcome back</span>
        <span className="app-header-email">{email}</span>
      </div>
      <button type="button" className="icon-button" disabled={isLoggingOut} onClick={handleLogout}
        aria-label={isLoggingOut ? 'Logging out' : 'Log out'} title="Log out">
        <IconLogout />
      </button>
    </header>
    {authError && <p className="error" role="alert">{authError}</p>}
    {/* A different user ID creates a fresh WorkoutApp, clearing the previous user’s UI state. */}
    <WorkoutApp key={session.user.id} />
  </>
}
