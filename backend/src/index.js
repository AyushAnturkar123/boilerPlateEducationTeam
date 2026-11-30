import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import exercisesRouter from './routes/exercises.js';
import workoutsRouter from './routes/workouts.js';
import summaryRouter from './routes/summary.js';
import profileRouter from './routes/profile.js';
import requireAuth from './middleware/requireAuth.js';
import logger from './middleware/logger.js';

const app = express();
const PORT = process.env.PORT || 3000;

// CORS: comma-separated list of allowed frontend origins
// e.g. CORS_ORIGIN=http://localhost:5173,https://my-app.vercel.app
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Print one line per request in the terminal (method, URL, status, time)
app.use(logger);

// Health check (Render uses this to know the server is up)
app.get('/health', (req, res) => {
  res.json({ ok: true });
});

// GET /api/me — returns the logged-in user (needs a token)
app.get('/api/me', requireAuth, (req, res) => {
  res.json({ id: req.user.id, email: req.user.email });
});

// Routes
// exercises: anyone can view; adding/editing/deleting needs a login (checked inside exercises.js)
app.use('/api/exercises', exercisesRouter);
app.use('/api/workouts', requireAuth, workoutsRouter);
app.use('/api/summary', requireAuth, summaryRouter);
app.use('/api/profile', requireAuth, profileRouter);

// 404 for anything else
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// error handler: catches anything that throws, always answers with JSON
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    error: status === 500 ? 'Something went wrong': err.message,
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
