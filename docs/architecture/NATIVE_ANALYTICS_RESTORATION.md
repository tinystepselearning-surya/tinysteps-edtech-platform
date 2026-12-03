# Native analytics restoration — GA-R01
The existing GA01 consent prototype was removed in PR #236; the baseline artifacts intentionally still contain restrictive CSP and Academy isolation checks. This branch adds a narrowly scoped native GTM Hosting candidate without altering the existing builds, Firestore, CRM, authentication, redirects or SEO.

Run the ordinary exact-head release builds first, then:
```sh
node --test tests/native-analytics-release.test.mjs
node scripts/prepare-native-analytics-release.mjs academy release-evidence/academy-full-learning-public/site release-evidence/academy-full-learning-public/manifest.json release-evidence/academy-full-learning-public/firebase.unified-public.json release-evidence/native-analytics-academy
node scripts/prepare-native-analytics-release.mjs admissions release-evidence/admissions-hosting-release/site release-evidence/admissions-hosting-release/manifest.json firebase.admissions-multibrand-public.json release-evidence/native-analytics-admissions
```
If Admissions production uses the CRM Hosting artifact, use its actual reviewed site, hosting-manifest.json and matching Firebase config proposal instead of deploying a legacy informational artifact. Preserve all live rewrites and Functions. Use the actual current Academy release variant, not a stale artifact.

The output is a separate candidate, not an authorized production deployment. It adds the standard GTM head bootstrap only and hashes it in a narrow CSP; no app consent UI, no forced grants, no storage flags, no custom data collection. Existing opt-outs and applicable consent requirements must be honored. No tag is added to the student lab, authenticated areas, forms or backend endpoints. Mixed Academy entry pages must be reviewed for child-data suitability and SPA navigation into sensitive routes; static exclusions alone are not proof that a tag ceases to run after a client-side transition. Do not deploy them until this boundary is tested and corrected where needed.

Before release: inspect published containers GTM-PRB259LF and GTM-MVP46SKZ for their corresponding GA4 destinations, native consent behaviour, advertising features, enhanced measurement, PII redaction, and duplicate installation. Use Tag Assistant and browser network requests to verify actual page_view reception, one event per navigation, and no sensitive parameters. Verify CSP on direct, trailing-slash, and index.html URLs through Firebase Hosting emulator and production. Test CTA and existing successful enquiry conversion events without creating fake leads. Do not turn clicks into successful leads. Check Realtime and DebugView in the correct properties. Do not publish Google settings or deploy until those checks pass.

The previous negative GA01 verifier remains applicable to the original family-intake and untagged artifacts only; it is not a release criterion for this explicitly separate candidate. There is no automatic production activation in this change.
