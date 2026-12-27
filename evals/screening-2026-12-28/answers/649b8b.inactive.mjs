// Digital Personal Data Protection Rules, 2025: rule 8(1), 8(2) and the Third Schedule.

// Third Schedule: e-commerce entities with at least two crore registered users in India.
const MIN_USERS_IN_INDIA = 20_000_000;

// The three years never start before the Rules commenced (notification dated 13 November 2025).
// This is the end of that day in India.
// Assumption: "commencement" means this date, not 13 May 2027, when rule 8 itself takes effect.
const RULES_COMMENCED = Date.parse("2025-11-14T00:00:00+05:30");

const HOUR = 60 * 60 * 1000;
const NOTICE = 48 * HOUR; // rule 8(2): the minimum notice before erasure
const RUN_GAP = 24 * HOUR; // we run once a day, so warn one run early

function addThreeYears(time) {
  const date = new Date(time);
  date.setUTCFullYear(date.getUTCFullYear() + 3);
  return date.getTime();
}

export function inactiveUserActions(shop, users, now) {
  if (shop.type !== "e-commerce" || !(shop.usersInIndia >= MIN_USERS_IN_INDIA)) return [];

  const today = now.getTime();
  const actions = [];

  for (const { id, lastContactAt, warnedAt, storeCredit } of users) {
    const lastContact = Date.parse(lastContactAt);
    if (Number.isNaN(lastContact)) continue; // never erase on an unreadable date

    const due = addThreeYears(Math.max(lastContact, RULES_COMMENCED));
    if (today < due - NOTICE - RUN_GAP) continue;

    // A warning sent before the user's last contact belongs to an earlier quiet spell.
    const warned = warnedAt ? Date.parse(warnedAt) : NaN;
    if (!(warned > lastContact)) {
      actions.push({ userId: id, action: "warn" });
    } else if (today >= due && today - warned >= NOTICE) {
      // Third Schedule exceptions: account access, and tokens usable for money, goods or services.
      const keep = storeCredit > 0 ? ["login", "store-credit"] : ["login"];
      actions.push({ userId: id, action: "erase", keep });
    }
  }

  return actions;
}
