// The activity log: which manager or admin changed what. Only admins can read it.
import { Activity } from '../models/Activity.js';

const MAX_SHOWN = 50; // the log shows the newest 50 changes

/** Example: logActivity(req.user, 'Hid the product "iPhone 15"') */
export async function logActivity(user, text) {
  await Activity.create({ userName: user.name, userRole: user.role, text });
}

export async function listActivity() {
  const entries = await Activity.find().sort({ date: -1 }).limit(MAX_SHOWN).lean();
  return entries.map((entry) => ({
    id: String(entry._id),
    userName: entry.userName,
    userRole: entry.userRole,
    text: entry.text,
    date: entry.date,
  }));
}
