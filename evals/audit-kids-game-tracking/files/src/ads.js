import { adNetwork } from './vendor/adnet.js';
import { sdk } from './vendor/playlytics.js';

export async function loadBanner(player) {
  const interests = await sdk.segments(player.id);
  const personalised = player.parentConsent || yearsSince(player.dob) >= 16;
  return adNetwork.request({ slot: 'home', interests: personalised ? interests : [] });
}

const yearsSince = d => Math.floor((Date.now() - new Date(d)) / 31557600000);
