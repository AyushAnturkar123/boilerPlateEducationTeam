import { Router } from 'express';
import { supabase } from '../supabase.js';
import { DEFAULTS as PROFILE_DEFAULTS } from './profile.js';

const router = Router();

// turns a Javascript Date into YYYY-MM-DD text
function toDateString(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// GET route - stats calculated from workouts
router.get('/', async (req, res) => {
    // 1. get all of YOUR workouts
    const {data: workouts, error} = await supabase
        .from('workouts')
        .select('id, date, workout_sets(id, duration_min, weight, exercises(name))')
        .eq('user_id', req.user.id);   // only the logged-in user's workouts
    
    if (error) return res.status(500).json({error: error.message});

    // 2. workout of the date this week started (Monday)
    const today = new Date();
    const daysSinceMonday = (today.getDay() + 6) % 7;
    const monday = new Date(today);
    monday.setDate(today.getDate() - daysSinceMonday);
    const weekStart = toDateString(monday);

    // 3. keep only workouts from this week
    const thisWeek = workouts.filter(w => w.date >= weekStart);

    // 4. count all the sets in this week's workouts
    const setsThisWeek = thisWeek.reduce((total, w) => total + w.workout_sets.length, 0);

    // 5. add up cardio minutes from this week's sets
    const allSets = thisWeek.flatMap(w => w.workout_sets);
    const cardioMinutes = allSets.reduce((total, s) => total + (s.duration_min ?? 0), 0);

    // 6. Workout the streak 
    const workoutDays = new Set(workouts.map(w => w.date)); // creates a set of all workout dates
    const day = new Date(today); // the day tdy
    if (!workoutDays.has(toDateString(day))) { // if no workout tdy dont' punish user 
        day.setDate(day.getDate() - 1); // no workout tdy yet, start from yday
    }
    let streak = 0;
    while (workoutDays.has(toDateString(day))) { // loop through days couting streaks until u hit a day w no workout 
        streak++;
        day.setDate(day.getDate() - 1); // step back one day 
    }

    // 7. personal bests: heaviest weight for each exercise (all time)
    const everySet = workouts.flatMap(w => w.workout_sets); // collects every set from every workout in a list 
    const best = {};

    for (const s of everySet) {
        if (!s.weight) continue; // skip cardio or bodyweight sets

        const name = s.exercises.name;
        if (best[name] === undefined || s.weight > best[name]) {
            best[name] = s.weight;
        }
    }

    const personalBests = Object.entries(best).map(([exercise, max_weight]) => ({exercise, max_weight}));

    // 8. weekly goal: get it from your profile (or the default if you haven't saved one)
    const {data: profile, error: profileError} = await supabase
        .from('profiles')
        .select('weekly_goal')
        .eq('user_id', req.user.id)
        .maybeSingle();

    if (profileError) return res.status(500).json({error: profileError.message});

    const weeklyGoal = profile?.weekly_goal ?? PROFILE_DEFAULTS.weekly_goal;

    // 9. send back the numbers
    res.json({
        week_start: weekStart,
        workouts_this_week: thisWeek.length,
        weekly_goal: weeklyGoal,
        weekly_goal_met: thisWeek.length >= weeklyGoal,
        sets_this_week: setsThisWeek,
        cardio_minutes_this_week: cardioMinutes,
        current_streak_days: streak,
        personal_bests: personalBests,
    });
});

export default router;

