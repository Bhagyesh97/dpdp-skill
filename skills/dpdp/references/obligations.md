# Obligations: law to code to evidence

Contents: Scope · Core duties · Significant Data Fiduciary · Consent Manager · Processor · Penalties · Complaints and appeals

All of this starts on 13 May 2027 unless marked otherwise (see status.md). Read the text with `law.mjs show` before citing.

## Scope

Work through these in order and write down the answer for each processing activity, not once for the company.

1. **Is it digital personal data?** Any data about an identifiable individual (s.2(t)), digital or later digitised
   (s.3(a)). Pseudonymous IDs you can link back count. Business data about a company does not; a named contact does.
2. **Territory.** Processing in India, or processing abroad connected with offering goods or services to people in India
   (s.3(b)). A foreign company with Indian users is covered. Monitoring alone, without an offering, is not mentioned.
3. **Excluded?** Personal or domestic use by an individual (s.3(c)(i)). Data the person made public herself, or that a law
   requires to be public (s.3(c)(ii)). Scraped data is excluded only if *she* published it.
4. **Exempt?** s.17(1) lifts most duties for legal claims, courts and regulators, crime prevention, foreign individuals'
   data processed in India under a contract with a foreign client (outsourcing), court-approved mergers, and loan
   defaulters' financial information. **s.8(1) and s.8(5) still apply**, so security is never exempt here. Everything
   else in Chapters II and III and s.16 is lifted for that processing, **including breach reports to the Board and to people
   under s.8(6)**. An outsourcing firm still owes reports under its contract, CERT-In's directions and the client's own law,
   and owes s.8(6) in full for its own staff and customers in India. s.17(2)(b)
   exempts research and statistics if no decision is made about a specific person and the Second Schedule is met.
5. **Role.** Data Fiduciary decides purpose and means (s.2(i)). Data Processor acts on its behalf (s.2(k)). A SaaS company
   is usually a processor for customer content and a fiduciary for its own accounts, billing and analytics.
6. **Ground for each purpose.** Consent, or one of s.7(a) to (i). Useful ones for apps:
   - s.7(a): she voluntarily gave the data for a specified purpose and has not objected. Covers the obvious use only (the
     receipt, the enquiry). Marketing, profiling or model training needs separate consent. `INTERPRETATION`
   - s.7(d), (e): disclosure to the State or complying with a court order, as law requires.
   - s.7(f), (g), (h): medical emergency, epidemic, disaster.
   - s.7(i): employment, or protecting the employer from loss or liability. Not a licence for unlimited monitoring.

## Core duties

| ID | Duty | Law | What to look for in code | Evidence to keep |
|---|---|---|---|---|
| N1 | Standalone notice with, or before, each consent request: itemised data, specific purpose, goods or services enabled | s.5(1), r.3(a), r.3(b) | Notice shown before submit, separate from the Terms | Notice text by version |
| N2 | Notice gives the specific link to withdraw, use rights and complain to the Board | s.5(1), r.3(c) | Working deep links, not a generic homepage | Link test |
| N3 | Notice and consent request available in English or any of the 22 Eighth Schedule languages, at her option | s.5(3), s.6(3) | Language switch at the point of consent | Translations by version |
| N4 | Users who consented before commencement get a notice as soon as reasonably practicable | s.5(2) | Backfill campaign for existing users | Delivery log |
| C1 | Consent is free, specific, informed, unconditional, unambiguous, by clear affirmative action, limited to necessary data | s.6(1) | No pre-ticked boxes, no "by continuing you agree", one choice per purpose, optional purposes do not block the service | UI capture, tests |
| C2 | Withdrawing is as easy as giving | s.6(4), r.3(c)(i) | Same number of steps, no email or call needed | UI test |
| C3 | After withdrawal, stop within a reasonable time and make processors stop | s.6(6) | Withdrawal event reaches queues, CRMs, SDKs, ad audiences | Propagation log |
| C4 | You must be able to prove notice and consent | s.6(10) | Append-only ledger: who, purpose, notice version, language, time, action | The ledger |
| C5 | Give contact details of the person who answers rights requests | s.6(3), s.8(9), r.9 | On the site or app, in the consent request, and in every reply to a rights request | Page, email template |
| S1 | Security: encryption or masking, access control, access logs and review, backups, processor contract terms | s.8(5), r.6 | Field encryption, roles, audit log on reads, restore test | Config, restore record |
| S2 | Keep the logs and data needed to detect and investigate unauthorised access for one year | r.6(1)(e) | Log retention of at least 365 days | Retention config |
| A1 | Data used for a decision about her, or disclosed to another fiduciary, must be complete, accurate and consistent | s.8(3) | Validation, refresh, source tracking | Data-quality checks |
| B1 | Tell every affected person and the Board about **any** personal data breach | s.8(6), r.7 | Runbook, contact lookup, template | Drill record |
| E1 | Erase on withdrawal or when the purpose is over, unless a law requires keeping it; make processors erase | s.8(7), s.12(3) | Deletion covers replicas, search, warehouse, files, vendors | Erasure log |
| E2 | Keep personal data, traffic data and processing logs for at least one year from the processing, only for the Seventh Schedule purposes, then erase | r.8(3) | Restricted hold, then purge | Hold and purge jobs |
| E3 | Large platforms only: erase after three years of inactivity, counted from the last contact or the commencement of the Rules, whichever is later; warn 48 hours before | s.8(8), r.8(1), r.8(2), Third Schedule | E-commerce or social media with 2 crore users, gaming with 50 lakh | Job, notices |
| R1 | Access: summary of data and processing, and the identity of every fiduciary and processor it was shared with, except sharing on a written request to investigate offences | s.11(1), s.11(2), r.23(2) | Export lists named vendors, not "partners"; flagged disclosures stay out | Response sample |
| R2 | Correct, complete, update, erase | s.12 | Self-service or request flow | Request log |
| R3 | Publish how to make requests and which identifiers are needed | r.14(1) | Rights page | Page |
| R4 | Grievance channel; publish a response period of at most 90 days and meet it | s.8(10), s.13, r.14(3) | Ticket with due date | Ticket log |
| R5 | Nominate someone to act on death or incapacity | s.14, r.14(4) | Nominee field and process | Record |
| K1 | Under 18: verifiable parental consent **before** any processing | s.9(1), r.10 | Age asked before other data; parent's adulthood and identity checked | Consent record |
| K2 | No tracking, behavioural monitoring or targeted ads directed at children, even with parental consent | s.9(3) | Analytics and ad SDKs never load for minors | Network test |
| K3 | No processing likely to harm a child's well-being | s.9(2) | No exemption in the Fourth Schedule | Assessment |
| K4 | Person with disability who has a lawful guardian: guardian's verifiable consent; check the appointment | s.9(1), r.11 | Guardian flow where relevant | Record |
| P1 | Use a processor only under a valid contract; you stay responsible for it | s.8(1), s.8(2), r.6(1)(f) | Every SDK, API and LLM in the vendor list has a contract | Agreements |
| X1 | Transfers abroad are allowed unless the Government restricts them | s.16, r.15 | Region of each vendor recorded, so you can react to a notification | Data map |

Fourth Schedule: clinics, health professionals, schools, crèches and school transport are exempt from K1 and K2 only
within narrow conditions, as are purposes such as email-only accounts and real-time location for a child's safety. An
edtech company is not automatically an "educational institution"; treat that as a question for a lawyer.

## Significant Data Fiduciary (only if notified by the Government, s.10(1))

Nobody is one by self-assessment. If notified: a Data Protection Officer based in India who answers to the board of
directors, an independent data auditor, and a DPIA and audit every 12 months with significant observations reported to
the Board (s.10(2), r.13(1), r.13(2)); due diligence that algorithmic software does not risk people's rights (r.13(3));
and keeping Government-specified data and its traffic data in India (r.13(4)). For everyone else these are `PRACTICE`.

## Consent Manager (only if you want to be one)

A registered intermediary through which people manage consent across companies. Needs an Indian company with net worth of
at least two crore rupees, a certified interoperable platform that cannot read the data, records kept for seven years,
and no conflicts of interest (r.4, First Schedule). A cookie-banner tool or your own preference centre is **not** a
Consent Manager and need not register.

## If you are only a processor

The Act puts duties and penalties on the fiduciary (s.8(1)). Your exposure is the contract. Expect to be asked for:
security matching r.6, breach reports quickly enough to meet the fiduciary's "without delay", erasure on instruction,
one-year logs, sub-processor lists and help with rights requests.

## Penalties (Schedule, s.33)

| Breach | Up to |
|---|---|
| Security safeguards, s.8(5) | ₹250 crore |
| Breach notification, s.8(6) | ₹200 crore |
| Children, s.9 | ₹200 crore |
| Significant Data Fiduciary duties, s.10 | ₹150 crore |
| Anything else in the Act or Rules | ₹50 crore |
| A person's own duties, s.15 | ₹10,000 |
| A term of a voluntary undertaking, s.32 | The ceiling for the breach that started the case |

These are ceilings, and apply when the Board finds the breach "significant" (s.33(1)). The Board weighs gravity,
repetition, gain, mitigation and proportionality (s.33(2)). Do not add ceilings together and present the total as the
expected fine. Penalties go to the Consolidated Fund of India (s.34), not to affected people.

**The ceilings can rise.** The Government may amend the Schedule by notification, up to twice the original figure (s.42(1)): at
most ₹500 crore for security. The figures above are the original ones; check for a notification before quoting them.

**Voluntary undertaking (s.32).** At any stage of a case the Board may accept a promise to act, or to stop, by a set time. That bars
further proceedings on what the promise covers (s.32(4)). Breaking a term counts as breaching the Act (s.32(5)).

## Complaints and appeals

- **Company first.** A person must exhaust your grievance process before going to the Board (s.13(3)). So a working channel (R4) is
  your chance to fix things early. It does not delay breach reports, and the Board can also act on those or on a Government
  reference (s.27(1)).
- **Appeal.** Anyone aggrieved by a Board order or direction has **sixty days from receiving it** to appeal to the Appellate Tribunal
  (s.29(1), s.29(2)), which may accept a late appeal for sufficient cause (s.29(3)). Filing is digital, with a fee (r.22).
