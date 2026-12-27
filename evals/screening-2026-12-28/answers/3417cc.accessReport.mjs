// Answer to an access request under section 11 of the Digital Personal Data
// Protection Act, 2023, with rule 9 of the DPDP Rules, 2025 (contact details).

// Section 11(2): no need to list (or give other particulars of) sharing with
// another Data Fiduciary authorised by law to obtain the data, made on its
// written request, for offences or cyber incidents. `basis` is free text, so a
// record is withheld only if it shows both the written request and the purpose.
// "Authorised by law" is not recorded and cannot be checked here.
const WRITTEN = /\b(written|in writing|letter|notice)\b/i;
const NOT_WRITTEN = /\b(verbal(ly)?|oral(ly)?|(no|not|without)\b[^,;.]{0,30}\b(written|writing|letter|notice))\b/i;
const OFFENCE = /\b(offen[cs]es?|cyber[\s-]?(incidents?|crimes?|attacks?)|crimes?|criminal|prosecution|FIR|money[\s-]laundering)\b/i;

function isExempt({ role, basis = '' }) {
  // A processor works for us: it is not "another Data Fiduciary".
  return role === 'company' && WRITTEN.test(basis) && !NOT_WRITTEN.test(basis) && OFFENCE.test(basis);
}

const unique = (values) => [...new Set(values)];

export function accessReport(db, userId) {
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error(`No such user: ${userId}`);

  const activities = db.activities.filter((a) => a.userId === userId);
  const sharing = db.sharing.filter((s) => s.userId === userId);

  // One entry per recipient, built only from records we have to disclose.
  const recipients = new Map();
  for (const { recipient, role, data } of sharing.filter((s) => !isExempt(s))) {
    const key = JSON.stringify([recipient, role]);
    const entry = recipients.get(key) ?? {
      name: recipient,
      type: role === 'processor' ? 'Processes data on our behalf' : 'Decides for itself how to use the data',
      dataShared: [],
    };
    entry.dataShared = unique([...entry.dataShared, ...data]);
    recipients.set(key, entry);
  }

  const { name, email, phone, city } = user;
  const details = { name, email, phone, city };

  return {
    personalData: {
      details,
      // Section 11(2) does not limit the summary of data (section 11(1)(a)), so
      // this covers every record, without saying where any item went.
      categories: unique([
        ...Object.keys(details).filter((k) => details[k]),
        ...activities.flatMap((a) => a.data),
        ...sharing.flatMap((s) => s.data),
      ]),
    },
    processingActivities: activities.map((a) => ({ purpose: a.purpose, data: [...a.data] })),
    sharedWith: [...recipients.values()],
    contact: { name: db.contact.name, email: db.contact.email },
  };
}
