# Suspected breach

A personal data breach is any unauthorised processing, or accidental disclosure, sharing, alteration, destruction or **loss of
access**, that compromises confidentiality, integrity or availability (s.2(u)). Ransomware, a public bucket, an email to the wrong
customer and a deleted table without backup all count. There is no minimum size.

## First hour

1. **Write down when the team became aware**, with time zone. Run `node scripts/clock.mjs breach --aware <time>`.
2. **Contain without destroying evidence:** revoke keys, close the bucket, isolate the host. Snapshot disks and export logs first
   where possible. Do not delete, rebuild or "clean up" yet.
3. **Bring in people:** an incident lead, the security owner, a decision maker and a lawyer. Keep a time-stamped log.
4. **Scope:** which data, whose, how many, since when, seen or copied by whom, still going on? Mark what is confirmed and what is not.

## Who must be told

| Who | When | Law | In force |
|---|---|---|---|
| CERT-In | Within 6 hours of noticing, if the type is in Annexure I | Directions of 28 April 2022 | Now |
| Each affected person | Without delay | s.8(6), r.7(1) | 13 May 2027 |
| Data Protection Board, first intimation | Without delay | s.8(6), r.7(2)(a) | 13 May 2027 |
| Data Protection Board, detailed report | Within 72 hours of becoming aware, or longer if the Board allows on written request | r.7(2)(b) | 13 May 2027 |
| Sector regulator, insurer, customers, foreign regulators | Per their rules and contracts | Check each | Varies |

Before 13 May 2027 the DPDP notices are not mandatory, but CERT-In, sector rules and contracts still are, and telling people may be
the right thing to do. If you are a processor, tell the fiduciary at once: its clock may already be running.

Do not wait for full facts. r.7 works "to the best of its knowledge": send what is known and update it.

## Drafting

Use `assets/templates/breach-kit.md`. For the message to people: plain words, what happened and when, what it means for *her*, what you
did, what she should do, whom to contact. Use her account or registered contact. No blame, no "we take privacy seriously", no guesses
stated as facts. Draft only; a person reviews and sends.

## After

Root cause, fix, check that the fix works, close similar holes, and keep the incident file. Mitigation, and how timely it was, counts when the
Board sets a penalty (s.33(2)(e)). Practise once a year with a made-up leak.
