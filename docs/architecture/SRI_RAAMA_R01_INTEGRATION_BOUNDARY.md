# R01 — enquiry integration dependency boundary

2026-12-08. Main 8be3b984c29ba0bf7d8e02b071b6987f98f1c83b; integration baseline 86962038ce3c4f506b5402db306c3e4850aefb3d. PR #278 mergeable; exact-head EDX verification 48113869259 and impact preview 48113869591 succeeded. This is source review, not live acceptance.

## Candidate ownership

PR #275 (8db4acd9f486da84a634b476aa48f6291efb3d7d) is the canonical held Hosting/CRM/video/analytics integration candidate. Its ADMISSIONS_CANONICAL_HOSTING_INTEGRATION.md explicitly includes #263's CRM source contracts, distinct sample and real transport builds, and held shared-session overlay. Its owner-supplied historical inventory is 83 files, 5 rewrites, 27 redirects, 11 headers, version f2e21da379dd2f57; not a fresh live inventory. Its production reconciliation tool requires authenticated read-only access and an exact verified artifact. Do not replace it with the informational builder.

PR #259 (c38ee0b5a6de862e5ce19e6b369d75db3a48d53e) has the CF-R30–37 basic intake and integrated CRM journey. Its handover explicitly requires approved basic mode, canonical programme bindings, privacy/retention and separate activation; it is not equivalent to App Check authenticated ingress. Preserve the stronger existing boundary by default; do not select basic mode autonomously. #263 (59df2923d58f3eacd9b92116bbbbe9b598b07b55) conflicts with main, and its file inventory is entirely represented in #275 (25/25 paths); path presence does not establish identical content or behavior.

## Exact PR file inventory overlap

#259 and #275 share 20 changed paths. These are integration conflict surfaces, not a cherry-pick list:
- `.github/workflows/academy-unified-public.yml`
- `.github/workflows/admissions-hosting-release.yml`
- `docs/architecture/EDX_CRM_01B_RECONCILIATION.json`
- `infrastructure/admissions/owner-portal/crm/crm.js`
- `infrastructure/admissions/owner-portal/crm/index.html`
- `infrastructure/admissions/owner-portal/functions/crm-production-http.mjs`
- `infrastructure/admissions/public-enquiry/functions/contract.mjs`
- `infrastructure/admissions/public-enquiry/functions/crm-production-intake.mjs`
- `infrastructure/admissions/public-enquiry/functions/handler.mjs`
- `infrastructure/admissions/public-enquiry/functions/index.mjs`
- `infrastructure/admissions/public-enquiry/functions/lifecycle.mjs`
- `scripts/admissions-crm-owner-inventory.mjs`
- `scripts/prepare-admissions-crm-production-release.mjs`
- `scripts/verify-admissions-crm-dashboard-browser.mjs`
- `scripts/verify-admissions-crm-review-browser.mjs`
- `scripts/verify-admissions-online-enquiry-emulator.mjs`
- `tests/admissions-crm-owner-inventory.test.mjs`
- `tests/admissions-production-crm-http.test.mjs`
- `tests/admissions-production-crm-intake.test.mjs`
- `tests/admissions-public-online-enquiry.test.mjs`

#259-only changed paths (14), to inspect for missing behavior against canonical candidate (not necessarily absent from main):
- `docs/architecture/EDX_CF_R30_BASIC_LEAD_COLLECTION.md`
- `docs/architecture/EDX_CF_R34_CONSOLIDATED_LEAD_RELEASE.md`
- `infrastructure/admissions/owner-portal/crm/crm.css`
- `infrastructure/admissions/public-enquiry/functions/physical-public-source.mjs`
- `packages/academy/site/online-enquiry-basic-entry.mjs`
- `packages/academy/site/online-enquiry-form.mjs`
- `scripts/build-admissions-crm-production-runtime.mjs`
- `scripts/prepare-academy-basic-intake-release.mjs`
- `scripts/prepare-sri-raama-public-intake-release.mjs`
- `scripts/sri-raama-public-intake-client.js`
- `scripts/sri-raama-public-intake.css`
- `scripts/verify-public-source-crm-journey.mjs`
- `scripts/verify-sri-raama-public-intake-browser.mjs`
- `tests/admissions-production-crm-dashboard.test.mjs`

#263-only changed paths relative to #275: none.

## Acceptance sequence (V18/V22)

1. Use #275 as comparison baseline, not a blanket merge. Compare physical public source validator, contract version, lifecycle, receipt, canonical binding and CRM import semantics from #259 against #275. Keep shared auth and protected Hosting paths intact. No changes to Academy or existing workflows merely to obtain green.
2. Port only missing independently tested behavior after semantic comparison. Verify disabled intake returns 503 without writes; invalid input, scope mismatch, duplicate/replay, exact-once import, revoked grants and authorized follow-up. Use synthetic fixtures; no live POST. Confirm public and owner artifacts preserve protected routing and content.
3. Resolve exact-head CI and obtain approved owner-local catalogue, runtime and live provenance before any activation. No production writes, secrets, tag publication or deployment. Basic mode requires explicit policy decision; do not infer approval from an old PR.

Remaining: actual semantic diff, functional port and tests; fresh authenticated live inventory and owner binding approval. This inventory prevents overlapping rewrites while #275 remains open. No feature implementation or local test execution claimed.
