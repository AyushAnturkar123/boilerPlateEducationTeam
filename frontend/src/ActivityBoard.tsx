import { useEffect, useState, type FormEvent } from 'react'
import { getSummary, updateWeeklyGoal, type Workout, type WorkoutSummary, type WeightUnit } from './api'
import { buildActivityDays, countWorkoutDays, friendlyDate, longestStreak, weekdayCounts, workoutMix } from './activity'
import { IconCalendar, IconDumbbell, IconFlame, IconLayers, IconTrophy } from './icons'

// Line chart of workouts per week, drawn with plain SVG (no chart library).
// weeks[0] is the oldest week; the last value is the current week.
// The SVG stretches to any card width (preserveAspectRatio="none") at a fixed height,
// so text and the highlighted point are plain HTML and never get stretched.
function WeeklyChart({ weeks }: { weeks: number[] }) {
  const width = 320
  const height = 100
  const top = 8 // small gap above the highest point
  const max = Math.max(1, ...weeks)
  // Turn each week's count into an (x, y) point inside the chart box.
  const points = weeks.map((count, index) => ({
    x: (index / (weeks.length - 1)) * width,
    y: height - (count / max) * (height - top),
  }))
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  // The area is the line closed down to the baseline, filled with a faint green.
  const area = `${line} L${width} ${height} L0 ${height} Z`
  const last = points[points.length - 1]
  const lastCount = weeks[weeks.length - 1]
  return (
    <figure className="chart" role="img"
      aria-label={`Workouts per week for the last ${weeks.length} weeks: ${weeks.join(', ')}. This week: ${lastCount}.`}>
      <div className="chart-plot">
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <line className="chart-grid" x1="0" y1={height} x2={width} y2={height} vectorEffect="non-scaling-stroke" />
          <path className="chart-area" d={area} />
          <path className="chart-line" d={line} vectorEffect="non-scaling-stroke" />
        </svg>
        {/* Glowing point on the current week, positioned in % so it stays round. */}
        <span className="chart-point" aria-hidden="true"
          style={{ left: `${(last.x / width) * 100}%`, top: `${(last.y / height) * 100}%` }} />
      </div>
      <div className="chart-axis" aria-hidden="true">
        <span>{weeks.length - 1}w ago</span>
        <span>{Math.floor((weeks.length - 1) / 2)}w ago</span>
        <span>This week</span>
      </div>
    </figure>
  )
}

type Props = {
  view?: 'dashboard' | 'activity'
  workouts: Workout[]
  isLoadingWorkouts: boolean
  workoutsError: string | null
  refreshKey: number
  onOpenWorkout: (id: number) => void
  isBusy: boolean
  weightUnit: WeightUnit
}

// This board combines workout dates with server-calculated totals and the profile goal.
export default function ActivityBoard({ workouts, isLoadingWorkouts, workoutsError,
  refreshKey, onOpenWorkout, isBusy, weightUnit, view = 'activity' }: Props) {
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
  // Until a day is clicked, show the most recent day that has a workout (workouts arrive newest first).
  const shownDate = selectedDate ?? workouts[0]?.date ?? null
  const selectedWorkouts = workouts.filter((workout) => workout.date === shownDate)
  // Group the 91 calendar days into 13 weeks and count workouts in each one.
  const weeklyCounts = Array.from({ length: days.length / 7 }, (_, week) =>
    days.slice(week * 7, week * 7 + 7).reduce((total, day) => total + (counts[day.date] ?? 0), 0))
  const totalWorkouts = weeklyCounts.reduce((total, count) => total + count, 0)
  // Activity tab statistics. All-time numbers use every workout; the average uses the 13 weeks shown.
  const bestStreak = longestStreak(workouts)
  const averagePerWeek = totalWorkouts / weeklyCounts.length
  const weekdays = weekdayCounts(workouts)
  const busiestWeekday = weekdays.reduce((best, day) => (day.count > best.count ? day : best), weekdays[0])
  const maxWeekdayCount = Math.max(1, ...weekdays.map((day) => day.count))
  const mix = workoutMix(workouts)
  const maxMixCount = Math.max(1, ...mix.map((group) => group.count))
  const recentWorkouts = workouts.slice(0, 6)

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
    <section className="stack" aria-label={view === 'activity' ? 'Your activity' : 'Your progress'}>
      {/* Separate calendar and summary failures: one can still work without the other. */}
      {view === 'activity' && <>
      {isLoadingWorkouts ? <p className="status" role="status">Loading activity…</p> : workoutsError ? (
        <p className="error" role="alert">Activity unavailable: {workoutsError}</p>
      ) : <>
        {/* 1. Stats strip: four all-time headline numbers. */}
        <div className="stat-grid stat-grid-4">
          <div className="stat-tile">
            <span className="icon-chip"><IconFlame /></span>
            <span className="stat-value">{bestStreak}<small> days</small></span>
            <span className="stat-label">Longest streak</span>
          </div>
          <div className="stat-tile">
            <span className="icon-chip"><IconDumbbell /></span>
            <span className="stat-value">{workouts.length}</span>
            <span className="stat-label">Total workouts</span>
          </div>
          <div className="stat-tile">
            <span className="icon-chip"><IconLayers /></span>
            <span className="stat-value">{averagePerWeek.toFixed(1)}</span>
            <span className="stat-label">Avg per week (13 weeks)</span>
          </div>
          <div className="stat-tile">
            <span className="icon-chip"><IconCalendar /></span>
            <span className="stat-value stat-value-text">{busiestWeekday.count > 0 ? busiestWeekday.name : '—'}</span>
            <span className="stat-label">Most active day</span>
          </div>
        </div>

        {/* One grid for the four cards. On desktop: chart + mix on the left, calendar + days on the
            right, with cards stretching so neither column leaves a gap. On phones: a single column. */}
        <div className="activity-grid">
        {/* Trend: workouts per week over the same 13 weeks as the calendar. */}
        <div className="card stack area-chart">
          <div className="chart-head">
            <div className="stack-sm">
              <span className="note">Last 13 weeks</span>
              <span className="chart-total">{totalWorkouts}</span>
              <span className="muted">workouts · {activeDays} active days</span>
            </div>
            <span className="pill">{weeklyCounts[weeklyCounts.length - 1]} this week</span>
          </div>
          <WeeklyChart weeks={weeklyCounts} />
        </div>

        {/* Calendar: one column per week, Sunday to Saturday. Select a day to see its sessions. */}
        <div className="card stack area-calendar">
          <h2 className="section-title">Workout days</h2>
          <div className="calendar-scroll">
            <div className="calendar">
              <div className="calendar-weekdays" aria-hidden="true">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <span key={index}>{day}</span>)}
              </div>
              <div className="calendar-squares" role="group" aria-label="Workout days, Sunday through Saturday in each column">
                {days.map((day) => {
                  const count = counts[day.date] ?? 0
                  const label = `${day.date}: ${count} logged workout${count === 1 ? '' : 's'}`
                  return <button key={day.date} type="button"
                    className={`activity-square activity-level-${Math.min(count, 3)}`}
                    disabled={day.isFuture} title={day.isFuture ? `${day.date}: future day` : label}
                    aria-label={day.isFuture ? `${day.date}: future day` : label}
                    aria-pressed={shownDate === day.date}
                    onClick={() => setSelectedDate(day.date)} />
                })}
              </div>
            </div>
          </div>
          <div className="legend" aria-label="Color legend">
            <span>Less</span>
            {[0, 1, 2, 3].map((count) => <span key={count}>
              <i className={`activity-square activity-level-${count}`} aria-hidden="true" />
            </span>)}
            <span>More</span>
          </div>

          {/* 5. Day details: the clicked day, or the most recent workout day by default. */}
          {shownDate && <div className="day-detail stack-sm" aria-live="polite">
            <h3 className="section-title">{friendlyDate(shownDate)}</h3>
            {selectedWorkouts.length === 0 ? <p className="muted">No workouts logged this day.</p> : <ul className="row-list">
              {selectedWorkouts.map((workout) => <li key={workout.id}>
                <button type="button" className="row" disabled={isBusy} onClick={() => onOpenWorkout(workout.id)}>
                  <span className="icon-chip"><IconDumbbell /></span>
                  <span className="row-main"><span className="row-title">{workout.name}</span>
                    <span className="row-subtitle">Open workout</span></span>
                </button>
              </li>)}
            </ul>}
          </div>}
        </div>

        {/* 2. Workout mix: how often each kind of workout is logged. */}
        <div className="card stack area-mix">
          <div className="stack-sm">
            <h2 className="section-title">Workout mix</h2>
            <p className="note">All workouts, grouped by name.</p>
          </div>
          {mix.length === 0 ? <p className="muted">No workouts yet.</p> : (
            <ul className="bar-list">
              {mix.map((group) => (
                <li key={group.name}>
                  <span className="bar-label">{group.name}</span>
                  <span className="bar-track" aria-hidden="true">
                    <span className="bar-fill" style={{ width: `${(group.count / maxMixCount) * 100}%` }} />
                  </span>
                  <span className="bar-value">
                    {group.count}<small> · {Math.round((group.count / workouts.length) * 100)}%</small>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 3. Days of the week: which days you train most (all time). */}
        <div className="card stack area-weekdays">
          <div className="stack-sm">
            <h2 className="section-title">Days of the week</h2>
            <p className="note">All workouts, Monday to Sunday.</p>
          </div>
          <div className="week-bars" role="img"
            aria-label={weekdays.map((day) => `${day.name}: ${day.count}`).join(', ')}>
            {weekdays.map((day) => (
              <div key={day.name} className="week-bar">
                <span className="week-bar-value">{day.count}</span>
                <span className="week-bar-track">
                  <span className={day === busiestWeekday && day.count > 0 ? 'week-bar-fill is-top' : 'week-bar-fill'}
                    style={{ height: `${(day.count / maxWeekdayCount) * 100}%` }} />
                </span>
                <span className="week-bar-label">{day.label}</span>
              </div>
            ))}
          </div>
        </div>
        </div>

        {/* 4. Recent activity: the latest workouts as a simple timeline. */}
        <div className="card stack">
          <h2 className="section-title">Recent activity</h2>
          {recentWorkouts.length === 0 ? <p className="muted">No workouts yet.</p> : (
            <ul className="row-list recent-list">
              {recentWorkouts.map((workout) => (
                <li key={workout.id}>
                  <button type="button" className="row" disabled={isBusy} onClick={() => onOpenWorkout(workout.id)}>
                    <span className="icon-chip"><IconDumbbell /></span>
                    <span className="row-main">
                      <span className="row-title">{workout.name}</span>
                      <span className="row-subtitle">{friendlyDate(workout.date)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </>}
      </>}

      {view === 'dashboard' && <>
      {isLoadingSummary ? <p className="status" role="status">Updating statistics…</p> : summaryError ? (
        <div className="stack-sm" role="alert"><p className="error">Statistics unavailable: {summaryError}</p>
          <button type="button" className="button-link" onClick={() => setRetry((previous) => previous + 1)}>Retry statistics</button>
        </div>
      ) : summary && <>
        {/* Three headline numbers, each with an icon, a big value, and a short label. */}
        <div className="stat-grid">
          <div className="stat-tile">
            <span className="icon-chip"><IconDumbbell /></span>
            <span className="stat-value">{summary.workouts_this_week}<small>/{summary.weekly_goal}</small></span>
            <span className="stat-label">Workouts this week</span>
          </div>
          <div className="stat-tile">
            <span className="icon-chip"><IconFlame /></span>
            <span className="stat-value">{summary.current_streak_days}</span>
            <span className="stat-label">Day streak</span>
          </div>
          <div className="stat-tile">
            <span className="icon-chip"><IconLayers /></span>
            <span className="stat-value">{summary.sets_this_week}</span>
            <span className="stat-label">Sets this week</span>
          </div>
        </div>

        <div className="split">
        {/* Weekly goal: progress bar, cardio total, and the form to change the goal. */}
        <div className="card stack">
          <div className="goal-head">
            <h2 className="section-title">Weekly goal</h2>
            <span className={summary.weekly_goal_met ? 'accent-text' : 'muted'}>
              {summary.weekly_goal_met ? 'Goal reached' : `${summary.weekly_goal - summary.workouts_this_week} to go`}
            </span>
          </div>
          <div className="progress" role="progressbar" aria-label="Weekly workout goal"
            aria-valuemin={0} aria-valuemax={summary.weekly_goal}
            aria-valuenow={Math.min(summary.workouts_this_week, summary.weekly_goal)}>
            <div className="progress-fill"
              style={{ width: `${Math.min(100, (summary.workouts_this_week / summary.weekly_goal) * 100)}%` }} />
          </div>
          <p className="muted">{summary.cardio_minutes_this_week} cardio minutes this week · week starts {summary.week_start}</p>
          <form className="goal-form" onSubmit={handleGoalSave}>
            <div className="field">
              <label htmlFor="weekly-goal">Workouts per week (1–7)</label>
              <input id="weekly-goal" type="number" inputMode="numeric" min="1" max="7" step="1" required
                value={goal} disabled={isSavingGoal} onChange={(event) => {
                  setGoal(event.target.value)
                  setGoalMessage(null)
                }} />
            </div>
            <button type="submit" className="button-secondary" disabled={isSavingGoal}>{isSavingGoal ? 'Saving…' : 'Save goal'}</button>
          </form>
          {goalError && <p className="error" role="alert">{goalError}</p>}
          {goalMessage && <p className="status" role="status">{goalMessage}</p>}
          <p className="note">Streaks include yesterday if you have not logged a workout today.</p>
        </div>

        {/* Personal bests: heaviest recorded weight per exercise. */}
        <div className="card stack">
          <div className="stack-sm">
            <h2 className="section-title">Personal bests</h2>
            <p className="note">Heaviest recorded weight per exercise, in {weightUnit}.</p>
          </div>
          {summary.personal_bests.length === 0 ? <p className="muted">No weighted sets logged yet.</p> : (
            <ul className="row-list">{summary.personal_bests.map((best) => (
              <li key={best.exercise} className="row">
                <span className="icon-chip"><IconTrophy /></span>
                <span className="row-main"><span className="row-title">{best.exercise}</span></span>
                <span className="row-value accent-text">{best.max_weight} {weightUnit}</span>
              </li>
            ))}</ul>
          )}
        </div>
        </div>
      </>}
      </>}
    </section>
  )
}
