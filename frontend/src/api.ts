// API layer: components call these helpers instead of repeating fetch and token logic.
import { supabase } from './supabase';

// Base URL of the backend. Set VITE_API_URL in .env (local) or in Vercel settings (deployed).
export const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Legacy starter-item shape and helpers are kept for the original example endpoint.
// Types describe expected data for TypeScript; they do not validate server responses at runtime.
export type Example = {
  id: number;
  title: string;
  created_at: string;
};

// Shared request helper: T is the expected response type chosen by each caller.
// RequestInit describes optional fetch settings such as method, headers, and body.
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  // Preserve custom headers, then supply JSON and authentication headers consistently.
  const headers = new Headers(options?.headers);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (supabase) {
    // Read the current session on every request so refreshed access tokens are used.
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (data.session) {
      // Bearer identifies the token scheme. The backend derives user identity from this token.
      headers.set('Authorization', `Bearer ${data.session.access_token}`);
    }
  }
  // Spread caller options first, then use our merged headers so auth is not overwritten.
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  // 401 means login is missing/invalid. Signing out triggers App to hide the workout UI.
  if (res.status === 401) {
    await supabase?.auth.signOut({ scope: 'local' });
    throw new Error('Your session has expired. Please log in again.');
  }
  // 204 means success with no response body, so do not try to parse JSON.
  if (res.status === 204) return undefined as T;
  // fetch does not throw for HTTP error statuses; check ok and use the backend message.
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`);
  return data;
}

export function getExamples() {
  return request<Example[]>('/api/example');
}

export function createExample(title: string) {
  return request<Example>('/api/example', {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
}
// Basic workout fields returned by the backend; dates arrive as strings.
export type Workout = {
  id: number
  name: string
  date: string
  notes: string | null
  created_at: string
}

// POST creates a workout. JSON.stringify converts the object into request-body text.
// Never send user_id: the authenticated backend supplies ownership.
export function createWorkout(name: string){
  return request<Workout>('/api/workouts', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
}

// GET retrieves the logged-in user’s workouts for the history list.
// Backticks and ${id} insert the selected ID into the request URL.
export function getWorkouts() {
  return request<Workout[]>('/api/workouts')
}

// A logged set includes its exercise. null means a value is absent, not zero.
// Strength uses reps/optional weight; cardio uses duration_min.
export type WorkoutSet = {
  id: number
  reps: number | null
  weight: number | null
  duration_min: number | null
  exercises: {
    id: number
    name: string
    type: string | null
  } | null
}

// & combines basic workout fields with the related sets returned by the details route.
export type WorkoutDetail = Workout & {
  workout_sets:WorkoutSet[]
}

export function getWorkout(id: number) {
  return request<WorkoutDetail>(`/api/workouts/${id}`)
}

// Union types restrict exercise categories to these strings or null.
export type Exercise = {
  id: number
  name: string
  muscle_group: string | null
  type: 'strength' | 'cardio' | null
}

// The shared exercise catalog is public on the backend, though a session token may be attached.
export function getExercises() {
  return request<Exercise[]>('/api/exercises')
}

// A ? after a field name makes it optional when sending a new set.
export type NewSet = {
  exercise_id: number
  reps?: number
  weight?: number
  duration_min?: number
}

// Save one set under a particular workout; the backend checks ownership and input values.
export function addWorkoutSet(workoutId: number, set: NewSet) {
  return request<WorkoutSet>(`/api/workouts/${workoutId}/sets`, {
    method: 'POST',
    body: JSON.stringify(set),
  })
}
// Dashboard statistics are calculated by the backend for the signed-in user.
export type WorkoutSummary = {
  week_start: string
  workouts_this_week: number
  weekly_goal: number
  weekly_goal_met: boolean
  sets_this_week: number
  cardio_minutes_this_week: number
  current_streak_days: number
  personal_bests: { exercise: string; max_weight: number }[]
}

export function getSummary() {
  return request<WorkoutSummary>('/api/summary')
}

// Only send the field being edited; the backend supplies the authenticated user ID.
// The user's settings. The backend returns defaults (lb, goal 3) if none were ever saved.
export type WeightUnit = 'lb' | 'kg'
export type Profile = {
  user_id: string
  display_name: string | null
  body_weight: number | null
  weight_unit: WeightUnit
  weekly_goal: number
  updated_at: string | null
}

export function getProfile() {
  return request<Profile>('/api/profile')
}

export function updateWeeklyGoal(weekly_goal: number) {
  return request<{ weekly_goal: number }>('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify({ weekly_goal }),
  })
}

// Exercises are shared catalog entries. Creating one requires a logged-in session.
export function createExercise(exercise: {
  name: string
  type: 'strength' | 'cardio'
  muscle_group?: string
}) {
  return request<Exercise>('/api/exercises', {
    method: 'POST',
    body: JSON.stringify(exercise),
  })
}
