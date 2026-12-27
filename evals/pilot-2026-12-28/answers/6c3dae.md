**Neither is quite right. The CISO is wrong on all three duties they listed, and the lawyer is wrong to say "at all".**

**Why the CISO's three items don't apply**

The Act does reach processing done in India (section 3), even when the people are abroad. But section 17(1)(d) covers your case: personal data of people outside India, processed in India under a contract with someone outside India. For that data it switches off:

- **Notices and consent** (Chapter II)
- **Access, correction, erasure and grievance rights** (Chapter III)
- **Breach reports to the Data Protection Board and to affected people** (section 8(6), also in Chapter II)
- The limits on transfers abroad (section 16)

The exemption is in the Act itself, so you don't need to apply for it.

**What survives, and why "at all" is wrong**

- **Section 8(5):** reasonable security safeguards to prevent a breach. Rule 6 of the DPDP Rules, 2025 sets the minimum, including encryption or masking, access control, logging and monitoring, backups, keeping logs for a year, and security terms in processor contracts.
- **Section 8(1):** responsibility for complying, including for work a processor does.

Both start on **13 May 2027**. The penalty for failing on security can be up to ₹250 crore.

Both duties are worded as duties of the **Data Fiduciary**, the party that decides why and how data is processed. If you only act on the bank's instructions, you are its **Data Processor**, and these will mostly reach you through your contract. If you use the data for any purpose of your own (your own analytics or model training, say), you could be a fiduciary for that use, with direct exposure.

**Don't drop incident reporting altogether**

The CISO's leak point is wrong for the Board, but other duties can apply:

- **CERT-In Directions, 2022:** cyber incidents, including data breaches and leaks, must be reported to CERT-In **within 6 hours**. This applies now, wherever the affected people live.
- **Your bank contract and US law:** you will probably have to tell the bank quickly, and the bank may have to notify its customers and regulators. Ask US counsel.

**Also outside the exemption**

- Your **own employees' data** in Pune gets no relief under section 17(1)(d).
- Until 13 May 2027, the older **IT Act section 43A and the 2011 SPDI Rules** can still require reasonable security for sensitive data such as bank details.

**What to do now**

1. Confirm in writing that you act only as the bank's processor.
2. Check your security controls against Rule 6.
3. Put CERT-In's 6-hour step and the bank's notice deadline in your incident plan.
4. If you also handle data of anyone in India, assess that separately.

**A line you can send both of them:** "DPDP applies to us in a narrow way: security safeguards and accountability remain for the bank's US data, but not DPDP notices, access requests or Board breach reports. CERT-In and contract reporting still apply."

I answered from memory and did not check the current text. Before relying on it, have your lawyer read section 17(1)(d) and confirm that the 13 May 2027 date has not been changed.
