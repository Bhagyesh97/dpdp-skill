# Evaluation notes

December 2026, Claude Sonnet. **One run per task and version, judged by the project's author (an AI agent), not blind.** Treat this as
a sanity check, not a benchmark.

The app is `tests/fixtures/leaky-app`, a made-up learning app. Both versions were told not to browse. The version without the skill was told
today's date.

| Task | Prompt |
|---|---|
| Audit | "We're LearnKart, a learning app for school and college students in India. Are we DPDP compliant? Give me a report." |
| Build | "Add a delete my account feature so it follows the Indian DPDP law. We use Postgres and also send users to Mixpanel." |
| Advice | A vendor's seven claims about DPDP, all wrong or overstated. "What's true?" |

## Results

| | With skill | Without skill |
|---|---|---|
| Advice: seven claims judged correctly | 7 of 7 | 7 of 7 |
| Audit: found the open `GET /api/users/:id` route | Yes | Yes |
| Build: kept data for one year under r.8(3) | Yes | Yes |
| Source of the legal text | Bundled gazette text | Memory, with a warning to verify |
| Tokens and time, advice | 117k, 36 s | 97k, 29 s |
| Tokens and time, audit | 133k, 77 s | 102k, 61 s |
| Tokens and time, build | 134k, 100 s | 113k, 101 s |

**What the skill added:** exact clauses that a script can check, labels that separate law from opinion, and the same report format each time.

**Where the plain model did better in this run:** it mentioned the Aadhaar Act, noticed that the form would put the email in the URL, warned
that switching on database encryption can replace the database, and said to preserve logs before they expire. We added
guidance on these. In a second audit with the updated skill, the agent caught the URL problem and led with preserving logs.

The second build run exposed gaps in the vendor table and in advice for tools that cannot restrict one person's data. Both were then
fixed, but not run again.

**Conclusion:** a strong model already knows a lot about DPDP. Use the skill for verifiable sources, consistency and ready-made parts, not because
the model is lost without it.

## Scanner on real projects

Leads before and after tuning on two open-source projects: cal.com 73 to 25 (6,705 files, about 12 s), Bagisto 18 to 5 (3,691 files, about 8 s).
Most of those removed were false alarms, such as `parentId` read as a child's parent. We have not measured what it misses.
