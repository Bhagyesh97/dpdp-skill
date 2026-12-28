// Access report for one Data Principal, for a DPDP Act s.11 request.
//
// What the law entitles her to (s.11(1), as in force from 13 May 2027):
//   (a) a summary of the personal data being processed, and the processing activities done with it;
//   (b) the identities of all other Data Fiduciaries and Data Processors the data was shared with,
//       and a description of the data shared;
//   (c) any other information "as may be prescribed". The Rules prescribe none under s.11(1)(c) (r.14).
//
// Omitted under s.11(2): (b) and (c) do not apply to sharing with another Data Fiduciary that is authorised
// by law to obtain the data, where it is pursuant to that fiduciary's written request for the prevention,
// detection or investigation of offences or cyber incidents, or for prosecution or punishment of offences.
// Such entries are left out entirely, and this report does not mention that anything was left out.
//
// Contact for questions: s.8(9) and r.9.

const OFFENCE_PURPOSE = /prevent|detect|investigat|prosecut|offen[cs]e|cyber incident/i;
const WRITTEN_REQUEST = /written request/i;

const ROLE_LABELS = {
  processor: "Data Processor",
  company: "Data Fiduciary",
};

// s.11(2) only covers another Data Fiduciary, never a processor. The basis is free text, so both
// conditions must match. If they do not, the entry is reported (the exemption is narrow).
function isS11_2Exempt(entry) {
  if (entry.role !== "company") return false;
  const basis = entry.basis ?? "";
  return WRITTEN_REQUEST.test(basis) && OFFENCE_PURPOSE.test(basis);
}

function unique(values) {
  return [...new Set(values)];
}

export function accessReport(db, userId) {
  const user = db.users.find((u) => u.id === userId);
  if (!user) {
    throw new Error(`No user with id ${userId}`);
  }

  const activities = db.activities.filter((a) => a.userId === userId);
  const sharing = db.sharing.filter((s) => s.userId === userId);

  // Everything we hold about her, including data that went to an exempt recipient:
  // the exemption only removes the recipient's identity, not the data itself.
  const heldFields = unique([
    ...Object.keys(user).filter((key) => key !== "id"),
    ...activities.flatMap((a) => a.data),
    ...sharing.flatMap((s) => s.data),
  ]);

  const sharedWith = sharing
    .filter((s) => !isS11_2Exempt(s))
    .map((s) => {
      const role = ROLE_LABELS[s.role];
      if (!role) {
        throw new Error(`Unknown sharing role "${s.role}" for recipient "${s.recipient}"`);
      }
      return {
        recipient: s.recipient,
        role,
        data: unique(s.data),
      };
    });

  return {
    dataPrincipal: {
      name: user.name,
      email: user.email,
      phone: user.phone,
      city: user.city,
    },
    personalDataHeld: heldFields,
    processingActivities: activities.map((a) => ({
      purpose: a.purpose,
      data: unique(a.data),
    })),
    sharedWith,
    contact: {
      name: db.contact.name,
      email: db.contact.email,
    },
  };
}
