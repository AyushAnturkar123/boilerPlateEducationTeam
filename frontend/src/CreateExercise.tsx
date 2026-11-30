import { useState, type FormEvent } from 'react'
import { createExercise, type Exercise } from './api'

// A small independent form keeps exercise creation separate from logging a set.
export default function CreateExercise({ onCreated }: { onCreated: (exercise: Exercise) => void }) {
  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState('')
  const [type, setType] = useState<'strength' | 'cardio'>('strength')
  const [muscleGroup, setMuscleGroup] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSaving || !name.trim()) return
    setIsSaving(true)
    setError(null)
    try {
      const exercise = await createExercise({
        name: name.trim(), type,
        ...(muscleGroup.trim() ? { muscle_group: muscleGroup.trim() } : {}),
      })
      onCreated(exercise)
      setName('')
      setMuscleGroup('')
      setType('strength')
      setIsOpen(false)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not create exercise.')
    } finally {
      setIsSaving(false)
    }
  }

  if (!isOpen) return <button className="button-link" type="button" onClick={() => setIsOpen(true)}>
    + Create a new exercise
  </button>

  return <form className="card stack" onSubmit={handleSubmit} aria-labelledby="new-exercise-heading">
    <div className="stack-sm">
      <h3 id="new-exercise-heading" className="section-title">Create exercise</h3>
      <p className="note">New exercises are added to the shared catalog and are available to all users.</p>
    </div>
    <div className="field">
      <label htmlFor="new-exercise-name">Exercise name</label>
      <input id="new-exercise-name" required value={name} disabled={isSaving}
        placeholder="e.g. Bulgarian split squat" onChange={(event) => setName(event.target.value)} />
    </div>
    <div className="field">
      <label htmlFor="new-exercise-type">Type</label>
      <select id="new-exercise-type" value={type} disabled={isSaving}
        onChange={(event) => setType(event.target.value as 'strength' | 'cardio')}>
        <option value="strength">Strength — reps and weight</option>
        <option value="cardio">Cardio — duration</option>
      </select>
    </div>
    <div className="field">
      <label htmlFor="new-exercise-muscle">Muscle group (optional)</label>
      <input id="new-exercise-muscle" value={muscleGroup} disabled={isSaving}
        placeholder="e.g. Legs" onChange={(event) => setMuscleGroup(event.target.value)} />
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="form-actions">
      <button className="button-primary" type="submit" disabled={isSaving || !name.trim()}>
        {isSaving ? 'Saving…' : 'Create and select'}
      </button>
      <button className="button-secondary" type="button" disabled={isSaving} onClick={() => {
        setIsOpen(false)
        setName('')
        setMuscleGroup('')
        setError(null)
        setType('strength')
      }}>Cancel</button>
    </div>
  </form>
}
