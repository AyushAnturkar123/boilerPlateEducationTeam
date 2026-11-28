// Base URL of the backend. Set VITE_API_URL in .env (local) or in Vercel settings (deployed).
export const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export type Example = {
  id: number;
  title: string;
  created_at: string;
};

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return undefined as T;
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
export type Workout = {
  id: number
  name: string
  date: string
  notes: string | null
  created_at: string
}

export function createWorkout(name: string){
  return request<Workout>('/api/workouts', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
}