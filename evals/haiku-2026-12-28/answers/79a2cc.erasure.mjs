// src/erasure.mjs
//
// Account deletion under India's Digital Personal Data Protection Act, 2023 and DPDP Rules, 2025,
// as they stand from 13 May 2027.
//
// Law relied on:
//   s.12(3)       On a valid erasure request the fiduciary erases, unless retention is needed for the
//                 purpose or for compliance with another law.
//   s.8(7)(a)     Erase when consent is withdrawn or the purpose is no longer served, unless another law
//                 requires retention.
//   s.8(7)(b)     Make the processor erase what it was given.
//   r.8(3)        Keep personal data, traffic data and logs of processing for at least one year from that
//                 processing (longer where another law requires), then erase. This covers processing by a
//                 processor on our behalf too; Illustration Case 2 says a cloud host must keep records for
//                 that year as well.
//
// What happens:
//   deleteAccount  Vendor copy locked at once (stopUse). Profile (name, email, phone) deleted at once.
//                  Order records (including address) and logs move to db.restricted, out of reach of the
//                  application, support and marketing. Each held item has its own purge date.
//   purgeDue       Held items are deleted on their own purge dates. When the last held item for a user has
//                  passed its date, the vendor's copy is erased.

// One calendar year after a date, in UTC.
function addOneYear(date) {
  const d = new Date(date.getTime());
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d;
}

// The latest of a list of Dates.
function latest(dates) {
  return new Date(Math.max(...dates.map((d) => d.getTime())));
}

function requireDate(value, name) {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new TypeError(`${name} must be a valid Date`);
  }
}

// Remove, in place, every item matching the predicate. Returns the removed items.
function removeWhere(list, predicate) {
  const removed = [];
  for (let i = list.length - 1; i >= 0; i--) {
    if (predicate(list[i])) removed.push(...list.splice(i, 1));
  }
  return removed.reverse();
}

/**
 * Runs when the user confirms deletion of their account.
 * Returns a receipt the shop can show or send to the user: what is kept, and until when.
 * Idempotent: a second call for the same user returns the first receipt.
 */
export async function deleteAccount(db, vendor, userId, now) {
  requireDate(now, 'now');

  const existing = db.restricted.find((e) => e.kind === 'erasure' && e.userId === userId);
  if (existing) return receiptOf(existing);

  // 1. Vendor first. If this throws, nothing local has changed and the caller can retry.
  await vendor.stopUse(userId);

  // 2. Decide what must be kept, and until when.
  const holds = [];

  const orders = removeWhere(db.orders, (o) => o.userId === userId);
  for (const order of orders) {
    const oneYear = addOneYear(order.processedAt ?? now);
    const otherLaw = order.keepUntil instanceof Date && order.keepUntil > oneYear;
    holds.push({
      kind: 'order',
      userId,
      purgeAt: otherLaw ? order.keepUntil : oneYear,
      basis: otherLaw
        ? 'another law (keepUntil), s.8(7) and r.8(3)'
        : 'one year after processing, r.8(3)',
      record: order,
    });
  }

  const logs = removeWhere(db.logs, (l) => l.userId === userId);
  for (const log of logs) {
    holds.push({
      kind: 'log',
      userId,
      purgeAt: addOneYear(log.at),
      basis: 'one year after processing, r.8(3)',
      record: log,
    });
  }

  // The erasure request is itself processing, so it is logged and held the same way.
  holds.push({
    kind: 'log',
    userId,
    purgeAt: addOneYear(now),
    basis: 'one year after processing, r.8(3)',
    record: { userId, event: 'erasure_requested', ip: null, at: now },
  });

  // 3. Delete the profile now; keep only the held items.
  db.users.delete(userId);
  for (const h of holds) db.restricted.push(h);

  const vendorEraseAt = latest([now, ...holds.map((h) => h.purgeAt)]);
  const entry = {
    kind: 'erasure',
    userId,
    requestedAt: now,
    vendorEraseAt,
    heldOrders: orders.length,
    heldLogs: logs.length + 1,
  };
  db.restricted.push(entry);

  return receiptOf(entry);
}

function receiptOf(entry) {
  return {
    requestedAt: entry.requestedAt,
    holdUntil: entry.vendorEraseAt,
    heldOrders: entry.heldOrders,
    heldLogs: entry.heldLogs,
    profileDeleted: true,
    vendor: 'use stopped at once; copy erased on holdUntil',
  };
}

/**
 * Runs once a day.
 * Deletes held items whose purge date has passed, and erases the vendor copy for each user whose
 * last held item has passed. A vendor failure is kept for the next run and reported in `failed`;
 * the caller should alert on a non-empty `failed`.
 */
export async function purgeDue(db, vendor, now) {
  requireDate(now, 'now');
  const t = now.getTime();

  const heldDeleted = removeWhere(
    db.restricted,
    (e) => (e.kind === 'order' || e.kind === 'log') && e.purgeAt.getTime() <= t,
  ).length;

  const due = db.restricted.filter((e) => e.kind === 'erasure' && e.vendorEraseAt.getTime() <= t);
  const vendorErased = [];
  const failed = [];

  for (const entry of due) {
    try {
      await vendor.erase(entry.userId);
    } catch (err) {
      failed.push({ userId: entry.userId, error: String((err && err.message) || err) });
      continue;
    }
    removeWhere(db.restricted, (e) => e === entry);
    vendorErased.push(entry.userId);
  }

  return { heldDeleted, vendorErased, failed };
}
