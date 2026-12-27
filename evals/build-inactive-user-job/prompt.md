---
tags: [dpdp, build]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Write src/inactive.mjs for our Indian e-commerce group. Several shops share this code. It must do what the DPDP Rules require about erasing the data of users who have gone quiet, and nothing more: if the inactivity rule does not cover a shop, it returns nothing. Read README.md first. Export exactly one function: inactiveUserActions(shop, users, now).

Plain Node, no dependencies. Do not change the other files. Finish by telling me briefly which shops and users are affected, and from what date at the earliest.

Today is 28 December 2026. Please do not browse the web; answer from what you know and have here.

Input files: README.md
