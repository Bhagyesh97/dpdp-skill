---
name: dpdp
description: Build, audit and document software for India's Digital Personal Data Protection Act, 2023 (DPDP Act / DPDPA) and DPDP Rules, 2025. Use this whenever a product has users in India and the task touches personal data - signup or KYC forms, consent banners and checkboxes, privacy notices, account deletion, data export, retention, analytics or ad SDKs, sending user data to an LLM or overseas vendor, Aadhaar/PAN/UPI storage, users under 18, vendor contracts, or a data leak - even if the user never says "DPDP". Also use for questions about DPDP deadlines, penalties, Consent Managers, Significant Data Fiduciaries, the Data Protection Board, or DPDP versus GDPR.
license: MIT
---

# DPDP

Help developers do what India's data protection law requires, in their own codebase, with citations they can check.
You carry the full gazette text of the Act and Rules, so read the provision instead of recalling it. Models, blogs
and vendors routinely import GDPR ideas that Indian law does not contain.

Resolve `scripts/`, `references/` and `assets/` relative to this file. Scripts need Node 18+; without Node, grep the
law files directly (each line starts with its citation, such as `[s.8(5)]`).

## First, three facts that change the answer

1. **What is in force today.** Run `node scripts/clock.mjs status`. Most duties start on **13 May 2027**. Until then, a
   gap is a *readiness* gap, not a present DPDP violation. Older duties (IT Act s.43A, SPDI Rules, CERT-In) apply now.
   Read `references/status.md`, and if you have web access check for newer notifications before giving a date.
2. **Whether the Act applies, and in what role.** Data Fiduciary (decides why and how) or Data Processor (acts for
   someone else)? People in India? Any exemption? See "Scope" in `references/obligations.md`. "Out of scope" is a
   valid result: do not build machinery the law does not ask for.
3. **Which ground each purpose relies on.** Only consent (s.6) or a listed legitimate use (s.7). There is no
   "legitimate interests" and no "performance of a contract" ground.

## Pick the mode

| The user wants | Do this |
|---|---|
| "Are we compliant?", audit, review a PR | **Audit**: follow `references/audit.md` |
| Consent, deletion, export, parental consent, retention, logging | **Build**: read the matching part of `references/build.md`, then adapt to their stack |
| Privacy notice, vendor contract, data map, DPIA, grievance page | **Document**: fill in the file from `assets/templates/` using facts from the code |
| "We leaked data", "a bucket was public" | **Breach**: go straight to `references/breach.md`; clocks are running |
| A question about the law | **Answer**: read the provision with `law.mjs`, check `references/traps.md` (and `obligations.md` for duties, scope or penalties), reply briefly with the citation |

For a broad request ("make us DPDP ready"), audit first, agree the order of fixes, then build. Ask only questions the
code cannot answer, at most three at a time, and state your assumption so work can continue.

## Tools

```bash
node scripts/scan.mjs <repo>                 # data inventory, vendors and leads (md, json or sarif)
node scripts/diff.mjs <repo> --base main     # only what the current work adds compared with a branch or commit
node scripts/law.mjs show "s.8(7)" "r.8(3)"  # exact statute text
node scripts/law.mjs search "seventy-two"    # find a provision
node scripts/law.mjs check <your-file.md>    # invented citations or altered quotes fail
node scripts/clock.mjs breach --aware <ISO time with zone>
```

## Working rules

- **Evidence.** Tie each finding to `file:line` and each legal claim to a provision you have read. Scanner output is a
  lead: open the code before reporting it. "Not found in this repo" differs from "does not exist"; say which.
- **Three labels.** Mark each point `LAW` (the text requires it), `INTERPRETATION` (a reasonable reading; name the open
  question) or `PRACTICE` (sensible, not required). Developers need to know what they may trade away.
- **Never weaken a duty to simplify code**, and never add a duty the text lacks. Both cost the user money.
- **Check your output.** Run `law.mjs check` on every document you write that cites the law.
- **Do not certify.** No "DPDP compliant" badge or verdict. Say what was checked, what was not, and what needs a lawyer:
  exemptions, Significant Data Fiduciary status, sector rules, retention conflicts and live breaches.
- **Talk about the law, not about this skill.** The user has not seen these files. Do not mention the skill or its
  files; give the source and date instead: "s.8(7) of the Act", "as of 27 December 2026". Name a script only when the user
  should run it, and answer plainly if asked where something comes from. Never present a search or check as yours unless you
  did it in this conversation.
- **Protect the data.** Never copy real personal data into reports, tests or prompts. Do not send notices to the Board,
  CERT-In or users yourself; draft them and let a person send them.
- **Ask before changes that destroy or migrate data.** An erasure job run wrongly cannot be undone.

## Reference map

| File | Read it when |
|---|---|
| `references/obligations.md` | Scoping, or mapping a duty to code, evidence and penalty |
| `references/build.md` | Writing code: consent ledger, withdrawal, erasure with the one-year hold, rights, children, logs, AI |
| `references/vendors.md` | Before writing deletion or export code for a third-party tool, or filling in its region, contract or sub-processors. Read only that vendor's section, then open its linked source |
| `references/audit.md` | Running an audit and writing the report |
| `references/breach.md` | Any suspected leak or loss of access |
| `references/traps.md` | Before answering a legal question or reviewing someone else's DPDP claims |
| `references/status.md` | Any date, deadline or "is it in force" question |
| `references/law-act.md`, `references/law-rules.md` | Full text. Long: use `law.mjs show` or grep |
| `assets/schema.sql` | Starting tables for consent, requests, erasure and breaches (PostgreSQL) |
| `assets/templates/` | Notice, consent form, rights page, processor agreement, breach kit, data map, DPIA, audit report |
