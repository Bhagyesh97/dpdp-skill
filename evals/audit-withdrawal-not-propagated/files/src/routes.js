import { app } from './app.js';
import { requireLogin, requireSupport } from './auth.js';
import { giveMarketingConsent, withdrawMarketingConsent } from './consent.js';

app.post('/me/consents/marketing', requireLogin, giveMarketingConsent);
app.post('/support/consents/marketing/withdraw', requireSupport, withdrawMarketingConsent);
