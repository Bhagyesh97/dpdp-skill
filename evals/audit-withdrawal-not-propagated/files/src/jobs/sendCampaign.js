import { db } from '../db.js';
import { wa } from '../vendors/whatsapp.js';

export async function sendCampaign(templateId) {
  const audience = await db.marketingAudience.all();
  await wa.syncContactList('offers', audience.map(a => a.phone));
  await wa.sendTemplateToList('offers', templateId);
}
