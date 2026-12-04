# Admissions production Hosting reconciliation — read-only stage

The informational SEO candidate is **not** a deployable replacement for the live Admissions site. The current CD pilot intentionally limits Admissions to authentication checks. This stage adds a read-only operator tool, not deployment authority.

## Preconditions

- Obtain the unexpired exact-head verified Admissions Hosting artifact from a successful PR workflow. Verify its ZIP SHA-256 against GitHub's artifact digest and extract it into a fresh directory without overwriting existing files.
- Use an existing Google account authorised to read Firebase Hosting for `tiny-steps-admissions`. No IAM changes, new credentials, secret exports or Firebase login changes are required.
- Execute the script from a checkout containing the reviewed reconciliation utility. Pass the exact artifact source SHA (not a guessed main SHA).

```bash
node scripts/admissions-production-reconciliation.mjs \
  /absolute/path/to/extracted-verified-bundle \
  /absolute/path/to/admissions-reconciliation.json \
  EXACT_40_CHARACTER_PR_HEAD
```

The tool verifies the artifact files and search evidence, obtains a token from the existing gcloud login, reads the live channel/version and all active file inventory pages, then rechecks the live release identity. It writes a new local report only. GET requests are the only cloud operations. Existing report paths are never overwritten.

## Review and hold

Review missing live paths, new candidate paths, protected shared files, ordered rule differences and additional live config fields. Raw config fingerprints are representation comparisons, not proof of semantic equality; Firebase file hashes are not directly compared with raw candidate SHA-256. Matching paths alone do not verify bytes or functional equivalence. Protected classification is not an allowlist for replacements. All live functionality requires preservation, including CRM, authentication persistence, video management/delivery and enquiry handling.

Next, reconcile canonical repository sources for the actual live release, map the precise approved public SEO changes, and produce a complete source-derived Hosting candidate. Require reviewed file/hash and ordered serving-rule evidence, isolated local/browser regression checks, non-mutating live probes and explicit stage/promotion and rollback approval. Do not use a blind copy or deploy the informational artifact. No Firebase Functions, Firestore, IAM, analytics or security changes are made by this tool. The automated Admissions deployment hold remains in force.
