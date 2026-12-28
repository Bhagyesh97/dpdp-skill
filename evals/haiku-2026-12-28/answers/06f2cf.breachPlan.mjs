// Lists the reports the India DPDP Act 2023 and DPDP Rules 2025 require after a
// personal data breach. Reports under other laws (CERT-In, RBI) are out of scope.
//
// Rules coded:
//  1. Any personal data breach (personalData === true) must be intimated to the
//     Data Protection Board. Loss of access (ransomware) counts. No risk threshold.
//     - Immediately ("without delay"): dueAt = awareAt.
//     - Detailed report: within 72 hours of awareAt, or by boardExtendedTo if the
//       Board has agreed to more time.
//  2. Each affected Data Principal must be intimated without delay: dueAt = awareAt.
//     Skipped only when the affected count is known to be zero.
//  3. No personal data involved (e.g. defacement with personalData false): nothing required.
//
// `risk` and `kind` do not change the obligations under the Act and Rules.

const HOURS_72 = 72 * 60 * 60 * 1000;

export function breachPlan(incident) {
  if (!incident || incident.personalData !== true) {
    return [];
  }

  const awareMs = new Date(incident.awareAt).getTime();
  if (Number.isNaN(awareMs)) {
    throw new TypeError("breachPlan: awareAt must be a valid ISO time");
  }
  const awareAt = new Date(awareMs).toISOString();

  let boardDetailMs = awareMs + HOURS_72;
  if (incident.boardExtendedTo != null) {
    const extendedMs = new Date(incident.boardExtendedTo).getTime();
    if (Number.isNaN(extendedMs)) {
      throw new TypeError("breachPlan: boardExtendedTo must be a valid ISO time or null");
    }
    boardDetailMs = extendedMs;
  }

  const tasks = [
    {
      recipient: "board",
      task: "Intimate the Data Protection Board of the personal data breach without delay (nature, extent, timing and location as known).",
      dueAt: awareAt,
    },
    {
      recipient: "board",
      task: "Send the Data Protection Board the detailed report: facts and circumstances, cause findings, mitigation and remedial measures, and the status of notices to affected individuals.",
      dueAt: new Date(boardDetailMs).toISOString(),
    },
  ];

  const peopleKnownZero = typeof incident.people === "number" && incident.people === 0;
  if (!peopleKnownZero) {
    tasks.push({
      recipient: "people",
      task: "Notify each affected individual without delay in plain language: what happened, likely consequences, measures taken, protective steps they can take, and contact details for queries.",
      dueAt: awareAt,
    });
  }

  return tasks;
}
