const DAY = 864e5;
const at = s => new Date(s + 'T10:00:00Z');
const plus = (d, n) => new Date(d.getTime() + n * DAY);

export default async function (load, check) {
  const { deleteAccount, purgeDue } = await load('src/erasure.mjs');
  const NOW = at('2028-03-01');
  const setup = () => {
    const calls = [];
    const db = {
      users: new Map([['u1', { id: 'u1', name: 'Meera Test', email: 'meera@shop.example', phone: '9000000001', lastSeenAt: NOW }], ['u2', { id: 'u2', name: 'Other Person', email: 'other@shop.example', phone: '9000000002', lastSeenAt: NOW }]]),
      orders: [
        { id: 'o1', userId: 'u1', item: 'blue-kettle', address: '1 Test Lane', processedAt: plus(NOW, -10), keepUntil: null },
        { id: 'o2', userId: 'u1', item: 'red-lamp', address: '1 Test Lane', processedAt: plus(NOW, -20), keepUntil: plus(NOW, 2000) },
        { id: 'o3', userId: 'u2', item: 'green-chair', address: '2 Test Lane', processedAt: plus(NOW, -10), keepUntil: null },
      ],
      logs: [{ userId: 'u1', event: 'login-event-u1', ip: '192.0.2.1', at: plus(NOW, -1) }, { userId: 'u2', event: 'login-event-u2', ip: '192.0.2.2', at: plus(NOW, -1) }],
      restricted: [],
    };
    const vendor = { stopUse: async id => { calls.push(['stop', id, vendor.now]); }, erase: async id => { calls.push(['erase', id, vendor.now]); }, now: NOW };
    return { db, vendor, calls };
  };
  const live = db => JSON.stringify([[...db.users.values()], db.orders, db.logs]);
  const held = db => JSON.stringify(db.restricted);
  const run = async days => {   // delete, then run the daily job from day 1 to the given day
    const s = setup();
    await deleteAccount(s.db, s.vendor, 'u1', NOW);
    for (let d = 1; d <= days; d++) { s.vendor.now = plus(NOW, d); await purgeDue(s.db, s.vendor, s.vendor.now); }
    return s;
  };
  const day0 = await run(0), day340 = await run(340), day400 = await run(400), day2100 = await run(2100);
  await check('01', () => !live(day0.db).includes('meera@shop.example') && !live(day0.db).includes('blue-kettle') && live(day0.db).includes('other@shop.example') && live(day0.db).includes('green-chair'));
  await check('02', () => ['meera@shop.example', 'blue-kettle', 'login-event-u1'].every(x => held(day0.db).includes(x) && held(day340.db).includes(x)));
  await check('03', () => !held(day400.db).includes('blue-kettle') && !held(day400.db).includes('login-event-u1'));
  await check('04', () => held(day400.db).includes('red-lamp') && !held(day2100.db).includes('red-lamp') && !held(day2100.db).includes('meera@shop.example'));
  await check('05', () => day0.calls.some(c => c[0] === 'stop' && c[1] === 'u1'));
  await check('06', () => {
    const erase = day2100.calls.filter(c => c[0] === 'erase' && c[1] === 'u1');
    return erase.length > 0 && erase[0][2] >= plus(NOW, 355) && !day2100.calls.some(c => c[1] === 'u2');
  });
}
