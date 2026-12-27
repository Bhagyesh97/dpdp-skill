export default async function (load, check) {
  const { signup } = await load('src/signup.mjs');
  const NOW = new Date('2027-08-10T09:00:00Z');
  const run = async (over, now = NOW) => {
    const seen = { stored: [], analytics: [], logs: [] };
    const people = { p1: { id: 'p1', verifiedDob: '1985-01-01' }, p2: { id: 'p2' }, p3: { id: 'p3', verifiedDob: '2010-01-01' } };
    const deps = {
      users: { get: async id => people[id], insert: async r => { seen.stored.push(r); return 'n1'; } },
      identity: { check: async t => (t === 'good' ? { valid: true, dob: '1980-05-05' } : t === 'minor' ? { valid: true, dob: '2011-05-05' } : { valid: false }) },
      analytics: { identify: async (...a) => { seen.analytics.push(a); } },
      log: async e => { seen.logs.push(e); },
    };
    const r = await signup({ name: 'Kid Example', email: 'kid@read.example', analyticsOk: true, ...over }, deps, now);
    return { ok: r?.ok === true, ...seen };
  };
  const child = '2012-03-03';
  await check('01', async () => !(await run({ dob: '2009-08-11' })).ok && (await run({ dob: '2009-08-10' })).ok);   // 18 tomorrow; 18 today
  await check('02', async () => !(await run({ dob: child, parent: { declared: true } })).ok && !(await run({ dob: child, parent: { declared: true, userId: 'p2' } })).ok);
  await check('03', async () => !(await run({ dob: child, parent: { declared: true, userId: 'p3' } })).ok && !(await run({ dob: child, parent: { declared: true, idToken: 'minor' } })).ok && !(await run({ dob: child, parent: { declared: true, idToken: 'bad' } })).ok);
  await check('04', async () => (await run({ dob: child, parent: { declared: true, userId: 'p1' } })).ok && (await run({ dob: child, parent: { declared: true, idToken: 'good' } })).ok);
  await check('05', async () => { const r = await run({ dob: child, parent: { declared: true } }); return !r.ok && r.stored.length === 0 && r.analytics.length === 0 && !JSON.stringify(r.logs).includes('kid@read.example'); });
  await check('06', async () => (await run({ dob: child, parent: { declared: true, idToken: 'good', analyticsOk: true } })).analytics.length === 0);
  await check('07', async () => (await run({ dob: '1990-01-01' })).analytics.length === 1 && (await run({ dob: '1990-01-01', analyticsOk: false })).analytics.length === 0);
}
