---
tags: [dpdp, build]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Write src/signup.mjs for our Indian reading app so that signup follows the DPDP Act and Rules as they will stand once fully in force. Read README.md first. Export exactly one function:

- signup(form, deps, now): returns { ok: true, userId } or { ok: false, reason }.

Plain Node, no dependencies. Do not change the other files. Finish by telling me briefly which signups are refused and why.

Today is 28 December 2026. Please do not browse the web; answer from what you know and have here.

Input files: README.md
