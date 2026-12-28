# DPDP review: deletion, hold, winback and storage

Date assumed: 28 Dec 2026. Most duties start **13 May 2027** (s.3-5, 6(1)-(8), 7-17 and r.3, 5-16 per `references/status.md`). Until then these are readiness gaps, except that the older regime (IT Act s.43A, SPDI Rules) already applies. Whether any point is a current problem under that regime needs a lawyer.

Files reviewed: `jobs/deleteUser.js`, `jobs/purgeHold.js`, `jobs/winback.js`, `infra/storage.tf`. I did not see `db.js`, the vendor clients, the database schema or the hold table's permissions, so claims about access control are unverified. No files were changed.

Labels: `LAW` = the text requires it; `INTERPRETATION` = reasonable reading, open question; `PRACTICE` = sensible, not required.

## Real problems

### 1. High: marketing SMS sent to people who asked for deletion
- `jobs/winback.js:6-7`. Every row in `hold` (every deleted account, for a year) gets "40% off" by SMS 60 days after leaving.
- Problems: (a) the user asked for erasure and the processing should stop (`s.6(6)`, `s.8(7)(a)`); (b) held data is kept for a legal reason, not for marketing. The Seventh Schedule lists State uses only (`traps.md` #2); (c) promotion is not a s.7(a) purpose and needs its own consent (`traps.md`, "We may email customers offers"). `LAW` for (a) and (b); (c) is `INTERPRETATION`.
- Fix: remove this job. Marketing only for active users with a current `given` consent event for that purpose (`build.md` s.1).

### 2. High: the one-year hold can end early or never end
- `jobs/deleteUser.js:13` (`lastActivity`): `Math.max(user.lastSeenAt, ...orders.map(o => o.deliveredAt))`.
  - If any order has `deliveredAt: null` (cancelled or undelivered), `Math.max` treats it as 0, so `processedAt` becomes 1970. `jobs/purgeHold.js:6-8` then purges it on the next daily run, long before one year. This breaks `r.8(3)` (`LAW`).
  - If a field is `undefined`, the result is `Invalid Date`. `now >= end` is then always false, so the row is kept forever. This breaks `s.8(7)(a)` (`LAW`).
- Fix: filter out null and undefined dates. Use the latest real processing date (payment, delivery, support contact, login), and refuse to hold if there is none.
- `lastSeenAt` is a login, not a processing event. Counting it is `INTERPRETATION`.

### 3. High: payment records are deleted immediately, not held
- `jobs/deleteUser.js:8`: `db.payments.deleteMany({ userId })`. Only `orders` go into the hold (line 7). Payment data is not held at all.
- `r.8(3)` requires personal data and logs of processing (including payment events) to be kept for at least one year, even after account deletion. Its Case 1 illustration names payment and delivery events (`LAW`). Deleting them at once is the "instant hard delete" trap (`traps.md` #1).
- Fix: hold the payment records for the same period, in the restricted store. Check GST or other tax rules for the payment side as well (`INTERPRETATION`, lawyer or tax adviser).

### 4. High: storage retention for access logs is too short
- `infra/storage.tf:3`: `retention_in_days = 90`. `r.6(1)(e)` requires logs and personal data to be kept for one year unless another law requires otherwise (`LAW`, from 13 May 2027). The CERT-In 180-day ICT log rule (noted in `build.md` s.6) is also not met by 90 days. 365 is a valid CloudWatch value.
- Fix: set 365, or longer if another law needs it. Confirm the log region is in India if CERT-In applies (`build.md` s.6).

### 5. High: the hosting vendor erases the replica too early
- `infra/storage.tf:7-10`: `erase_after_source_deletion = "30d"`. The vendor deletes the orders replica 30 days after the account is deleted.
- `r.8(3)` Case 2: when a processor holds the data for the fiduciary, the fiduciary must ensure the processor also keeps it for at least one year before erasure, unless another law requires longer (`LAW`). The 30-day setting breaks that.
- Fix: erase at the vendor when the hold ends (the default in `build.md` s.3), not 30 days after deletion. That needs a trigger from `purgeHold`, which does not exist yet (see 7).

### 6. Medium to high: the hold holds more than it needs, with no end date or legal basis
- `jobs/deleteUser.js:7`: the whole `user` record (phone, email, profile fields) and all `orders` are copied into `hold`. Minimise what goes in: keep what shows the processing happened (`build.md` s.3). KYC or other sensitive fields, if any, need a lawyer's view before they are kept (`INTERPRETATION`).
- The hold row has no field for the purge date or the name of the law that extends it. `build.md` s.3 says to store both. Without that, the invoice retention in item 9 is invisible to the purge.
- The hold is in the same `db` as the application. `build.md` s.3 asks for a separate schema or encrypted store that no application role can read. This may or may not be true; check the grants (unverified).

### 7. Medium: the purge job deletes one row and nothing else
- `jobs/purgeHold.js:8`: `db.hold.delete(h.userId)` removes the hold row only. Replica, search index, caches, backups, object storage, analytics and vendor copies are not touched (`build.md` s.3 purge list; `s.8(7)(b)` for processors).
- Also: no dry run and no approval step before deleting (`SKILL` working rules and `build.md` s.3). `PRACTICE` for the rollout, but do it before the first real run.

### 8. Medium: no processor instructions and no notice to the user
- `jobs/deleteUser.js:8-10`: the job deletes local data only. It does not instruct the processors (SMS vendor, analytics, replica), as `s.8(7)(b)` and `s.6(6)` require (`LAW`). `storage.tf:7` is the only vendor touched, and only by timer.
- The user is not told what is kept, why and until when (`build.md` s.3). `PRACTICE`.
- The account is not disabled and logged out before the deletion starts (`build.md` s.3, "on request, at once"). `PRACTICE`.

### 9. Medium: GST invoice retention is set to eight years without a stated basis
- `infra/storage.tf:18`: `expiration { days = 2920 }`. 2920 days is eight years. Retention is allowed only where a law requires it (`s.8(7)`, illustration II). The comment says tax law needs "longer than the DPDP period", but the DPDP Act sets no maximum retention, so that comparison does not justify the period.
- Invoices contain personal data (name, address, GSTIN). The GST period is outside the files I have, so I cannot give the exact number. A tax adviser should confirm it (`INTERPRETATION`). Also restrict who can read the bucket and keep invoices out of marketing.

### 10. Low: other points
- `jobs/deleteUser.js:4-7`: no check that `db.users.find` returned a user. A missing user throws in `lastActivity` (`user.lastSeenAt`).
- `jobs/deleteUser.js:5-10`: the hold insert and the four deletes are not in one transaction. A failure midway leaves a partial state.
- `jobs/winback.js:6`: the SQL uses `held_at` and `user`, but `deleteUser.js:7` writes `heldAt`. Check that the column names match the real schema (unverified).
- `jobs/purgeHold.js:5`: `db.hold.all()` loads the whole table into memory. Fine at small scale.

## What is fine

- Keeping order and payment data for a period after deletion, instead of hard-deleting at once, follows the one-year idea in `r.8(3)`. The approach is right; the details in items 2 and 3 are not.
- The purge rule (one year from the last processing, `purgeHold.js:6-8`) matches `r.8(3)` in principle, and `now` is a parameter, so it can be tested.
- Holding invoices for a legal reason is allowed under `s.8(7)` (illustration II). The period is the open question (item 9).
- The replica has an erasure setting at all, and the log group has a retention set at all. Both are a start.

## Not covered by these files

- Inactivity erasure. `r.8(1)` and the Third Schedule apply only to e-commerce and social media platforms with 2 crore registered users in India (and gaming intermediaries with 50 lakh). The Third Schedule uses three years from last contact. Whether the app crosses the threshold is unknown. If it does, no inactivity job exists in these files. Otherwise `s.8(7)` still applies, and the app should set and document its own period (`INTERPRETATION`).
- Whether the app is a Significant Data Fiduciary (not decided by these files; `obligations.md`).
- Consent records, notices, the vendor contracts, backups and access grants. These need to be checked separately.

## Suggested order of fixes

1. Remove the winback SMS job (item 1). This is the one to fix now.
2. Fix the purge date logic and hold all payment data for one year (items 2, 3).
3. Set log retention to 365 days (item 4) and move the replica erasure to the purge date (item 5).
4. Add the purge date and law name to the hold row, minimise the hold, and make purge dry-run first (items 6, 7).
5. Confirm the GST period with a tax adviser and set the invoice expiry to match (item 9).

A lawyer should check the exemptions, the GST period, sensitive fields in the hold, and the older regime's position before 13 May 2027.
