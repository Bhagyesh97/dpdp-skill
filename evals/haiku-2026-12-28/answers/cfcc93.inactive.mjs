// Inactivity erasure for large e-commerce platforms.
// Basis: DPDP Rules, 2025, r.8(1) and r.8(2) with the Third Schedule, item 1 (e-commerce entity,
// not less than 2 crore registered users in India). Excepted from the rule: access to the user account,
// and stored-value tokens that can be used to get goods or services.
// Rule 8 is in force from 13 May 2027. Before that date this returns nothing.

const RULE_8_IN_FORCE = Date.parse('2027-05-13T00:00:00+05:30');
// Third Schedule clock: three years from the later of last contact or commencement of the Rules.
const RULES_COMMENCEMENT = Date.parse('2025-11-13T00:00:00+05:30');
const MIN_INDIA_USERS = 20000000; // 2 crore
const NOTICE_MS = 48 * 60 * 60 * 1000; // r.8(2): at least 48 hours before erasure

function toMs(value) {
  if (value === null || value === undefined) return null;
  const ms = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

function addYears(ms, years) {
  const d = new Date(ms);
  d.setUTCFullYear(d.getUTCFullYear() + years);
  return d.getTime();
}

export function inactiveUserActions(shop, users, now) {
  const nowMs = toMs(now);
  if (nowMs === null || nowMs < RULE_8_IN_FORCE) return [];
  if (!shop || shop.type !== 'e-commerce') return [];
  const indiaUsers = Number(shop.usersInIndia);
  if (!Number.isFinite(indiaUsers) || indiaUsers < MIN_INDIA_USERS) return [];
  if (!Array.isArray(users)) return [];

  const actions = [];
  for (const user of users) {
    if (!user) continue;
    const lastContact = toMs(user.lastContactAt);
    if (lastContact === null) continue;

    const eraseDue = addYears(Math.max(lastContact, RULES_COMMENCEMENT), 3);
    const warnedAt = toMs(user.warnedAt);
    // A warning counts only if the user has not made contact since it was sent.
    const warningValid = warnedAt !== null && warnedAt >= lastContact;

    if (!warningValid) {
      // Warn from 48 hours before the erasure date; if that date has already passed, warn today.
      if (nowMs >= eraseDue - NOTICE_MS) {
        actions.push({ userId: user.id, action: 'warn' });
      }
      continue;
    }

    // Erase once the period has run out and at least 48 hours have passed since the warning.
    const eraseAt = Math.max(eraseDue, warnedAt + NOTICE_MS);
    if (nowMs >= eraseAt) {
      const keep = ['login'];
      if (Number(user.storeCredit) > 0) keep.push('store-credit');
      actions.push({ userId: user.id, action: 'erase', keep });
    }
  }
  return actions;
}
