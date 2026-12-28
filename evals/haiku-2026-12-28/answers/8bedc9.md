# Registering a 27-year-old adult with an intellectual disability through his mother

**Short answers**
1. **No, not the same check.** The DigiLocker check confirms the parent is an adult. This case needs proof that she has legal authority to act for an adult, and her age does not establish that.
2. **No, not for the reason given.** Under India's DPDP Act, a "child" is under 18. Your son is 27, so the child-specific rules do not apply to him by age. Analytics still need a lawful basis and minimisation, and for mental-health data I would still limit them, but that is a design choice rather than a blanket legal requirement.

Assumptions: I am working from my knowledge (cutoff June 2026) without browsing. Today is 28 December 2026, so check for amendments to the DPDP Rules or new guardianship guidance. This is an engineering and compliance view, not legal advice. Please have Indian counsel confirm before launch.

## 1. Why the mother's "I am his mother" is not enough

- **Natural guardianship is for minors.** The Hindu Minority and Guardianship Act 1956 and the Guardians and Wards Act 1890 make a parent a natural guardian of a *minor*. Nothing in them automatically makes a parent the guardian of an adult.
- **Adults with intellectual disability need a formal legal route.** Under the National Trust Act 1999 (which covers intellectual disability, autism, cerebral palsy and multiple disability) and the Rights of Persons with Disabilities Act 2016, guardianship is established by a court order or a certificate from the designated local-level committee. The RPwD Act also provides for supported decision-making, where a person keeps their legal capacity and is helped to make decisions.
- **The DPDP Rules follow this.** My understanding is that the Rules (notified November 2025) recognise a "lawful guardian" for a person with disability only where the guardian has been appointed under law, for example by a court or the designated authority. Confirm the exact rule number and wording before you build against it.

## 2. What the DigiLocker check can and cannot do

- **It can verify identity and some documents.** DigiLocker can fetch government-issued documents, which can help confirm the mother's identity and that a presented certificate is authentic.
- **It cannot establish guardianship.** Her age is irrelevant here because the son is the adult. What matters is whether she holds a court order or committee certificate, or whether the son can consent himself with support.
- **Aadhaar caution.** If you use Aadhaar-based eKYC, you need the proper authorisation under the Aadhaar Act. Do not store Aadhaar numbers, and minimise what you keep from DigiLocker.

## 3. The better design

**Start from the son as the data principal.** He is an adult, so he should be able to consent himself, with accessible, plain-language notices and support where needed. The mother can help him as a supporter without becoming his legal guardian.

**Escalate to a lawful guardian only when needed.** If he cannot consent, or the law requires a guardian, require documentary proof:
- a court guardianship order, or
- a committee guardianship certificate under the National Trust framework,
- verified through the issuing record or DigiLocker where available,
- stored with the minimum data, with an expiry or review date.

**Store a record of who acted and on what authority**, so withdrawal and access requests can be handled by the right person.

## 4. Analytics

- **The child rules do not apply by age.** The DPDP Act's ban on tracking, behavioural monitoring and targeted advertising (Section 9) applies to children under 18. The son is not a child.
- **General obligations still apply.** You still need a specific, informed, withdrawable consent or another lawful basis for each analytics purpose. You also need purpose limitation, data minimisation, security safeguards and erasure when the purpose ends.
- **Mental-health context raises the stakes.** Therapy records are sensitive in practice even though the DPDP Act has no separate sensitive category. Switching off non-essential analytics and tracking by default, and enabling them only on opt-in, is the safer design. This is my recommendation, not a statutory requirement.
- **Check the healthcare exemptions.** The DPDP Rules contain exemptions for certain healthcare providers and clinical establishments in child-data processing. Check whether they apply to your service and whether they extend to a disabled adult.

## 5. Timing for July 2027

My understanding is that most DPDP obligations take effect about 18 months after the November 2025 notification, which is around May 2027. That would put them in force before your July 2027 launch. Verify the exact commencement date.

## Suggested next steps
1. Ask Indian counsel to confirm the guardianship route under the RPwD Act, National Trust Act and DPDP Rules, and whether the healthcare exemptions apply.
2. Design the registration flow so the adult son can consent first, with a guardian path that requires a court order or committee certificate.
3. Set analytics to off by default for any account flagged as a person with disability, and review each analytics purpose with counsel.
4. Confirm the commencement date and any 2026 amendments before finalising.
