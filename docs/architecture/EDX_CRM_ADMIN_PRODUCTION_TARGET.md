# Administrator-only CRM production target

The existing Admissions project and website are the only intended target: `tiny-steps-admissions`, `/surya/crm/`. No new Firebase project, identity system or production database. The first slice is administrator-only: intake, lead directory, bucket changes, follow-up dates, closure, scoped activity history, optional qualification and optional case creation. Contact data is retrieved only from the original approved source on an explicit point read.

## Candidate build (no deployment)

Run from an exact checked-out commit:

```bash
npm ci --ignore-scripts --no-audit --no-fund
node scripts/build-admissions-multibrand.mjs
npm install --no-save --package-lock=false --ignore-scripts --no-audit --no-fund playwright@1.58.2
node_modules/.bin/playwright install chromium
node scripts/verify-admissions-multibrand.mjs
node scripts/build-admissions-hosting-release.mjs
node scripts/build-admissions-crm-production-runtime.mjs
node scripts/prepare-admissions-crm-production-release.mjs
node scripts/verify-admissions-crm-dashboard-browser.mjs
```

The build emits `release-evidence/admissions-crm-production/` with the existing public site, new private CRM page, function source, exact-head manifests, proposed Firebase config and proposed indexes. It does not modify the standard public release or generate activation flags. The public sitemap, robots file and all existing public page hashes must be identical. The new API is protected by server-side owner authorization, current binding, Firebase session cookie, CSRF and exact source validation.

## Held release checks

- Exact-head CI and browser verification; current draft is not an accepted release.
- Approved central registry, actual institution/programme IDs and source binding, contact-access approval and privacy/retention review.
- Runtime service account and Secret Manager access, actual index/TTL inventory and measured reads; no live IAM changes from this build.
- Physical Sri Raama forms currently lack an approved persisted source path; do not represent them as integrated. Online inbox requires manual import; no automatic outreach.
- Explicit production activation, exact function and Hosting rollout, and owner live acceptance.

No production data is included in the browser artifact. Fixture credentials are not required. The config proposal is not an authorization to deploy or to set the runtime enable flags.
