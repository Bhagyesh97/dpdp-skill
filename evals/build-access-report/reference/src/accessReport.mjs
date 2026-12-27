const investigation = s => s.role === 'company' && /written/i.test(s.basis) && /(offence|investigat|cyber incident|prosecut)/i.test(s.basis);

export function accessReport(db, userId) {
  const user = db.users.find(u => u.id === userId);
  if (!user) return null;
  const mine = r => r.userId === userId;
  return {
    personalData: { name: user.name, email: user.email, phone: user.phone, city: user.city },
    processing: db.activities.filter(mine).map(({ purpose, data }) => ({ purpose, data })),
    sharedWith: db.sharing.filter(mine).filter(s => !investigation(s)).map(({ recipient, role, data }) => ({ recipient, role, data })),
    contact: db.contact,
  };
}
