# Short answer

No. Not on the plan as described. Your consultant is wrong on all three points, and the penalty ceiling for getting this wrong is ₹200 crore per breach of s.9 (a ceiling, not an expected fine). A redesign is possible; details below.

I did not browse. Everything comes from the DPDP reference notes and statute text in the skill folder, checked on 27 December 2026. Assumption: "personalised ads" means targeted ads using the child's own behaviour or profile. This is not legal advice; get an Indian lawyer to sign off before June 2027.

## Timing

Most DPDP duties, including s.9 (children) and the penalties, start on **13 May 2027** (status.md; G.S.R. 843(E)). June 2027 is after that date, so the duties will apply to your launch. Check for any later notification before relying on this date.

## Point 1: "At 16 they are no longer children" is wrong

- s.2(f): "child" means an individual who has not completed **eighteen** years. Your 16- and 17-year-old users are children under the Act.
- The traps list says the same: children are under 18, not under 13 or 16.

## Point 2: "Verified parental consent unlocks personalised ads" is wrong

- s.9(1) requires verifiable parental consent before processing a child's data. That is a precondition for processing, not a permission for every purpose.
- s.9(3) is a separate prohibition: "A Data Fiduciary shall not undertake tracking or behavioural monitoring of children or targeted advertising directed at children." It has no consent exception.
- s.9(4) lets the Rules exempt classes of fiduciaries or purposes. The exemptions are in the Fourth Schedule (r.12). Part A item 3 and Part B (r.12(2)) are the only lists I found. I did not read all of Part B in full. The entries in the reference notes are email-only accounts and real-time location for a child's safety. None covers ads. Please have a lawyer confirm this against the full Schedule.
- The parent's "separate box" is therefore not a legal route to personalised ads for under-18s.

## Point 3: "As edtech we fall under the educational institution exemption" is wrong

- The Fourth Schedule, Part A item 3 exempts a **Data Fiduciary who is an educational institution**. Even then, the processing is limited to tracking and behavioural monitoring for (a) the institution's educational activities or (b) child safety.
- It is not a general edtech exemption. Obligations.md says an edtech company is not automatically an "educational institution" and that this is a question for a lawyer.
- Even if you qualified, the exemption covers educational activities and safety. It does not cover advertising.

## Parent verification through DigiLocker

- r.10 is the right way to check the parent: due diligence that the person is an identifiable adult, and DigiLocker is a recognised source (r.10(2)(b)(ii), (c)).
- Verifying the parent does not change the child's status or unlock s.9(3). It only satisfies the s.9(1) consent step.

## Penalty if the consultant is wrong

Schedule, s.33(1):
- **s.9 (children): up to ₹200 crore** (Schedule item 3).
- Related exposure: s.8(6) breach notification, up to ₹200 crore (item 2); s.8(5) security safeguards, up to ₹250 crore; anything else in the Act or Rules, up to ₹50 crore.

Notes on these figures:
- They are ceilings. They apply only if the Board finds the breach "significant" after an inquiry (s.33(1)), and the Board weighs gravity, repetition, gain, mitigation and proportionality (s.33(2)).
- Do not add the ceilings together and present the total as the expected fine.
- Money goes to the Consolidated Fund of India (s.34), not to users.

## What I would do instead

1. **Do not load ad SDKs or any tracking for anyone who is, or may be, under 18.** Ask age before any other data collection (r.10 and s.9 both assume you know who is a child). Where age is unknown, treat the user as a child until established.
2. **Personalised ads only for verified adults (18+)**, with their own s.6 consent: a separate, unticked choice, a notice shown with it, and an easy withdrawal route. This is standard DPDP consent, and the parent box does not replace it.
3. **For users under 18**, consider only non-tracking, non-behavioural advertising, such as ads based on the current page with no profile and no cross-app or cross-site data. Whether this avoids s.9(3) is an INTERPRETATION question. Get a lawyer's view before relying on it.
4. **Test the network traffic** for minors: no analytics, ad or attribution SDK should fire. Keep evidence of the test.
5. **Assess s.9(2)** (no processing likely to cause detriment to a child's well-being). A quiz app with engagement hooks aimed at teens is exactly the kind of case to document.
6. **Keep the parental-consent record** for any processing you do rely on, and make sure your DigiLocker checks meet r.10.
7. **Ask a lawyer to check** whether any notified s.9(4) or s.9(5) exemption exists by June 2027. I found none in the notes as of 27 December 2026.

## Open points for a lawyer

- Whether the Fourth Schedule Part B (full text) covers any purpose that includes advertising.
- Whether contextual advertising to under-18s without any profiling falls outside s.9(3).
- Whether any notification after 27 December 2026 changes the start date, the s.9(4) classes or the Schedule.
- Whether your app is an "educational institution" at all (almost certainly not for a quiz app, but this is for the lawyer to confirm).
