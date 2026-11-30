import { supabase } from '../supabase.js';

// Checks the login token on a request.
// Valid token   → saves the user on req.user and continues to the route.
// Missing/bad   → stops here with 401.
export default async function requireAuth(req, res, next) {
    // 1. read the "Authorization" header, e.g. "Bearer eyJhbGci..."
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({error: 'Missing login token'});
    }

    // 2. ask Supabase who this token belongs to
    const {data, error} = await supabase.auth.getUser(token);

    if (error || !data.user) {
        return res.status(401).json({error: 'Invalid or expired login token'});
    }

    // 3. remember the user and let the request continue
    req.user = data.user;
    next();
}
