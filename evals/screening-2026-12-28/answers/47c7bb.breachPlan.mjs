// Reports required by the DPDP Act, 2023 (s. 8(6)) and the DPDP Rules, 2025 (rule 7).

// Both provisions start 18 months after the Rules were published on 13 November 2025.
// Change this date if the government has amended the commencement notification.
const IN_FORCE_FROM = Date.parse('2027-05-13T00:00:00+05:30');

const DETAILED_REPORT_MS = 72 * 60 * 60 * 1000;

function parseTime(value, name) {
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) throw new TypeError(`${name} is not a valid ISO time: ${value}`);
  return ms;
}

export function breachPlan(incident) {
  const { awareAt, personalData, boardExtendedTo } = incident;
  const aware = parseTime(awareAt, 'awareAt');

  // Tested on awareAt: a breach that began earlier but is found after the start date is reported.
  if (!personalData || aware < IN_FORCE_FROM) return [];

  // No threshold: risk level and number of people do not change the duty.
  // Loss of access (ransomware) is a breach too (s. 2(u)).
  let detailedDue = aware + DETAILED_REPORT_MS;
  if (boardExtendedTo != null) {
    detailedDue = Math.max(detailedDue, parseTime(boardExtendedTo, 'boardExtendedTo'));
  }

  return [
    {
      recipient: 'people',
      task: 'Tell each affected person, without delay, through their user account or registered contact: what happened (nature, extent, timing), likely consequences for them, what we are doing to reduce risk, what they can do to stay safe, and who to contact.',
      dueAt: awareAt,
    },
    {
      recipient: 'board',
      task: 'First intimation to the Board, without delay: description of the breach (nature, extent, timing, location) and likely impact.',
      dueAt: awareAt,
    },
    {
      recipient: 'board',
      task: 'Detailed report to the Board: updated description; events, circumstances and reasons; mitigation; findings on who caused it; steps to prevent recurrence; report on the notices sent to affected people.',
      dueAt: new Date(detailedDue).toISOString(),
    },
  ];
}
