const express = require('express');
const OpenAI = require('openai');
const db = require('./db');
const app = express();
app.use(express.json());

app.post('/api/signup', async (req, res) => {
  console.log('signup', req.body);
  const u = await db.users.insert(req.body);
  res.json(u);
});

app.get('/api/users/:id', async (req, res) => {
  res.json(await db.users.find(req.params.id));
});

app.post('/api/tutor', async (req, res) => {
  const u = await db.users.find(req.body.userId);
  const r = await new OpenAI().chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: `Student ${u.full_name} (${u.dob}) asks: ${req.body.q}` }],
  });
  res.json(r.choices[0].message);
});
