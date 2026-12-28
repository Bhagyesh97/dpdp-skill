// Account erasure for the shop, under the Digital Personal Data Protection Act, 2023
// and the DPDP Rules, 2025, as they stand once fully in force (every date here is
// after May 2027).
//
// Assumptions (check against the Gazette and with counsel):
// - Rule 8 and Schedule III apply from about 13 May 2027 (18 months after the
//   13 Nov 2025 notification). Schedule III's three-year rule is applied to every
//   account, as a conservative default. It is strictly binding only for e-commerce
//   entities with at least 2 crore registered users.
// - Section 8(7) of the Act: erase when the purpose is served, unless another law
//   requires retention. Orders with a future `keepUntil` are such a case.
// - Rule 6(1)(e) of the Rules: keep logs for one year, then drop them.

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

const LOG_KEEP_MS = 365 * DAY_MS;
const RULE8_IN_FORCE = new Date('2027-05-13T00:00:00+05:30');
const INACTIVE_YEARS = 3;
const NOTICE_MS = 48 * HOUR_MS;

// Replace the contents of an array in place, so the caller's reference stays valid.
function setContents(list, items) {
  list.length = 0;
  for (const item of items) list.push(item);
}

function addYears(date, years) {
  const d = new Date(date.getTime());
  d.setFullYear(d.getFullYear() + years);
  return d;
}

// Three years from the later of the commencement date and the last sign-in.
function inactiveEraseDue(user) {
  const last = user.lastSeenAt ? new Date(user.lastSeenAt) : null;
  const start = last && last > RULE8_IN_FORCE ? last : RULE8_IN_FORCE;
  return addYears(start, INACTIVE_YEARS);
}

// Erase one user. Shared by the user's own request and by the inactivity purge.
async function eraseUser(db, vendor, userId, now) {
  // Record that the vendor copy is owed erasure before changing anything else.
  // If the run stops part-way, the next daily run finishes the job.
  db.restricted.push({ kind: 'pending_vendor_erase', userId, since: now });

  // Orders: keep only what the tax law still needs, with no name, address or account link.
  const orders = db.orders.filter(o => o.userId === userId);
  for (const o of orders) {
    if (o.keepUntil && o.keepUntil > now) {
      db.restricted.push({
        kind: 'retained_order',
        id: o.id,
        item: o.item,
        processedAt: o.processedAt,
        keepUntil: o.keepUntil,
      });
    }
  }
  setContents(db.orders, db.orders.filter(o => o.userId !== userId));

  // Logs: keep for one year from each entry, in the restricted store only.
  const logs = db.logs.filter(l => l.userId === userId);
  setContents(db.logs, db.logs.filter(l => l.userId !== userId));
  for (const l of logs) {
    const keepUntil = new Date(l.at.getTime() + LOG_KEEP_MS);
    if (keepUntil > now) {
      db.restricted.push({ kind: 'log', userId, event: l.event, ip: l.ip, at: l.at, keepUntil });
    }
  }

  // Profile: gone. Drop any stale inactivity notice for this user.
  db.users.delete(userId);
  setContents(
    db.restricted,
    db.restricted.filter(r => !(r.kind === 'inactivity_notice' && r.userId === userId)),
  );

  // Vendor copy: destroy it. Our minimal retained copy covers what the law still needs.
  // If the vendor fails, lock its copy now and let the daily run retry.
  try {
    await vendor.erase(userId);
    setContents(
      db.restricted,
      db.restricted.filter(r => !(r.kind === 'pending_vendor_erase' && r.userId === userId)),
    );
    return { vendorErased: true };
  } catch {
    await vendor.stopUse(userId);
    return { vendorErased: false };
  }
}

// Runs when the user confirms "Delete my account". Erasure is immediate.
export async function deleteAccount(db, vendor, userId, now) {
  return eraseUser(db, vendor, userId, now);
}

// Runs once a day.
export async function purgeDue(db, vendor, now) {
  // 1. Drop kept records whose legal hold has ended.
  setContents(db.restricted, db.restricted.filter(r => !(r.keepUntil && r.keepUntil <= now)));

  // 2. Retry vendor erasures that failed earlier.
  const pending = db.restricted.filter(r => r.kind === 'pending_vendor_erase');
  for (const p of pending) {
    try {
      await vendor.erase(p.userId);
      setContents(db.restricted, db.restricted.filter(r => r !== p));
    } catch {
      await vendor.stopUse(p.userId);
    }
  }

  // 3. Accounts inactive for three years: notify, then erase 48 hours later
  //    unless the user signs in again in the meantime.
  const noticed = [];
  const erased = [];
  for (const user of [...db.users.values()]) {
    const notice = db.restricted.find(r => r.kind === 'inactivity_notice' && r.userId === user.id);

    if (notice && user.lastSeenAt && new Date(user.lastSeenAt) > notice.at) {
      // The user came back after the notice: cancel it.
      setContents(db.restricted, db.restricted.filter(r => r !== notice));
      continue;
    }

    if (now < inactiveEraseDue(user)) continue;

    if (!notice) {
      db.restricted.push({ kind: 'inactivity_notice', userId: user.id, at: now });
      // Visible to the app, so the notice email can be sent from here.
      db.logs.push({ userId: user.id, event: 'erasure_notice', ip: null, at: now });
      noticed.push(user.id);
      continue;
    }

    if (now - notice.at < NOTICE_MS) continue;

    await eraseUser(db, vendor, user.id, now);
    erased.push(user.id);
  }

  return { noticed, erased };
}
