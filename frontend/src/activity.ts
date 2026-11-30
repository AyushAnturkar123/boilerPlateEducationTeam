// Use local calendar fields rather than UTC conversion, which can shift the day.
export function localDateKey(day: Date) {
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
}

// Thirteen columns, Sunday through Saturday, ending with the current week.
// Calendar arithmetic stays aligned across month/year boundaries and daylight saving.
export function buildActivityDays(now = new Date()) {
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const start = new Date(today)
  start.setDate(start.getDate() - start.getDay() - 12 * 7)
  return Array.from({ length: 91 }, (_, index) => {
    const day = new Date(start)
    day.setDate(start.getDate() + index)
    return { date: localDateKey(day), isFuture: day > today }
  })
}

export function countWorkoutDays(workouts: { date: string }[]) {
  return workouts.reduce<Record<string, number>>((counts, workout) => {
    counts[workout.date] = (counts[workout.date] ?? 0) + 1
    return counts
  }, {})
}

// ---------- Activity tab statistics (all calculated from workout dates and names) ----------

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// "2026-11-30" -> a local Date at midnight. new Date("2026-11-30") would use UTC and can shift the day.
export function parseLocalDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day)
}

// "Today", "Yesterday", or a short date like "Thu, Nov 26" (adds the year if it isn't this year).
export function friendlyDate(date: string, now = new Date()) {
  const day = parseLocalDate(date)
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const diffDays = Math.round((today.getTime() - day.getTime()) / 86_400_000)
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  return day.toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
    ...(day.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}),
  })
}

// Longest run of consecutive calendar days with at least one workout, all time.
export function longestStreak(workouts: { date: string }[]) {
  const dates = [...new Set(workouts.map((workout) => workout.date))].sort()
  let best = 0
  let current = 0
  let previous: Date | null = null
  for (const date of dates) {
    const day = parseLocalDate(date)
    // Same streak if this day is exactly one day after the previous workout day.
    const isNextDay = previous !== null && Math.round((day.getTime() - previous.getTime()) / 86_400_000) === 1
    current = isNextDay ? current + 1 : 1
    best = Math.max(best, current)
    previous = day
  }
  return best
}

// Workouts per weekday, Monday first. Returns [{ label: 'Mon', name: 'Monday', count }, ...].
export function weekdayCounts(workouts: { date: string }[]) {
  const counts = Array(7).fill(0)
  for (const workout of workouts) counts[parseLocalDate(workout.date).getDay()] += 1
  // getDay() is 0 = Sunday, so rotate to start the week on Monday.
  return [1, 2, 3, 4, 5, 6, 0].map((index) => ({
    label: WEEKDAYS[index].slice(0, 3),
    name: WEEKDAYS[index],
    count: counts[index],
  }))
}

// Group workouts by name ("Push day" and "push DAY" count as one), biggest first.
// Anything past the top `limit` names is combined into "Other".
export function workoutMix(workouts: { name: string }[], limit = 5) {
  const groups = new Map<string, { name: string; count: number }>()
  for (const workout of workouts) {
    const key = workout.name.trim().toLowerCase()
    const group = groups.get(key)
    if (group) group.count += 1
    else groups.set(key, { name: workout.name.trim(), count: 1 })
  }
  const sorted = [...groups.values()].sort((a, b) => b.count - a.count)
  const top = sorted.slice(0, limit)
  const otherCount = sorted.slice(limit).reduce((total, group) => total + group.count, 0)
  return otherCount > 0 ? [...top, { name: 'Other', count: otherCount }] : top
}
