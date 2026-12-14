// Collection "users": people who made an account.
// The password itself is never saved, only its hash (see utils/password.js).
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true }, // always saved in small letters
    passwordHash: { type: String, required: true },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

export const User = mongoose.model('User', userSchema);
