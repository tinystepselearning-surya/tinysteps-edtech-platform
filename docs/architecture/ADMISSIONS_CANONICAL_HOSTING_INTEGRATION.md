# Admissions canonical Hosting integration — held release

Baseline main: 86c188f629d10e893a9cc9518712a8e964c798a8. Integrated PR #270 (ac23949f216000351bc412cf568eeaea77ff4393) and PR #258 (e18b655ad5b774b2fa0fc594b4ac1fd9c53f4a74) as a source-only candidate, preserving current selective CI routing and adding the video regression and source review checks to the existing workflow. No modification to main or the deployment controller. Admissions remains read-only.

Owner-supplied verified live inventory: Hosting version f2e21da379dd2f57, 83 files, 5 rewrites, 27 redirects, 11 headers. Informational SEO candidate: 77 files. The offline 28-page protected plan retains 55 existing stored hashes. It is not evidence of complete canonical source reproduction. The new source-derived review remains sample-data CRM mode with owner-verified session and draft video management; it does not activate production CRM, enquiry collection or video publication. No live bytes, credentials or IndexNow filenames are committed.

## Held changes

- PR #263 (59df2923d58f3eacd9b92116bbbbe9b598b07b55): production CRM/intake and shared release builder; resolve overlap and runtime authorization before integration. No separate production CRM rewrite in the verified live inventory.
- PR #264 (a83b126cfe58cce6ac3adbc2e1eb07cfea8a45f9): mixed Academy/Admissions analytics; reconcile actual live configuration and accepted measurement behavior first.
- PR #255 (23080a6c69a17685d0df872250466b612bfd30b3): overlaps current institutional presentation/verification; compare live content before integrating.

## Gates

Require exact-head CI, admin byte/source provenance, all 83 paths (including runtime initialisation and existing IndexNow entry), exact REST/CLI routing and security header review, remaining live functional/analytics reconciliation, an explicitly approved staging policy, isolated browser/security acceptance without live writes, and separate promotion/rollback approval. No blanket merge or production activation. Historical protected plan is pinned to its original artifact and live version; revalidate after source or production changes.
