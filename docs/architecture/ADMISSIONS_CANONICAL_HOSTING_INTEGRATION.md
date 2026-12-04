# Admissions canonical Hosting integration — held release

Baseline main: 86c188f629d10e893a9cc9518712a8e964c798a8. Integrated PR #270 (ac23949f216000351bc412cf568eeaea77ff4393) and PR #258 (e18b655ad5b774b2fa0fc594b4ac1fd9c53f4a74) as a source-only candidate, preserving current selective CI routing and adding the video regression and source review checks to the existing workflow. No modification to main or the deployment controller. Admissions remains read-only.

Owner-supplied verified live inventory: Hosting version f2e21da379dd2f57, 83 files, 5 rewrites, 27 redirects, 11 headers. Informational SEO candidate: 77 files. The offline 28-page protected plan retains 55 existing stored hashes. It is not evidence of complete canonical source reproduction. The new source-derived review remains sample-data CRM mode with owner-verified session and draft video management; it does not activate production CRM, enquiry collection or video publication. No live bytes, credentials or IndexNow filenames are committed.

## Held changes

- PR #263 (59df2923d58f3eacd9b92116bbbbe9b598b07b55): integrated CRM/intake source and held production CRM builder. The existing live-style review remains owner-verified, refresh-capable, sample-data-only CRM with video draft navigation. The distinct production candidate uses the real API and HTTP-only Firebase cookie, no sample transport and no video navigation; actual joint authentication design, live authorization and catalogue/binding acceptance remain held. No separate production CRM rewrite in the verified live inventory.
- PR #264 (a83b126cfe58cce6ac3adbc2e1eb07cfea8a45f9): mixed Academy/Admissions analytics; reconcile actual live configuration and accepted measurement behavior first.
- PR #255 (23080a6c69a17685d0df872250466b612bfd30b3): overlaps current institutional presentation/verification; compare live content before integrating.

## Gates

Require exact-head CI, admin byte/source provenance, all 83 paths (including runtime initialisation and existing IndexNow entry), exact REST/CLI routing and security header review, remaining live functional/analytics reconciliation, an explicitly approved staging policy, isolated browser/security acceptance without live writes, and separate promotion/rollback approval. No blanket merge or production activation. Historical protected plan is pinned to its original artifact and live version; revalidate after source or production changes.

## CRM and enquiry consolidation

The new branch incorporates the source contracts for campus/public enquiry, scoped directory, reporting and mutation recovery, with both local review and separate held real-transport build. Existing unit/emulator/browser tests and packaged Firebase SDK import verification remain required. Both generated artifacts must preserve all public search bytes, have no deployment authority, and have mutually exclusive authentication/transport paths. Public video publication and CRM activation are not enabled; the held video packaging is not a complete joint CRM/video production UI. Source/runtime provenance, Firebase initialisation, IndexNow and serving rules still require live reconciliation. Do not publish either candidate.

## Held CRM/video shared-session overlay

A separate source-derived draft video release now adds cookie-only video navigation to the real-transport CRM candidate. It reuses the existing __session cookie, not browser-stored Firebase credentials, and retains the legacy bearer-only video endpoint unchanged. The new video-session codebase uses the existing video-admin identity with its own dedicated CSRF secret (not provisioned); both runtime enable flags are required. Every operation verifies Firebase session revocation and owner authority in the same transaction as video access; the CSRF value is bound to the exact cookie and issued only to a same-origin verified owner. Draft-only, public publishing not enabled. CRM cookie lifetime remains 30 minutes and renewal/longer persistence is not implemented. No new secret, IAM, runtime or Hosting deployment authorized. Joint artifact is not equivalent to the currently deployed 83-file baseline. Integrated emulator failure at 7fd010c (`Transaction is invalid or closed`) remains under investigation; no retry or gate bypass. Require exact-head CI and authenticated live source/config reconciliation before staging.

## Persistent CRM session renewal (held)

Fix joint navigation's out-of-scope video controller by passing an explicit callback. Add a separate, disabled-by-default `ADMISSIONS_CRM_PERSISTENT_SESSION_ENABLED` gate for the real CRM runtime. Existing 30-minute HttpOnly cookie, fresh-password initial login, owner/CRM authorization and logout revocation remain. The held joint browser stores only Firebase refresh credentials in a separate CRM IndexedDB namespace (not password, ID token, contact data or cookie), and uses verified refreshed ID tokens at a same-origin `/resume` endpoint. The original password authentication timestamp is bounded to 14 days; each cookie is at most 30 minutes and cannot extend that boundary. Resume checks revocation, owner/scope and any existing cookie identity; no automatic replay of mutation requests. Reopen and near-expiry protected operations may renew; explicit sign-out removes the stored refresh credential and attempts distributed revocation. No runtime flag or secret is enabled/provisioned. The 14-day reauthentication boundary is a proposed security decision, not an indefinite login promise. Test intercepted browser and server paths before accepting. Previous exact head integrated emulator now passed; previous joint browser failed at initial navigation, addressed by callback scope fix.

## Analytics consolidation (held)

PR #264's native GTM review source and selective CI steps are integrated. Build the Admissions analytics variant from the held joint CRM/video artifact, not the 77-file informational release. Academy has an independent full-learning diagnostic; no child-facing tracking approval. Live GA4/GTM published configuration and event contracts remain unverified; no analytics or Hosting activation is authorized. See NATIVE_ANALYTICS_RESTORATION.md GA-R04.
