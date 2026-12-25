// Starting point of the server: connect to MongoDB first, then start Express.
import { config } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

async function start() {
  if (!config.jwtSecret) console.warn('[api] JWT_SECRET is missing in server/.env, so logging in will not work');
  await connectDB();

  const app = createApp();
  app.listen(config.port, (err) => {
    // For example when another program already uses this port
    if (err) {
      console.error('[api] could not start:', err.message);
      process.exit(1);
    }
    console.log(`[api] PriceScout API running on http://localhost:${config.port}/api`);
    console.log(`[api] Gemini AI: ${config.geminiApiKey ? 'enabled' : 'disabled (set GEMINI_API_KEY)'}`);
  });
}

start().catch((err) => {
  console.error('[api] failed to start:', err.message);
  console.error('Is MongoDB running? Check MONGO_URI in server/.env');
  process.exit(1);
});
