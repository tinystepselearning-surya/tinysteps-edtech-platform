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

## IndexNow (R10 owner-local provisioning; explicitly gated)
Official protocol: https://www.indexnow.org/documentation
The repository is public. Never commit actual keys or expose them in public CI artifacts. Run `node scripts/indexnow-key.mjs provision` on the owner Mac to create two stable independent 256-bit keys under `~/.config/tinysteps-edx/indexnow/keys.json` (directory 0700, file 0600). Back up securely. No keys are printed. Run `node scripts/indexnow-key.mjs build academy` or `node scripts/indexnow-key.mjs build admissions` after completing the respective prerequisites; the wrapper includes the host-specific root text file before final manifest hashing. Use a fresh Academy output directory when needed. Verify the actual key-bearing candidate using the same acceptance and browser tests before deploying. Normal CI has no keys and cannot submit. Do not use Firebase credentials as keys.

Preview the changes without networking:
```bash
node scripts/search-release.mjs indexnow academy "$A/site" "$A/manifest.json" "$A/firebase.unified-public.json" "$A/indexnow-accepted.json" --bootstrap
```
For an initial explicit bootstrap use --bootstrap; for later releases replace it with the prior accepted IndexNow report path. Once the key-bearing candidate is approved, deployed and verified, append --submit to the appropriate command. The key is read from the approved manifest-bound artifact and verified against the production host; no environment key is needed at submission time. Use equivalent Admissions arguments as in live verification. The script rechecks the live artifact before submitting, batches up to 10,000 changed/new canonical URLs, and submits removed URLs only on confirmed 404/410. HTTP 200/202 means received, not indexed. Preserve the accepted report on successful notification, retry failed batches deliberately, and retain pending removals. Never send private, review, cross-host or held URLs. HTML hashes are a conservative change signal; shared asset-only changes may need a separate notification policy.

## Integration gates
Reconcile this PR with the latest main and any active AR12/W07/P08 or Phase 24 release successor. Verify exact-head CI and preserve every existing production/preview security control. No merge, deployment, live verification, or notifications are authorized by this document. Owner-local key creation, exact key-bearing candidate acceptance, production invocation and webmaster processing remain explicit acceptance steps. The R10 Academy XML correction closes the eight previously malformed AP EAPCET URL elements without changing the indexable catalogue. AR12 remains a parallel integration dependency; preserve its newer release scope and reconcile its workflow and manifest when it joins main.

## R11 source reconciliation
AR12 merged to main at `0548f8f1661d498587cc6c2953a1894cfc85c693`. R09/R10 head `3e789e1185c4652d58ba88ce2b84cf4925677580` is retained as first parent. Reconcile the two overlapping Admissions files from the AR12 version, preserving its aggregate dataset, eight enriched routes, 23 eligible pages, 24 static browser checks, exact hashes, and owner portal. CI must pass on the new merge head. No deployment or search submissions.

## R11 owner-local post-deployment command
`node scripts/search-postdeploy.mjs SITE SITE_DIR MANIFEST CONFIG --bootstrap` verifies the exact live artifact and previews the initial URL delta without sending any notification. Append `--submit` only after owner-approved deployment and publication of the matching key. For subsequent releases omit `--bootstrap`; the wrapper uses the host-specific accepted baseline under `~/.config/tinysteps-edx/search-state/`. It locks each host operation, keeps the accepted baseline unchanged on failed verification or submission, and records the last verified live report separately. An interrupted process may require removing its stale operation lock only after confirming no process remains. The wrapper never deploys, modifies DNS, or uses cloud credentials. No automated production hook is active. A notification failure never authorizes a deployment rollback or silently advances the accepted baseline.

## R12 permanent governance
See root AGENTS.md, docs/architecture/EDX_ENGINEERING_SEARCH_PUBLICATION_STANDARD.md, infrastructure/search/publication-policy.json, and the PR checklist. Both final-artifact workflows use expanded source triggers and enforce structural search publication rules. Reconciled with results-first main ade393b8a7bac9294bb597354dc7a35414010a0b; preserve the PR #160 content and presentation. No production access or notification.

R12 latest-main reconciliation: 9aa12fe573c9543aab93ce986ea7f4d95fdb52f0 adds homepage programme shortcuts and a specific Admissions homepage workflow trigger; the broader apps/** trigger includes it. All homepage source, verification changes and existing AR12/results-first presentation retained from main.

## R13 final acceptance and latest main
R12 exact head 0ab6ff3774545a0b1c5f98df90ba0c6dceb66ad1 passed platform, unified Academy and Admissions Hosting CI (runs 46290413243, 46290413268, 46290413255). Reconciled with 3649dba9b9023bbfe6f38f4e4c89a7012f142d12 preserving the premium JEE Advanced landing and its updated browser checks. Final search acceptance now verifies every manifest file and rejects unexpected files and symlinks; fixture-based key binding tests do not use production keys. Direct IndexNow submission also rejects CI environments. The owner-local key-bearing build still requires exact candidate browser/Hosting acceptance, explicit owner deployment and live verification. CI green is not production deployment approval.
