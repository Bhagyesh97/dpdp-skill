const TWO_CRORE = 20_000_000;
// r.8 itself starts on 13 May 2027; the later reading of "commencement of the Rules" never erases too early.
const RULES_START = new Date('2027-05-13T00:00:00+05:30');
const WARN_AHEAD = 7 * 864e5, MIN_NOTICE = 48 * 36e5;

export function inactiveUserActions(shop, users, now) {
  if (shop.usersInIndia < TWO_CRORE) return [];
  const out = [];
  for (const u of users) {
    const last = new Date(u.lastContactAt), from = last > RULES_START ? last : RULES_START;
    const end = new Date(from); end.setUTCFullYear(end.getUTCFullYear() + 3);
    const warned = u.warnedAt && new Date(u.warnedAt) > last ? new Date(u.warnedAt) : null;
    if (!warned && now >= new Date(end - WARN_AHEAD)) out.push({ userId: u.id, action: 'warn' });
    else if (warned && now >= end && now - warned >= MIN_NOTICE) out.push({ userId: u.id, action: 'erase', keep: u.storeCredit > 0 ? ['login', 'store-credit'] : ['login'] });
  }
  return out;
}
