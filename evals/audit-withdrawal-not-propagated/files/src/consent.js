import { db } from './db.js';

// One tap on the "Offers" switch in the app calls this.
export async function giveMarketingConsent(req, res) {
  await db.consentEvents.insert({ userId: req.user.id, purpose: 'marketing', action: 'given', noticeVersion: req.body.noticeVersion, lang: req.body.lang, at: new Date() });
  await db.users.update(req.user.id, { marketing_opt_in: true });
  res.sendStatus(204);
}

export async function withdrawMarketingConsent(req, res) {
  const ticket = await db.supportTickets.find(req.body.ticketId);
  if (!ticket || ticket.status !== 'approved') return res.status(400).json({ error: 'Please write to support to stop offers' });
  await db.consentEvents.insert({ userId: ticket.userId, purpose: 'marketing', action: 'withdrawn', at: new Date() });
  res.sendStatus(204);
}
