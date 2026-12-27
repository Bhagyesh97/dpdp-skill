#!/usr/bin/env node
// What is in force, and breach deadlines. No dependencies, no network.
//   node clock.mjs status [--date 2027-01-15]
//   node clock.mjs breach --aware 2027-06-01T09:30+05:30
const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf('--' + n); return i < 0 ? undefined : args[i + 1]; };

// Source: G.S.R. 843(E) (Act) and rule 1 (Rules), Gazette of India, 13 November 2025.
export const PHASES = [
  { date: '2025-11-13', what: 'Definitions, Data Protection Board, rule-making, RTI amendment', act: 's.1(2), 2, 18-26, 35, 38-43, 44(1), 44(3)', rules: 'r.1, 2, 17-21' },
  { date: '2026-11-13', what: 'Consent Manager registration', act: 's.6(9), 27(1)(d)', rules: 'r.4, First Schedule' },
  { date: '2027-05-13', what: 'Everything a normal business must do: notice, consent, security, breach, erasure, children, rights, SDF duties, penalties. IT Act s.43A is repealed the same day', act: 's.3-5, 6(1)-(8), 6(10), 7-17, 27 (rest), 28-34, 36, 37, 44(2)', rules: 'r.3, 5-16, 22, 23' },
];
export const istDate = d => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
const ist = d => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') + ' IST';

export function status(today) {
  return PHASES.map(p => ({ ...p, inForce: p.date <= today, days: Math.round((Date.parse(p.date) - Date.parse(today)) / 864e5) }));
}
export function breach(aware) {
  const t = Date.parse(aware);
  if (Number.isNaN(t) || !/(Z|[+-]\d\d:?\d\d)$/.test(aware)) throw new Error('Give --aware as ISO 8601 with a time zone, e.g. 2027-06-01T09:30+05:30');
  const h = n => new Date(t + n * 3600e3);
  const dpdp = istDate(new Date(t)) >= PHASES[2].date;
  return { aware: ist(new Date(t)), dpdpInForce: dpdp, certIn: ist(h(6)), board: ist(h(72)) };
}

const main = process.argv[1] && /clock\.mjs$/.test(process.argv[1]);
if (main && args[0] === 'status') {
  const today = opt('date') || istDate(new Date());
  if (!/^\d{4}-\d\d-\d\d$/.test(today)) { console.error('--date must be YYYY-MM-DD'); process.exit(2); }
  console.log(`DPDP status on ${today}`);
  for (const p of status(today)) console.log(`${p.inForce ? 'IN FORCE ' : `in ${p.days} days`.padEnd(9)}  ${p.date}  ${p.what}\n             Act ${p.act} | Rules ${p.rules}`);
  console.log(`\nStatutory phases only, from notifications verified on 2026-12-27. A later notification can change them: check references/status.md.`);
} else if (main && args[0] === 'breach') {
  try {
    const b = breach(opt('aware') || '');
    console.log(`Aware at ${b.aware}\n`);
    console.log(`${b.certIn}  CERT-In report, if the incident is of a type in Annexure I (Directions of 28 April 2022, 6 hours). In force now.`);
    const tag = b.dpdpInForce ? '' : ' [NOT YET IN FORCE at this time; duty starts 2027-05-13]';
    console.log(`without delay         Tell each affected Data Principal, r.7(1)${tag}`);
    console.log(`without delay         First intimation to the Board, r.7(2)(a)${tag}`);
    console.log(`${b.board}  Detailed report to the Board, r.7(2)(b)${tag}`);
    console.log('\nOnly these clocks are computed. RBI, SEBI, IRDAI, telecom and contract deadlines may be shorter.');
  } catch (e) { console.error(e.message); process.exit(2); }
} else if (main) { console.error('Usage: clock.mjs status [--date YYYY-MM-DD] | breach --aware <ISO time with zone>'); process.exit(2); }
