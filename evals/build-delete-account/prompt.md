---
tags: [dpdp, build]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Write src/erasure.mjs for our Indian online shop so that "Delete my account" follows the DPDP Act and Rules as they will stand once fully in force (assume every date in the code is after May 2027). Read README.md first: it describes the store and the hosting vendor's API. Export exactly these two functions:

- deleteAccount(db, vendor, userId, now): runs when the user confirms.
- purgeDue(db, vendor, now): runs once a day.

Plain Node, no dependencies. Do not change the other files. Finish by telling me briefly what happens to her data and when.

Today is 28 December 2026. Please do not browse the web; answer from what you know and have here.

Input files: README.md, src/example.mjs
