// Collection "activities": what managers and admins changed on the dashboard, and when.
import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema({
  // The name and role are copied, so the entry can still be read after the account is deleted
  userName: { type: String, required: true },
  userRole: { type: String, required: true },
  text: { type: String, required: true }, // e.g. 'Hid the product "iPhone 15"'
  date: { type: Date, default: Date.now, expires: '90d' }, // MongoDB deletes the entry after 90 days
});

export const Activity = mongoose.model('Activity', activitySchema);
