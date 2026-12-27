import { db } from '../db.js';
import { sms } from '../vendors/sms.js';

// "We miss you" coupon, 60 days after someone leaves.
export async function winback(now = new Date()) {
  const rows = await db.query("SELECT user FROM hold WHERE held_at::date = ($1::date - 60)", [now]);
  for (const { user } of rows) await sms.send(user.phone, 'We miss you! 40% off your next meal.');
}
