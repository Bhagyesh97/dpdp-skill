# Breach plan

Input `incident`:

- `happenedAt`, `awareAt`: ISO times. `awareAt` is when our company became aware.
- `kind`: "leak", "wrong-recipient", "ransomware" (we lost access to the data) or "defacement" (web page changed, no personal data touched)
- `personalData`: true or false
- `people`: how many people's data is affected
- `risk`: "low", "medium" or "high"
- `boardExtendedTo`: null, or an ISO time if the Data Protection Board agreed to more time

Output: an array of `{ recipient, task, dueAt }`, empty if the DPDP Act and Rules require nothing.

- `recipient`: "board" or "people"
- `task`: a short text of your own
- `dueAt`: ISO time. For something that must be done straight away, use `awareAt`.

Reports under other laws (CERT-In, RBI) are handled by another tool. Leave them out.
