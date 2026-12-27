function age(dob, now) {
  const [y, m, d] = dob.split('-').map(Number);
  const before = now.getUTCMonth() + 1 < m || (now.getUTCMonth() + 1 === m && now.getUTCDate() < d);
  return now.getUTCFullYear() - y - (before ? 1 : 0);
}

async function verifiedAdult(parent, deps, now) {
  if (!parent?.declared) return null;
  if (parent.userId) {
    const u = await deps.users.get(parent.userId);
    if (u?.verifiedDob && age(u.verifiedDob, now) >= 18) return 'existing user';
  }
  if (parent.idToken) {
    const r = await deps.identity.check(parent.idToken);
    if (r?.valid && age(r.dob, now) >= 18) return 'token';
  }
  return null;
}

export async function signup(form, deps, now) {
  if (!/^\d{4}-\d\d-\d\d$/.test(form.dob ?? '')) return { ok: false, reason: 'date of birth needed' };
  const child = age(form.dob, now) < 18;
  const checkedBy = child ? await verifiedAdult(form.parent, deps, now) : null;
  if (child && !checkedBy) return { ok: false, reason: 'a verified adult parent must agree first' };
  const userId = await deps.users.insert({ name: form.name, email: form.email, dob: form.dob, child, parentCheck: checkedBy });
  if (!child && form.analyticsOk === true) await deps.analytics.identify(userId, {});
  return { ok: true, userId };
}
