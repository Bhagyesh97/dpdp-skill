// Temporary file for a live test of the pull request check. Not part of the skill.
import express from 'express';
const app = express();

app.post('/signup', requireLogin, (req, res) => {
  console.log(`new signup ${req.session.userId}`);
  res.json({ ok: true });
});
