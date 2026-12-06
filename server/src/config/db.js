// Connects the server to MongoDB using Mongoose.
import mongoose from 'mongoose';
import { config } from './env.js';

export async function connectDB() {
  // Only fields that exist in our schemas can be used in queries
  mongoose.set('strictQuery', true);

  // Give up after 5 seconds if MongoDB is not running
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log(`[db] connected to ${mongoose.connection.name}`);
}
