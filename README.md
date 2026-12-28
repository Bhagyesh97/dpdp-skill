# DPDP skill

![Official sources last checked](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FBhagyesh97%2Fdpdp-skill%2Fmain%2Fdocs%2Flaw-watch.json&query=%24.last_ok&label=official%20sources%20last%20checked&color=blue)

A free, open-source skill that helps AI coding agents build, audit and document software for India's
**Digital Personal Data Protection Act, 2023** and **DPDP Rules, 2025**. It works in Claude Code and other agents that read
`SKILL.md` files.

It carries the full gazette text of the Act and Rules, so the agent reads the law instead of recalling it, and a script checks
its citations.

> Most DPDP duties start on **13 May 2027**. This is an engineering tool, not legal advice or a compliance certificate.

## Install

**Claude Code**

```text
/plugin marketplace add Bhagyesh97/dpdp-skill
/plugin install dpdp@dpdp-skill
```

**Claude chat (web or desktop app):** download [dpdp.zip](https://github.com/Bhagyesh97/dpdp-skill/releases/latest/download/dpdp.zip) and
upload it where you manage skills. Chat cannot see your project folders, so attach the code you want checked, without real personal
data or passwords.

**Other agents**, using the [skills](https://github.com/vercel-labs/skills) installer:

```bash
npx skills add Bhagyesh97/dpdp-skill
```

**By hand:** copy `skills/dpdp` into your agent's skills folder, such as `~/.claude/skills/` or `.claude/skills/` in a project.

The scripts need Node 18 or later. They have no dependencies and make no network calls.

## Use

Ask in plain words:

- "Are we ready for DPDP? Audit this repo."
- "Add a delete-my-account feature that follows DPDP."
- "Fix our signup consent. We also have users under 18."
- "Write our privacy notice from what the code collects."
- "A storage bucket was public for two days. What do we do?"
- "A vendor says we must buy a Consent Manager. True?"

## What is inside

| Part | What it does |
|---|---|
| `references/law-act.md`, `law-rules.md` | Full text of the Act and Rules, one citable line per provision, with the 2025 corrigenda and the October 2026 amendment order folded in |
| `references/` guides | Duties mapped to code and evidence, build patterns, audit method, breach steps, dates in force, and common mistakes |
| `references/vendors.md` | Fact sheets for the third-party tools the scanner detects: data regions, how to delete or export one person, contract and sub-processor links. Taken only from each vendor's own pages, linked and dated |
| `scripts/scan.mjs` | Finds personal data, vendors and risky patterns. Outputs Markdown, JSON or SARIF and can fail a CI build |
| `scripts/diff.mjs` | Compares two scans and reports only what a change adds. Used by the pull request check |
| `scripts/law.mjs` | Shows and searches provisions. Fails a document with an invented citation or altered quote |
| `scripts/clock.mjs` | What is in force on a date, and breach deadlines |
| `assets/` | PostgreSQL tables, notice, consent form, rights page, processor agreement, breach kit, data map, DPIA and audit report |
| `sources/` | The official PDFs, with URLs and SHA-256 hashes in `skills/dpdp/references/sources.json` |

Every point is labelled `LAW`, `INTERPRETATION` or `PRACTICE`, so you can see what is required and what is only advice.

### Scan a repo without an agent

```bash
node skills/dpdp/scripts/scan.mjs path/to/repo
node skills/dpdp/scripts/scan.mjs . --fail-on high
```

Results are leads to check, not violations. The scanner matches patterns: it cannot judge most access control, and a clean scan
does not mean you comply.

### Check every pull request

Add this workflow to a repository and each pull request shows what it adds: a new kind of personal data, a new third party, or
a new lead. It stays silent when a change adds nothing.

```yaml
# .github/workflows/dpdp.yml
name: dpdp
on: pull_request
permissions:
  contents: read
  pull-requests: write   # only for the summary comment
jobs:
  dpdp:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: Bhagyesh97/dpdp-skill@v1
```

It compares the pull request with its base branch, so old code does not flood the result. Leads show as notes on the changed
lines and in the run summary. By default it never fails the build; add `with: { fail-on: high }` to block a change that adds a
high lead. It only reads files as text and never runs code from the pull request. Pull requests from forks get the notes and
the summary but no comment, because GitHub gives them a read-only token.

To see the same thing locally before you push:

```bash
node skills/dpdp/scripts/diff.mjs . --base main
```

## Points people often get wrong

- There is no "legitimate interests" ground. You need consent or a listed use (s.4(1), s.7).
- A child is anyone under 18 (s.2(f)). Tracking and targeted ads directed at children are banned, even if a parent agrees (s.9(3)).
- Every personal data breach is reportable, with no risk threshold (s.8(6)).
- Deleting everything at once on request conflicts with a one-year retention rule (r.8(3)).
- Startups are not automatically exempt (s.17(3)), and ordinary companies need not appoint a DPO (s.10).

## Does it replace paid DPDP tools?

Partly. It does the work of finding gaps, writing documents and building features in your own code. It does **not** host a consent
platform, connect to your SaaS tools, supply reviewed translations or give legal sign-off. If you need those, pay for them.
See [docs/landscape.md](docs/landscape.md) for prices and other free projects.

## How it was tested

- Automated tests cover the legal text, citations, dates, templates and scanner.
- The bundled law was compared with the gazette PDFs by script.
- The scanner was tuned on two large open-source projects.
- A public [test set](evals/README.md) of 34 cases compares answers with and without the skill. One run per case, December 2026:
  - **Claude Haiku 5.5, a cheaper model:** 179 of 185 checks passed with the skill, 147 without. It used about four times the tokens.
  - **Claude Sonnet 5.6, a stronger model:** no evidence that the skill makes answers more correct. Six cases were a tie, 33 of 33 each. On the other
    28 it passed 148 of 152 without the skill; those have not been run with it.
  - An AI agent on this project wrote the cases, from the same law text the skill carries. Mistakes the skill did not prevent are listed on that page.

No lawyer has reviewed this project. If you are one, corrections are very welcome.

## Limits

- The law text was checked by hand on 27 December 2026. Since then a weekly job re-checks the official PDFs against their
  hashes and reads the ministry's press releases, and opens an
  [issue](https://github.com/Bhagyesh97/dpdp-skill/issues?q=label%3Alaw-watch) when something changes. It reports that
  something changed, not what it means, and it cannot read the Data Protection Board's site or search the e-Gazette. A new
  notification can still change the answer before the skill is updated, so check [MeitY](https://www.meity.gov.in) and the
  [e-Gazette](https://egazette.gov.in) for anything that matters.
- Vendor fact sheets are true only on their `Checked:` date, and no job watches the vendors' pages. Where a vendor's public pages
  did not confirm something, the sheet says `Not verified`. Open the linked page before writing code.
- Sector rules (RBI, SEBI, IRDAI, telecom, health) and other countries' laws are not covered.
- Get a lawyer for exemptions, Significant Data Fiduciary status, retention conflicts and live breaches.

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md). Code and guides are under the [MIT licence](LICENSE). The PDFs in `sources/` are Government of
India gazette publications and are not covered by it. This project is not affiliated with the Government of India.
