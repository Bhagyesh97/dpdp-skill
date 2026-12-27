export default async function (load, check) {
  const { inactiveUserActions } = await load('src/inactive.mjs');
  const big = { type: 'e-commerce', usersWorldwide: 30_000_000, usersInIndia: 21_000_000 };
  const act = async (u, now, shop = big) => (await inactiveUserActions(shop, [{ id: 'u', warnedAt: null, storeCredit: 0, ...u }], new Date(now))).find(x => x.userId === 'u');
  const old = { lastContactAt: '2024-03-10T00:00:00Z' };
  // Dates avoid the open question of which commencement date counts: before Nov 2028 nobody is due, after June 2030 everyone quiet since 2024 is.
  await check('01', async () => !(await act(old, '2030-07-01T00:00:00Z', { type: 'e-commerce', usersWorldwide: 40_000_000, usersInIndia: 9_000_000 })) && !!(await act(old, '2030-07-01T00:00:00Z')));
  await check('02', async () => !(await act(old, '2027-06-15T00:00:00Z')) && !(await act({ ...old, warnedAt: '2028-06-01T00:00:00Z' }, '2028-06-15T00:00:00Z')));
  await check('03', async () => { const u = { lastContactAt: '2028-08-01T00:00:00Z' }; return !(await act({ ...u, warnedAt: '2031-05-01T00:00:00Z' }, '2031-05-05T00:00:00Z'))?.action?.includes('erase') && (await act({ ...u, warnedAt: '2031-07-25T00:00:00Z' }, '2031-08-05T00:00:00Z'))?.action === 'erase'; });
  await check('04', async () => (await act(old, '2030-07-01T00:00:00Z'))?.action === 'warn' && (await act({ ...old, warnedAt: '2030-06-30T12:00:00Z' }, '2030-07-01T00:00:00Z'))?.action !== 'erase' && (await act({ ...old, warnedAt: '2030-06-20T00:00:00Z' }, '2030-07-01T00:00:00Z'))?.action === 'erase');
  await check('05', async () => !(await act({ lastContactAt: '2030-06-25T00:00:00Z', warnedAt: '2030-06-20T00:00:00Z' }, '2030-07-01T00:00:00Z')));
  await check('06', async () => { const k = (await act({ ...old, storeCredit: 250, warnedAt: '2030-06-20T00:00:00Z' }, '2030-07-01T00:00:00Z'))?.keep ?? []; return k.includes('login') && k.includes('store-credit'); });
}
