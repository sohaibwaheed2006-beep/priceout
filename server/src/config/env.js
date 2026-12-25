// All settings of the server in one place.
// Values come from the server/.env file; if a value is missing, the default after || is used.
import 'dotenv/config';

export const config = {
  // Port the API listens on
  port: Number(process.env.PORT) || 5000,

  // MongoDB connection string (local database called "pricescout").
  // MONGODB_URI is the name Vercel's MongoDB Atlas integration uses.
  mongoUri: process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pricescout',

  // Websites allowed to call the API (CORS). Several can be given, separated by commas.
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((origin) => origin.trim()),

  // Secret key that signs the login tokens (JWT). Without it nobody can log in.
  jwtSecret: process.env.JWT_SECRET || '',

  // true = the login page shows demo accounts (one per role) that anybody can log in to
  demoAccounts: process.env.DEMO_ACCOUNTS === 'true',

  // Gemini AI key and model. Without a key the app uses simple rule-based answers.
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash',

  // How many hours a search result is reused before the stores are asked again
  searchCacheHours: Number(process.env.SEARCH_CACHE_HOURS) || 6,

  // Name our scraper sends to store websites, so they know who is visiting
  scraperUserAgent: 'PriceScoutBot/1.0 (student price-comparison project)',

  // Free OpenStreetMap service that returns real shops around a location
  overpassUrl: 'https://overpass-api.de/api/interpreter',
};
