import { Router } from 'express';
import { supabase } from '../supabase.js';

const router = Router();

// What a profile looks like before the user has saved anything.
// These match the defaults in the profiles table (schema.sql).
export const DEFAULTS = {
    display_name: null,
    body_weight: null,
    weight_unit: 'lb',
    weekly_goal: 3,
};

// GET /api/profile — the logged-in user's profile (or the defaults if they haven't saved one yet)
router.get('/', async (req, res) => {
    // 1. look up the profile row for this user
    const {data, error} = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', req.user.id)
        .maybeSingle();

    if (error) return res.status(500).json({error: error.message});

    // 2. no profile saved yet → send the defaults instead of a 404
    if (!data) {
        return res.json({user_id: req.user.id, ...DEFAULTS, updated_at: null});
    }

    // 3. send the saved profile
    res.json(data);
});

// PATCH /api/profile — save your name, body weight, unit, or weekly goal.
// Creates your profile the first time, updates it after that ("upsert").
router.patch('/', async (req, res) => {
    // 1. get the fields
    const {display_name, body_weight, weight_unit, weekly_goal} = req.body ?? {};

    // 2. build the updates object, one field at a time
    const updates = {};

    if (display_name !== undefined) {
        if (display_name !== null && typeof display_name !== 'string') {
            return res.status(400).json({error: 'display_name must be text or null'});
        }
        const trimmed = display_name === null ? null : display_name.trim();
        if (trimmed !== null && trimmed.length > 50) {
            return res.status(400).json({error: 'display_name must be 50 characters or less'});
        }
        updates.display_name = trimmed === '' ? null : trimmed;   // empty text clears the name
    }

    if (body_weight !== undefined) {
        if (body_weight !== null && (typeof body_weight !== 'number' || body_weight <= 0)) {
            return res.status(400).json({error: 'body_weight must be a number above 0, or null'});
        }
        updates.body_weight = body_weight;
    }

    if (weight_unit !== undefined) {
        if (weight_unit !== 'lb' && weight_unit !== 'kg') {
            return res.status(400).json({error: "weight_unit must be 'lb' or 'kg'"});
        }
        updates.weight_unit = weight_unit;
    }

    if (weekly_goal !== undefined) {
        if (!Number.isInteger(weekly_goal) || weekly_goal < 1 || weekly_goal > 7) {
            return res.status(400).json({error: 'weekly_goal must be a whole number from 1 to 7'});
        }
        updates.weekly_goal = weekly_goal;
    }

    // 3. nothing to change?
    if (Object.keys(updates).length === 0) {
        return res.status(400).json({error: 'send at least one field to update'});
    }

    // 4. create or update this user's profile in one step
    const {data, error} = await supabase
        .from('profiles')
        .upsert(
            {user_id: req.user.id, ...updates, updated_at: new Date().toISOString()},
            {onConflict: 'user_id'}
        )
        .select()
        .single();

    if (error) return res.status(500).json({error: error.message});
    res.json(data);
});

export default router;
