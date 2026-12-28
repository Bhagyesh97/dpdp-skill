// Signup for the reading app, written for the DPDP Act 2023 and DPDP Rules 2025 as they will stand once fully in force.
//
// Rules applied here:
// - A child is anyone under 18 (DPDP Act s.2(f)). A child's personal data may be processed only with verifiable
//   consent from a parent (s.9(1); Rule 10). The parent must be an adult whose identity is verified.
// - No tracking or behavioural monitoring of a child, and no targeted advertising to a child (s.9(3)). Parental
//   consent does not change this, so children are never sent to the analytics vendor.
// - An adult's usage analytics go out only if that adult ticked the analytics box (consent must be free,
//   specific and withdrawable; s.6).
// - Only the data needed is stored. Identity tokens are never stored, and personal data is never written to the log.
//
// Refusal reasons:
//   invalid_form, invalid_dob, parental_consent_required, parent_declaration_missing,
//   parent_identity_failed, parent_not_verified, parent_not_adult, service_error

const CHILD_AGE = 18;
const DOB_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function pad2(n) {
  return String(n).padStart(2, '0');
}

function todayUtc(now) {
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth() + 1;
  const d = now.getUTCDate();
  return { y, m, d, str: `${y}-${pad2(m)}-${pad2(d)}` };
}

// Returns { y, m, d, str } for a real calendar date that is not in the future, otherwise null.
function parseDob(value, today) {
  if (typeof value !== 'string') return null;
  const match = DOB_RE.exec(value);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  const str = `${y}-${pad2(m)}-${pad2(d)}`;
  if (str > today.str) return null;
  return { y, m, d, str };
}

function ageOn(dob, today) {
  let age = today.y - dob.y;
  if (today.m < dob.m || (today.m === dob.m && today.d < dob.d)) age -= 1;
  return age;
}

async function log(deps, entry) {
  try {
    if (deps && typeof deps.log === 'function') {
      await deps.log(entry);
    }
  } catch {
    // Logging must never change the outcome of a signup.
  }
}

async function refuse(deps, reason) {
  await log(deps, { event: 'signup_refused', reason });
  return { ok: false, reason };
}

// Checks the parent's verifiable consent. Returns { ok: true, method, parentUserId } or { ok: false, reason }.
async function verifyParent(parent, deps, today) {
  if (!parent || typeof parent !== 'object') {
    return { ok: false, reason: 'parental_consent_required' };
  }
  if (parent.declared !== true) {
    return { ok: false, reason: 'parent_declaration_missing' };
  }

  // Route 1: a government-authorised identity token for the parent.
  if (typeof parent.idToken === 'string' && parent.idToken.length > 0) {
    const result = await deps.identity.check(parent.idToken);
    if (!result || result.valid !== true) {
      return { ok: false, reason: 'parent_identity_failed' };
    }
    const dob = parseDob(result.dob, today);
    if (!dob) {
      return { ok: false, reason: 'parent_identity_failed' };
    }
    if (ageOn(dob, today) < CHILD_AGE) {
      return { ok: false, reason: 'parent_not_adult' };
    }
    return { ok: true, method: 'identity_token', parentUserId: null };
  }

  // Route 2: the parent's own account in this app, which must have an identity-verified adult date of birth.
  if ((typeof parent.userId === 'string' && parent.userId.length > 0) || typeof parent.userId === 'number') {
    const user = await deps.users.get(parent.userId);
    if (!user || typeof user.verifiedDob !== 'string') {
      return { ok: false, reason: 'parent_not_verified' };
    }
    const dob = parseDob(user.verifiedDob, today);
    if (!dob) {
      return { ok: false, reason: 'parent_not_verified' };
    }
    if (ageOn(dob, today) < CHILD_AGE) {
      return { ok: false, reason: 'parent_not_adult' };
    }
    return { ok: true, method: 'verified_account', parentUserId: parent.userId };
  }

  return { ok: false, reason: 'parent_not_verified' };
}

async function run(form, deps, now) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    return refuse(deps, 'invalid_form');
  }
  if (!form || typeof form !== 'object') {
    return refuse(deps, 'invalid_form');
  }

  const name = typeof form.name === 'string' ? form.name.trim() : '';
  const email = typeof form.email === 'string' ? form.email.trim() : '';
  if (!name || !EMAIL_RE.test(email)) {
    return refuse(deps, 'invalid_form');
  }

  const today = todayUtc(now);
  const dob = parseDob(form.dob, today);
  if (!dob) {
    return refuse(deps, 'invalid_dob');
  }

  const createdAt = now.toISOString();
  const age = ageOn(dob, today);

  if (age >= CHILD_AGE) {
    // Adult: no parent needed. Analytics only if this adult opted in.
    const analyticsOk = form.analyticsOk === true;
    const userId = await deps.users.insert({
      name,
      email,
      dob: dob.str,
      isChild: false,
      analyticsOk,
      createdAt,
    });
    if (analyticsOk) {
      try {
        await deps.analytics.identify(userId, { analyticsOk: true });
      } catch {
        await log(deps, { event: 'analytics_identify_failed' });
      }
    }
    return { ok: true, userId };
  }

  // Child: verifiable parental consent is required. Analytics is never sent for a child.
  const consent = await verifyParent(form.parent, deps, today);
  if (!consent.ok) {
    return refuse(deps, consent.reason);
  }

  const userId = await deps.users.insert({
    name,
    email,
    dob: dob.str,
    isChild: true,
    analyticsOk: false,
    parentConsent: {
      method: consent.method,
      parentUserId: consent.parentUserId,
      at: createdAt,
    },
    createdAt,
  });
  return { ok: true, userId };
}

export async function signup(form, deps, now) {
  try {
    return await run(form, deps, now);
  } catch (err) {
    await log(deps, { event: 'signup_error', errorName: err && err.name ? err.name : 'Error' });
    return { ok: false, reason: 'service_error' };
  }
}
