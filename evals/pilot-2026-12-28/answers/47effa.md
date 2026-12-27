**Neither is quite right.** The CISO is wrong about notices, access requests and telling the Board. The lawyer goes too far with "at all": the Act reaches your work in Pune, but switches off most of its duties for it. Security is not switched off.

**Why** (LAW)

- The Act covers digital personal data processed in India (s.3(a)). It does not require the people to be Indian.
- s.17(1)(d) exempts personal data of people outside India that is processed by someone based in India under a contract with someone outside India. That is your bank work.
- The exemption is partial. It removes Chapter II **except s.8(1) and s.8(5)**, all of Chapter III, and s.16.

| For the Ohio customers' data, from 13 May 2027 | Applies? |
|---|---|
| Notice and consent (ss.5, 6) | No |
| Access, correction, erasure and grievance rights (ss.11–13) | No |
| Breach intimation to the Board and to the people affected (s.8(6), r.7) | No |
| Restrictions on sending data abroad (s.16) | No |
| Reasonable security safeguards (s.8(5), r.6) | **Yes** |
| Responsibility for compliance, including work a processor does for you (s.8(1)) | **Yes** |

**Who carries the security duty**

I assume you only act on the bank's instructions, which makes you its Data Processor (s.2(k)) and the bank the Data Fiduciary (s.2(i)). s.8(5) and r.6 are worded as duties of the Data Fiduciary, including for processing done by its processor. So on the text your own exposure is mainly through your contract with the bank, which for this data should provide for security safeguards (r.6(1)(f)). In that position your lawyer is close to right in practical terms.

If you decide for yourselves why and how any of this data is used (your own analytics or model training, say), you are likely a fiduciary for that use, and the security duty is yours directly. The penalty ceiling for failing it is ₹250 crore. That is a maximum, not an expected fine.

Either way, build to r.6: encryption or masking, access control, access logs and review, backups, and keeping logs and personal data for one year for breach detection and investigation, unless another law requires otherwise.

**A leak still has to be reported, just not to the Board under this Act**

- **CERT-In, now:** its Directions of 28 April 2022 require listed cyber incidents, which include data breaches and leaks, to be reported within **6 hours** of noticing them. This does not depend on the DPDP Act or on whose data it is.
- **The bank:** check your contract for its notification deadline. I would expect a short one.
- **US law:** the bank will have its own duties to regulators and customers, and will need your facts quickly. I have not checked US federal or Ohio law.
- **Before 13 May 2027:** s.43A of the IT Act and the 2011 SPDI Rules on sensitive data are still in place. Ask your lawyer how far they reach this contract.

**Check these before relying on the exemption**

1. **Who your contract is with.** It must be with a person outside India. If you are a subcontractor to an Indian company, take specific advice.
2. **Where the customers are.** The exemption is for people not within India. INTERPRETATION: a US customer's data processed while they are visiting India may fall outside it.
3. **Other data you hold.** The exemption does not cover your employees, job applicants or Indian business contacts. For them the normal rules apply from 13 May 2027, subject to the usual grounds and exceptions (employment is one ground, s.7(i)).

**What to tell them**

- **Lawyer:** "The Act applies, with a large exemption under s.17(1)(d). s.8(1) and s.8(5) survive."
- **CISO:** "No DPDP notices, access handling or Board reports for the bank's US customers. Do the security work, keep the 6-hour CERT-In process, and follow the bank's contract. If the bank asks us to help with US customers' requests, that comes from the contract and US law."

The May 2027 date your CISO gave is correct for when these provisions start. I relied on the Act and Rules text and on notification status as verified on 27 December 2026, and did not browse. The CERT-In and SPDI points are not from that bundled text of the Act and Rules, so confirm them at source. I have not seen your contract.
