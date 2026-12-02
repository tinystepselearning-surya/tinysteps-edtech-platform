# GA01G — GTM / GA4 operator acceptance (not publication authority)

| Platform | GA4 property | Stream | Measurement | Container |
|---|---|---|---|---|
| Academy | 566063784 | 16434657087 | G-9PG73LDPK7 | GTM-PRB259LF |
| Admissions | 566145618 | 16434615485 | G-1R562HNRC8 | GTM-MVP46SKZ |

IDs are owner-supplied. Current connection cannot inspect published GTM versions. Verify exact container ownership, Google tag destination(s), workspace and published version. Export approved container version JSON for independent review if available; exclude credentials or unrelated containers. Do not publish tags from this checklist.

- Reject unexpected tags, variables, triggers, templates, additional GA4 destinations, Ads, Floodlight, remarketing, custom HTML or automatic user-provided data collection.
- Keep enhanced measurement off; review Google Signals, ad personalization, user-ID and data redaction. No cross-domain user tracking.
- Basic consent: no tag request before optional adult consent; only analytics_storage granted; all three advertising consent settings denied. Verify withdrawal and cookie lifecycle. Callback permission is not analytics consent.
- Candidate mapping only: ts_analytics_ready initializes matching Google tag without automatic page_view; ts_page_view maps to page_view with explicit sanitized page_location/page_referrer and context. ts_programme_select, ts_campus_select, ts_achievements_select, ts_discovery_select, ts_pathway_select, ts_enquiry_cta_click and ts_contact_click use exact custom-event triggers with fixed ts_page_kind, ts_content_key, ts_funnel and ts_target_key where applicable. No DOM scraping, click URL/text, form variables, raw query, user IDs, receipts or PII. Do not mark clicks as key events or configure generate_lead yet.
- Both current Hosting workflows emit GA01_FINAL_ARTIFACT_REVIEW_ONLY evidence after search acceptance. This verifies manifest hashes, indexed routes, existing CSP, owner portal exclusion and conservative static contact-surface detection. Even disabled contact fields hold a route.
- Academy CF-R23 canonical learning routes and family intake (parent and student names) remain wholly excluded. Separate adult-only marketing documents before reconsidering tags. Form field exclusions do not constrain arbitrary third-party code.
- CSP proposals are not Firebase header rules. Verify exact path variants, overlapping rules, actual Google endpoints and payloads before deployable configuration. No widening admin or learning CSP.
- Confirm adult marketing scope, privacy notice, retention, withdrawal and age safeguards; no behavioral tracking of minors. No live tracking or source artifact changes authorized by this checklist.

## Final cookie isolation gate (GA01G8B)
Google tags otherwise use parent-domain analytics cookies by default, even with separate properties. See https://developers.google.com/analytics/devguides/collection/ga4/reference/config#cookie_domain and https://developers.google.com/tag-platform/security/guides/customize-cookies . Before any publication, add to the existing destination tag configuration only:
- Admissions: cookie_domain = none; cookie_prefix = ts_admissions
- Academy (remain unpublished and held): cookie_domain = none; cookie_prefix = ts_academy
Keep the five previously approved base settings, tags, triggers, consent checks and destinations unchanged. Do not change the main site's cookies or its container. Save the workspace; do not publish yet. Export the final Admissions workspace locally. Run node scripts/ga01-gtm-export-review.mjs admissions /path/to/final-export.json --activation. StaticActivationChecksPassed is NOT publication or deployment permission. Existing five-parameter exports remain valid for static review only, not activation. Real cookie names/domain/path and lifetime, withdrawal behaviour and absence of cross-domain identifiers still require real vendor validation in isolated owner-approved preview. Cookie expiry remains an explicit retention decision, not silently changed.

## Academy disposition
Current canonical Academy documents mix learning and commercial/enquiry flows. No Academy GTM publication or runtime allowed in this release. Search Console works independently; use confirmed first-party enquiry aggregates, not contact clicks. Final owner exports for both containers contain all seven required parameters, three tags, three triggers and six DLVs; workspace version 0 is not published evidence. Admissions only can advance to independent release acceptance. No further configuration change from this boundary decision.
