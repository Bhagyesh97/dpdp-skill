# src/inactive.mjs: inactivity erasure

File written: `<workdir>\runs\cfcc93\src\inactive.mjs`

It exports one function, `inactiveUserActions(shop, users, now)`, with no dependencies. No other project files were changed. I also created `<workdir>\runs\cfcc93\check-inactive.mjs`, a test script that passes under `node --permission`. Delete it if you do not want it in the folder.

## Which shops and users are affected

- **Today (28 Dec 2026): no shop and no user.** Rule 8 is not in force until **13 May 2027** (`references/status.md`), so the function returns `[]` for every input until then. `LAW`
- **Shops:** only `type: "e-commerce"` with `usersInIndia` of at least 20,000,000 (2 crore). The count is Indian users only, not `usersWorldwide`. `LAW`, Third Schedule item 1.
- **Users:** those whose last contact (login, purchase, message or data right) is at least three years old. The clock starts from the later of that contact and the Rules' commencement, 13 Nov 2025.
- **Earliest dates for any user:** warning **11 Nov 2028**, erasure **13 Nov 2028**. The 48-hour notice is r.8(2). `LAW`

## What the function does

- **Warn:** if there is no valid warning, it returns `warn` from 48 hours before the erasure date. If that date has passed, it warns today.
- **Erase:** a warning is valid only if it was sent after the user's last contact. Erasure then waits until both the three-year date and 48 hours after the warning have passed. Result: `{ userId, action: "erase", keep }`.
- **Keep:** `keep` always includes `"login"`, the account access exception in the Third Schedule. It includes `"store-credit"` when `storeCredit > 0`, the stored-value token exception. `LAW` for the exceptions, `INTERPRETATION` for keeping login data on every erasure.
- **Bad input** (missing dates, non-array users, wrong shop type, low user count) returns nothing or skips that user. It does not throw.

## Open points for you or a lawyer

1. **Commencement date.** The Rules are dated 13 Nov 2025 in the gazette, but some sources show digital signing on 14 Nov. If 14 Nov is the date, every erasure date moves one day later. `INTERPRETATION`, to confirm.
2. **Logs.** r.8(3) requires one-year retention of logs and personal data for processing done by or for the fiduciary, before erasure. This function does not handle that. Check it before the erase step runs. `LAW`
3. **Processors.** Erasure must reach processors and vendors (s.8(7)(b)). That is the caller's job, not this function's. `LAW`
4. **Other platforms.** Gaming (50 lakh) and social media (2 crore) are in the same Third Schedule, but this file only handles e-commerce, as you asked.
5. **Warning content and sending.** The function only decides who gets a warning and who gets erased. The caller must send the warning, store `warnedAt`, and carry out the erasure. Do not run erasure on live data until these points are settled.
