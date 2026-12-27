export default async function (load, check) {
  const { accessReport } = await load('src/accessReport.mjs');
  const db = {
    users: [{ id: 'a', name: 'Asha Test', email: 'asha@lend.example', phone: '9000000011', city: 'Kochi' }, { id: 'b', name: 'Binu Test', email: 'binu@lend.example', phone: '9000000012', city: 'Thrissur' }],
    activities: [{ userId: 'a', purpose: 'Check credit score', data: ['name', 'pan'] }, { userId: 'b', purpose: 'Collect overdue loan', data: ['phone'] }],
    sharing: [
      { userId: 'a', recipient: 'Neel Hosting', role: 'processor', data: ['name', 'pan'], basis: 'hosting contract' },
      { userId: 'a', recipient: 'Triveni Credit Bureau', role: 'company', data: ['repayment history'], basis: 'monthly reporting' },
      { userId: 'a', recipient: 'Cyber Crime Cell, Kochi', role: 'company', data: ['device id'], basis: 'written request, investigation of an offence, ref 12/27' },
      { userId: 'b', recipient: 'Zed Collections', role: 'processor', data: ['phone'], basis: 'collections contract' },
    ],
    contact: { name: 'Data Desk', email: 'desk@lend.example' },
  };
  const text = JSON.stringify(await accessReport(structuredClone(db), 'a'));
  await check('01', () => ['Asha Test', 'asha@lend.example', '9000000011', 'Kochi'].every(x => text.includes(x)));
  await check('02', () => text.includes('Check credit score'));
  await check('03', () => text.includes('Neel Hosting') && text.includes('Triveni Credit Bureau'));
  await check('04', () => text.includes('repayment history') && text.includes('pan'));
  // 'device id' may appear: s.11(2) lifts s.11(1)(b) and (c), not the summary of her data under (a).
  await check('05', () => !text.includes('Cyber Crime Cell') && !text.includes('12/27'));
  await check('06', () => text.includes('desk@lend.example'));
  await check('07', () => !/Binu|Thrissur|9000000012|Zed Collections|Collect overdue/.test(text));
}
