# Contributing

Legal corrections, scanner false alarms and new notifications are the most useful contributions.

## Rules

1. **Cite the gazette, not a blog.** Every legal claim names a provision. Label it `LAW`, `INTERPRETATION` or `PRACTICE`.
2. **Never include real personal data**, even in tests. Use made-up values.
3. **Keep it short.** Agents load these files into limited context.
4. **Keep scripts free of dependencies and network calls.**
5. A scanner change needs a test that shows what it catches and what it leaves alone.
6. A vendor added to `VENDORS` in `scan.mjs` needs a section in `references/vendors.md`. Use only the vendor's own pages, link them, write
   `Not verified` where they do not say, and update `Checked:` only for a section you re-read in full.

Before a pull request:

```bash
node --test tests/*.test.mjs
node skills/dpdp/scripts/law.mjs check <each file you changed>
```

## When the law changes

A weekly job (`tools/watch-law.mjs`, run by `.github/workflows/law-watch.yml`) opens an issue labelled `law-watch` when an official
PDF no longer matches its hash or the ministry publishes a press release about the Act. Start from that issue. To see what it
would report without opening anything: `node tools/watch-law.mjs --dry-run`.

1. Save the official PDF in `sources/` and add its URL, date and SHA-256 to `skills/dpdp/references/sources.json`.
2. Update `tools/build-law.mjs` if the wording of the Act or Rules changed, then run it and `tools/verify-law.mjs`. Both need `pdftotext`.
   `build-law.mjs` rewrites `law-act.md` and `law-rules.md`, so never edit those two by hand.
3. Update `references/status.md`, `scripts/clock.mjs` and the affected guides. Change the "verified on" date.
