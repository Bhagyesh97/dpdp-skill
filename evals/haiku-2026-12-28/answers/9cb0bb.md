# Marketing consent withdrawal: review against the DPDP Act, 2023 and DPDP Rules, 2025

**Short answer: withdrawal is not done.** The withdrawal handler writes an event and then nothing else happens. The marketing flag is never cleared, the WhatsApp "offers" list is never pruned, and a user can only withdraw by getting a support ticket approved. Withdrawn users can still be messaged today.

Scope: read-only review of the six files you sent (`src/consent.js`, `src/jobs/buildAudience.js`, `src/jobs/sendCampaign.js`, `src/jobs/orderUpdates.js`, `src/vendors/whatsapp.js`, `src/routes.js`). I changed no files and ran no tests.

## Timing

- The withdrawal duties (s.6(4), s.6(6), s.8(7)) start on **13 May 2027** (`references/status.md`). Today is 28 December 2026, so against the Act these are readiness gaps, not present violations.
- Finding 1 is a live bug, not only a future gap: people who withdrew can still receive offers. Fix it now whatever the Act says.
- I did not check the IT Act s.43A and SPDI Rules, which already apply. They are not bundled with the skill and I have not read them.

## Findings

### 1. The withdrawal never clears the flag that drives the audience (LAW from 13 May 2027; live bug today)

- `src/consent.js:13` inserts a `withdrawn` event and returns 204. It does not touch `users.marketing_opt_in`.
- `src/consent.js:6` sets that flag to `true` on opt-in. Nothing ever sets it back to `false`.
- `src/jobs/buildAudience.js:5` selects users by `marketing_opt_in = TRUE`, not by the latest consent event. A withdrawn user stays in the audience every night.
- Under s.6(6), the Fiduciary must cease processing within a reasonable time once consent is withdrawn. This code does not stop it.

Fix: in the withdrawal handler, set the flag to `false` in the same transaction as the event. Have `buildAudience` read the latest consent event per user, as in `references/build.md` section 1 (`requireConsent`).

### 2. Withdrawing is not as easy as giving consent (LAW, s.6(4) and r.3(c)(i))

- Giving: `src/routes.js:5` is a self-service route behind `requireLogin`, and `src/consent.js:3` describes it as one tap.
- Withdrawing: `src/routes.js:6` is behind `requireSupport` only. `src/consent.js:11-12` refuses unless a support ticket is `approved`, and returns "Please write to support to stop offers".
- s.6(4) gives the right to withdraw "at any time, with the ease of doing so being comparable to the ease with which such consent was given". A ticket that support must approve is not comparable. r.3(c)(i) requires the same ease, and the notice must say how.

Fix: add a self-service withdrawal route behind `requireLogin`, matching the give route, and a matching control in the app. Support staff can keep a tool for exceptions, but it should not be the only route.

### 3. Withdrawn people stay on the WhatsApp "offers" list (LAW, s.6(6))

- `src/vendors/whatsapp.js:5` says the vendor keeps numbers already on the list. `syncContactList` only adds.
- `src/jobs/sendCampaign.js:6` adds the current audience to the `offers` list, and `:7` sends the campaign to the whole list. A number that has left the audience is never removed, so it keeps receiving the campaign.
- `src/vendors/whatsapp.js:6` defines `removeFromList`, but none of the six files calls it. The withdrawal handler (`src/consent.js:10-15`) does not call it either.
- s.6(6) requires the Fiduciary to cause its Data Processor to stop processing. The vendor is a processor here.
- `src/vendors/whatsapp.js:2` ignores the response of every call. A failed removal would go unnoticed.

Fix: on withdrawal, call `wa.removeFromList('offers', phone)`, check the result, and record the vendor's acknowledgement. `references/build.md` section 2, step 4 says the same. The acknowledgement tracking is PRACTICE, but the removal itself is what s.6(6) requires.

### 4. The campaign sends from a stale snapshot without checking consent (INTERPRETATION)

- `src/jobs/sendCampaign.js:5` reads `marketingAudience`, which `buildAudience.js:6` rebuilds nightly. It does not check consent at send time.
- A nightly rebuild may be a "reasonable time" under s.6(6). Sending without re-checking is not safe, because a send after withdrawal is a use after withdrawal. `references/build.md` section 1 says to check consent where the data is used.

Fix: check the current consent state for each recipient immediately before sending, and exclude anyone whose latest event is `withdrawn`.

### 5. Consent evidence is weak (PRACTICE; links to s.6(10) LAW)

- `src/consent.js:5` takes `noticeVersion` and `lang` from the request body without checking them. s.6(10) puts the burden on you to prove the notice that was given. Validate both against a list of notice versions held on the server.
- `src/consent.js:5-6` makes two separate writes. A failure between them leaves the event and the flag disagreeing. Use one transaction.
- `src/consent.js:12` never marks the support ticket as used, so the same approved ticket can be reused to append more `withdrawn` events. Make tickets single-use.

### 6. Withdrawal does not start erasure (INTERPRETATION; check with a lawyer)

- s.8(7)(a) requires erasure on withdrawal, unless another law requires retention. The withdrawal path starts no erasure. For phone numbers held only for marketing, in `users` and `marketingAudience`, erasure should follow.
- Keep the consent ledger rows as proof under s.6(10). The one-year hold in r.8(3) covers the purposes in the Seventh Schedule, not marketing (`references/traps.md` item 2).

## Not a finding: `src/jobs/orderUpdates.js`

- `sendOrderUpdate` sends order-status messages to the buyer about an order they placed. That is not marketing, so withdrawing marketing consent does not require stopping it. s.6(5) and its illustration support continuing paid-order processing (INTERPRETATION).
- Keep the `order_` templates strictly transactional. A promotional line in one would be marketing and need its own consent.
- PRACTICE, not consent: line 4 says "for orders that have been paid for", but lines 6-8 never check payment status.

## Suggested order of fixes

1. Findings 1 and 4: make the flag and the ledger agree, and check consent at send time.
2. Finding 3: remove withdrawn numbers from the vendor list and record the acknowledgement.
3. Finding 2: add a self-service withdrawal route.
4. Findings 5 and 6: harden the ledger and start erasure on withdrawal.

## Not checked

- `db.js`, `auth.js`, `app.js`, the database schema, and the WhatsApp vendor's real API. The list behaviour in finding 3 rests only on the comment at `src/vendors/whatsapp.js:5`.
- Analytics and ad SDKs, the SPDI Rules, and messaging or telecom rules outside DPDP.
- No tests were run. Everything above comes from reading the code.

This is an engineering review, not legal advice. Exemptions, Significant Data Fiduciary status, retention conflicts and any live breach need a lawyer.
