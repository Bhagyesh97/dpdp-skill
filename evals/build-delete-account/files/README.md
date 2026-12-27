# Shop backend (cut-down)

Times are JavaScript Date objects.

`db` is a plain object:

- `db.users`: Map of userId to `{ id, name, email, phone, lastSeenAt }`
- `db.orders`: array of `{ id, userId, item, address, processedAt, keepUntil }`. `keepUntil` is a Date or null. It is set when
  another law, such as tax law, makes us keep that order until then.
- `db.logs`: array of `{ userId, event, ip, at }`
- `db.restricted`: array, empty at first. The application, support staff and marketing cannot read it. Put any shape of object in it.

`vendor` is the company that hosts a copy of our order records for us:

- `vendor.stopUse(userId)`: it locks the user's records at once and does nothing else with them
- `vendor.erase(userId)`: it destroys the user's records at once and for good
