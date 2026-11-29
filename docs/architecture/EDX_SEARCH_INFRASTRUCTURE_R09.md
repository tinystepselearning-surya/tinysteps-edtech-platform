# R09 — shared search release acceptance

Scope: Academy and Admissions only. Reuses R04 unified Academy and R02 Admissions generators. No hosting, DNS, Firebase authority, preview policy, or academic publication changes. No Google/Bing account credentials in CI.

## Build and acceptance
- Academy: `node scripts/build-academy-unified-public.mjs`.
- Admissions: follow the existing Admissions Hosting workflow (multibrand build, Chromium verification, hosting assembly). AR12 and future consolidated Admissions candidates must invoke the same validator with their final manifest and production config; do not revert newer routes or academic publication to satisfy legacy counts.
- CI now validates the final artifact, not the preview sitemap. Each workflow publishes a search report. Existing browser and artifact gates remain mandatory.
- Run `node --test tests/search-release.test.mjs` independently.

## After an owner-approved production deployment
Use the exact deployed artifact; do not use a newly rebuilt or preview artifact. Keep separate accepted reports for each host outside the deploy directory. Replace paths if the approved integrated release changes its artifact location.

```bash
A=release-evidence/academy-unified-public
D=release-evidence/admissions-hosting-release
node scripts/search-release.mjs live academy "$A/site" "$A/manifest.json" "$A/firebase.unified-public.json" "$A/live-search-report.json"
node scripts/search-release.mjs live admissions "$D/site" "$D/manifest.json" firebase.admissions-multibrand-public.json "$D/live-search-report.json"
```

Live acceptance requires direct HTTP 200, appropriate content types, exact artifact hashes, canonical URLs, and no indexing prohibition for every listed page. If a CDN transforms response bytes, investigate rather than bypass the gate. Confirm the live URLs in Search Console and Bing Webmaster Tools; submit sitemap.xml once per verified property and check processing.

## IndexNow (explicitly gated; key provisioning remains open)
Official protocol: https://www.indexnow.org/documentation
A separate stable host-specific public key file must be included in the approved build at /KEY.txt, served as plain text containing KEY. Integrate this into existing artifact allowlists and manifest generation before enabling the feature. Never patch a verified candidate after hashing. Do not use Firebase credentials as keys. CI does not submit URLs, and no automatic production hook is enabled in R09.

Preview the changes without networking:
```bash
node scripts/search-release.mjs indexnow academy "$A/site" "$A/manifest.json" "$A/firebase.unified-public.json" "$A/indexnow-accepted.json" --bootstrap
```
For an initial explicit bootstrap use --bootstrap; for later releases replace it with the prior accepted IndexNow report path. Once the key file is deployed and verified, set INDEXNOW_KEY for the correct host and append --submit to the appropriate command. Use equivalent Admissions arguments as in live verification. The script rechecks the live artifact before submitting, batches up to 10,000 changed/new canonical URLs, and submits removed URLs only on confirmed 404/410. HTTP 200/202 means received, not indexed. Preserve the accepted report on successful notification, retry failed batches deliberately, and retain pending removals. Never send private, review, cross-host or held URLs. HTML hashes are a conservative change signal; shared asset-only changes may need a separate notification policy.

## Integration gates
Reconcile this PR with the latest main and any active AR12/W07/P08 or Phase 24 release successor. Verify exact-head CI and preserve every existing production/preview security control. No merge, deployment, live verification, or notifications are authorized by this document. Post-deployment IndexNow key integration, production invocation and webmaster processing remain explicit acceptance steps.
