// Builds the Express app: middleware first, then the API routes, then the error handlers.
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { config } from './config/env.js';
import apiRoutes from './routes/index.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  // Do not tell visitors which framework we use
  app.disable('x-powered-by');

  // On Vercel, requests pass through Vercel's proxy first.
  // This lets the rate limiter see each visitor's real IP address.
  if (process.env.VERCEL) app.set('trust proxy', 1);

  // Only our React website may call this API from a browser
  app.use(cors({ origin: config.clientOrigins }));

  // Read JSON request bodies (max 20 KB, so nobody can send huge data)
  app.use(express.json({ limit: '20kb' }));

  // General limit: at most 600 requests per visitor every 15 minutes
  const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    message: { error: { message: 'Too many requests. Please slow down and try again shortly.' } },
  });
  app.use('/api', generalLimiter);

  // All API endpoints live under /api (see routes/index.js)
  app.use('/api', apiRoutes);

  // Unknown route -> 404, any thrown error -> errorHandler.
  // Express 5 sends errors from async route functions to errorHandler automatically.
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
