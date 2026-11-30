import { useEffect, useState, type FormEvent } from 'react'
import { getSummary, updateWeeklyGoal, type Workout, type WorkoutSummary } from './api'
import { buildActivityDays, countWorkoutDays } from './activity'

type Props = {
  view?: 'dashboard' | 'activity'
  workouts: Workout[]
  isLoadingWorkouts: boolean
  workoutsError: string | null
  refreshKey: number
  onOpenWorkout: (id: number) => void
  isBusy: boolean
}

// This board combines workout dates with server-calculated totals and the profile goal.
export default function ActivityBoard({ workouts, isLoadingWorkouts, workoutsError,
  refreshKey, onOpenWorkout, isBusy, view = 'activity' }: Props) {
  const [summary, setSummary] = useState<WorkoutSummary | null>(null)
  const [summaryError, setSummaryError] = useState<string | null>(null)
  const [isLoadingSummary, setIsLoadingSummary] = useState(true)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [goal, setGoal] = useState('')
  const [isSavingGoal, setIsSavingGoal] = useState(false)
  const [goalError, setGoalError] = useState<string | null>(null)
  const [goalMessage, setGoalMessage] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)

  // Refetch after a workout/set is saved. Ignore responses after cleanup so stale
  // requests cannot overwrite a newer result or a different signed-in user's UI.
  useEffect(() => {
    let ignore = false
    // This effect synchronizes a new server request and its loading feedback.
    // oxlint-disable-next-line react/set-state-in-effect
    setIsLoadingSummary(true)
    setSummaryError(null)
    getSummary().then((data) => {
      if (ignore) return
      setSummary(data)
      setGoal(String(data.weekly_goal))
    }).catch((error) => {
      if (!ignore) setSummaryError(error instanceof Error ? error.message : 'Could not load statistics.')
    }).finally(() => {
      if (!ignore) setIsLoadingSummary(false)
    })
    return () => { ignore = true }
  }, [workouts, refreshKey, retry])

  const days = buildActivityDays()
  const counts = countWorkoutDays(workouts)
  const activeDays = days.filter((day) => !day.isFuture && counts[day.date]).length
  const selectedWorkouts = workouts.filter((workout) => workout.date === selectedDate)

  async function handleGoalSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSavingGoal) return
    const value = Number(goal)
    setGoalError(null)
    setGoalMessage(null)
    if (!Number.isInteger(value) || value < 1 || value > 7) {
      setGoalError('Choose a goal from 1 to 7 workouts per week.')
      return
    }
    setIsSavingGoal(true)
    try {
      await updateWeeklyGoal(value)
      setGoalMessage('Weekly goal saved.')
      setRetry((previous) => previous + 1)
    } catch (error) {
      setGoalError(error instanceof Error ? error.message : 'Could not save goal.')
    } finally {
      setIsSavingGoal(false)
    }
  }

  return (
    <section className="activity-board" aria-labelledby="activity-title">
      <div className="activity-heading">
        <div>
          <h2 id="activity-title">{view === 'activity' ? 'Your activity' : 'Your progress'}</h2>
          <p>{view === 'activity' ? '13 weeks of logged workouts. Select a day to see its sessions.' : 'Your weekly progress, streak, and personal bests in one place.'}</p>
        </div>
        {view === 'activity' && !isLoadingWorkouts && !workoutsError && <span>{activeDays} active days in this view</span>}
      </div>

      {/* Separate calendar and summary failures: one can still work without the other. */}
      {view === 'activity' && <>
      {isLoadingWorkouts ? <p role="status">Loading activity…</p> : workoutsError ? (
        <p className="save-error" role="alert">Activity unavailable: {workoutsError}</p>
      ) : <>
        <div className="activity-scroll">
          <div className="activity-calendar">
            <div className="activity-weekdays" aria-hidden="true">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span key={day}>{day}</span>)}
            </div>
            <div className="activity-squares" role="group" aria-label="Workout days, Sunday through Saturday in each column">
              {days.map((day) => {
                const count = counts[day.date] ?? 0
                const label = `${day.date}: ${count} logged workout${count === 1 ? '' : 's'}`
                return <button key={day.date} type="button"
                  className={`activity-square activity-level-${Math.min(count, 3)}`}
                  disabled={day.isFuture} title={day.isFuture ? `${day.date}: future day` : label}
                  aria-label={day.isFuture ? `${day.date}: future day` : label}
                  aria-pressed={selectedDate === day.date}
                  onClick={() => setSelectedDate(day.date)} />
              })}
            </div>
          </div>
        </div>
        <div className="activity-legend" aria-label="Color legend">
          <span>Workouts per day:</span>
          {[0, 1, 2, 3].map((count) => <span key={count}>
            <i className={`activity-square activity-level-${count}`} aria-hidden="true" />
            {count === 3 ? '3+' : count}
          </span>)}
        </div>
        {selectedDate && <div className="activity-day-detail" aria-live="polite">
          <h3>{selectedDate}</h3>
          {selectedWorkouts.length === 0 ? <p>No workouts logged this day.</p> : <ul>
            {selectedWorkouts.map((workout) => <li key={workout.id}>
              <button type="button" disabled={isBusy} onClick={() => onOpenWorkout(workout.id)}>
                Open {workout.name}
              </button>
            </li>)}
          </ul>}
        </div>}
      </>}

      </>}

      {view === 'dashboard' && <>
      {isLoadingSummary ? <p role="status">Updating statistics…</p> : summaryError ? (
        <div role="alert"><p className="save-error">Statistics unavailable: {summaryError}</p>
          <button type="button" onClick={() => setRetry((previous) => previous + 1)}>Retry statistics</button>
        </div>
      ) : summary && <>
        <div className="activity-stats">
          <div><span>Current streak</span><strong>{summary.current_streak_days} days</strong></div>
          <div><span>Weekly workouts</span><strong>{summary.workouts_this_week} / {summary.weekly_goal}</strong>
            <progress aria-label="Weekly workout goal" max={summary.weekly_goal}
              value={Math.min(summary.workouts_this_week, summary.weekly_goal)} />
            <span>{summary.weekly_goal_met ? 'Goal reached!' : 'Keep going'}</span>
          </div>
          <div><span>Sets this week</span><strong>{summary.sets_this_week}</strong></div>
          <div><span>Cardio this week</span><strong>{summary.cardio_minutes_this_week} min</strong></div>
        </div>
        <p className="activity-note">Week starts {summary.week_start}. Weekly totals and streaks use the server’s calendar.
          Streaks include yesterday if you have not logged a workout today.</p>
        <form className="activity-goal" onSubmit={handleGoalSave}>
          <label htmlFor="weekly-goal">Weekly workout goal</label>
          <input id="weekly-goal" type="number" min="1" max="7" step="1" required
            value={goal} disabled={isSavingGoal} onChange={(event) => {
              setGoal(event.target.value)
              setGoalMessage(null)
            }} />
          <button type="submit" disabled={isSavingGoal}>{isSavingGoal ? 'Saving…' : 'Save goal'}</button>
          {goalError && <p className="save-error" role="alert">{goalError}</p>}
          {goalMessage && <p role="status">{goalMessage}</p>}
        </form>
        <h3>Personal bests</h3>
        <p className="activity-note">Heaviest recorded weight per exercise; values use the units originally entered.</p>
        {summary.personal_bests.length === 0 ? <p>No weighted sets logged yet.</p> : (
          <ul className="activity-bests">{summary.personal_bests.map((best) => (
            <li key={best.exercise}><span>{best.exercise}</span><strong>{best.max_weight}</strong></li>
          ))}</ul>
        )}
      </>}
      </>}
    </section>
  )
}
