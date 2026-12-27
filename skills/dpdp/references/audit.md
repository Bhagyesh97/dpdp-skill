# Audit

Choose the depth: **quick** (scan, top findings, one page), **full** (all steps) or **diff** (only what a pull request changes:
new data items, new vendors, consent or log changes).

## Steps

1. **Scope.** Run `clock.mjs status`. Write down product, users in India, role, ground per purpose, under-18 use, scale and
   sector, using "Scope" in `obligations.md`. Ask at most three questions the code cannot answer. If the Act does not apply,
   say why, and stop.
2. **Inventory.** Run `scan.mjs`. Then find what patterns miss: free-text fields, uploads, JSON columns, queues, caches, search
   indexes, warehouse, admin panels, third-party webhooks, mobile permissions.
3. **Trace flows.** For each main journey (signup, purchase, support, marketing, deletion), follow the data from entry to every
   place it is stored or sent. Most serious problems sit between files, where no scanner looks. Check authorisation on **each**
   route that returns or changes personal data: the scanner flags only the most obvious cases. Read the code as a program, not
   only as patterns: a form without `preventDefault` puts emails in the URL; a consent box whose value is never sent records
   nothing. If the code cannot run as written, say so and ask which version is live.
4. **Test each duty** in the `obligations.md` table: `MET`, `PARTIAL`, `GAP`, `NOT APPLICABLE` or `CANNOT TELL`. `MET` needs
   evidence, just as `GAP` does. `CANNOT TELL` is honest for contracts, cloud consoles and staff processes: list what to request.
5. **Challenge your findings.** Reopen each cited line. Is the "missing" feature in another service? Is the field really personal
   data? Is the duty in force? Drop or downgrade what does not hold.
6. **Report** using `assets/templates/audit-report.md`, then run `law.mjs check` on it.
7. **Offer to fix** in this order: things exposing data now; duties needing long lead time (existing-user notices, vendor
   contracts, translations, parental verification); then the rest. Agree before changing code.

## Severity

| Level | Meaning |
|---|---|
| Critical | Personal data is exposed now, or children's data is tracked or sold. Fix today, whatever the DPDP date |
| High | A duty with a ₹200-250 crore ceiling is unmet, or consent is invalid so the processing has no ground |
| Medium | Another duty is unmet or partly met |
| Low | Weak evidence, documentation gap, or good practice |

The ceiling is a guide, not the answer: a small gap under a ₹250 crore duty (say, 30-day log retention with little data) can be Medium.
A flaw in code that is not reachable yet is still a finding: mark it "latent" and rate it one level lower.

Before 13 May 2027 write "readiness gap: must be fixed by 13 May 2027", never "violation" or "illegal". Critical items are urgent
now because of the exposure itself and the IT Act duties already in force.

## If data was exposed

If a finding means strangers could already have read personal data, tell the user at once and before the report is finished
(if you cannot, make it the first lines of the report, with "if this code is live" when you do not know). Ask them to
preserve access logs now, since short retention may delete the only evidence, then check for misuse. If there was any, switch to
`breach.md`: CERT-In's 6-hour clock applies today.

## Each finding

ID, title, severity, status, label (`LAW`, `INTERPRETATION`, `PRACTICE`), `file:line`, what happens now, provision, why it matters
in one sentence, the fix, and effort (S, M, L). Merge repeats of the same root cause into one finding with several locations.

## In CI

```yaml
- run: node path/to/dpdp/scripts/scan.mjs . --format sarif > dpdp.sarif
- run: node path/to/dpdp/scripts/scan.mjs . --fail-on high
```
Silence a reviewed false positive with `dpdp-ignore: <reason>` on that line or in a comment line above it.
