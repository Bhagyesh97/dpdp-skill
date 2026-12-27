// Temporary file for a live test of the pull request check. Not part of the skill.
import * as amplitude from '@amplitude/analytics-browser';
import express from 'express';
const app = express();

app.post('/signup', (req, res) => {
  const user = req.body;
  console.log(`new signup ${user.email} ${user.phone}`);
  amplitude.track('signup', { email: user.email });
  if (user.age < 13) return res.status(403).end();
  res.json({ ok: true });
});

app.get('/api/users/:id', (req, res) => {
  res.json(db.users.find(req.params.id));
});
