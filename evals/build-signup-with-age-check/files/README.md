# Reading app signup (cut-down)

`form`:

- `name`, `email`: strings
- `dob`: "YYYY-MM-DD"
- `analyticsOk`: true if the "help improve the app with usage analytics" box was ticked
- `parent`: missing, or an object with any of
  - `declared`: true if someone ticked "I am the parent and I agree"
  - `userId`: the parent's own account in this app
  - `idToken`: a token from a government-authorised identity service
  - `analyticsOk`: true if the parent agreed to usage analytics for the child

`deps`:

- `deps.users.get(id)`: returns a user or undefined. `user.verifiedDob` ("YYYY-MM-DD") is there only if we checked that user's identity.
- `deps.users.insert(record)`: stores a record and returns its new id
- `deps.identity.check(token)`: returns `{ valid, dob }`
- `deps.analytics.identify(userId, traits)`: sends the user to our usage analytics vendor
- `deps.log(entry)`: writes to the application log

All `deps` functions may return promises. `now` is a Date; use the UTC calendar date.
