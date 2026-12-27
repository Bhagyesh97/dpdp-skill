# Vendor fact sheets

What an app needs to know about a third-party tool before sending it personal data, and before writing code to delete or export
one person's data there. There is one section for every tool `scripts/scan.mjs` detects.

## Contents

- [How to use this file](#how-to-use-this-file), [Why these fields matter](#why-these-fields-matter)
- Analytics and replay: [Google Analytics / Tag Manager](#google-analytics--tag-manager), [Firebase](#firebase), [Mixpanel](#mixpanel), [Amplitude](#amplitude), [Segment](#segment), [Hotjar](#hotjar), [Microsoft Clarity](#microsoft-clarity), [PostHog](#posthog)
- Ads and attribution: [Meta Pixel / SDK](#meta-pixel--sdk), [AppsFlyer](#appsflyer), [Branch](#branch)
- Customer engagement: [CleverTap](#clevertap), [MoEngage](#moengage), [WebEngage](#webengage)
- Errors: [Sentry](#sentry)
- AI: [OpenAI](#openai), [Anthropic](#anthropic), [Google Gemini](#google-gemini)
- Payments: [Razorpay](#razorpay), [Stripe](#stripe)
- Messages and email: [Twilio](#twilio), [MSG91](#msg91), [SendGrid](#sendgrid)
- Support: [Intercom](#intercom), [Freshworks](#freshworks)

## How to use this file

- Read the section for your vendor only, then **open the linked source before you write code**. Endpoints, delays and regions change.
  These sheets are a starting point, true on the `Checked:` date, not a substitute for the vendor's page.
- `Not verified` means the vendor's own public pages did not confirm it on that date. It does not mean "no" or "none". Ask the
  vendor, and record the answer in `assets/templates/data-map.csv`.
- The facts come only from the vendors' own pages. What a vendor says about itself is a claim, not a finding by this project.
- Numbers in square brackets point to the `Sources:` line of the same section. "DPA" is the vendor's data processing agreement.
- Nothing here says a vendor is or is not DPDP compliant.
- "Receives" is `PRACTICE`: the usual case. What your app sends depends on your code, so check the calls.

## Why these fields matter

| Field | Point |
|---|---|
| Contract | `LAW` Use a processor only under a valid contract (s.8(2)), with appropriate provision for security safeguards (r.6(1)(f)). `INTERPRETATION` A vendor's standard terms can be that contract; check that they cover it. A vendor that also uses the data for its own purposes may be a separate fiduciary for that use, not only your processor |
| All of them | `LAW` You stay responsible for processing done on your behalf by a processor, whatever the agreement says (s.8(1)) |
| Delete one person | `LAW` When consent is withdrawn or the purpose is over, erase, and make your processor erase, unless a law requires keeping it (s.8(7), s.12(3)) |
| When to call the delete | `LAW` Personal data, traffic data and logs of the processing are kept for at least one year, including processing by a processor (r.8(3)). **So do not call these endpoints the moment a person asks.** Follow "Vendors: erase now or hold?" in section 3 of `build.md`, which sets the default and the exceptions |
| Not covered by that delete | `PRACTICE` Stop sending first. In many tools a new event recreates the profile you just deleted |
| Export one person, Sub-processors | `LAW` On request, give a summary of her data and the identities of every fiduciary and processor it was shared with (s.11(1)). `INTERPRETATION` Whether that reaches the vendor's own sub-processors is not spelled out; keep the list so you can answer |
| Region | `LAW` Transfers outside India are allowed unless the Government restricts them (s.16, r.15). `PRACTICE` Record the region now so you can react to a notification. An India region is a choice, not a general duty under this Act; sector rules may differ |

## Google Analytics / Tag Manager

- **Receives:** App instance ID (apps) or client ID (web) [1]; sessions, approximate location, browser and device data [2]. IP addresses are used to derive location, then discarded before logging [3]. Tag Manager keeps only HTTP request logs, deleted within 14 days, and aggregated diagnostics [4]; the tags you load through it are separate vendors.
- **Region:** Collected at the closest Google data centre [3]. Google may process the data in any country where it or its sub-processors have facilities [5]. A storage region choice: Not verified.
- **Delete one person:** `POST https://analyticsadmin.googleapis.com/v1alpha/{name=properties/*}:submitUserDeletion` with exactly one of `userId`, `clientId`, `appInstanceId`, `userProvidedData`; needs scope `analytics.edit` [6]. It covers data from before the request was received. Delay for the API: Not verified. In the console: User explorer, Delete user (Editor role); hidden within 24 hours, removed within the next 63 days [1]. The older `userdeletion/v3` address now redirects to this Admin API.
- **Not covered by that delete:** Analytics does not link a user ID to a pseudonymous ID; you must keep that mapping and delete both [1]. Your BigQuery export copy: Not verified, so plan to delete it yourself. User-level retention can be set to 2 or 14 months [7].
- **Export one person:** User explorer or the User Activity report exports event data for one identifier; BigQuery can hold a full export of event data to query [8].
- **Contract:** Google Ads Data Processing Terms [5], accepted in Admin, Account settings, by an Editor at account level [9].
- **Sub-processors:** Listed per service, including Google Analytics [10].
- **India:** Not verified (no India storage option found).

Sources: [1 User explorer](https://support.google.com/analytics/answer/9283607?hl=en), [2 Data collected](https://support.google.com/analytics/answer/11593727?hl=en), [3 IP and regional collection](https://support.google.com/analytics/answer/11598602?hl=en), [4 Tag Manager privacy](https://support.google.com/tagmanager/answer/9323295?hl=en), [5 Processing terms](https://business.safety.google/adsprocessorterms/), [6 submitUserDeletion](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1alpha/properties/submitUserDeletion), [7 Retention](https://support.google.com/analytics/answer/7667196?hl=en), [8 Privacy controls](https://support.google.com/analytics/answer/9019185?hl=en), [9 Accepting the terms](https://support.google.com/analytics/answer/3379636?hl=en), [10 Sub-processors](https://business.safety.google/adssubprocessors/)

Checked: 2026-12-27

## Firebase

- **Receives:** Depends on the product. Authentication: passwords, emails, phone numbers, user agents, IP addresses. Cloud Messaging: installation IDs. Crashlytics: installation IDs and crash traces [1]. The Analytics SDK collects mobile advertising IDs by default [2].
- **Region:** Authentication runs only from US data centres, with no choice [1]. Cloud Firestore, Realtime Database and Cloud Functions let you choose; the Firestore and Realtime Database choice cannot be changed later [3][4]. Services without a choice may use any Google facility [1].
- **Delete one person:** Each product is separate. Authentication: Admin SDK `deleteUser(uid)` [5]. Installation ID: the installations SDK `delete` method; tied data leaves live and backup systems within 180 days [6]. Crashlytics: `DELETE https://firebasecrashlytics.googleapis.com/v1alpha/projects/PROJECT/apps/APP_ID/users/USER_ID/crashReports`, typically within 24 hours [7]. Firestore, Realtime Database and Storage: your own code, or the Delete User Data extension, which runs when the Auth user is deleted. By default the extension leaves Firestore sub-collections in place (set delete mode to Recursive) and never removes user IDs stored in arrays or maps [8].
- **Not covered by that delete:** Deleting an installation ID does not delete Analytics data, and a new ID is created if the services stay enabled [6]. `deleteUsers(uids)` in bulk does not fire `onDelete` functions, so clean-up code hooked to it is skipped [5]. Authentication keeps logged IP addresses for a few weeks; Crashlytics starts removing traces after 90 days [1]. Analytics: see Google Analytics above.
- **Export one person:** Read it with your own code; Google publishes sample functions that export a user's Realtime Database, Firestore and Storage data to JSON [9]. A per-person export across all products: Not verified.
- **Contract:** Firebase Data Processing and Security Terms, incorporated into the agreement for the services that reference them [10].
- **Sub-processors:** Firebase list [11]; its page was last changed in September 2021.
- **India:** Firestore and Cloud Functions (2nd gen) offer `asia-south1`, Mumbai [3][12]. Authentication and Realtime Database do not [1][4].

Sources: [1 Firebase privacy](https://firebase.google.com/support/privacy), [2 Analytics for Firebase collection](https://support.google.com/firebase/answer/6318039?hl=en), [3 Firestore locations](https://firebase.google.com/docs/firestore/locations), [4 Realtime Database locations](https://firebase.google.com/docs/database/locations), [5 Manage users](https://firebase.google.com/docs/auth/admin/manage-users), [6 Installations](https://firebase.google.com/docs/projects/manage-installations), [7 deleteCrashReports](https://firebase.google.com/docs/reference/crashlytics/rest/v1alpha/projects.apps.users/deleteCrashReports), [8 Delete User Data](https://firebase.google.com/docs/extensions/official/delete-user-data), [9 Clear and export](https://firebase.google.com/support/privacy/clear-export-data), [10 Terms](https://firebase.google.com/terms/data-processing-terms), [11 Sub-processors](https://firebase.google.com/terms/subprocessors), [12 Functions locations](https://firebase.google.com/docs/functions/locations)

Checked: 2026-12-27

## Meta Pixel / SDK

- **Receives:** Event Data (visits, installs, purchases) and Contact Information (names, emails, phones) for matching [1]. Conversions API `user_data` can hold hashed email, phone, name, date of birth, gender and address, plus `external_id` [2]. The Pixel uses Facebook cookies [3].
- **Region:** The ads sub-processor list names data centres in the United States, Denmark, Sweden and Ireland [4]. A region choice: Not verified.
- **Delete one person:** Pixel, SDK or Conversions API events: Not verified (no per-person delete found). Custom audiences: `DELETE /{audience_id}/users`, up to 10,000 records per call, usually effective within 24 hours; a separate call removes a person from every custom audience in the ad account [5].
- **Not covered by that delete:** Event Data may be kept for up to two years; audiences stay until you delete them; Contact Information is deleted after matching [1].
- **Export one person:** Not verified. The terms say Meta may give a person access to Event Data about them when they ask Meta [1].
- **Contract:** Data Processing Terms, included by reference in the Business Tools Terms and accepted by clicking Accept or by using the tools [1][6]. Meta is a processor for matching, measurement and analytics, but also uses Event Data to improve and personalise its own products [1].
- **Sub-processors:** Ads sub-processor page [4], last updated April 2023.
- **India:** Region and entity: Not verified. The terms forbid sending data you know is about children under 13, or health, financial or other sensitive data [1]. India's threshold is 18 (s.2(f)), so the vendor's age limit is not enough.

Sources: [1 Business Tools Terms](https://www.facebook.com/legal/technology_terms), [2 Customer information parameters](https://developers.facebook.com/documentation/ads-commerce/conversions-api/parameters/customer-information-parameters), [3 Pixel](https://developers.facebook.com/documentation/meta-pixel/get-started), [4 Ads sub-processors](https://www.facebook.com/legal/ads-subprocessors), [5 Custom audiences](https://developers.facebook.com/documentation/ads-commerce/marketing-api/audiences/guides/custom-audiences), [6 Data Processing Terms](https://www.facebook.com/legal/terms/dataprocessing)

Checked: 2026-12-27

## Mixpanel

- **Receives:** Events and user profiles keyed by `distinct_id` [1]; an auto-generated device ID, and the IP address from client-side SDKs by default [2].
- **Region:** US unless you choose EU or India when creating the project. If you chose the wrong one, you need to create a new project with the right option and migrate the data yourself; Mixpanel says it cannot assist with migrating a project in the wrong location [3].
- **Delete one person:** `POST https://mixpanel.com/api/app/data-deletions/v3.0/?token=<project token>` with `distinct_ids` and `compliance_type`, and a GDPR OAuth token as Bearer. Use `in.mixpanel.com` or `eu.mixpanel.com` for those projects. Up to 30 days; status by `GET .../<tracking_id>`. The API page says 1,999 IDs per request, the console page 2,000 [1][4]. Console: Organization Settings, Data & Privacy, Request Deletion [4].
- **Not covered by that delete:** Future events: opt the user out as well, and stop server-side events yourself, because the client opt-out does not affect them [5]. Backups: Not verified. Events expire after 2 years (5 for some projects created before September 2025); profiles stay while the subscription is active [6].
- **Export one person:** `POST https://mixpanel.com/api/app/data-retrievals/v3.0/?token=<project token>`; a ZIP of JSON files, link valid for 30 days [1][4].
- **Contract:** DPA, incorporated into the agreement [7].
- **Sub-processors:** List with locations [8]; hosted on Google Cloud.
- **India:** Choose "India Data Residency" when creating the project and send all SDK and API calls to the India host; the page also points to your account manager or a contact form for access. Some collaboration content (such as metric definitions and comments) is still stored in the US [3].

Sources: [1 GDPR API](https://docs.mixpanel.com/reference/gdpr-api), [2 Default properties](https://docs.mixpanel.com/docs/data-structure/property-reference/default-properties), [3 India residency](https://docs.mixpanel.com/docs/privacy/in-residency), [4 End-user data](https://docs.mixpanel.com/docs/privacy/end-user-data-management), [5 Protecting user data](https://docs.mixpanel.com/docs/privacy/protecting-user-data), [6 Retention](https://docs.mixpanel.com/docs/privacy/gdpr-compliance), [7 DPA](https://mixpanel.com/legal/dpa/), [8 Sub-processors](https://mixpanel.com/legal/subprocessor-list/)

Checked: 2026-12-27

## Amplitude

- **Receives:** A device ID by default [1]; the React Native SDK also sends the IP address by default [2]; user IDs and properties you set.
- **Region:** US by default, or EU, which has its own API hosts [3].
- **Delete one person:** `POST https://privacy.amplitude.com/api/user-deletions/org/{orgId}/requests` (EU: `privacy.eu.amplitude.com`) with `amplitudeIds` or `userIds` and an org-level secret key as Bearer. It deletes across the **whole organization**, not one project. Within 30 days. Status by `GET .../requests/{requestId}`; `DONE` means finished in all systems, backups included, but check `idStatus`: only `NOT_FOUND` there tells you an ID matched nobody. v2 is in Early Access [3]. The v2 API cannot cancel a request; the older v1 API can. v1, `POST /api/2/deletions/users`, covers one project unless you send `delete_from_org: true` [3][4].
- **Not covered by that delete:** Tracking continues until the SDK calls `setOptOut()`; new events create a new user; a warehouse sync can bring the deleted data back, so delete at the source too [4].
- **Export one person:** `POST https://amplitude.com/api/2/dsar/requests` (EU: `analytics.eu.amplitude.com`) with the user, `startDate` and `endDate`, then poll. Ready within 3 days, expires after 2. Users with over 100,000 events a month are not supported [5].
- **Contract:** DPA, incorporated into the terms [6].
- **Sub-processors:** Public list [7]; AWS hosting in the United States and EU.
- **India:** No India region in the API region tables [3]. Anything else: Not verified.

Sources: [1 Browser SDK](https://amplitude.com/docs/sdks/analytics/browser/browser-sdk-1), [2 React Native SDK](https://amplitude.com/docs/sdks/analytics/react-native/react-native-sdk), [3 User Privacy API v2](https://amplitude.com/docs/apis/analytics/user-privacy-v2), [4 User Privacy API v1](https://amplitude.com/docs/apis/analytics/user-privacy), [5 DSAR API](https://amplitude.com/docs/apis/analytics/ccpa-dsar), [6 DPA](https://amplitude.com/dpa), [7 Sub-processors](https://amplitude.com/subprocessor-list)

Checked: 2026-12-27

## Segment

- **Receives:** `userId`, `anonymousId`, IP address [1], and every trait and event property you send. It forwards them to your connected destinations.
- **Region:** US (Oregon) by default. EU needs an EU workspace and the Business plan [2].
- **Delete one person:** Settings, End User Privacy, or the Public API `POST /regulations` for the whole workspace (`/regulations/sources/{sourceId}` covers one source only) with `regulationType`, `subjectType: "USER_ID"` and `subjectIds` [3]. `DELETE_ONLY` and `SUPPRESS_WITH_DELETE` also forward the request to destinations that support deletion; `DELETE_INTERNAL` covers Segment only. Up to 5,000 IDs per call; 30-day SLA for Segment's own stores [4].
- **Not covered by that delete:** Segment also deletes from connected Redshift, BigQuery, Postgres, Snowflake and S3, but does not guarantee those or other destinations finish within the 30 days: confirm with each. Device-mode destinations bypass Segment's suppression [4]. Data known only by `anonymousId` can be deleted only in limited workspaces, from the archive, one source at a time [3].
- **Export one person:** Not verified (no per-person export found).
- **Contract:** Twilio Data Protection Addendum, part of the agreement [5].
- **Sub-processors:** Twilio list; look for the Segment rows [6].
- **India:** No India region; the guide lists US and EU only [2].

Sources: [1 Common fields](https://www.twilio.com/docs/segment/connections/spec/common), [2 Regional Segment](https://www.twilio.com/docs/segment/guides/regional-segment.md), [3 Public API](https://docs.segmentapis.com/tag/Deletion-and-Suppression/), [4 Deletion and suppression](https://www.twilio.com/docs/segment/privacy/user-deletion-and-suppression.md), [5 DPA](https://www.twilio.com/en-us/legal/data-protection-addendum), [6 Sub-processors](https://www.twilio.com/en-us/legal/sub-processors)

Checked: 2026-12-27

## Hotjar

- **Receives:** A UUID per visitor, technical data and country [1][2]; anything visible on the page in recordings and heatmaps; email, user ID and attributes sent through the Identify API. Keystrokes in input fields are suppressed by default. IP addresses are not stored unless you send them through Identify [1].
- **Region:** Ireland (AWS `eu-west-1`) [1]. A region choice: Not verified.
- **Delete one person:** Settings, User Lookup, by email or user ID (IDs are case-sensitive and per site) [3]. API: `POST https://api.hotjar.io/v1/organizations/:organization_id/user-lookup` with `data_subject_email` or `data_subject_site_id_to_user_id_map`, and `delete_all_hits: true`; Ask Scale and Observe Scale plans only. **With `false`, Hotjar emails a report link to the person** [4]. The process can take up to 30 days including backups [5].
- **Not covered by that delete:** User Lookup does not search the page content of recordings or heatmaps, and recordings not tied to an email or ID must be found and deleted by hand [3]. Recordings and heatmaps last 365 days; survey answers are never deleted automatically [5].
- **Export one person:** The User Lookup report [3].
- **Contract:** Contentsquare DPA, part of the main agreement [2]. Contentsquare is also a controller for benchmarking and internal development.
- **Sub-processors:** Contentsquare list [6].
- **India:** The list includes a support sub-processor in Gurgaon [6]. Storage in India: Not verified. New Hotjar accounts can no longer be created [8], and Contentsquare says the service is "anticipated to be discontinued" on 30 November 2027 [7]. Accounts bought online before 15 November 2025 become read-only after a transition date, and all visitor data is deleted 90 days later [7]. Export what you must keep first.

Sources: [1 Data safety](https://help.hotjar.com/hc/en-us/articles/36819972898193-Data-Safety-Privacy-Security), [2 DPA](https://contentsquare.com/privacy-center/data-processing-agreement/), [3 User Lookup](https://help.hotjar.com/hc/en-us/articles/36820022769425-Understanding-the-User-Lookup-Tool), [4 API](https://help.hotjar.com/hc/en-us/articles/36820005914001-Hotjar-API-Reference), [5 Retention](https://help.hotjar.com/hc/en-us/articles/36819991007505-How-Long-Does-Hotjar-Keep-My-Data), [6 Sub-processors](https://contentsquare.com/privacy-center/subprocessors/), [7 Service schedule](https://contentsquare.com/legal/service-schedule-hotjar/), [8 Hotjar status](https://contentsquare.com/hotjar/)

Checked: 2026-12-27

## Microsoft Clarity

- **Receives:** Mouse movements, clicks, scrolls and how the page rendered, using first-party cookies [1]; user and session IDs [2]; any custom ID you send [3]. Default masking is Balanced, which hides numbers and email addresses, and input fields are always masked [4]. (The FAQ instead says all content is suppressed by default; test your own pages.)
- **Region:** Microsoft Azure [1]. Which country, or a choice: Not verified.
- **Delete one person:** Not possible. Microsoft says you must delete the entire project to delete a user's data [1]. Decide before you install it whether you can accept that.
- **Not covered by that delete:** Data on Clarity servers, backups included, goes only when retention ends: 30 days for playback, 9 months for click data (which includes the user ID), heatmaps, and labelled or favourite sessions [5].
- **Export one person:** Not verified. The export API returns dashboard totals with no user dimension [6].
- **Contract:** Microsoft says Clarity "operates as a data controller" [1]. A DPA for Clarity: Not verified.
- **Sub-processors:** Not verified.
- **India:** Region and entity: Not verified. The FAQ says Clarity "shouldn't be used on any websites/apps targeting users under the age of 18" [1]. The Act also treats anyone under 18 as a child (s.2(f)).

Sources: [1 FAQ](https://learn.microsoft.com/en-us/clarity/faq), [2 Data](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-data), [3 Identify API](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-api), [4 Masking](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking), [5 Retention](https://learn.microsoft.com/en-us/clarity/setup-and-installation/data-retention), [6 Export API](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-data-export-api)

Checked: 2026-12-27

## PostHog

- **Receives:** Events with default browser and device properties [1], person profiles, and session recordings if enabled. New projects do not store IP addresses by default [2].
- **Region:** You choose US or EU (Frankfurt) at sign-up [2][3]. Moving later needs a Scale or Enterprise plan and a PostHog engineer [4]. Self-hosting is possible [3].
- **Delete one person:** `DELETE /api/projects/:project_id/persons/:id?delete_events=true&delete_recordings=true` with a personal API key, on your region's host. `:id` is the person's UUID, not your `distinct_id`: look it up first. **Without those two parameters the events and recordings stay.** For many people: `POST /api/projects/:project_id/persons/bulk_delete/`, up to 1,000 `ids` or `distinct_ids`, with the same two options in the body (both default to false), and check `deletion_errors` even on a 202 [5][6]. Events go in later batches (weekends on PostHog Cloud); a status endpoint shows progress [5].
- **Not covered by that delete:** Events that arrive later, for example from a phone that was offline: stop sending first, then delete. Also backups (events about two weeks, app data about 12 months), events captured without a person profile, heatmaps (90 days), a copy of AI events (30 days), and data already sent on by exports or destinations. Do not reuse a deleted `distinct_id` [5].
- **Export one person:** Read the person with `GET /api/projects/:project_id/persons?email=...` [5]. A complete one-person export: Not verified; file exports work by time range [7].
- **Contract:** Self-serve DPA you generate and sign [8].
- **Sub-processors:** Public list with locations [9].
- **India:** No India region; only US, EU and self-hosting are named [3].

Sources: [1 Events](https://posthog.com/docs/data/events), [2 EU cloud](https://posthog.com/blog/posthog-cloud-eu), [3 FAQ](https://posthog.com/faq), [4 Projects](https://posthog.com/docs/settings/projects), [5 Data deletion](https://posthog.com/docs/privacy/data-storage#data-deletion), [6 Persons API](https://posthog.com/docs/api/persons), [7 File exports](https://posthog.com/docs/data-pipelines/file-download-exports), [8 DPA](https://posthog.com/dpa), [9 Sub-processors](https://posthog.com/subprocessors)

Checked: 2026-12-27

## CleverTap

- **Receives:** Device model and mobile carrier from the Android SDK [1], and the profiles and events you send.
- **Region:** Europe by default. India, Singapore, United States, Indonesia and UAE are available: ask CleverTap to enable the region, then set it in each SDK [2]. Changing it later: Not verified.
- **Delete one person:** `POST https://<region>.api.clevertap.com/1/delete/profiles.json` with either `identity` or `guid` (both together return 400), up to 100 values. Processed after a 24-hour delay and cannot be recovered [3]. In the dashboard: find the person, Delete Profile, Admins only; about 48 hours [4].
- **Not covered by that delete:** Event data is retained separately under CleverTap's retention policy (the API page says it is only left out of queries) [3][4]. Backups rotate on their own schedule, not per request. A new login recreates the profile unless the Data Suppress (opt-out) flag is set on **every** device [4]. Length of the retention policy: Not verified.
- **Export one person:** `GET https://<region>.api.clevertap.com/1/profile.json` with one of `email`, `identity` or `objectId`, URL-encoded [5]. The GDPR page also describes a CSV download from the dashboard [4].
- **Contract:** DPA [6]. The GDPR page says each user must review and accept the terms, privacy policy and DPA [4].
- **Sub-processors:** Trust portal list with countries [7].
- **India:** India region is `in1` (`https://in1.api.clevertap.com`) [2][5].

Sources: [1 Android data safety](https://developer.clevertap.com/docs/google-playstore-data-safety), [2 Regions](https://developer.clevertap.com/docs/idc), [3 Delete API](https://developer.clevertap.com/docs/delete-user-profile-api), [4 GDPR](https://docs.clevertap.com/docs/gdpr), [5 Profiles API](https://developer.clevertap.com/docs/get-user-profiles-api), [6 DPA](https://clevertap.com/data-processing-agreement/), [7 Sub-processors](https://trust.clevertap.com/subprocessors)

Checked: 2026-12-27

## MoEngage

- **Receives:** Device data by default on Android [1]; the advertising identifier on iOS by default if the frameworks are present and tracking is not limited [2]; and the attributes and events you send.
- **Region:** Chosen at sign-up: US (DC-01, DC-04), EU (DC-02), India (DC-03), Indonesia (DC-06). Data cannot be moved to another data centre later [3].
- **Delete one person:** `POST https://api-{dc}.moengage.com/v1/opengdpr_requests/{appId}` with `request_type: "erasure"`, one user per call, and an API key with the GDPR Delete scope. Anonymous users need their GAID or IDFA [5]. **If an email belongs to several users, all of them are deleted** [4]. At most 7 days [5]. There is also `POST https://api-{dc}.moengage.com/v1/customer/delete`, which deletes after a 24-hour buffer [6].
- **Not covered by that delete:** Logs and backups, up to 60 days; anonymous aggregates. Opting out does not erase [5]. The user is created again if new data arrives with the same identifiers, and stays active and visible in campaigns during the 24-hour buffer [6].
- **Export one person:** `POST https://api-{dc}.moengage.com/v1/customers/export`, which returns the profile, once MoEngage support enables it [7]; or a dashboard download by an Admin or Manager [5].
- **Contract:** DPA for MoEngage India Pvt. Ltd. [8]; another for MoEngage Global Inc. is linked from the legal page [9]. Their text and how they are accepted: Not verified.
- **Sub-processors:** Linked from the legal page [9].
- **India:** DC-03, `https://api-03.moengage.com` [3]. The privacy policy says MoEngage acts as a Data Processor under the DPDP Act for customer data [10].

Sources: [1 Android opt-outs](https://www.moengage.com/docs/developer-guide/android-sdk/data-tracking/advanced-or-optional/configuring-opt-outs), [2 iOS compliance](https://www.moengage.com/docs/developer-guide/ios-sdk/compliance/compliance), [3 Data centres](https://www.moengage.com/docs/api/introduction), [4 Erasure API](https://www.moengage.com/docs/api/gdpr/submit-a-gdpr-ccpa-data-request), [5 GDPR](https://www.moengage.com/docs/user-guide/data/privacy/gdpr), [6 Delete users](https://www.moengage.com/docs/api/user/delete-users), [7 Get user](https://www.moengage.com/docs/api/user/get-user), [8 India DPA](https://www.moengage.com/dpa-india/), [9 Legal](https://www.moengage.com/legal-and-privacy/), [10 Privacy policy](https://www.moengage.com/privacy-policy/)

Checked: 2026-12-27

## WebEngage

- **Receives:** System attributes and events tracked automatically once the SDK is integrated, for unknown users too, plus what you send [1].
- **Region:** Global (`https://api.webengage.com`), India (`https://api.in.webengage.com`), Saudi Arabia (`https://api.ksa.webengage.com`) or Frankfurt (`https://api.eug.webengage.com`) [2]. How it is chosen, or changed later: Not verified.
- **Delete one person:** `POST <HOST>/v1/accounts/<LICENSE_CODE>/opengdpr_requests` with a unique `subject_request_id`, `subject_request_type: "erasure"` and the user's `cuid`, one user per call. Works for known users only. Removes the profile and its events [4]. Permanent within 30 days; can be cancelled for 7 days while Pending. Status by `GET .../opengdpr_requests/{requestId}` [3].
- **Not covered by that delete:** Processing goes on if the person still has the app and stays logged in; log them out first [4]. Backups and logs: Not verified.
- **Export one person:** Same endpoint with `subject_request_type: "portability"`; the profile comes back in the response [3]. Whether events are included: Not verified.
- **Contract:** DPA page, last updated 19 December 2025 [5]. Its text and how it is accepted: Not verified.
- **Sub-processors:** Not verified.
- **India:** India data centre as above; your dashboard address starts with `dashboard.in.webengage.com` if you are on it [2]. The privacy policy refers to the DPDP Act on erasing data [6].

Sources: [1 Users](https://docs.webengage.com/docs/users), [2 REST API](https://docs.webengage.com/docs/rest-api-getting-started), [3 GDPR requests](https://docs.webengage.com/docs/rest-api-gdpr-requests), [4 GDPR](https://docs.webengage.com/docs/gdpr-compliance), [5 DPA](https://webengage.com/legal/dpa/), [6 Privacy policy](https://webengage.com/legal/privacy/)

Checked: 2026-12-27

## AppsFlyer

- **Receives:** App use and attribution data, tied to an advertising ID, an AppsFlyer ID or your customer user ID (CUID) [1].
- **Region:** Hosted on AWS and Google Cloud, listed as EU/USA [2]. A region choice: Not verified.
- **Delete one person:** `POST https://hq1.appsflyer.com/api/gdpr/v1/opendsr_requests` with `subject_request_type: "erasure"` `property_id` (one app per request, so repeat for each app), a UUID `subject_request_id`, `submitted_time` and one identity, using the V2 API token. Pending for 48 hours (cancel with `DELETE .../<req_id>`), then completed within 10 days in all [1]. A CUID works only if it was sent with specific login or registration events; read the page first [1].
- **Not covered by that delete:** Data that arrives later. Call the SDK `stop` method to end collection, or `anonymizeUser` to strip identifiers [3]. Backups and raw-data exports you already took: Not verified.
- **Export one person:** Same endpoint with `access` or `portability`; ready within 8 days, in the dashboard or through the API [1].
- **Contract:** DPA [4], treated as part of the main services agreement [5].
- **Sub-processors:** Public list with a subscribe option [2].
- **India:** The list names AppsFlyer India Private Limited as an affiliate [2]. India storage: Not verified.

Sources: [1 OpenDSR API](https://support.appsflyer.com/marketers/docs/send-opendsr-api-requests), [2 Sub-processors](https://www.appsflyer.com/legal/subprocessors/), [3 SDK privacy methods](https://support.appsflyer.com/marketers/docs/apply-privacy-preserving-sdk-methods), [4 DPA](https://www.appsflyer.com/legal/dpa/), [5 MSA](https://www.appsflyer.com/legal/msa/)

Checked: 2026-12-27

## Branch

- **Receives:** Advertising ID, IP address, local IP address, your developer ID, cookie and engagement data [1].
- **Region:** US, or an EU option (AWS Ireland) sold as an add-on. One app ID stays in one region. With the EU option, log data lands in North America first [2].
- **Delete one person:** `POST https://api2.branch.io/v1/gdpr?app_id=<app id>` with an `Access-Token` header, `subject_request_type: "erasure"` and 1 to 1,000 identities (`BROWSER_ID`, `DEVICE_ID`, `USER_ID` or `DEVELOPER_ID`). Each app needs its own request. Values must match exactly, including capitals. Check with `POST https://api2.branch.io/v1/gdpr/status` [3][4]. How long it takes: Not verified.
- **Not covered by that delete:** `COMPLETED` does not tell you which identities had data, so a typo looks like success [4]. Branch may keep some data longer for fraud prevention or safety [5]. Backups: Not verified.
- **Export one person:** Same endpoint with `access`; the status response gives `access_export_url`, valid for 7 days. Anyone with the link can download the file, so never pass it on [3][4].
- **Contract:** DPA, part of the main services agreement; to countersign, download the PDF [1].
- **Sub-processors:** Public list with data centre locations [6].
- **India:** Not verified (no India entry in the list).

Sources: [1 DPA](https://legal.branch.io/saas/branch-saas-dpa/), [2 EU hosting](https://help.branch.io/account-hub/eu-hosted-data-for-new-enterprise-customers), [3 DSR API](https://help.branch.io/apidocs/data-subject-request), [4 DSR overview](https://help.branch.io/apidocs/data-subject-request/overview), [5 Retention](https://help.branch.io/account-hub/data-retention-policy), [6 Sub-processors](https://legal.branch.io/saas/subprocessor-list/)

Checked: 2026-12-27

## Sentry

- **Receives:** Error events with whatever user context you attach. In the JavaScript SDK, `sendDefaultPii` or the newer `dataCollection` option controls automatic user data; `dataCollection.userInfo` defaults to `true` [1][2]. Location is derived from the IP address even when IP storage is off; server-side scrubbing is on by default [3].
- **Region:** You choose US (Iowa) or EU (Frankfurt) when creating the organization; changing means a new organization [4].
- **Delete one person:** There is no delete-user endpoint. Search events by `user.email` or `user.id`, then delete the issues that hold them [5] with `DELETE /api/0/organizations/{org}/issues/?id=<issue id>` [6]. **Always pass `id`: without it the call tries to remove the first 1,000 issues.** IDs outside your scope still return success, so check afterwards [6]. Deleting an issue deletes every event in it, including other people's. A single event cannot be deleted [5].
- **Not covered by that delete:** Replays, attachments and User Feedback are deleted separately; spans, logs and profiles only with the whole project; backups after 30 or 90 days [5]. Values also sent as tags must be removed separately [3]. Error events expire after 30 days (Developer plan) or 90 days (paid plans) [7]. Not sending the identity in the first place is the practical answer.
- **Export one person:** Not verified. Search by `user.email` or `user.id` finds the events; Sentry's own privacy request form is not an export tool for your users.
- **Contract:** DPA [8], accepted in Legal & Compliance by a Billing or Owner member [9].
- **Sub-processors:** Public list [10].
- **India:** No India region; only US and EU are offered [4].

Sources: [1 Sensitive data](https://docs.sentry.io/platforms/javascript/data-management/sensitive-data/), [2 Options](https://docs.sentry.io/platforms/javascript/configuration/options/), [3 Server-side scrubbing](https://docs.sentry.io/security-legal-pii/scrubbing/server-side-scrubbing/), [4 Storage location](https://docs.sentry.io/organization/data-storage-location/), [5 Erasure requests](https://www.sentry.help/en/articles/16187006-how-do-i-complete-a-gdpr-erasure-request-for-a-user-in-sentry), [6 Bulk remove](https://docs.sentry.io/api/events/bulk-remove-an-organizations-issues/), [7 Retention](https://docs.sentry.io/security-legal-pii/security/data-retention-periods/), [8 DPA](https://sentry.io/legal/dpa/), [9 Signing the DPA](https://www.sentry.help/en/articles/13965008-how-do-i-sign-your-data-processing-addendum), [10 Sub-processors](https://sentry.io/legal/subprocessors/)

Checked: 2026-12-27

## OpenAI

- **Receives:** Prompts and outputs, kept in abuse-monitoring logs, and application state for some features [1]. Not used for training unless you opt in [1].
- **Region:** Residency is set per project when it is created and cannot be changed; you must first become eligible through sales [2]. Account, usage and billing data are outside it [2].
- **Delete one person:** No per-person delete found (Not verified). Delete the objects you stored for them: `DELETE /v1/files/{file_id}` (also removes it from vector stores) [3], `/v1/responses/{response_id}` [4], `/v1/chat/completions/{completion_id}` [9], `/v1/vector_stores/{vector_store_id}` [6]. For a conversation delete every item first, `/v1/conversations/{conversation_id}/items/{item_id}` [10], then `/v1/conversations/{conversation_id}`, because deleting the conversation leaves its items [5]. Keep a map from your user to these IDs, or you cannot do this later.
- **Not covered by that delete:** Abuse-monitoring logs, up to 30 days by default, longer if the law requires it or to protect the services. Stored responses last at least 30 days by default; files, vector stores and conversations stay until deleted, and deleted vector stores leave the servers 30 days later. Zero Data Retention needs approval and does not cover every endpoint. Remote MCP servers keep data under their own rules [1].
- **Export one person:** Not verified (no per-person export found). Answer from your own records.
- **Contract:** DPA, incorporated into the Services Agreement; its page links a form to execute it [7].
- **Sub-processors:** Public list with countries [8].
- **India:** India is a residency region for storage and processing, on `in.api.openai.com`. Processing in India is limited to `gpt-6-luna` on Standard pay-as-you-go, and hosted tools are not available for it [2].

Sources: [1 Your data](https://developers.openai.com/api/docs/guides/your-data), [2 Data residency](https://developers.openai.com/api/docs/guides/data-residency), [3 Delete file](https://developers.openai.com/api/reference/resources/files/methods/delete), [4 Delete response](https://developers.openai.com/api/reference/resources/responses/methods/delete), [5 Delete conversation](https://developers.openai.com/api/reference/resources/conversations/methods/delete.md), [6 Delete vector store](https://developers.openai.com/api/reference/resources/vector_stores/methods/delete), [7 DPA](https://openai.com/policies/data-processing-addendum/), [8 Sub-processors](https://openai.com/policies/sub-processor-list/), [9 Delete chat completion](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/delete.md), [10 Delete conversation item](https://developers.openai.com/api/reference/resources/conversations/subresources/items/methods/delete.md)

Checked: 2026-12-27

## Anthropic

- **Receives:** Prompts and outputs, and files you upload; files belong to the workspace, not to an end user [1]. API data is not used for training unless an agreement says otherwise [2].
- **Region:** Storage follows the workspace geo, where `us` is the only choice today. Inference runs anywhere by default; `inference_geo: "us"` limits it to the US [3].
- **Delete one person:** No per-person delete found (Not verified), and Anthropic does not delete individual API prompts and outputs on request [2]. Delete what you stored: `DELETE /v1/files/{file_id}` [4] and `DELETE /v1/messages/batches/{message_batch_id}` once the batch has ended [5]. Keep a map from your user to these IDs.
- **Not covered by that delete:** API inputs and outputs, deleted within 30 days except in listed cases; content flagged for a policy violation is kept up to 2 years and its safety scores up to 7 [6]. Files stay until deleted or expired, and expiry is not a guaranteed deletion [1]. Zero data retention is arranged per organization; files are not eligible, and some models require 30-day retention [1][7].
- **Export one person:** Not verified (no per-person export found). Answer from your own records.
- **Contract:** DPA, incorporated into the Commercial Terms [8].
- **Sub-processors:** The DPA points to a public list [8][9].
- **India:** Not verified. The residency page offers no India value [3].

Sources: [1 Files](https://platform.claude.com/docs/en/build-with-claude/files), [2 Deleting API data](https://privacy.claude.com/en/articles/7996875-can-you-delete-data-that-i-sent-via-api), [3 Data residency](https://platform.claude.com/docs/en/manage-claude/data-residency), [4 Delete file](https://platform.claude.com/docs/en/api/files/delete), [5 Delete batch](https://platform.claude.com/docs/en/api/messages/batches/delete), [6 Retention](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data), [7 API retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention), [8 DPA](https://www.anthropic.com/legal/data-processing-addendum), [9 Sub-processors](https://www.anthropic.com/subprocessors)

Checked: 2026-12-27

## Google Gemini

- **Receives:** Prompts, context, files and outputs. **On the free tier Google uses them to improve its products, people may read them, and the terms say not to submit personal information.** On paid services they are logged only to detect prohibited use [1].
- **Region:** For the Gemini Developer API: Not verified. Google points customers who need guaranteed zero retention or enterprise data agreements to Vertex AI [2], where the global endpoint gives no residency guarantee [3].
- **Delete one person:** No per-person delete found (Not verified). Files: `DELETE https://generativelanguage.googleapis.com/v1beta/` plus the file name; they also go by themselves after 48 hours [4].
- **Not covered by that delete:** Prompts, context and outputs kept 55 days for abuse detection [5]; the project log setting can be 7, 14, 28 or 55 days [6]. Grounding with Google Search or Google Maps stores them for 30 days with no way to turn it off; the Interactions API stores conversation state unless you send `store: false`; cached content lasts for the time you set; Live API session state up to 24 hours [2].
- **Export one person:** Not verified (no per-person export found). Answer from your own records.
- **Contract:** For paid services, Google's Data Processing Addendum for Products Where Google is a Data Processor [1][7].
- **Sub-processors:** Google Cloud publishes a list [8]; whether it covers the Gemini Developer API: Not verified.
- **India:** India region: Not verified. The terms forbid use in an app directed at, or likely to be accessed by, people under 18 [1].

Sources: [1 Terms](https://aistudio.google.com/docs/terms), [2 Zero data retention](https://aistudio.google.com/docs/zdr), [3 Cloud data residency](https://docs.cloud.google.com/gemini/platform/resources/data-residency), [4 Files](https://aistudio.google.com/docs/files), [5 Usage policies](https://aistudio.google.com/docs/usage-policies), [6 Logs](https://aistudio.google.com/docs/logs-policy), [7 DPA](https://business.safety.google/processorterms/), [8 Cloud sub-processors](https://cloud.google.com/terms/subprocessors)

Checked: 2026-12-27

## Razorpay

- **Receives:** Customer address, mobile number, email, card and wallet details from checkout [1].
- **Region:** Where Razorpay stores data: Not verified. Its blog says RBI rules require payment data to be localised in India [2].
- **Delete one person:** An endpoint to delete a customer: Not verified. A saved card token: `DELETE /customers/:customer_id/tokens/:token_id` [3]. The person can also ask Razorpay directly under its buyer notice, subject to legal and regulatory requirements [4].
- **Not covered by that delete:** Payment records and backups: Not verified. `PRACTICE` Assume payment records stay, and ask Razorpay for how long.
- **Export one person:** `GET /v1/customers/:id` [5] and `GET /customers/:id/tokens`, which leaves out expired, rejected and unused tokens [3]. Payments filtered by customer: Not verified; keep payment IDs on your side.
- **Contract:** A DPA for the payment gateway: Not verified. The buyer notice names Razorpay Payments Private Limited as a **Data Fiduciary** for your buyers' data, not only your processor [4]. `PRACTICE` List it in your records as a separate recipient.
- **Sub-processors:** Not verified.
- **India:** Indian company; the buyer notice is written under the DPDP Act and gives grievance contacts [4].

Sources: [1 Privacy policy](https://razorpay.com/privacy-policy/), [2 Compliance blog](https://razorpay.com/blog/payment-gateway-compliance/), [3 Tokens API](https://razorpay.com/docs/api/payments/recurring-payments/cards/tokens), [4 Buyer notice](https://razorpay.com/buyer-privacy-notice/), [5 Customers API](https://razorpay.com/docs/api/customers)

Checked: 2026-12-27

## Stripe

- **Receives:** Payment details and any customer name, email, phone or address you attach to Stripe objects [1][2].
- **Region:** Personal data may be processed in India or any other country where Stripe or its providers operate. Where required, payment system data is stored only on servers in India under RBI rules [3]. A region choice: Not verified.
- **Delete one person:** `DELETE /v1/customers/:id` cannot be undone and **cancels active subscriptions at once** [1]. To remove personal data from past objects use a redaction job: `POST /v1/privacy/redaction_jobs`, then `POST /v1/privacy/redaction_jobs/:id/run` [4][5]. Redaction jobs are in public preview and access must be requested. Most transactions can be redacted only 90 days after creation; a job can take up to 30 days and cannot be reversed. Guest customers (no Customer object) need a request to Stripe Support [2].
- **Not covered by that delete:** A deleted customer can still be retrieved through the API with its history [1]. Data already given to card networks or issuers may not be changeable [3]. Stripe keeps what the law requires [6].
- **Export one person:** `GET /v1/customers/:id` [7] and `GET /v1/charges?customer=<id>` [8].
- **Contract:** DPA, incorporated by reference into the agreement [6].
- **Sub-processors:** Service providers list [9].
- **India:** Indian businesses contract under the India Services Agreement [10]. For complaints about data handling in India, see the privacy center [3].

Sources: [1 Delete customer](https://docs.stripe.com/api/customers/delete), [2 Redaction](https://docs.stripe.com/privacy/redaction), [3 Privacy center](https://stripe.com/in/legal/privacy-center), [4 Create job](https://docs.stripe.com/api/privacy/redaction-job/create), [5 Run job](https://docs.stripe.com/api/privacy/redaction-job/run), [6 DPA](https://stripe.com/in/legal/dpa), [7 Retrieve customer](https://docs.stripe.com/api/customers/retrieve), [8 List charges](https://docs.stripe.com/api/charges/list), [9 Service providers](https://stripe.com/in/legal/service-providers), [10 India agreement](https://stripe.com/in/legal/ssa/IN)

Checked: 2026-12-27

## Twilio

- **Receives:** Phone numbers and message text [1]; call records and recordings if you use voice [2][3].
- **Region:** United States (US1), Ireland (IE1) or Australia (AU1); not every product works outside US1, and Twilio does not guarantee that all data stays in the Region you pick [4].
- **Delete one person:** One record at a time, so store the SIDs against your user. Message: `DELETE https://api.twilio.com/2010-04-01/Accounts/{AccountSid}/Messages/{Sid}.json`, which also removes its media unless another message uses the same file; or `POST` to the message with an empty `Body` to blank the text only [1]. Recording: `DELETE .../Recordings/{Sid}.json` [2]. Call: `DELETE .../Calls/{Sid}.json`; calls older than 13 months can be deleted only through the Bulk Export API [3]. A message that is not finished cannot be deleted yet; wait and retry [5].
- **Not covered by that delete:** Each personal field has a minimum time to live, during which Twilio keeps it whatever you delete [6]; the message page marks phone numbers 120 days and the body 30 [1]. Full removal of a message can take up to 14 days [5]; copies may remain in backups and connected systems for up to 30 days [6]. The phone operator's own records are outside Twilio.
- **Export one person:** Read each message, call or recording with `GET` on the same address [1][2][3]. A single export for one phone number: Not verified.
- **Contract:** Data Protection Addendum, part of the agreement [7].
- **Sub-processors:** Public list with locations [8].
- **India:** No India region [4]. SMS through the domestic route needs company and sender ID registration on an operator's DLT portal first; the international route does not [9].

Sources: [1 Messages](https://www.twilio.com/docs/messaging/api/message-resource), [2 Recordings](https://www.twilio.com/docs/voice/api/recording), [3 Calls](https://www.twilio.com/docs/voice/api/call-resource), [4 Regions](https://www.twilio.com/docs/global-infrastructure), [5 Error 20009](https://www.twilio.com/docs/api/errors/20009), [6 PII glossary](https://www.twilio.com/docs/glossary/what-is-personally-identifiable-information-pii), [7 DPA](https://www.twilio.com/en-us/legal/data-protection-addendum), [8 Sub-processors](https://www.twilio.com/en-us/legal/sub-processors), [9 India SMS](https://www.twilio.com/en-us/guidelines/in/sms)

Checked: 2026-12-27

## MSG91

- **Receives:** Personal data of your customers, processed for you; MSG91 says it has no direct relationship with them [1]. In practice phone numbers and message text.
- **Region:** The privacy policy says two things: the service is hosted in the United States or Germany, and AWS hosting is in "US / EU / India regions" [1]. Ask which applies to your account. A region choice: Not verified.
- **Delete one person:** By written request from you, the client; MSG91 says it responds within 30 days [1]. An old phonebook API exists (`delete_contact.php` with `authkey` and `contact_id`) [2], but the page shows it over plain `http` with the secret key in the address, so do not copy that example. A current contact-delete API: Not verified.
- **Not covered by that delete:** SMS and delivery logs: Not verified. MSG91 may keep a copy for archiving or legal claims; backups are kept 2 months; closed accounts are emptied within 6 months; transaction records 5 years [1].
- **Export one person:** Not verified. The old list API returns a list of contacts, not one person [3].
- **Contract:** Not verified. No public DPA found; ask for one.
- **Sub-processors:** Processors are listed in the privacy policy with locations [1].
- **India:** DLT registration is mandatory for business SMS in India [4].

Sources: [1 Privacy policy](https://msg91.com/privacy-policy), [2 Delete contact (old API)](https://api.msg91.com/apidoc/phonebook/delete-contact.php), [3 List contacts (old API)](https://api.msg91.com/apidoc/phonebook/list-contact.php), [4 DLT registration](https://msg91.com/help/dlt-registration-in-india)

Checked: 2026-12-27

## SendGrid

- **Receives:** Recipient names, email addresses, subject lines, categories and IP addresses [1].
- **Region:** Global by default. EU needs a new EU subuser, a dedicated EU IP address and the EU API host; the region is then locked [2][3]. Marketing, Activity and Validation features do not work for EU subusers, and some processing, such as support, can leave the EU [2].
- **Delete one person:** `POST https://api.sendgrid.com/v3/recipients/erasejob` (EU: `https://api.eu.sendgrid.com`) with `email_addresses`, up to 5,000 or 256 KB. Accounts older than 25 July 2023 may need Support to add the `recipients.erasejob` scopes [1]. Marketing contacts are separate: `DELETE /v3/marketing/contacts?ids=<id>`. **Never send `delete_all_contacts=true`**, which deletes every contact [4]. How long either takes: Not verified.
- **Not covered by that delete:** It searches only the addresses you send, so include every address the person used. It covers only the account that calls it: repeat for each subuser with the `on-behalf-of` header [1]. Backups: Not verified.
- **Export one person:** `POST /v3/logs` filtered on `to_email` [5]; logs go back 30 days at most [6].
- **Contract:** Twilio Data Protection Addendum, part of the agreement [7].
- **Sub-processors:** Twilio list; look for the SendGrid rows [8].
- **India:** No India region; EU is the only residency option [2].

Sources: [1 Erase recipients](https://www.twilio.com/docs/sendgrid/api-reference/recipients-data-erasure-api/erase-recipients-email-data), [2 Residency FAQ](https://www.twilio.com/docs/sendgrid/data-residency/faq), [3 Migrate subusers](https://www.twilio.com/docs/sendgrid/data-residency/migrate-subusers), [4 Delete contacts](https://www.twilio.com/docs/sendgrid/api-reference/contacts/delete-contacts), [5 Filter logs](https://www.twilio.com/docs/sendgrid/api-reference/email-logs/filter-all-messages), [6 Email logs](https://www.twilio.com/docs/sendgrid/ui/analytics-and-reporting/email-logs), [7 DPA](https://www.twilio.com/en-us/legal/data-protection-addendum), [8 Sub-processors](https://www.twilio.com/en-us/legal/sub-processors)

Checked: 2026-12-27

## Intercom

- **Receives:** Visitor and contact details and conversations from the Messenger [1], plus the attributes you send.
- **Region:** US by default; EU or Australia for new customers on a contract. Data cannot be moved between regions: you need a new workspace. For Australian workspaces, emails still go through the US [1].
- **Delete one person:** `DELETE https://api.intercom.io/contacts/{contact_id}` (`api.eu.intercom.io` or `api.au.intercom.io` for those regions) [2], or Settings, Data, People, Delete Data [3]. Intercom can restore the contact for 7 days, then it is destroyed [3]. **Archiving is not deletion** [4].
- **Not covered by that delete:** In group conversations only that person's messages go; past conversations stay in reporting; files you exported [3]. Backups follow 14 days later [5].
- **Export one person:** CSV from the dashboard or JSON through the API; event history covers the last 90 days only [6].
- **Contract:** DPA, part of the agreement [5]. How it is accepted: Not verified.
- **Sub-processors:** Public list, with separate lists for regional customers further down [7].
- **India:** No India region; US, EU and Australia only [1].

Sources: [1 Regional hosting](https://www.intercom.com/help/en/articles/6124430-regional-data-hosting), [2 Delete contact](https://developers.intercom.com/docs/references/rest-api/api.intercom.io/contacts/deletecontact), [3 Contacts FAQ](https://www.intercom.com/help/en/articles/8827723-contacts-faqs), [4 Archiving](https://www.intercom.com/help/en/articles/8851551-how-to-archive-a-user-or-lead), [5 DPA](https://www.intercom.com/legal/data-processing-agreement), [6 Export](https://www.intercom.com/help/en/articles/1636975-how-to-export-your-intercom-data-for-gdpr), [7 Sub-processors](https://www.intercom.com/legal/subprocessors-list)

Checked: 2026-12-27

## Freshworks

- **Receives:** Freshchat holds user properties, conversations and an events timeline [1]; Freshdesk holds contacts and tickets [2]. A full list of default data: Not verified.
- **Region:** Chosen at sign-up: US, EEA, UAE, India or Australia; to move, write to support [3]. The sub-processor page says hosting depends on your location or plan [4], so confirm yours.
- **Delete one person:** Freshdesk: `DELETE /api/v2/contacts/[id]` hides the contact (soft delete); `DELETE /api/v2/contacts/[id]/hard_delete` erases it, and fails unless it is already soft-deleted or you add `?force=true`. **Hard delete also deletes all of that contact's tickets** [2]. Freshchat: `DELETE /v2/users/{user_id}` [5], or Forget User in the console [1].
- **Not covered by that delete:** Freshdesk and Freshchat are separate, so delete in each. A deleted agent's replies and notes stay [6]. Backups: Not verified.
- **Export one person:** Freshdesk `GET /api/v2/contacts/[id]` [2]; its tickets are separate: `GET /api/v2/tickets?requester_id=[id]`, which returns only the last 30 days unless you add `updated_since` [2]. Freshchat `GET /v2/users/{user_id}`, then `/v2/users/{user_id}/conversations` for the conversation IDs, then `/v2/conversations/{conversation_id}/messages` for the text [5].
- **Contract:** DPA; using the service or accepting the DPA binds you to it [7].
- **Sub-processors:** Public list with regions and products [4].
- **India:** India is one of the data locations you can choose at sign-up [3].

Sources: [1 Freshchat GDPR FAQ](https://www.freshworks.com/assets/resources/freshworks/gdpr-faq-freshchat.pdf), [2 Freshdesk API](https://developers.freshdesk.com/api/), [3 Freshdesk data centres](https://support.freshdesk.com/support/solutions/articles/235810-where-is-your-data-servers-located-), [4 Sub-processors](https://www.freshworks.com/privacy/sub-processor/), [5 Freshchat API](https://developers.freshchat.com/api/), [6 Deleting user data](https://support.freshdesk.com/support/solutions/articles/50000006253-how-do-i-delete-user-data-), [7 DPA](https://www.freshworks.com/data-processing-addendum/)

Checked: 2026-12-27
