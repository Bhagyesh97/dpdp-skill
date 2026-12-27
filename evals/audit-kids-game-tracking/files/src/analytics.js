import { sdk } from './vendor/playlytics.js';

let current = null;
export const analytics = {
  start: () => sdk.init(process.env.PLAYLYTICS_KEY, { autocapture: true }),
  identify: (id, traits) => { current = { id, ...traits }; sdk.identify(id, traits); },
  // Used by the level screens: time per word, mistakes, hour of day, session length.
  behaviour: (event, props) => {
    if (current?.ageBand === 'under13' && !current.parentConsent) return;
    sdk.track(event, props);
  },
};
