# Access report (cut-down)

`db` is a plain object:

- `db.users`: array of `{ id, name, email, phone, city }`
- `db.activities`: array of `{ userId, purpose, data: [field names] }`: what we do with a person's data
- `db.sharing`: array of `{ userId, recipient, role, data: [field names], basis }`: every time data left the company
  - `role`: "processor" (works for us) or "company" (decides for itself)
  - `basis`: free text from the person who recorded it
- `db.contact`: `{ name, email }` of the person who answers data questions
