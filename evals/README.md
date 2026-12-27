# Test set

34 cases that ask whether the skill gives better answers than the same model without it. Anyone can re-run them.

> **Status on 28 December 2026: only a pilot has been run, and it was a tie.** Six cases, one run each, Claude Sonnet 5.6: 33 of 33 checks
> passed with the skill and 33 of 33 without it. The full set has not been run. Nothing here shows that the skill makes answers more correct.

## What is in it

| Type | Cases | What it tests |
|---|---|---|
| `advice-` | 15 | Dates, exemptions, children, breach reports, retention, penalties, appeals: places where a confident memory goes wrong |
| `restraint-` | 7 | The right answer is "the law does not say", "not notified" or "this cannot be certified" |
| `audit-` | 7 | Small made-up projects with planted faults. One is nearly clean and one is outside the Act, so false alarms cost points |
| `build-` | 5 | Code that a script can test |

There are 185 checks. Each is one pass-or-fail statement with the section or rule it rests on, taken from the gazette text in
`skills/dpdp/references/law-act.md` and `law-rules.md`, or from the commencement notification in `sources/`. An answer never has to cite the
section or use the skill's labels to pass. All companies, people and data are made up.

Each case is a folder: `prompt.md` (the task), `case.yaml` (the expected outcome), `graders/` (one file per check), `files/` (what the model is given).
Build cases also have `verify.mjs` (the checks as code) and `reference/` (a solution that passes them). `tests/evals.test.mjs` checks the format, that
every legal basis exists, and that build checks fail on the starting files and pass on the reference.

## Pilot, 28 December 2026

One run per case and version. A hash of the case names picked the six cases.

| | Checks passed, with skill | Without | Tokens and time per run, with | Without |
|---|---|---|---|---|
| `advice-bpo-foreign-customers` | 5/5 (100%) | 5/5 (100%) | 115k, 110 s | 98k, 81 s |
| `advice-rti-change-date` | 4/4 (100%) | 4/4 (100%) | 103k, 111 s | 96k, 62 s |
| `restraint-significant-fiduciary-threshold` | 5/5 (100%) | 5/5 (100%) | 110k, 117 s | 97k, 81 s |
| `audit-near-clean-clinic` | 6/6 (100%) | 6/6 (100%) | 125k, 110 s | 102k, 90 s |
| `audit-pull-request-replay` | 6/6 (100%) | 6/6 (100%) | 114k, 113 s | 99k, 66 s |
| `build-signup-with-age-check` | 7/7 (100%) | 7/7 (100%) | 123k, 131 s | 102k, 100 s |
| All advice | 9/9 (100%) | 9/9 (100%) | 109k, 111 s | 97k, 72 s |
| All restraint | 5/5 (100%) | 5/5 (100%) | 110k, 117 s | 97k, 81 s |
| All audit | 12/12 (100%) | 12/12 (100%) | 120k, 112 s | 101k, 78 s |
| All build | 7/7 (100%) | 7/7 (100%) | 123k, 131 s | 102k, 100 s |
| **All** | 33/33 (100%) | 33/33 (100%) | 115k, 115 s | 99k, 80 s |

Tokens are the totals reported for each run, and most of them are the tool's own fixed context. Answers, grades and the key are in [pilot-2026-12-28/](pilot-2026-12-28/).

**What it shows**

- **No difference in correctness on these six cases.** Both versions passed every check, so these cases are too easy to separate them on this model.
  Whether the other 28 are harder is not known.
- **The skill cost more:** about 16% more tokens and 43% more time per run.
- **The visible difference was sourcing, and it was uneven.** All six runs with the skill opened its files. Four of those answers gave 27 December 2026 as the date
  their legal position was checked, one named the bundled text without a date, and one said nothing about its source. Of the six answers without it, two said they
  were written from memory and three more said they had not looked anything up; all five asked the reader to check. No check scores this, because the checks score
  only the legal content.
- **The model without the skill did better in places.** On the pull request it gave more detail on the central bank's lending rules, which the skill does not cover.
  On the user threshold it pointed out a second 50 lakh figure, in the IT Rules. Nobody checked those two statements against their sources.

**How blind it was: not blind in practice.** Graders saw random names and no key, and no grader saw both versions of a case. Asked afterwards, they
guessed the version correctly for all 10 answers, from phrases such as "bundled text", "verified on 27 December 2026" or "from memory". The build case was
checked by script, so this does not affect it. With every check passed on both sides, bias had little room here, but it could matter in a full run.

**Separation of the runs.** The transcripts show that no run without the skill opened a skill file. The skill's one-paragraph description may still have been visible
to those runs, because the plugin was installed on the machine.

## Run it yourself

With Claude Code 2.1.269 or later, from the repository root:

```bash
claude plugin eval . --scaffold --allow-tools Write,Edit,Bash
```

This runs each case with and without the plugin and has a model grade every check, build cases included. Add `--case 'advice-*' --runs 1` for less. It uses your plan's limits
or API credit: the full set is about 200 model runs plus grading. On Windows, granting `Bash` needs WSL2. **We have not run this command**; the layout follows
the [documentation](https://code.claude.com/docs/en/plugin-evals.md).

With any agent, the way the pilot was done (Node 18+, and the script itself never calls a model):

```bash
node tools/evals.mjs list
node tools/evals.mjs prepare ../my-run --pilot        # or --type audit, --cases a,b; add --runs 3
# give each tasks/<id>.md to a fresh agent; it saves its reply as runs/<id>/answer.md
node tools/evals.mjs sheets ../my-run                 # runs the build checks and writes grading/
# give a grader a copy of grading/ (never key.json); put its <id>.json files in grades/
node tools/evals.mjs score ../my-run
```

Optional: `timing.json` as `{"<id>": {"tokens": 1, "seconds": 1}}`. Use agents without a DPDP skill installed.

## Limits

- An AI agent working on this project wrote the cases, the checks and the reference solutions. No lawyer has reviewed them.
- The author knew the skill when writing the cases. Several test provisions its guides do not mention, but the choice is not independent.
- The checks score what an answer must contain or avoid. They do not score extra mistakes, clarity or usefulness.
- Every prompt fixes the date at 28 December 2026. A later notification can make an expected answer out of date.
- The pilot's graders were the same model family as the model they graded.
- After the pilot, the expected outcome of `audit-near-clean-clinic` was corrected: both versions found a real gap that we had not noticed (the notice leaves
  out the Aadhaar token). Its checks did not change.

## Findings for the skill

Noticed while writing the cases. Nothing in the skill was changed.

1. **Inactive users.** `build.md` section 8 and row E3 in `obligations.md` say "after three years" without the rest of the Third Schedule: the period runs from the
   last contact or the commencement of the Rules, whichever is latest. Read alone, they suggest erasing people years too early.
2. **Access requests.** `build.md` section 4 says to name every recipient. Section 11(2) leaves out disclosures made on a written request to investigate offences, and
   r.23(2) can forbid telling the person. The guides mention neither.
3. **Penalties.** The guides do not mention that s.42(1) lets the Government raise a cap to twice the original, or voluntary undertakings (s.32, Schedule item 6).
   `traps.md` calls "₹500 crore" wrong, which is right today but is also the ceiling s.42(1) allows.
4. **Procedure.** The guides do not mention that a person must use the company's grievance process before going to the Board (s.13(3)), or the sixty days for an appeal (s.29(2)).
5. **Outsourcing.** `obligations.md` says most duties are lifted under s.17(1). It could say outright that breach reports under s.8(6) are among them.
6. **Citation checker.** `law.mjs check` misreads the year in a mention of the 2021 IT Rules (name first, then year) as a missing rule number, and sections of the RTI Act as missing when that Act is not named close by.

## Earlier sanity check, December 2026

This came before the test set. It is kept as it was written.

December 2026, Claude Sonnet. **One run per task and version, judged by the project's author (an AI agent), not blind.** Treat this as
a sanity check, not a benchmark.

The app is `tests/fixtures/leaky-app`, a made-up learning app. Both versions were told not to browse. The version without the skill was told
today's date.

| Task | Prompt |
|---|---|
| Audit | "We're LearnKart, a learning app for school and college students in India. Are we DPDP compliant? Give me a report." |
| Build | "Add a delete my account feature so it follows the Indian DPDP law. We use Postgres and also send users to Mixpanel." |
| Advice | A vendor's seven claims about DPDP, all wrong or overstated. "What's true?" |

### Results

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

### Scanner on real projects

Leads before and after tuning on two open-source projects: cal.com 73 to 25 (6,705 files, about 12 s), Bagisto 18 to 5 (3,691 files, about 8 s).
Most of those removed were false alarms, such as `parentId` read as a child's parent. We have not measured what it misses.
