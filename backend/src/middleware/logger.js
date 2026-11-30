// Request logger: prints one line per request in the terminal, e.g.
//   GET /api/workouts → 200 (143ms)
// This makes it easy to see which requests failed and how slow they were.
export default function logger(req, res, next) {
    // 1. remember when the request arrived
    const start = Date.now();

    // 2. "finish" fires AFTER the response has been sent.
    //    We wait for it because the status code isn't known until the route runs.
    res.on('finish', () => {
        const ms = Date.now() - start;   // how long the request took
        console.log(`${req.method} ${req.originalUrl} → ${res.statusCode} (${ms}ms)`);
    });

    // 3. let the request keep going to the next middleware / route
    next();
}
