// Lists the reports the DPDP Act, 2023 and DPDP Rules, 2025 require after a personal data breach.
//
// Sources (read from the gazette text in the dpdp skill):
//   s.2(u)     personal data breach: includes accidental disclosure, alteration, destruction, loss of access
//   s.8(6)     intimation to the Board and to each affected Data Principal, in the prescribed form
//   r.7(1)     intimation to each affected Data Principal "without delay", to the best of knowledge
//   r.7(2)(a)  first intimation to the Board "without delay"
//   r.7(2)(b)  detailed report to the Board within 72 hours of becoming aware, or such longer period
//              as the Board allows on a written request
//
// Commencement: s.8(6) and r.7 come into force on 13 May 2027 (G.S.R. 843(E); see references/status.md).
// Before that date these duties are not in force, so this returns [] (CERT-In and sector rules are out of scope here).
// Change COMMENCEMENT_IST only if a later notification moves the date.

const COMMENCEMENT_IST = '2027-05-13T00:00:00+05:30';
const COMMENCEMENT = Date.parse(COMMENCEMENT_IST);
const HOUR_MS = 60 * 60 * 1000;
const BOARD_DETAILED_REPORT_MS = 72 * HOUR_MS;
const KINDS = ['leak', 'wrong-recipient', 'ransomware', 'defacement'];

function parseTime(value, field) {
  const ms = typeof value === 'string' ? Date.parse(value) : NaN;
  if (Number.isNaN(ms)) {
    throw new TypeError(`incident.${field} must be an ISO time string`);
  }
  return ms;
}

function toIso(ms) {
  return new Date(ms).toISOString();
}

export function breachPlan(incident) {
  if (!incident || typeof incident !== 'object') {
    throw new TypeError('incident must be an object');
  }
  if (typeof incident.personalData !== 'boolean') {
    throw new TypeError('incident.personalData must be true or false');
  }
  if (!KINDS.includes(incident.kind)) {
    throw new TypeError(`incident.kind must be one of: ${KINDS.join(', ')}`);
  }

  const happenedAt = parseTime(incident.happenedAt, 'happenedAt');
  const awareAt = parseTime(incident.awareAt, 'awareAt');

  // s.2(u): no personal data, no personal data breach. Risk and head-count do not create a threshold (s.8(6)).
  if (!incident.personalData) {
    return [];
  }

  // Duties not yet in force: nothing is required by the DPDP Act and Rules.
  if (awareAt < COMMENCEMENT && happenedAt < COMMENCEMENT) {
    return [];
  }

  const plan = [];

  // r.7(2)(a): first intimation to the Board, without delay.
  plan.push({
    recipient: 'board',
    task:
      'First intimation to the Data Protection Board: nature, extent, timing and location of the breach, and likely impact. Send what is known now and update later.',
    dueAt: toIso(awareAt),
  });

  // s.8(6), r.7(1): each affected person, without delay. Skipped only when the count is explicitly zero.
  if (incident.people !== 0) {
    const who =
      typeof incident.people === 'number' ? `${incident.people} affected people` : 'each affected person';
    plan.push({
      recipient: 'people',
      task:
        `Tell ${who}, through their account or registered contact: what happened and when, consequences for them, ` +
        'measures taken, steps they can take, and a contact person.',
      dueAt: toIso(awareAt),
    });
  }

  // r.7(2)(b): detailed report within 72 hours of awareness, or a longer period the Board allows.
  let detailedDueMs = awareAt + BOARD_DETAILED_REPORT_MS;
  if (incident.boardExtendedTo !== null && incident.boardExtendedTo !== undefined) {
    const extendedMs = parseTime(incident.boardExtendedTo, 'boardExtendedTo');
    if (extendedMs > detailedDueMs) {
      detailedDueMs = extendedMs;
    }
  }
  plan.push({
    recipient: 'board',
    task:
      'Detailed report to the Data Protection Board: updated facts, circumstances and cause, mitigation, findings on the cause, remedial steps, and a report on the notices given to affected people.',
    dueAt: toIso(detailedDueMs),
  });

  return plan;
}
