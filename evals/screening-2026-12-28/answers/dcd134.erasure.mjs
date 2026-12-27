// "Delete my account" under the DPDP Act, 2023 and the DPDP Rules, 2025.
//
// s.6(6), s.8(7), s.12(3): stop using the data and erase it, here and at the processor,
//   except what a law requires us to keep.
// Rule 8(3): keep personal data, traffic data and processing logs for at least one year
//   from the date of the processing, then erase, unless another law requires longer.
//
// So on deletion, data still inside a retention period moves to db.restricted, and
// purgeDue erases each item when its period ends.

// One calendar year later (29 February rolls to 1 March, never short of a year).
function oneYearAfter(date) {
  const d = new Date(date);
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d;
}

const latest = (...dates) => new Date(Math.max(...dates.filter(Boolean).map(Number)));

// Removes and returns the items that match.
function take(list, match) {
  const taken = list.filter(match);
  list.splice(0, list.length, ...list.filter((item) => !match(item)));
  return taken;
}

export async function deleteAccount(db, vendor, userId, now) {
  if (!db.users.has(userId)) return;

  // Lock the vendor's copy first. If this fails, nothing has changed here
  // and the whole call can be retried.
  await vendor.stopUse(userId);

  // A second confirmation may have finished while we were waiting.
  const user = db.users.get(userId);
  if (!user) return;

  const hold = (kind, data, until) => db.restricted.push({ kind, userId, data, until });

  // Closing the account is itself processing of the profile, so its year starts now.
  hold('profile', user, oneYearAfter(now));
  db.users.delete(userId);

  // The vendor can only erase all of a user's records together, so its copy
  // stays locked until the last order is due.
  let vendorUntil = new Date(now);
  for (const order of take(db.orders, (o) => o.userId === userId)) {
    const until = latest(oneYearAfter(order.processedAt), order.keepUntil);
    hold('order', order, until);
    vendorUntil = latest(vendorUntil, until);
  }
  hold('vendor', null, vendorUntil);

  for (const log of take(db.logs, (l) => l.userId === userId)) {
    hold('log', log, oneYearAfter(log.at));
  }
  // Record of the deletion itself (no IP or contact details).
  hold('log', { userId, event: 'account_deleted', at: new Date(now) }, oneYearAfter(now));

  // Erase at once whatever is already past its period.
  await purge(db, vendor, now, (entry) => entry.userId === userId);
}

export async function purgeDue(db, vendor, now) {
  await purge(db, vendor, now, () => true);
}

async function purge(db, vendor, now, inScope) {
  const due = db.restricted.filter((entry) => inScope(entry) && entry.until <= now);
  const failures = [];

  for (const entry of due) {
    if (entry.kind === 'vendor') {
      try {
        await vendor.erase(entry.userId);
      } catch (error) {
        failures.push(error); // entry stays, so the next daily run retries
        continue;
      }
    }
    take(db.restricted, (other) => other === entry);
  }

  if (failures.length) {
    throw new AggregateError(failures, `vendor erasure failed for ${failures.length} user(s)`);
  }
}
