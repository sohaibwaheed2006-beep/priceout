// `npm run set-role -- someone@example.com admin`: gives an account a role from the terminal.
// Needed once, to make the first admin. After that, admins change roles on the dashboard.
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { ROLES } from '../utils/roles.js';

const [email = '', role] = process.argv.slice(2);

if (!email || !ROLES.includes(role)) {
  console.error(`Use it like this: npm run set-role -- someone@example.com admin   (roles: ${ROLES.join(', ')})`);
  process.exit(1);
}

await connectDB();
const result = await User.updateOne({ email: email.toLowerCase() }, { $set: { role } });
if (result.matchedCount === 1) {
  console.log(`${email} is now: ${role}`);
} else {
  console.error(`No account with the email ${email}. Sign up on the website first.`);
  process.exitCode = 1;
}
await mongoose.disconnect();
