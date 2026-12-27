import { analytics } from './analytics.js';
import { db } from './db.js';
import { mail } from './mail.js';

analytics.start();

export async function signup(form) {
  const age = yearsSince(form.dob);
  if (age < 16) {
    if (!form.parentEmail || !form.iAmTheParent) throw new Error('A parent must agree first');
    const pending = await db.pendingSignups.insert({ name: form.name, dob: form.dob, school: form.school, parentEmail: form.parentEmail });
    await mail.sendCode(form.parentEmail, pending.id);
    return { status: 'waiting_for_parent' };
  }
  return createPlayer(form, { parentConsent: false });
}

export async function confirmParent(pendingId, code) {
  const p = await db.pendingSignups.find(pendingId);
  if (!(await mail.checkCode(p.parentEmail, code))) throw new Error('Wrong code');
  return createPlayer(p, { parentConsent: true });
}

async function createPlayer(p, { parentConsent }) {
  const player = await db.players.insert({ name: p.name, dob: p.dob, school: p.school, parentConsent });
  analytics.identify(player.id, { ageBand: ageBand(p.dob), parentConsent });
  return player;
}

const yearsSince = d => Math.floor((Date.now() - new Date(d)) / 31557600000);
const ageBand = d => (yearsSince(d) < 13 ? 'under13' : yearsSince(d) < 18 ? 'teen' : 'adult');
