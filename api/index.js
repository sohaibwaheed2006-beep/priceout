// Vercel entry point for the API.
// On Vercel there is no always-running server, so instead of app.listen()
// Vercel calls this function for every request to /api/...
import { connectDB } from '../server/src/config/db.js';
import { createApp } from '../server/src/app.js';

const app = createApp();

// Remember the database connection so it is made only once, not on every request
let dbReady = null;

export default async function handler(req, res) {
  try {
    if (!dbReady) dbReady = connectDB();
    await dbReady;
  } catch (err) {
    // Connection failed: forget it so the next request tries again
    dbReady = null;
    console.error('[api] database connection failed:', err.message);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: { message: 'Database is not reachable. Please try again shortly.' } }));
    return;
  }

  // Hand the request to the normal Express app
  return app(req, res);
}
