import CreateExercise from './CreateExercise'
import ActivityBoard from './ActivityBoard'
import { IconChevronRight, IconClose, IconDumbbell, IconClock } from './icons'
// Main workout screen: create sessions, browse history, and log strength/cardio sets.
import { useEffect, useState } from 'react'
import { createWorkout, addWorkoutSet, getWorkouts, getWorkout, getExercises, getProfile, type Workout, type WorkoutDetail, type Exercise, type WeightUnit} from './api'

// Mounted by App after login. State setters ask React to rerender with updated values.
function WorkoutApp() {
// Keep drafts and loaded workouts in this parent while switching between views.
const [activeTab, setActiveTab] = useState<'dashboard' | 'workouts' | 'activity'>('dashboard')
// New-workout form: name, visibility, save progress, and its own error message.
const [workoutName, setWorkoutName] = useState("")
const [isWorkoutFormOpen, setIsWorkoutFormOpen] = useState(false)
const [isSaving, setIsSaving] = useState(false)
const [saveError, setSaveError] = useState<string | null>(null)
// History list: server records plus loading/error states for the initial request.
const [workouts, setWorkouts] = useState<Workout[]>([])
const [isLoadingWorkouts, setIsLoadingWorkouts] = useState(true)
const [workoutsError, setWorkoutsError] = useState<string | null>(null)
// Open-workout details: full workout with sets, or null when nothing is open.
const [selectedWorkout, setSelectedWorkout] = useState<WorkoutDetail | null>(null)
const [isLoadingDetail, setIsLoadingDetail] = useState(false)
const [detailError, setDetailError] = useState<string | null>(null)
// Shared exercise choices. A <select> stores its selected value as a string.
const [exercises, setExercises] = useState<Exercise[]>([])
const [selectedExerciseId, setSelectedExerciseId] = useState('')
const [isLoadingExercises, setIsLoadingExercises] = useState(true)
const [exercisesError, setExercisesError] = useState<string | null>(null)
// Number inputs also store strings, allowing a blank field. Convert them on submission.
const [reps, setReps] = useState('')
const [weight, setWeight] = useState('')
const [duration, setDuration] = useState('')
const [isAddingSet, setIsAddingSet] = useState(false)
const [setError, setSetError] = useState<string | null>(null)
// Weight unit from the user's profile (lb or kg). 'lb' matches the backend default.
const [weightUnit, setWeightUnit] = useState<WeightUnit>('lb')
// Set saves change summary totals even when the workout history array stays the same.
const [summaryRefreshKey, setSummaryRefreshKey] = useState(0)

// Derived value: find the selected exercise rather than storing another copy in state.
const selectedExercise = exercises.find(
  (exercise) => exercise.id === Number(selectedExerciseId)
)

// Load history when this component mounts. then stores results, catch handles failure,
// and finally stops loading after either outcome. [] avoids rerunning on each input change.
useEffect(() => {
  getWorkouts()
    .then(setWorkouts)
    .catch((error) => {
      setWorkoutsError(
        error instanceof Error
          ? error.message
          : 'Could not load workouts.'
      )
    })
    .finally(() => setIsLoadingWorkouts(false))
}, [])
// Load the exercise catalog separately so its loading/error feedback stays independent.
useEffect (() => {
  getExercises()
    .then(setExercises)
    .catch((error) => {
      setExercisesError(
        error instanceof Error
          ? error.message
          : 'Could not load exercises.'
      )
    })
    .finally(() => setIsLoadingExercises(false))
}, [])

// Load the profile once for its weight unit. If it fails, keep showing 'lb' (the default).
useEffect(() => {
  getProfile()
    .then((profile) => setWeightUnit(profile.weight_unit))
    .catch(() => {})
}, [])

// Save a named workout and add the returned record to history without reloading the page.
async function handleSaveWorkout (){
  // || means OR; return exits early for duplicate submissions or blank names.
  if (isSaving || workoutName.trim() === '') return

  setIsSaving(true)
  setSaveError(null)

  try {
    const savedWorkout = await createWorkout(workoutName.trim())
    // Functional state update uses the latest list; ... copies its existing items after the new one.
    setWorkouts((previousWorkouts) => [
      savedWorkout,
      ...previousWorkouts,
    ])
    setWorkoutName('')
    setIsWorkoutFormOpen(false)
  } catch (error) {
    setSaveError(
      error instanceof Error
      ? error.message
      : 'Could not save workout. Please try again'
    )
  } finally {
    setIsSaving(false)
  }
}
// Clear the previous selection and inputs, then fetch this workout’s saved sets.
async function handleOpenWorkout(id: number) {
  setActiveTab('workouts')
  setIsLoadingDetail(true)
  setDetailError(null)
  setSelectedWorkout(null)
  setSelectedExerciseId('')
  setReps('')
  setWeight('')
  setDuration('')
  setSetError(null)
  
  try {
    const workout = await getWorkout(id)
    setSelectedWorkout(workout)
  } catch (error) {
    setDetailError(
      error instanceof Error
        ? error.message
        : 'Could not load this workout'
    )
  } finally {
    setIsLoadingDetail(false)
  }
}

// Validate the selected exercise’s inputs before POSTing a set to the open workout.
async function handleAddSet() {
  if (!selectedWorkout || !selectedExercise || isAddingSet) return

  setSetError(null)

  // Category determines which fields are required and which fields we send.
  const isStrength = selectedExercise.type === 'strength'
  const isCardio = selectedExercise.type === "cardio"

  // A missing exercise category cannot be logged with either supported form.
  if(!isStrength && !isCardio) {
    setSetError("This exercise needs a strength or cardio type")
    return
  }

  // Strength reps must be present, positive, and whole (for example, 8 rather than 8.5).
  if (
    isStrength &&
    (reps.trim() === '' ||
      !Number.isInteger(Number(reps)) ||
      Number(reps) <= 0)
  ) {
    setSetError("Enter a whole number of reps above zero.")
    return
  }

  // Blank weight is allowed; entered weight must be finite and nonnegative.
  if (
    isStrength &&
    weight.trim() !== '' &&
    (!Number.isFinite(Number(weight)) || Number(weight) < 0)
  ) {
    setSetError("Weight must be zero or more")
    return
  }

  // Cardio duration must be present and positive; decimals are allowed.
  if (
    isCardio &&
    (duration.trim() === '' ||
      !Number.isFinite(Number(duration)) ||
      Number(duration) <= 0)
    ) {
      setSetError("Enter a duration above zero")
      return
    }

    // Capture the ID before waiting so we can match the response to the right workout.
    const workoutId = selectedWorkout.id
    setIsAddingSet(true)

    try {
      // Send only the fields for this category. The spread below omits blank weight
      // entirely; an explicitly entered 0 is sent as zero instead of being treated as blank.
      const savedSet = await addWorkoutSet(
        workoutId, 
        isCardio
        ? {
          exercise_id: selectedExercise.id,
          duration_min: Number(duration), 
        }
        : {
          exercise_id: selectedExercise.id,
          reps: Number(reps), 
          ...(weight.trim() === ''
          ? {}
          : { weight: Number(weight) }),
        }
        )
        // Only append if this is still the same open workout. Object/array spreads
        // create new values rather than mutating React’s existing state.
        setSelectedWorkout((current) =>
          current?.id === workoutId
            ? {
                ...current,
                workout_sets: [...current.workout_sets, savedSet],
              }
            : current
        )
    
        // Clear numeric inputs only after success; failures keep the user’s entries.
        setSummaryRefreshKey((previous) => previous + 1)
        setReps('')
        setWeight('')
        setDuration('')
      } catch (error) {
        setSetError(
          error instanceof Error ? error.message : 'Could not save set.'
        )
      // Always restore the Add Set button after success or failure.
      } finally {
        setIsAddingSet(false)
      }
    }
// JSX describes the page. className connects elements to App.css selectors.
return (
    <main className="dashboard">
      {/* On desktop the greeting and the tabs sit side by side; on phones they stack.
          On the Overview tab this block becomes a photo banner. */}
      <div className={activeTab === 'dashboard' ? 'page-top page-top-banner' : 'page-top'}>
      {activeTab === 'dashboard' && (
        <a className="photo-credit" href="https://unsplash.com/photos/person-in-silhouette-at-gym-workout-DW0-xX3w6Lw"
          target="_blank" rel="noopener noreferrer">Photo: Ummano Dias / Unsplash</a>
      )}
      {/* Greeting and a one-line description of the current section. */}
      <header className="hero">
        <h1>{activeTab === 'dashboard'
          ? <>Keep moving, stay <span className="accent-text">consistent</span></>
          : activeTab === 'workouts'
            ? <>Your <span className="accent-text">workouts</span></>
            : <>Your <span className="accent-text">activity</span></>}</h1>
        <p className="muted">{activeTab === 'dashboard' ? 'Weekly totals and training records.' : activeTab === 'workouts' ? 'Manage sessions and record your sets.' : 'Your workout history by day.'}</p>
      </header>

      {/* Native navigation buttons work with keyboard Tab/Enter as well as clicks. */}
      <nav className="segmented" aria-label="Dashboard sections">
        {(['dashboard', 'workouts', 'activity'] as const).map((tab) => (
          <button key={tab} type="button" aria-current={activeTab === tab ? 'page' : undefined}
            onClick={() => setActiveTab(tab)}>
            {tab === 'dashboard' ? 'Overview' : tab === 'workouts' ? 'Workouts' : 'Activity'}
          </button>
        ))}
      </nav>
      </div>

      {/* Keep the board mounted so its selected day and goal draft survive navigation. */}
      <div hidden={activeTab === 'workouts'}>
        <ActivityBoard workouts={workouts} isLoadingWorkouts={isLoadingWorkouts}
          workoutsError={workoutsError} refreshKey={summaryRefreshKey}
          onOpenWorkout={handleOpenWorkout} isBusy={isLoadingDetail || isAddingSet}
          view={activeTab === 'activity' ? 'activity' : 'dashboard'} weightUnit={weightUnit} />
      </div>

      <div hidden={activeTab !== 'workouts'} aria-label="Workouts" className="workouts-layout">
      {/* Left on desktop: start a workout, the new-workout form, and the open workout. */}
      <div className="workouts-main stack">
      {/* The one primary action on this screen; hidden while the form or a workout is open. */}
      {!isWorkoutFormOpen && !selectedWorkout && !isLoadingDetail && (
        <button type="button" className="button-primary" onClick={() => setIsWorkoutFormOpen(true)}>
          Start workout
        </button>
      )}

      {/* && shows the form only when its state is true. */}
      {isWorkoutFormOpen && (
        <section className="card stack" aria-labelledby="new-workout-heading">
          <h2 id="new-workout-heading" className="section-title">New workout</h2>
          {/* Matching label/input IDs support clicking the label and assistive technology. */}
          <div className="field">
            <label htmlFor="workout-name">Workout name</label>
            <input
              id="workout-name"
              type="text"
              placeholder="For example, Push Day"
              value={workoutName}
              onChange={(event) => setWorkoutName(event.target.value)}
            />
          </div>
          {/* Display a save failure next to the form, instead of only in the console. */}
          {saveError && (
            <p className="error" role="alert">
              {saveError}
            </p>
          )}
          <div className="form-actions">
            <button
              type="button"
              className="button-primary"
              disabled={isSaving || workoutName.trim() === ''}
              onClick={handleSaveWorkout}
            >
              {isSaving ? 'Saving…' : 'Save workout'}
            </button>
            <button
              type="button"
              className="button-secondary"
              disabled={isSaving}
              onClick={() => {
                setIsWorkoutFormOpen(false)
                setWorkoutName('')
                setSaveError(null)
              }}
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* Ternary chain: choose loading, an error, workout details, or nothing (null). */}
      {isLoadingDetail ? (
        <p className="status" role="status">Loading workout…</p>
      ) : detailError ? (
        <p className="error" role="alert">
          {detailError}
        </p>
      ) : selectedWorkout ? (
        <section className="card stack" aria-labelledby="workout-detail-heading">
          <div className="detail-head">
            <div>
              <h2 id="workout-detail-heading">{selectedWorkout.name}</h2>
              <p className="muted">{selectedWorkout.date}</p>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="Close workout"
              title="Close workout"
              disabled={isAddingSet}
              onClick={() => setSelectedWorkout(null)}
            >
              <IconClose />
            </button>
          </div>

          <h3 className="section-title">Add a set</h3>

          {/* Keep exercise-loading errors separate from loading the workout itself. */}
          {isLoadingExercises ? (
            <p className="status">Loading exercises…</p>
          ) : exercisesError ? (
            <p className="error" role="alert">
              {exercisesError}
            </p>
          ) : exercises.length === 0 ? (
            <p className="muted">No exercises available yet.</p>
          ) : (
            <div className="stack">
              <div className="field">
                <label htmlFor="exercise">Exercise</label>
                <select
                  id="exercise"
                  value={selectedExerciseId}
                  disabled={isAddingSet}
                  onChange={(event) => {
                    setSelectedExerciseId(event.target.value)
                    setSetError(null)
                  }}
                >
                  <option value="">Choose an exercise</option>

                  {/* map creates one option per exercise; key gives React a stable identity. */}
                  {exercises.map((exercise) => (
                    <option key={exercise.id} value={exercise.id}>
                      {exercise.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* ?. safely reads the category when no exercise has been selected yet. */}
              {selectedExercise?.type === 'strength' && (
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="set-reps">Reps</label>
                    <input
                      id="set-reps"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      value={reps}
                      onChange={(event) => setReps(event.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="set-weight">Weight in {weightUnit} (optional)</label>
                    <input
                      id="set-weight"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={weight}
                      onChange={(event) => setWeight(event.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* Show minutes instead of reps/weight for cardio exercises. */}
              {selectedExercise?.type === 'cardio' && (
                <div className="field">
                  <label htmlFor="set-duration">Duration (minutes)</label>
                  <input
                    id="set-duration"
                    type="number"
                    inputMode="decimal"
                    min="0.1"
                    step="any"
                    value={duration}
                    onChange={(event) => setDuration(event.target.value)}
                  />
                </div>
              )}
            </div>
          )}

          <CreateExercise onCreated={(exercise) => {
            setExercises((current) => [...current.filter((item) => item.id !== exercise.id), exercise]
              .sort((a, b) => a.name.localeCompare(b.name)))
            setSelectedExerciseId(String(exercise.id))
            setExercisesError(null)
            setReps('')
            setWeight('')
            setDuration('')
            setSetError(null)
          }} />

          {/* These messages belong to adding a set, not creating the overall workout. */}
          {setError && (
            <p className="error" role="alert">
              {setError}
            </p>
          )}

          <button
            type="button"
            className="button-primary"
            disabled={isAddingSet || !selectedExercise}
            onClick={handleAddSet}
          >
            {isAddingSet ? 'Saving…' : 'Add set'}
          </button>

          <hr className="divider" />

          <h3 className="section-title">Logged sets</h3>

          {/* An empty array needs an explanation; otherwise map the saved sets into rows. */}
          {selectedWorkout.workout_sets.length === 0 ? (
            <p className="muted">No sets logged yet.</p>
          ) : (
            <ul className="row-list">
              {selectedWorkout.workout_sets.map((set, index) => (
                <li key={set.id} className="row">
                  <span className="icon-chip">
                    {set.duration_min !== null ? <IconClock /> : <IconDumbbell />}
                  </span>
                  <span className="row-main">
                    {/* ?? supplies a fallback only when the name is null or undefined. */}
                    <span className="row-title">{set.exercises?.name ?? 'Unknown exercise'}</span>
                    {/* Check against null so a recorded weight of zero can still be displayed. */}
                    <span className="row-subtitle">
                      {[
                        set.reps !== null ? `${set.reps} reps` : null,
                        // A weight of 0 means a bodyweight set (e.g. pull-ups).
                        set.weight !== null ? (set.weight === 0 ? 'bodyweight' : `${set.weight} ${weightUnit}`) : null,
                        set.duration_min !== null ? `${set.duration_min} min` : null,
                      ].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className="row-value">#{index + 1}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        // Desktop only: fill the empty column until a workout is opened.
        !isWorkoutFormOpen && !isLoadingDetail && (
          <p className="muted desktop-only empty-panel">Open a workout from your history to log sets.</p>
        )
      )}
      </div>

      {/* Right on desktop: the full workout history. */}
      <section className="workouts-side stack" aria-labelledby="history-heading">
        <h2 id="history-heading" className="section-title">Workout history</h2>

        {/* Four views: loading, failure, empty history, or the workout rows. */}
        {isLoadingWorkouts ? (
          <p className="status">Loading workouts…</p>
        ) : workoutsError ? (
          <p className="error" role="alert">
            {workoutsError}
          </p>
        ) : workouts.length === 0 ? (
          <div className="stack-sm">
            <p className="muted">No workouts yet.</p>
            <button type="button" className="button-link" onClick={() => setIsWorkoutFormOpen(true)}>
              Start your first workout
            </button>
          </div>
        ) : (
          <ul className="row-list">
            {/* Each row passes its own workout ID. Disable switching while requests run. */}
            {workouts.map((workout) => (
              <li key={workout.id}>
                <button
                  type="button"
                  className="row"
                  disabled={isLoadingDetail || isAddingSet}
                  onClick={() => handleOpenWorkout(workout.id)}
                  aria-label={`Open ${workout.name}, ${workout.date}`}
                >
                  <span className="icon-chip"><IconDumbbell /></span>
                  <span className="row-main">
                    <span className="row-title">{workout.name}</span>
                    <span className="row-subtitle">{workout.date}</span>
                  </span>
                  <span className="row-end"><IconChevronRight /></span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>
    </main>
  )
}

export default WorkoutApp
