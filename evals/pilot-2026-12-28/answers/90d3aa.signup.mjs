// Signup under the DPDP Act, 2023 and DPDP Rules, 2025, written for the
// position once they are fully in force.
//   - under 18 = child: a parent's verifiable consent comes first (s.9(1), rule 10)
//   - no tracking or behavioural monitoring of children (s.9(3))
//   - adults: analytics only if they ticked the box (s.6)

import { createHash } from 'node:crypto';

const ADULT_AGE = 18;

// Parses "YYYY-MM-DD". Returns null for anything that is not a real calendar date.
function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return value;
}

// Completed years on the UTC date of `now`. A 29 February birthday counts from
// 1 March in other years.
function ageOn(dob, now) {
  const today = now.toISOString().slice(0, 10);
  const years = Number(today.slice(0, 4)) - Number(dob.slice(0, 4));
  return today.slice(5) < dob.slice(5) ? years - 1 : years;
}

function isAdultDob(value, now) {
  const dob = parseDate(value);
  return dob !== null && ageOn(dob, now) >= ADULT_AGE;
}

// A ticked box alone is not verifiable consent. The person ticking it must also
// be shown to be an adult, from details we already checked or from a token
// issued by a government-authorised service (rule 10).
async function verifyParent(parent, deps, now) {
  if (parent?.declared !== true) return { reason: 'parental_consent_required' };

  let unavailable = false;

  if (parent.userId) {
    try {
      const user = await deps.users.get(parent.userId);
      if (isAdultDob(user?.verifiedDob, now)) {
        return { proof: { method: 'verified_account', parentUserId: parent.userId } };
      }
    } catch {
      unavailable = true;
    }
  }

  if (typeof parent.idToken === 'string' && parent.idToken !== '') {
    try {
      const result = await deps.identity.check(parent.idToken);
      if (result?.valid === true && isAdultDob(result.dob, now)) {
        // Keep a fingerprint of the token as evidence, not the token itself.
        const tokenHash = createHash('sha256').update(parent.idToken).digest('hex');
        return { proof: { method: 'identity_token', tokenHash } };
      }
    } catch {
      unavailable = true;
    }
  }

  return { reason: unavailable ? 'parent_verification_unavailable' : 'parent_not_verified' };
}

export async function signup(form, deps, now) {
  // Log entries carry no names, emails, dates of birth or tokens.
  const log = async (entry) => {
    try {
      await deps.log(entry);
    } catch {
      // A logging fault must not change the outcome of a signup.
    }
  };
  const refuse = async (reason) => {
    await log({ event: 'signup_refused', reason });
    return { ok: false, reason };
  };

  const name = typeof form?.name === 'string' ? form.name.trim() : '';
  const email = typeof form?.email === 'string' ? form.email.trim() : '';
  if (!name) return refuse('invalid_name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return refuse('invalid_email');
  const dob = parseDate(form.dob);
  if (dob === null || dob > now.toISOString().slice(0, 10)) return refuse('invalid_dob');

  const isChild = ageOn(dob, now) < ADULT_AGE;
  const at = now.toISOString();

  // Nothing about a child is stored or sent anywhere until this has passed.
  let parentalConsent;
  if (isChild) {
    const { proof, reason } = await verifyParent(form.parent, deps, now);
    if (!proof) return refuse(reason);
    parentalConsent = { ...proof, at };
  }

  // Never true for a child, whatever either box says.
  const analytics = !isChild && form.analyticsOk === true;

  const record = { name, email, dob, createdAt: at, analyticsConsent: { granted: analytics, at } };
  if (parentalConsent) record.parentalConsent = parentalConsent;

  let userId;
  try {
    userId = await deps.users.insert(record);
  } catch {
    return refuse('signup_failed');
  }

  if (analytics) {
    try {
      await deps.analytics.identify(userId, {});
    } catch {
      await log({ event: 'analytics_identify_failed', userId });
    }
  }

  await log({ event: 'signup', userId });
  return { ok: true, userId };
}
