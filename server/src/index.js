// Starting point of the server: connect to MongoDB first, then start Express.
import { config } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

async function start() {
  await connectDB();

  const app = createApp();
  app.listen(config.port, () => {
    console.log(`[api] PriceScout API running on http://localhost:${config.port}/api`);
    console.log(`[api] Gemini AI: ${config.geminiApiKey ? 'enabled' : 'disabled (set GEMINI_API_KEY)'}`);
  });
}

start().catch((err) => {
  console.error('[api] failed to start:', err.message);
  console.error('Is MongoDB running? Check MONGO_URI in server/.env');
  process.exit(1);
});
