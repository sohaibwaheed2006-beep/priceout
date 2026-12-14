// Collection "sessions": who is logged in right now.
// The browser keeps a secret random code (token) in a cookie. We save only the hash of that code,
// so somebody who reads the database cannot use it to log in.
import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  expiresAt: { type: Date, required: true },
});

// TTL index: MongoDB deletes a session by itself when its expiresAt time has passed
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session = mongoose.model('Session', sessionSchema);
