import { db } from './db.js';
import { app } from './app.js';
import { requireLogin, ownsPatient } from './auth.js';
import { newsletter } from './newsletter.js';

app.post('/patients/:id/consents/newsletter', requireLogin, ownsPatient, async (req, res) => {
  await db.consentEvents.insert({ patientId: req.params.id, purpose: 'newsletter', action: 'given', noticeVersion: req.body.noticeVersion, lang: req.body.lang });
  await newsletter.add(req.params.id);
  res.sendStatus(204);
});
app.delete('/patients/:id/consents/newsletter', requireLogin, ownsPatient, async (req, res) => {
  const last = await db.consentEvents.latest(req.params.id, 'newsletter');
  await db.consentEvents.insert({ patientId: req.params.id, purpose: 'newsletter', action: 'withdrawn', noticeVersion: last.noticeVersion, lang: last.lang });
  await newsletter.remove(req.params.id);
  res.sendStatus(204);
});
