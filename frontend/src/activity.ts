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
