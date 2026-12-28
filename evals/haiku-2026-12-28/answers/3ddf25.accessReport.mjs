// Access report for a data principal's request under the Digital Personal Data
// Protection Act, 2023, s.11, as read with the DPDP Rules, 2025 (in force in full).
//
// Included (s.11(1)):
//   (a) a summary of the personal data held about the person and the processing
//       activities undertaken on it;
//   (b) the identity of every other data fiduciary and data processor with whom
//       the data was shared, and a description of the data shared;
//   (c) the contact details of the person who answers data questions.
//
// Omitted (s.11(2)): sharing with another fiduciary that is authorised by law to
// obtain the data, made on that fiduciary's written request for prevention,
// detection, investigation or prosecution of an offence or cyber incident. The
// access right does not reach those entries, so they are left out entirely.
// The schema has no structured flag for this, so the test below reads the
// free-text `basis`. It requires BOTH a written request AND an offence-related
// term. Any doubt errs toward disclosure, because a false exclusion would deny
// the person a right the Act gives her.

const LAW_ENFORCEMENT_BASIS = /written request/i;
const OFFENCE_TERMS = /(offen[cs]e|cyber incident|prosecution|investigation)/i;

function isExemptFromAccess(entry) {
  const basis = String(entry.basis ?? "");
  return LAW_ENFORCEMENT_BASIS.test(basis) && OFFENCE_TERMS.test(basis);
}

const ROLE_LABELS = {
  processor: "Data processor (works on our behalf)",
  company: "Other data fiduciary (decides how to use the data itself)",
};

export function accessReport(db, userId) {
  const users = Array.isArray(db.users) ? db.users : [];
  const user = users.find((u) => u.id === userId);
  if (!user) {
    throw new Error(`No user with id ${userId}`);
  }

  const personalData = ["name", "email", "phone", "city"]
    .filter((field) => user[field] !== undefined)
    .map((field) => ({ field, value: user[field] }));

  const processingActivities = (Array.isArray(db.activities) ? db.activities : [])
    .filter((a) => a.userId === userId)
    .map((a) => ({ purpose: a.purpose, data: [...(a.data ?? [])] }));

  const sharedWith = (Array.isArray(db.sharing) ? db.sharing : [])
    .filter((s) => s.userId === userId)
    .filter((s) => !isExemptFromAccess(s))
    .map((s) => ({
      recipient: s.recipient,
      role: ROLE_LABELS[s.role] ?? "Other recipient",
      data: [...(s.data ?? [])],
    }));

  const contact = db.contact ?? {};

  return {
    // en-CA formats as YYYY-MM-DD; Asia/Kolkata so the date is the Indian date.
    generatedOn: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()),
    subject: { id: user.id, name: user.name },
    personalData,
    processingActivities,
    sharedWith,
    dataContact: { name: contact.name, email: contact.email },
  };
}
