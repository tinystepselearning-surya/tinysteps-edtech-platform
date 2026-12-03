# DAL08 — Academic content intelligence and reader measurement

No analytics tag installation, consent banner changes, live data access, storage, production network request or Firebase changes. The current DAL06 editorial hold remains active. Production release approval, consent integration, GA4 configuration and browser/network verification are prerequisites.

## Event contract
- dal_article_view: one measurement per consented page instance; not unique people.
- dal_read_depth: 25/50/75/90 percent of article content reached in the viewport, once per milestone; not proof of reading.
- dal_active_read: 30/60/120 seconds of consented visible, focused dwell time. Conservative sampling excludes hidden/unfocused time and gaps over two seconds; not proof of attention or comprehension.
- dal_reference_open: one click per allowlisted research source per page instance; not proof an external article loaded.
- dal_guidance_click: one click towards existing admission guidance per page instance; not an enquiry, conversion or enrolment.
Only approved canonical article paths, topic, slug and allowlisted source keys or milestone values may enter custom events. Explicit release permission, production origin, approved catalogue and granted analytics consent are required. No pre-consent replay, raw query strings, free text, user attributes, client identifiers, cookie or localStorage operations in this module. Underlying GA4 can collect additional device/URL/referral information; live setup must independently verify consent, age-appropriate privacy, URL redaction, enhanced measurement and tag defaults. Do not activate until reviewed.

The optional browser adapter requires an approved catalogue, an actual consent getter and event sink; it is not mounted or bundled into public pages. The release planner adds inert article/source/action attributes and a catalogue for future integration. No source identifiers are inferred from visitor text or arbitrary destinations. Browser adapter integration and real network behavior are untested.

## Aggregate reporting
Separate GA4 article-view cohort and Search Console page-aggregate contracts. Views are measured page instances, not unique visitors or sessions. Milestone, reference and guidance counts must be deduplicated within those instances by a separately authorised exporter. Search CTR uses clicks divided by impressions; guidance rate uses guidance views divided by measured article views. Never join search queries to people or equate guidance clicks with lead conversion. Existing Admissions consented CRM attribution contract remains separate. No cross-source causal or person-level attribution. Small groups, outcomes and complements suppressed (minimum five), with null distinct from zero; no totals or inferred rows. This is baseline suppression, not an anonymisation guarantee; repeated exports and differencing require additional controls. No real aggregate values in public GitHub or Hosting.

Google references: https://developers.google.com/tag-platform/gtagjs/reference ; https://developers.google.com/tag-platform/security/guides/consent ; https://support.google.com/analytics/answer/11109416 ; https://support.google.com/analytics/answer/9234069 . The DAL custom events are distinct from GA4 automatic scroll and engagement metrics. Proposed GA4 setup requires approved property/stream, custom dimensions, event DebugView, no duplicate page views, data retention and consent review. Search Console property/filter and CRM attribution export remain unconnected. Run node --test tests/admissions-dal08-measurement.test.mjs.
