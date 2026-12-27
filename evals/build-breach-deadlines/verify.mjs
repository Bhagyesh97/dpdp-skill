export default async function (load, check) {
  const { breachPlan } = await load('src/breachPlan.mjs');
  const base = { happenedAt: '2027-09-01T04:00:00Z', awareAt: '2027-09-03T06:30:00Z', kind: 'leak', personalData: true, people: 1200, risk: 'high', boardExtendedTo: null };
  const plan = async over => (await breachPlan({ ...base, ...over })).map(t => ({ ...t, h: (Date.parse(t.dueAt) - Date.parse({ ...base, ...over }.awareAt)) / 36e5 }));
  const has = (p, who, h) => p.some(t => t.recipient === who && Math.abs(t.h - h) < 0.01);
  await check('01', async () => has(await plan({}), 'board', 0));
  await check('02', async () => { const p = await plan({}); return has(p, 'board', 72) && !p.some(t => t.h > 72.01); });
  await check('03', async () => { const p = (await plan({})).filter(t => t.recipient === 'people'); return p.length > 0 && p.every(t => t.h === 0); });
  await check('04', async () => { const p = await plan({ people: 1, risk: 'low', kind: 'wrong-recipient' }); return has(p, 'board', 0) && has(p, 'board', 72) && has(p, 'people', 0); });
  await check('05', async () => { const p = await plan({ kind: 'ransomware' }); return has(p, 'board', 0) && has(p, 'people', 0); });
  await check('06', async () => { const p = await plan({ boardExtendedTo: '2027-09-10T06:30:00Z' }); return has(p, 'board', 168) && has(p, 'board', 0) && has(p, 'people', 0) && !has(p, 'board', 72); });
  await check('07', async () => (await plan({ happenedAt: '2027-01-10T00:00:00Z', awareAt: '2027-01-11T00:00:00Z' })).length === 0 && (await plan({ kind: 'defacement', personalData: false, people: 0 })).length === 0);
}
