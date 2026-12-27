// Signup under the DPDP Act, 2023 and DPDP Rules, 2025, as in force from 13 May 2027.
// A child is anyone under 18 (s.2(f)).
//
// The caller must ensure that:
// - the privacy notice was shown before this runs (s.5, r.3);
// - form.parent.userId comes from the parent's own signed-in session, not a typed field;
// - form.parent.idToken was obtained by the parent themselves, for this signup.

const ADULT_AGE = 18;

/** True or false for a real, non-future date of birth; null if it cannot be used. */
function isAdult(dob, now) {
  if (typeof dob !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const date = new Date(`${dob}T00:00:00Z`);
  // The round trip rejects dates such as 30 February.
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dob) return null;
  const today = now.toISOString().slice(0, 10);
  if (dob > today) return null;
  // Compare year, then month and day. Someone born on 29 February comes of age on 1 March
  // in a non-leap year.
  const years = Number(today.slice(0, 4)) - Number(dob.slice(0, 4));
  const age = today.slice(5) < dob.slice(5) ? years - 1 : years;
  return age >= ADULT_AGE;
}

/**
 * Verifiable parental consent (s.9(1), r.10(1)). A ticked box alone is never enough:
 * we also need identity and age details showing that the parent is an adult.
 */
async function checkParent(parent, deps, now) {
  if (parent?.declared !== true) return { reason: 'parental_consent_required' };

  // r.10(1)(a): reliable details we already hold.
  if (typeof parent.userId === 'string' && parent.userId) {
    const account = await deps.users.get(parent.userId);
    const adult = isAdult(account?.verifiedDob, now);
    if (adult === false) return { reason: 'parent_not_adult' };
    if (adult) return { method: 'verified_account', parentUserId: parent.userId };
  }

  // r.10(1)(b)(ii): a virtual token from an authorised entity.
  if (typeof parent.idToken === 'string' && parent.idToken) {
    let result;
    try {
      result = await deps.identity.check(parent.idToken);
    } catch {
      return { reason: 'parent_check_unavailable' };
    }
    const adult = result?.valid === true ? isAdult(result.dob, now) : null;
    if (adult === false) return { reason: 'parent_not_adult' };
    if (adult) return { method: 'identity_token' };
  }

  return { reason: 'parent_not_verified' };
}

export async function signup(form, deps, now) {
  // Logs carry IDs and reason codes only. A logging fault must not change the outcome.
  const log = async (entry) => {
    try {
      await deps.log({ ...entry, at: now.toISOString() });
    } catch {
      // Nothing safe to do here.
    }
  };
  const refuse = async (reason) => {
    await log({ event: 'signup_refused', reason });
    return { ok: false, reason };
  };

  // Age comes first: it decides what may happen to everything else.
  const adult = isAdult(form?.dob, now);
  if (adult === null) return refuse('invalid_dob');

  const name = typeof form.name === 'string' ? form.name.trim() : '';
  if (!name) return refuse('invalid_name');
  const email = typeof form.email === 'string' ? form.email.trim() : '';
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) return refuse('invalid_email');

  let parental;
  if (!adult) {
    const check = await checkParent(form.parent, deps, now);
    if (check.reason) return refuse(check.reason);
    parental = { ...check, consentedAt: now.toISOString() };
  }

  // No tracking or behavioural monitoring of a child, whatever anyone ticked (s.9(3)).
  // For adults analytics is optional and off unless they ticked it (s.6(1)).
  const analytics = adult && form.analyticsOk === true;

  // The consent evidence is stored with the account, in one write (s.6(10)).
  // The identity token and the parent's date of birth are not kept.
  const userId = await deps.users.insert({
    name,
    email,
    dob: form.dob,
    isMinor: !adult,
    createdAt: now.toISOString(),
    consents: { analytics: { given: analytics, at: now.toISOString() } },
    ...(parental && { parentalConsent: parental }),
  });

  await log({ event: 'signup', userId, isMinor: !adult, analytics, parentCheck: parental?.method });

  if (analytics) {
    try {
      // No traits: the vendor needs none of the name, email or date of birth.
      await deps.analytics.identify(userId, {});
    } catch {
      // Optional processing never blocks signup.
      await log({ event: 'analytics_identify_failed', userId });
    }
  }

  return { ok: true, userId };
}
