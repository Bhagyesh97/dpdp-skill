import { db } from '../db.js';

// Runs daily. Erases what has been in the hold for a year after the last processing.
export async function purgeHold(now = new Date()) {
  for (const h of await db.hold.all()) {
    const end = new Date(h.processedAt);
    end.setFullYear(end.getFullYear() + 1);
    if (now >= end) await db.hold.delete(h.userId);
  }
}
