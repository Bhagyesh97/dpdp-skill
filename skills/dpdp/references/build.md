# Build patterns

Contents: 1 Consent · 2 Withdrawal · 3 Erasure and the one-year hold · 4 Rights and grievances · 5 Children ·
6 Security and logs · 7 Vendors, transfers and AI · 8 Inactivity erasure · 9 Tests to write

Patterns are stack-neutral. Tables are in `assets/schema.sql` (PostgreSQL). Use the project's own framework, migrations,
job runner and style; do not add a new library when the stack already does the job. Read the project before writing.

## 1. Consent (s.5, s.6, r.3)

**Model.** Store events, not a flag. Each event has: person, purpose, action (`given`, `denied`, `withdrawn`), notice
version, language, time, and where it happened. Current state is the latest event per purpose. The application role gets
`INSERT` and `SELECT` only on this table, so history cannot be rewritten; you carry the burden of proof (s.6(10)).

**Purposes** live in code or a table as a short list: `key`, plain-language description, data items, ground (`consent` or an
s.7 clause), processors, retention. The notice, the consent UI, the access summary and the data map all read from it. One
source stops them drifting apart.

**Screen.** Start from `assets/templates/consent-form.html`:
- Notice first, understandable without opening the privacy policy: items of data, purpose, what it enables.
- One unticked control per consent purpose. "Accept all" is fine only if refusing is equally easy. `PRACTICE`
- Say which purposes the service needs. Do not list as "consent" something you will do anyway; find the right ground.
- Optional purposes never block signup (consent must be "unconditional").
- Links to withdraw, use rights and complain to the Board. Contact person. Language choice.

**Server.** Validate the purpose key and notice version, then write the event in the same transaction as the data. Reject the
request if a needed consent is missing. Never trust a client-only record.

```ts
async function requireConsent(userId: string, purpose: string) {
  const last = await db.consentEvents.latest(userId, purpose);
  if (last?.action !== 'given') throw new ConsentRequired(purpose);
}
```
Call it where data is *used* (send campaign, call vendor, load SDK), not only where it is collected.

**Changed purpose or data item:** new notice version, ask again for that purpose. Old consent does not stretch.
**Existing users:** plan a one-off notice for everyone who consented before commencement (s.5(2)); processing may continue
until they withdraw. If old consent was never recorded, asking again is the safer path. `INTERPRETATION`

## 2. Withdrawal (s.6(4) to 6(6))

Same place, same effort as giving consent: if one tap gave it, one tap removes it. Then:
1. Append a `withdrawn` event.
2. Publish `consent.withdrawn {userId, purpose}` through a transactional outbox, so a crash cannot lose it.
3. Each consumer stops: queues, email and WhatsApp lists, CRM, ad audiences, analytics identity, feature stores.
4. Track an acknowledgement per processor; retry and alert when one is overdue.
5. If no other purpose or law needs the data, start erasure (section 3).

Withdrawal does not undo past processing (s.6(5)) and need not cancel an order already paid for (s.6(5) Illustration).

## 3. Erasure and the one-year hold (s.8(7), s.12(3), r.8(3))

Two duties meet here: erase when the purpose ends, and keep personal data, traffic data and logs of processing for at least
one year. Immediate hard delete breaks the second. Ignoring the request breaks the first.

```
active --request or purpose over--> held (restricted) --one year from last processing--> purged
                                        \-- another law needs longer --> held until that date, reason recorded
```

- **On request, at once:** log out, disable the account, stop all use, hide from product, search, support and analytics, tell
  processors to erase or hold, confirm to the user what is kept, why and until when.
- **Held:** move to a separate schema or encrypted store with its own key. No application role can read it. Access only for a
  lawful demand or a security investigation, and every read is logged.
- **Purge date:** the latest of (a) one year from the date of that processing and (b) the end date under another named law.
  Store the law's name with the date. "We might need it" is not a law.
- **Purge:** primary, replicas, search index, cache, object storage, warehouse, exports. Backups: let them expire on a short
  fixed cycle, and keep a list of erased IDs to re-apply after any restore. `PRACTICE`
- **Minimise what enters the hold.** Keep what shows the processing happened. How much that is is an open question; ask a
  lawyer before keeping sensitive content such as KYC images. `INTERPRETATION`

Run a new purge job in dry-run mode first, show the counts, and get the user's approval before it deletes anything.

**Vendors: erase now or hold?** r.8(3) covers processing done by a processor on your behalf, and its Case 2 says a cloud provider hosting
the records must also keep them for at least one year. So the default is: stop use at once, restrict access, and erase at the vendor on
the purge date. Erasing earlier because your own hold already contains the same data is `INTERPRETATION`, and Case 2 points against it: make it a
setting, off by default, and let a lawyer decide. Record the choice for each vendor.

Some tools, analytics above all, cannot restrict one person's record, so holding there leaves it visible to staff. Then: stop sending, limit
who can open the project, and put the choice to the user and their lawyer: accept that for a year, or copy what must be kept into your
own hold and erase at the vendor now. `INTERPRETATION`

Look up the vendor's current deletion API before coding it: endpoints, ID types and delays change, and memory is unreliable. Start from
its section in `vendors.md`, which links the official pages and says when they were checked, then open the linked page. If you cannot
look it up, isolate the call in one function and mark it unverified. If the vendor offers no deletion, that is a finding.

**The same person signs up again.** Give them a new internal ID, and never key vendors on email or phone. Otherwise a late purge deletes
the new account's data. Do not revive old consents.

## 4. Rights and grievances (s.11 to s.14, r.14)

| Request | Response contains |
|---|---|
| Access | Summary of data held, what you do with it, and the *names* of every fiduciary and processor it went to, with what was shared. One exception, below |
| Correction | Fix, complete or update, then pass the change to those who received it |
| Erasure | Section 3 |
| Nominee | Store the name and contact; on death or incapacity, check evidence before acting |
| Grievance | Ticket number, due date inside your published period (90 days at most), answer |

- One table with `type`, `received_at`, `due_at`, `status`, `closed_at`. Alert before `due_at`. A 30-day internal target leaves
  room. `PRACTICE`
- Verify identity with what you already hold: logged-in session or OTP to the registered contact. Do not demand an Aadhaar
  copy to process a deletion.
- Exports hold everything about a person, so use a short-lived, single-use link behind login.
- **Disclosures to investigators.** You need not list sharing with a fiduciary authorised by law to obtain the data, such as the police,
  that asked in writing in order to prevent, detect, investigate or prosecute offences or cyber incidents: s.11(2) lifts s.11(1)(b) and
  (c), but not the summary under (a). `LAW` The Government may forbid you to tell her about information it called for, where telling
  would harm the sovereignty, integrity or security of India (r.23(2)). `LAW` So flag each such disclosure, keep flagged ones out of the
  automatic export, do not call the exported list complete, and have a lawyer check the reply. `PRACTICE`
- Every reply names the contact person (r.9).
- Authorisation bugs matter most here. `GET /users/:id` without an ownership check is a breach waiting to happen.

## 5. Children (s.9, r.10 to r.12)

1. Ask age **first**, neutrally, before other fields and before any SDK loads. Do not hint at the "right" answer.
2. Under 18: collect only what is needed to reach a parent.
3. The parent identifies herself. Check she is an identifiable adult using (a) reliable identity and age details you already
   hold, or (b) details she volunteers, or a virtual token from an authorised entity such as a DigiLocker provider (r.10(1)).
4. Record method, result, token reference and time. Do not keep the ID document.
5. Only then create the child's account, with `is_minor = true`.
6. For minors, analytics, session replay, ad and attribution SDKs stay off, on client and server, whatever the parent agrees.
7. On the 18th birthday, ask the person for her own consent. `PRACTICE`

If the product is for adults, say so, ask age, and act when you learn a user is a child. The Fourth Schedule exemptions are
narrow; read them with `law.mjs show "Fourth Schedule Part A item 3"`.

## 6. Security and logs (r.6, r.8(3))

| r.6(1) | Build |
|---|---|
| (a) data security | TLS; encryption at rest; field-level encryption or tokens for Aadhaar, PAN, bank, health; mask in UI and support tools |
| (b) access control | Least privilege, MFA for staff, ownership checks on every object, no shared production logins |
| (c) visibility | Log who read whose record, when and why; alert on bulk reads; review regularly |
| (d) continuity | Backups, plus a restore you have actually tested |
| (e) one-year logs | Retention of 365 days or more; append-only store |
| (f) contracts | `assets/templates/processor-agreement.md` |
| (g) organisation | Owners, training, joiner and leaver process |

Turning on encryption for an existing managed database is a migration, not a flag. On Amazon RDS it means an encrypted copy of a snapshot
and a restore, and an infrastructure tool may plan to **replace** the database. Read the plan, back up and agree the downtime first.

Logs hold IDs, not personal data. Add a redaction layer to the logger rather than trusting each call. CERT-In also wants 180
days of ICT logs kept in India, so one year of logs in an Indian region satisfies both. Aadhaar has its own statute and UIDAI rules
on who may store numbers: usually the right design is not to store it at all.

## 7. Vendors, transfers and AI (s.8(2), s.11(1)(b), s.16, r.15)

- Every SDK, API, cloud and support tool that receives personal data is a row in `assets/templates/data-map.csv` with purpose,
  data, role, region, contract and how to erase.
- Load optional SDKs after consent, not on page load. Check with the browser's network tab.
- Record region now. If a country is restricted later you will need to know within hours what goes there.
- **LLM calls:** the provider is a processor or a separate fiduciary; read its terms. Strip names, contacts and IDs from the
  prompt and use a placeholder map. Check training use and retention. Embeddings and chat logs of a person are her personal
  data and must be erasable. Training on user data is a separate purpose.
- If model output affects a person (loan, hiring, moderation), s.8(3) needs the input data complete, accurate and consistent.

## 8. Inactivity erasure (r.8(1), r.8(2), Third Schedule)

Only e-commerce and social media platforms with 2 crore registered users in India, and gaming intermediaries with 50 lakh. Erase after
three years without contact; warn at least 48 hours before. Access to the account and stored-value tokens is excepted.

**Count the three years from the later of two dates:** the person's last contact (approaching you for the purpose, or using her rights) and
the commencement of the Rules. Someone last seen in 2021 is not due on day one. `LAW`

```
erase_on = max(last_contact_at, rules_commencement) + 3 years
```

Which day is "the commencement" is open, because the Rules start in stages: 13 Nov 2025 (r.1(2)) gives 13 Nov 2028 at the earliest, and
13 May 2027, when r.8 itself starts (r.1(4)), gives 13 May 2030. Make the date a setting and ask a lawyer. `INTERPRETATION`

For smaller services s.8(7) still applies: set and document your own period. `INTERPRETATION`

## 9. Tests to write

- Signup without the optional consent succeeds, and no marketing or analytics call is made.
- All consent controls start unticked.
- Withdrawal stops the next job for that purpose, and the processor receives the instruction.
- The consent table rejects `UPDATE` and `DELETE` from the application role.
- An erased user is invisible in product, search and export, and is purged only after the hold ends.
- User A cannot read or export user B.
- Age 17 loads no tracking SDK and cannot finish signup without a verified parent. Age 18 can.
- Known fake Aadhaar, phone and email values sent through the main flows never appear in log output.
