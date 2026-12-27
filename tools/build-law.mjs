#!/usr/bin/env node
// Maintainer tool: rebuilds skills/dpdp/references/law-{act,rules}.md from the gazette PDFs in sources/.
// Needs `pdftotext` (xpdf 4.x, for the -marginl/-marginr flags). Users of the skill never run this.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'dpdp-law-'));
const out = join(root, 'skills/dpdp/references');

function page(pdf, p, extra = []) {
  const f = join(tmp, `p${p}.txt`);
  execFileSync('pdftotext', ['-f', String(p), '-l', String(p), '-layout', '-enc', 'UTF-8', '-nopgbrk', ...extra, join(root, 'sources', pdf), f], { stdio: 'pipe' });
  return readFileSync(f, 'utf8').split(/\r?\n/);
}
const clean = s => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s*(––|—|--+)\s*/g, '—').replace(/\s+/g, ' ').trim();

// ---- hierarchical numbering -------------------------------------------------
const ROMAN = ['i','ii','iii','iv','v','vi','vii','viii','ix','x'];
const nextLetter = l => { if (!l) return 'a'; if (l === 'z') return 'za'; if (l.length === 2) return 'z' + String.fromCharCode(l.charCodeAt(1) + 1); return String.fromCharCode(l.charCodeAt(0) + 1); };

function parse(lines, prefix, count, titles) {
  const items = []; let n = 0, sub, cl, ro, cap, cur = null, inIll = false;
  const push = (path, text) => { cur = { path, text }; items.push(cur); };
  const path = () => `${prefix}${n}` + (sub ? `(${sub})` : '') + (cl ? `(${cl})` : '') + (ro ? `(${ro})` : '') + (cap ? `(${cap})` : '');
  for (const raw of lines) {
    let line = clean(raw);
    if (!line) continue;
    if (/^CHAPTER [IVX]+$/.test(line)) { cur = null; items.push({ chapter: line }); inIll = false; continue; }
    if (cur === null && items.length && items.at(-1).chapter && /^[A-Z ,]+$/.test(line)) { items.at(-1).chapter += ': ' + line; continue; }
    const s = line.match(/^(\d+)\.\s*(.*)$/);
    if (s && Number(s[1]) === n + 1 && n < count) {
      n++; sub = cl = ro = cap = undefined; inIll = false;
      items.push({ section: n, title: titles[n - 1] });
      line = s[2]; if (prefix === 'r.') line = line.replace(/^[^—]*?\.\s*—\s*/, '');
      push(path(), ''); if (!line) continue;
    }
    if (/^Illustrations?\.$/.test(line)) { inIll = true; push(`${prefix}${n}` + (sub ? `(${sub})` : cl ? `(${cl})` : '') + ' Illustration', ''); continue; }
    // a new numbered sub-section always ends an illustration
    let m, matched = true;
    while (matched && (m = line.match(/^\((\d+|[a-z]{1,4}|[A-Z])\)\s*(.*)$/))) {
      const k = m[1]; matched = false;
      if (/^\d+$/.test(k) && Number(k) === Number(sub || 0) + 1) { sub = k; cl = ro = cap = undefined; inIll = false; matched = true; }
      else if (inIll && !(k === nextLetter(cl))) { break; }
      else if (/^[A-Z]$/.test(k)) { if (!ro && !cl) break; if (inIll) break; cap = k; matched = true; }
      else {
        const wantRo = ROMAN[ro ? ROMAN.indexOf(ro) + 1 : 0], wantCl = nextLetter(cl);
        if (k === wantRo && !(k === wantCl && !ro)) { ro = k; cap = undefined; matched = true; }
        else if (k === wantCl) { cl = k; ro = cap = undefined; matched = true; inIll = false; }
      }
      if (matched) { line = m[2]; if (cur && !cur.text && !cur.path.includes('Ill')) cur.path = path(); else push(path(), ''); if (!line) break; }
    }
    if (/^(Explanation|Note)\b/.test(line)) push(path().replace(/(\([a-z]+\))+$/, x => x) + ' Explanation', '');
    if (cur) cur.text += (cur.text && !cur.text.endsWith('—') ? ' ' : '') + line;
  }
  return items;
}
const render = items => items.map(i => i.chapter ? `\n# ${i.chapter}\n` : i.section ? `\n## ${i.title}\n` : i.text ? `[${i.path}] ${i.text}` : '').filter(Boolean).join('\n');

// ---- Act ---------------------------------------------------------------------
const actTitles = ['Short title and commencement','Definitions','Application of Act','Grounds for processing personal data','Notice','Consent','Certain legitimate uses','General obligations of Data Fiduciary','Processing of personal data of children','Additional obligations of Significant Data Fiduciary','Right to access information about personal data','Right to correction and erasure of personal data','Right of grievance redressal','Right to nominate','Duties of Data Principal','Processing of personal data outside India','Exemptions','Establishment of Board','Composition and qualifications for appointment of Chairperson and Members','Salary, allowances payable to and term of office','Disqualifications for appointment and continuation as Chairperson and Members of Board','Resignation by Members and filling of vacancy','Proceedings of Board','Officers and employees of Board','Members and officers to be public servants','Powers of Chairperson','Powers and functions of Board','Procedure to be followed by Board','Appeal to Appellate Tribunal','Orders passed by Appellate Tribunal to be executable as decree','Alternate dispute resolution','Voluntary undertaking','Penalties','Crediting sums realised by way of penalties to Consolidated Fund of India','Protection of action taken in good faith','Power to call for information','Power of Central Government to issue directions','Consistency with other laws','Bar of jurisdiction','Power to make rules','Laying of rules and certain notifications','Power to amend Schedule','Power to remove difficulties','Amendments to certain Acts'].map((t, i) => `Section ${i + 1}. ${t}`);
let act = [];
for (let p = 1; p <= 20; p++) act.push(...page('dpdp-act-2023.pdf', p, p % 2 ? ['-marginr', '113'] : ['-marginl', '120']));
act = act.filter(l => !/THE GAZETTE OF INDIA EXTRAORDINARY|^\s*SEC\. ?1\]|^\s*\[?PART II—|^_+$/.test(l));
// drop cross-reference margin notes such as "53 of 2005."
act = act.map(l => l.replace(/^\s*\d+ of \d{4}\.\s{3,}/, '   ').replace(/\s{3,}\d+ of \d{4}\.\s*$/, '')).filter(l => !/^\s*\d+ of \d{4}\.\s*$/.test(l));
act = act.slice(act.findIndex(l => /^\s*CHAPTER I\s*$/.test(l)));
let actMd = render(parse(act, 's.', 44, actTitles));
const swap = (t, a, b) => { if (t.split(a).length !== 2) throw new Error(`expected exactly one "${a}", found ${t.split(a).length - 1}`); return t.replace(a, b); };
actMd = swap(actMd, 'any personal data of a child or a person with disability', 'any personal data of a child or of a person with disability');
actMd = swap(actMd, '[s.10(2)(c)(ii)] periodic audit;', '[s.10(2)(c)(ii)] periodic data audit;');

const actHead = `# Digital Personal Data Protection Act, 2023 (No. 22 of 2023): full text

Generated from the gazette PDF by tools/build-law.mjs. Each line starts with its exact citation, so
search for \`[s.8(7)\` to land on a provision. Line breaks and quote marks are normalised; words are not changed,
except the two substitutions made by the Removal of Difficulties Order, 2026 (S.O. 5458(E), 5 October 2026)
in s.9(1) ("or **of** a person with disability") and s.10(2)(c)(ii) ("**data** audit"), which are folded in.
The Gazette of India is the only authoritative text. For what is in force on a given date, see status.md.
`;
const schedule = `

# THE SCHEDULE: penalties [See section 33(1)]

[Schedule item 1] Breach in observing the obligation of Data Fiduciary to take reasonable security safeguards to prevent personal data breach under sub-section (5) of section 8. | May extend to two hundred and fifty crore rupees.
[Schedule item 2] Breach in observing the obligation to give the Board or affected Data Principal notice of a personal data breach under sub-section (6) of section 8. | May extend to two hundred crore rupees.
[Schedule item 3] Breach in observance of additional obligations in relation to children under section 9. | May extend to two hundred crore rupees.
[Schedule item 4] Breach in observance of additional obligations of Significant Data Fiduciary under section 10. | May extend to one hundred and fifty crore rupees.
[Schedule item 5] Breach in observance of the duties under section 15. | May extend to ten thousand rupees.
[Schedule item 6] Breach of any term of voluntary undertaking accepted by the Board under section 32. | Up to the extent applicable for the breach in respect of which the proceedings under section 28 were instituted.
[Schedule item 7] Breach of any other provision of this Act or the rules made thereunder. | May extend to fifty crore rupees.
`;
writeFileSync(join(out, 'law-act.md'), actHead + actMd + schedule);

// ---- Rules -------------------------------------------------------------------
const ruleTitles = ['Short title and commencement','Definitions','Notice given by Data Fiduciary to Data Principal','Registration and obligations of Consent Manager','Processing for provision or issue of subsidy, benefit, service, certificate, licence or permit by State and its instrumentalities','Reasonable security safeguards','Intimation of personal data breach','Time period for specified purpose to be deemed as no longer being served','Contact information of person to answer questions about processing','Verifiable consent for processing of personal data of child','Verifiable consent for processing of personal data of person with disability who has lawful guardian','Exemptions from certain obligations applicable to processing of personal data of child','Additional obligations of Significant Data Fiduciary','Rights of Data Principals','Transfer of personal data outside the territory of India','Exemption from Act for research, archiving or statistical purposes','Appointment of Chairperson and other Members','Salary, allowances and other terms and conditions of service of Chairperson and other Members','Procedure for meetings of Board and authentication of its orders, directions and instruments','Functioning of Board as digital office','Terms and conditions of appointment and service of officers and employees of Board','Appeal to Appellate Tribunal','Calling for information from Data Fiduciary or intermediary'].map((t, i) => `Rule ${i + 1}. ${t}`);
let rules = [];
for (let p = 24; p <= 35; p++) rules.push(...page('dpdp-rules-2025-gsr846.pdf', p));
rules = rules.filter(l => !/THE GAZETTE OF INDIA|^\s*\[?.{0,6}भाग|II—खण्ड|भारत का राजपत्र/.test(l) && !/^\s*\[[^\]]*3\(i\)\]/.test(l));
const at = re => { const i = rules.findIndex(l => re.test(l)); if (i < 0) throw new Error('missing ' + re); return i; };
const body = rules.slice(at(/^\s*1\. Short title/), at(/FIRST SCHEDULE/));
// headings of rules 5, 11 and 18 wrap: join them so the heading can be stripped
for (let i = 0, n = 1; i < body.length; i++) if (new RegExp('^\\s*' + n + '\\.\\s*[A-Z]').test(body[i]) && n <= 23) { n++; while (!/[—–]/.test(body[i])) body.splice(i, 2, body[i] + ' ' + body[i + 1].trim()); }
let rMd = render(parse(body, 'r.', 23, ruleTitles));
// Corrigenda G.S.R. 892(E)
if (rMd.split('of this Gazette').length !== 3) throw new Error('corrigendum (i) mismatch');
rMd = rMd.replaceAll('of this Gazette', 'in the Official Gazette');
rMd = swap(rMd, 'other Ministries or Department of', 'other Ministries or Departments of');
rMd = swap(rMd, 'as may be given in such.', 'as may be given in such order.');

function schedText(from, to, label, parts) {
  const L = rules.slice(at(from), at(to)); let part = '', no = '', cur; const o = [];
  for (const raw of L.slice(1)) {
    const l = clean(raw); if (!l) continue; let m;
    if ((m = l.match(/^PART ([AB])$/))) { part = ` Part ${m[1]}`; no = ''; o.push(''); cur = null; o.push(`### ${label}${part}`); continue; }
    if ((m = l.match(/^(\d+)\.\s*(.*)$/)) && parts) { no = m[1]; cur = `[${label}${part} item ${no}] ${m[2]}`; o.push(cur); continue; }
    if (/^Note:/.test(l)) { no = ''; o.push(`[${label} Note] ${l}`); continue; }
    if ((m = l.match(/^\(([a-z])\)\s*(.*)$/))) { o.push(`[${label}${part}${no ? ` item ${no}` : ''}(${m[1]})] ${m[2]}`); continue; }
    if (/^Illustration\.$/.test(l)) { o.push(`[${label}${part} item ${no} Illustration]`); continue; }
    if (o.length && !o.at(-1).startsWith('###') && o.at(-1)) o[o.length - 1] += ' ' + l; else o.push(l);
  }
  return o.join('\n');
}
let s1 = schedText(/FIRST SCHEDULE/, /SECOND SCHEDULE/, 'First Schedule', true);
s1 = swap(s1, 'everybody corporate', 'every body corporate'); s1 = swap(s1, '(18 or 2013)', '(18 of 2013)');
const s2 = schedText(/SECOND SCHEDULE/, /THIRD SCHEDULE/, 'Second Schedule', false);
const tail = `

## Third Schedule [See rule 8(1)]: inactivity erasure for large platforms

| Item | Class of Data Fiduciary | Registered users in India |
|---|---|---|
| 1 | e-commerce entity | not less than two crore (20 million) |
| 2 | online gaming intermediary | not less than fifty lakh (5 million) |
| 3 | social media intermediary | not less than two crore (20 million) |

[Third Schedule purposes] For all purposes, except for the following: (a) Enabling the Data Principal to access her user account; and (b) Enabling the Data Principal to access any virtual token that is issued by or on behalf of the Data Fiduciary, is stored on the digital facility or platform of such Data Fiduciary, and may be used to get money, goods or services.
[Third Schedule time period] Three years from the date on which the Data Principal last approached the Data Fiduciary for the performance of the specified purpose or exercise of her rights, or the commencement of the Digital Personal Data Protection Rules, 2025, whichever is latest.

## Fourth Schedule [See rule 12]: exemptions from s.9(1) and s.9(3)

### Fourth Schedule Part A: classes of Data Fiduciaries

[Fourth Schedule Part A item 1] A Data Fiduciary who is a clinical establishment, mental health establishment or healthcare professional. | Processing is restricted to provision of health services to the child by such establishment or professional, to the extent necessary for the protection of her health.
[Fourth Schedule Part A item 2] A Data Fiduciary who is an allied healthcare professional. | Processing is restricted to supporting implementation of any healthcare treatment and referral plan recommended by such professional for the child, to the extent necessary for the protection of her health.
[Fourth Schedule Part A item 3] A Data Fiduciary who is an educational institution. | Processing is restricted to tracking and behavioural monitoring—(a) for the educational activities of such institution; or (b) in the interests of safety of children enrolled with such institution.
[Fourth Schedule Part A item 4] A Data Fiduciary who is an individual in whose care infants and children in a crèche or child day care centre are entrusted. | Processing is restricted to tracking and behavioural monitoring in the interests of safety of children entrusted in the care of such institution, crèche or centre.
[Fourth Schedule Part A item 5] A Data Fiduciary who is engaged by an educational institution, crèche or child care centre for transport of children enrolled with such institution, crèche or centre. | Processing is restricted to tracking the location of such children, in the interests of their safety, during the course of their travel to and from such institution, crèche or centre.

### Fourth Schedule Part B: purposes

[Fourth Schedule Part B item 1] For the exercise of any power, performance of any function or discharge of any duties in the interests of a child, under any law for the time being in force in India. | Processing is restricted to the extent necessary for such exercise, performance or discharge.
[Fourth Schedule Part B item 2] For providing or issuing of any subsidy, benefit, service, certificate, licence or permit, by whatever name called, under law or policy or using public funds, in the interests of a child, under clause (b) of section 7 of the Act. | Processing is restricted to the extent necessary for such provision or issuance.
[Fourth Schedule Part B item 3] For the creation of a user account for communicating by email. | Processing is restricted to the extent necessary for creating such user account, the use of which is limited to communication by email.
[Fourth Schedule Part B item 4] For the determination of real-time location of a child. | Processing is restricted to the tracking of real-time location of such child, in the interest of her safety and protection or security.
[Fourth Schedule Part B item 5] For ensuring that any information, service or advertisement likely to cause any detrimental effect on the well-being of a child is not accessible to her. | Processing is restricted to the extent necessary to ensure that such information, service or advertisement is not accessible to the child.
[Fourth Schedule Part B item 6] For confirmation by the Data Fiduciary that the Data Principal is not a child and observance of due diligence under rule 10. | Processing is restricted to the extent necessary for such confirmation or observance.

## Fifth and Sixth Schedules

Pay and service conditions of the Board and its staff. Not reproduced; see the gazette PDF.

## Seventh Schedule [See rules 8(3) and 23(1)]

[Seventh Schedule item 1] Use, by the State or any of its instrumentalities, of personal data of a Data Principal in the interest of sovereignty and integrity of India or security of the State. | Such officer of the State or of any of its instrumentalities notified under clause (a) of sub-section (2) of section 17 of the Act, as the Central Government or the head of such instrumentality, as the case may be, may designate in this behalf.
[Seventh Schedule item 2] Use, by the State or any of its instrumentalities, of personal data of a Data Principal for the following purposes, namely:—(i) performance of any function under any law for the time being in force in India; or (ii) disclosure of any information for fulfilling any obligation under any law for the time being in force in India. | Person authorised under applicable law.
[Seventh Schedule item 3] Carrying out assessment for notifying any Data Fiduciary or class of Data Fiduciaries as Significant Data Fiduciary. | Such officer of the Central Government, in the Ministry of Electronics and Information Technology, as the Secretary in charge of the said Ministry may designate in this behalf.
`;
const rHead = `# Digital Personal Data Protection Rules, 2025 (G.S.R. 846(E), 13 November 2025)

Generated from the gazette PDF by tools/build-law.mjs, with the corrigenda in G.S.R. 892(E) (10 December 2025) folded in.
Each line starts with its exact citation, so search for \`[r.8(3)\`. Third, Fourth and Seventh Schedules are
transcribed from tables. The Gazette of India is the only authoritative text. For commencement, see status.md.
`;
writeFileSync(join(out, 'law-rules.md'), rHead + rMd + `\n\n## First Schedule [See rule 4]: Consent Managers\n` + s1 + `\n\n## Second Schedule [See rules 5(1) and 16]: standards for State processing and research\n\n` + s2 + tail);
console.log('ok');
