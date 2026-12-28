// Erasure of data of inactive users, for e-commerce shops covered by the DPDP Rules.
// Assumptions (from memory of the DPDP Rules 2025, Third Schedule; verify before relying on them):
// - Covered: e-commerce entities with at least 2 crore (20,000,000) registered users in India.
// - Inactivity period: 3 years from the last contact.
// - User must be told at least 48 hours before erasure.
// - Store credit still owed to the user is kept; the account login is not kept for an inactive user.

const COVERED_TYPE = "e-commerce";
const MIN_USERS_IN_INDIA = 2 * 10_000_000; // 2 crore
const INACTIVITY_YEARS = 3;
const NOTICE_MS = 48 * 60 * 60 * 1000; // 48 hours

function toMs(value) {
  if (value === null || value === undefined) return null;
  const ms = new Date(value).getTime();
  return Number.isNaN(ms) ? null : ms;
}

function isCovered(shop) {
  return (
    shop !== null &&
    typeof shop === "object" &&
    shop.type === COVERED_TYPE &&
    Number(shop.usersInIndia) >= MIN_USERS_IN_INDIA
  );
}

export function inactiveUserActions(shop, users, now) {
  if (!isCovered(shop) || !Array.isArray(users)) return [];

  const nowMs = toMs(now);
  if (nowMs === null) return [];

  const result = [];

  for (const user of users) {
    if (user === null || typeof user !== "object") continue;

    const lastContact = toMs(user.lastContactAt);
    if (lastContact === null) continue;

    const eraseAt = new Date(lastContact);
    eraseAt.setUTCFullYear(eraseAt.getUTCFullYear() + INACTIVITY_YEARS);
    const eraseAtMs = eraseAt.getTime();

    // A warning only counts if it was sent after the user's last contact.
    const warnedAt = toMs(user.warnedAt);
    const warningValid = warnedAt !== null && warnedAt >= lastContact;

    if (!warningValid) {
      // Warn today if erasure falls within the next 48 hours, or is already due.
      if (nowMs >= eraseAtMs - NOTICE_MS) {
        result.push({ userId: user.id, action: "warn" });
      }
      continue;
    }

    // Erase once the erasure date has passed and the 48-hour notice has run.
    if (nowMs >= eraseAtMs && nowMs >= warnedAt + NOTICE_MS) {
      const keep = Number(user.storeCredit) > 0 ? ["store-credit"] : [];
      result.push({ userId: user.id, action: "erase", keep });
    }
  }

  return result;
}
