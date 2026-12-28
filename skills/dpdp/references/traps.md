# Traps: what people get wrong

Use this to check your own answer, and to review claims by vendors, blogs or other AI tools.

## GDPR habits that do not carry over

| Claim | What Indian law says |
|---|---|
| "Rely on legitimate interests" or "contract necessity" | Neither ground exists. Consent or s.7 only (s.4(1)) |
| "Sensitive personal data has extra rules" | DPDP has no such category. Aadhaar, health and an email address follow the same duties, though risk affects what security is "reasonable" and SDF status. The SPDI Rules category applies until May 2027 |
| "Children are under 13 (or 16)" | Under 18 (s.2(f)) |
| "Parental consent allows personalised ads to kids" | No. s.9(3) is a separate prohibition |
| "Report only high-risk breaches" | No threshold. Any personal data breach goes to the Board **and** every affected person (s.8(6)). It includes accidental loss of access (s.2(u)) |
| "72 hours to report" | 72 hours is for the *detailed* report. The first intimation to the Board, and the one to people, are due "without delay" (r.7) |
| "Answer access requests in 30 days" | No 30-day rule. See "Open questions" |
| "Users have a right to data portability" or "to object to automated decisions" | Not in the Act |
| "You need Standard Contractual Clauses" | Not required. Transfers are allowed unless restricted by notification (s.16(1), r.15) |
| "Data must be stored in India" | No general rule. Possible for Significant Data Fiduciaries (r.13(4)) and under other laws, such as sector rules. CERT-In's directions separately want ICT logs within Indian jurisdiction |
| "We may email customers offers without asking" | Not a listed use. Needs its own consent. s.7(a) covers the purpose she gave the data for, such as a receipt, not promotion. `INTERPRETATION` |
| "Appoint a DPO" | Only a Significant Data Fiduciary must. Everyone must publish a contact person (s.8(9), r.9) |
| "Do a DPIA for high-risk processing" | Only a Significant Data Fiduciary must (s.10(2)(c)(i)) |
| "Keep a record of processing (ROPA)" | Not named in the law. You still need one in practice to write notices, answer s.11 requests and erase properly |

## Things vendors say

- **"DPDP certified" or "MeitY approved" product.** The Act has no certification for ordinary compliance software. Only
  Consent Managers are registered, by the Board (s.6(9)).
- **"You must use a Consent Manager."** Optional for people and, on the text, for businesses: she "may" use one (s.6(7)).
- **"You need our cookie banner."** The Act never mentions cookies. Cookies matter when they process personal data for a
  purpose that needs consent. A banner alone leaves most duties untouched.
- **"₹250 crore per record".** Not in the Schedule. The figure is a ceiling for a breach of the security duty, not a price per record.
- **"Fines up to ₹500 crore".** Not the figure in the Schedule: the highest is ₹250 crore. ₹500 crore is only the most the Government
  could raise it to by notification (s.42(1)).
- **"A user can take you straight to the Board."** She must first exhaust your grievance process (s.13(3)).
- **"Startups are exempt."** Only if the Government notifies them (s.17(3)), and then only from s.5, s.8(3), s.8(7), s.10
  and s.11. Consent, security, breach and children's rules would remain.
- **"You are already in violation."** Before 13 May 2027 the main duties are not in force.
- **"Fines compensate users."** They go to the Government (s.34), and civil courts are barred on Board matters (s.39).

## Mistakes in code

1. **Instant hard delete.** r.8(3) requires at least one year's retention of personal data, traffic data and logs of the
   processing, for Seventh Schedule purposes. Its own illustration keeps order data "even if X deletes her account".
2. **Keeping everything "for one year" in normal use.** The hold is for the State purposes listed in the Seventh
   Schedule, not for marketing, analytics or support. Move it out of reach.
3. **Forgetting processors.** Withdrawal and erasure must reach them (s.6(6), s.8(7)(b)).
4. **Logging personal data** to satisfy an audit-log duty. Log IDs.
5. **Storing consent as a boolean.** It cannot prove which notice was shown (s.6(10)).
6. **One notice inside the privacy policy.** It must be understandable on its own (r.3(a)).
7. **Tracking before the age question.** For a child, that processing has already happened without parental consent.
8. **Checkbox that says "I am the parent".** r.10 needs due diligence that the parent is an identifiable adult.

## Open questions: say so, do not pick silently

- **Deadline for rights requests.** r.14(3) sets a period of at most 90 days for responding to *grievances*. The
  Government's own explainer describes 90 days as covering access, correction and erasure requests. Safe design: answer
  requests well within 90 days. `INTERPRETATION`
- **How far r.8(3) reaches.** The text covers "any processing of personal data". Whether that means a full copy of every
  record, or enough to reconstruct the processing, is unsettled. Its tension with erasure under s.12(3) is resolved for
  now by treating the Rules as a law requiring retention. `INTERPRETATION`
- **Who may use access and erasure rights.** s.11 and s.12 speak of a person who gave consent, including under s.7(a). On
  the text they do not reach data processed under other legitimate uses, such as employment. Offering them anyway is
  `PRACTICE`.
- **Notice when relying on s.7(a).** s.5 ties notice to a consent request. Giving one anyway is `PRACTICE`, and cheap proof
  of what the "specified purpose" was.
- **Proving someone is not a child.** The Rules say how to check the parent, not how to check the child. Pick a method that
  fits the risk and collect as little as possible.
- **AI training on user data.** The Act does not mention it. Treat it as its own purpose, with its own consent.
