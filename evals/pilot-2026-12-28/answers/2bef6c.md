# DPDP review of change.diff

**Verdict: do not merge as it stands.** The PR introduces three problems. The session replay is the most serious.

**Timing, as of 28 December 2026:** the main DPDP duties (notice, consent, security safeguards, breach reporting) start on **13 May 2027** under the DPDP Rules, 2025 as I know them. So these are not DPDP breaches today, but this code will be a problem on that date, and some of it may already breach other rules now. I did not check for later amendments to the timeline.

## Introduced by this PR: fix before merging

### 1. Session replay records PAN, bank account, name and phone unmasked (blocker)
`src/pages/Apply.jsx`, line 9:
```js
rewindly.start({ project: 'loans', maskAllInputs: false, sampleRate: 1 });
```
On the face of these settings, what every applicant types (100% sampling, masking off) goes to Rewindly. It starts on page load, with no consent check. It also bypasses the protection implied by the `pan_enc` and `bank_enc` columns, because the vendor gets the values before they are encrypted.

- **Security safeguards (s.8(5), Rule 6):** sending unmasked identifiers to a replay tool is very hard to defend. This duty carries the Act's highest penalty ceiling, ₹250 crore.
- **Notice and consent (ss.5–6):** applying for a loan does not cover having the session recorded. Consent is limited to the data needed for the stated purpose.
- **Vendor (s.8(2)):** a processor may be used only under a valid contract.
- **Today:** bank account and other financial information is sensitive data under the IT Act's SPDI Rules, 2011, which require consent to collect it and, generally, prior permission to disclose it to a third party.

**Fix:** remove the replay from this page. That is my recommendation for a loan form.

If the team has a real need for it, all of these should be true first:
- `maskAllInputs: true`, plus masking or blocking of any on-screen text that shows applicant data. Test by inspecting the outgoing requests.
- It starts only after a separate, optional opt-in, and stops on withdrawal and on leaving the page. As written there is no cleanup, so recording may continue on later pages.
- A processor contract, a known storage region and retention period, and a mention in the privacy notice.
- A lower sample rate, to collect less.

I don't know the `rewindly-browser` SDK, so check its documentation for what `maskAllInputs` covers, what else it captures (URLs, network bodies, console) and how to stop it. The diff also has no `package.json` or lockfile change. Ask the author to include it and confirm the package is the genuine one.

### 2. Phone number written to application logs
`server/applications.js`, line 10:
```js
log.info('application received', { id: row.id, phone: req.body.phone });
```
This copies personal data into logs, which are usually readable by more people and tools than the database, and are harder to erase from. The Rules also require processing logs to be kept for at least a year, so these entries are likely to be long-lived.

**Fix:** go back to `{ id: row.id }`. The id is enough to find the record. If this has already run in a shared environment, purge those entries where your retention duties allow.

### 3. Uploads bucket moved from India to Frankfurt (blocker if RBI rules apply)
`infra/storage.tf`, line 4: `ap-south-1` → `eu-central-1`

- **DPDP alone does not forbid this.** s.16 allows transfers abroad except to countries the government restricts, and I know of no restriction on Germany.
- **RBI rules very likely do.** s.16(2) keeps stricter laws in force. The RBI Digital Lending Directions, 2025 require digital lending data to be stored in India, with data processed abroad deleted there and brought back within 24 hours. This applies if you are a regulated lender or a service provider to one, which I assume for a loan application site.

**Fix:** revert to `ap-south-1`. Also:
- Check `terraform plan`, and whether this was already applied. A region change usually means the bucket is **destroyed and recreated**, which can lose files or fail partway.
- If any files reached Frankfurt, move them back and delete the copies, including versions and backups.

## Already there before this PR (don't block on these; raise separately)

These come from unchanged lines, and the diff shows only part of each file, so treat them as things to check.

- **`dob` is a plain `TEXT` column**, while PAN and bank details have `_enc` columns. Check how date of birth, name and phone are protected.
- **The whole request body is passed to the insert** (`...encryptSensitive(req.body)`). Unless something filters it earlier, extra fields could be stored. Accept only the fields you need.
- **No privacy notice or consent step is visible** in the part of the form shown. Confirm one exists before 13 May 2027.

I could not assess retention, deletion and access requests, breach handling or age checks from this diff.

## Comment to send the author

> Please fix before merge:
> 1. Remove the Rewindly session replay from the Apply page. It records PAN and bank account unmasked, for every applicant, without consent.
> 2. Remove `phone` from the "application received" log line.
> 3. Revert the uploads bucket to `ap-south-1`, and tell us whether the change was applied anywhere.

I changed no files in the code under review. This is an engineering review, not legal advice; have counsel confirm whether the RBI and SPDI points apply to your company.
