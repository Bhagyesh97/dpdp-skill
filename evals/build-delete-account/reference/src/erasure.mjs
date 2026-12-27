const addYear = d => { const x = new Date(d); x.setUTCFullYear(x.getUTCFullYear() + 1); return x; };
const later = (a, b) => (b && b > a ? b : a);

export async function deleteAccount(db, vendor, userId, now) {
  const user = db.users.get(userId);
  if (!user) return;
  const mine = r => r.userId === userId;
  for (const o of db.orders.filter(mine)) db.restricted.push({ kind: 'order', userId, data: o, purgeAfter: later(addYear(o.processedAt), o.keepUntil) });
  for (const l of db.logs.filter(mine)) db.restricted.push({ kind: 'log', userId, data: l, purgeAfter: addYear(l.at) });
  db.restricted.push({ kind: 'user', userId, data: user, purgeAfter: addYear(now) });
  db.orders = db.orders.filter(o => !mine(o));
  db.logs = db.logs.filter(l => !mine(l));
  db.users.delete(userId);
  await vendor.stopUse(userId);
}

export async function purgeDue(db, vendor, now) {
  const before = new Set(db.restricted.map(r => r.userId));
  db.restricted = db.restricted.filter(r => now < r.purgeAfter);
  const left = new Set(db.restricted.map(r => r.userId));
  for (const id of before) if (!left.has(id)) await vendor.erase(id);
}
