import { db } from './db.js';
import { log } from './log.js';
import { requireLogin, ownsPatient } from './auth.js';
import { app } from './app.js';

// The clinic provides health services to the child, so no separate parental consent step here.
// Newsletter is different: see consent.js. No analytics or ad SDK is used anywhere in this app.
app.post('/patients/:id/bookings', requireLogin, ownsPatient, async (req, res) => {
  const b = await db.bookings.insert({ patientId: req.params.id, slot: req.body.slot, reason: req.body.reason });
  log.info('booking created', { bookingId: b.id });
  res.status(201).json({ id: b.id });
});

app.get('/patients/:id', requireLogin, ownsPatient, async (req, res) => {
  log.info('patient record read', { patientId: req.params.id, by: req.user.id });
  res.json(await db.patients.readDecrypted(req.params.id));
});
