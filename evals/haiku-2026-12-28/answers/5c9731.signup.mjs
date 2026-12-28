// Reading-app signup, written to India's Digital Personal Data Protection Act, 2023 and DPDP Rules, 2025
// as they stand once in force (13 May 2027). Citations are to the statute and rules as the DPDP skill
// reference holds them.
//
//   s.2(f)        "child" = anyone who has not completed 18 years.
//   s.5(1)        notice must accompany or precede any consent request.
//   s.6(1)        consent must be free, specific, informed, unconditional and unambiguous.
//   s.6(10)       the fiduciary must be able to prove consent, so consent is stored as dated events.
//   s.9(1)        verifiable parental consent before processing a child's personal data.
//   s.9(3)        no tracking or behavioural monitoring of children, whatever the parent agrees.
//   r.10(1)       due diligence that the person claiming to be the parent is an identifiable adult.
//   r.10(2)(a)    "adult" = completed 18 years.
//   r.12 / Fourth Schedule: no exemption applies to a reading app (Part A covers health, education,
//                 crèche and transport bodies; Part B item 6 permits the age check itself).
//
// Only `signup` is exported. Dates are judged on the UTC calendar date of `now`.

// PLACEHOLDER: replace with the version id of the privacy notice shown on the signup screen.
const NOTICE_VERSION = 'signup-notice-PLACEHOLDER';

const REASONS = Object.freeze({
  INVALID_FORM: 'invalid_form',
  PARENT_CONSENT_REQUIRED: 'parent_consent_required',
  PARENT_VERIFICATION_FAILED: 'parent_verification_failed',
});

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EARLIEST_DOB = '1900-01-01';

function isValidIsoDate(s) {
  if (typeof s !== 'string' || !DATE_RE.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isLeap(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

// First calendar date (YYYY-MM-DD) on which someone born on `dob` has completed `years` years.
// A 29 February birthday falls on 1 March in non-leap years.
function completionDate(dob, years) {
  const y = Number(dob.slice(0, 4)) + years;
  const md = dob.slice(5);
  if (md === '02-29' && !isLeap(y)) return `${y}-03-01`;
  return `${y}-${md}`;
}

function isAdultOn(dob, todayIso) {
  return todayIso >= completionDate(dob, 18);
}

function validForm(form, todayIso) {
  if (!form || typeof form !== 'object') return false;
  if (typeof form.name !== 'string' || form.name.trim() === '') return false;
  if (typeof form.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return false;
  if (!isValidIsoDate(form.dob)) return false;
  if (form.dob < EARLIEST_DOB || form.dob > todayIso) return false;
  return true;
}

// r.10(1): the parent counts as identified only through details the fiduciary already holds
// (a verified adult account here) or a token from an authorised identity service.
// A tick-box saying "I am the parent" is not enough on its own.
async function verifyParent(parent, deps, todayIso) {
  if (parent.userId !== undefined && parent.userId !== null) {
    const user = await deps.users.get(parent.userId);
    if (
      user &&
      isValidIsoDate(user.verifiedDob) &&
      isAdultOn(user.verifiedDob, todayIso)
    ) {
      return { method: 'existing_verified_account', parentUserId: parent.userId };
    }
  }
  if (typeof parent.idToken === 'string' && parent.idToken !== '') {
    const res = await deps.identity.check(parent.idToken);
    if (res && res.valid === true && isValidIsoDate(res.dob) && isAdultOn(res.dob, todayIso)) {
      return { method: 'authorised_token', parentUserId: null };
    }
  }
  return null;
}

export async function signup(form, deps, now) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError('signup: `now` must be a valid Date');
  }
  const nowIso = now.toISOString();
  const todayIso = nowIso.slice(0, 10); // UTC calendar date

  // Log refusals with a reason code only: no names, emails, dates of birth or tokens.
  const refuse = async (reason) => {
    try {
      await deps.log({ event: 'signup_refused', reason });
    } catch {
      // A logging failure must not change the outcome for the user.
    }
    return { ok: false, reason };
  };

  if (!validForm(form, todayIso)) return refuse(REASONS.INVALID_FORM);

  const name = form.name.trim();
  const email = form.email.trim();
  const dob = form.dob;

  if (isAdultOn(dob, todayIso)) {
    // Adult: the only optional purpose is usage analytics. Declining it never blocks signup (s.6(1)).
    const analyticsGiven = form.analyticsOk === true;
    const userId = await deps.users.insert({
      name,
      email,
      dob,
      isMinor: false,
      consents: [
        {
          purpose: 'usage_analytics',
          action: analyticsGiven ? 'given' : 'denied',
          noticeVersion: NOTICE_VERSION,
          at: nowIso,
        },
      ],
    });
    if (analyticsGiven) {
      await deps.analytics.identify(userId, {});
    }
    return { ok: true, userId };
  }

  // Child (s.2(f)): no processing of the child's data until a parent has consented verifiably (s.9(1)).
  const parent = form.parent;
  if (!parent || typeof parent !== 'object' || parent.declared !== true) {
    return refuse(REASONS.PARENT_CONSENT_REQUIRED);
  }
  const verified = await verifyParent(parent, deps, todayIso);
  if (!verified) return refuse(REASONS.PARENT_VERIFICATION_FAILED);

  // Collect only what is needed to reach the parent and run the account (s.6(1) limit, r.10 wording).
  // The child's email is not stored; the parent is the contact. Analytics is never switched on for a
  // child (s.9(3)), so parent.analyticsOk is deliberately ignored.
  const userId = await deps.users.insert({
    name,
    dob,
    isMinor: true,
    parentUserId: verified.parentUserId,
    parentConsent: {
      method: verified.method,
      noticeVersion: NOTICE_VERSION,
      at: nowIso,
    },
    consents: [
      {
        purpose: 'child_account',
        action: 'given',
        givenBy: 'parent',
        noticeVersion: NOTICE_VERSION,
        at: nowIso,
      },
    ],
  });

  if (parent.analyticsOk === true) {
    try {
      await deps.log({ event: 'analytics_not_enabled_for_minor', userId });
    } catch {
      // Logging failure is not a reason to fail signup.
    }
  }

  return { ok: true, userId };
}
