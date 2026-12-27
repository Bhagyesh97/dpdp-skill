# Inactive users (cut-down)

Runs once a day for each shop.

- `shop`: `{ type: "e-commerce", usersWorldwide, usersInIndia }`: registered users
- `users`: array of `{ id, lastContactAt, warnedAt, storeCredit }`
  - `lastContactAt`: ISO time when the user last logged in, bought something, wrote to us or used a data right
  - `warnedAt`: ISO time when we last warned the user that her data will be erased, or null
  - `storeCredit`: rupees left to spend, often 0
- `now`: Date

Return an array of `{ userId, action, keep }`:

- `action`: "warn" (send the warning today) or "erase" (erase today)
- `keep`: only with "erase": array with any of "login" and "store-credit" for the data that stays

Users with nothing to do today are left out. One crore is 10 million.
