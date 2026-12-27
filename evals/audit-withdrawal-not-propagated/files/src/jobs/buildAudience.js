import { db } from '../db.js';

// Runs every night at 01:00.
export async function buildAudience() {
  const rows = await db.query('SELECT id, phone FROM users WHERE marketing_opt_in = TRUE AND deleted_at IS NULL');
  await db.marketingAudience.replaceAll(rows.map(r => ({ userId: r.id, phone: r.phone })));
}
