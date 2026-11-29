# EDX 22B.11 — AP integrated public release rehearsal

## Frozen inputs and release boundary

- AP phase 22B.10B accepted head ee2e3172e75b76cc20c20d5edbbad04bf0a23a5a, CI 46253524088 success. 545 original practice items, 123 references, 246 cards, 10 lessons, historical-format mock engine (495 baseline items).
- JEE Main phase 18.10 accepted head 3a553b77aa4f3ea863baf216defaf24527be4a39, CI 46252980648 success. Confirmed identical to dev/edx-18-10-jee-release-acceptance. 184 public candidate routes, 177 indexable, 207 verified build files.
- Unified Academy branch dev/edx-24-1-unified-academy-foundation is an integration-preparation branch based on 18.11. It does not constitute accepted combined production content. Its pinned AP input is older than 22B.10B. No source refs merged or changed on other programme branches.
- This is an isolated **two-programme release rehearsal**, not the six-programme unified application. Expected combined output: 321 routes (184 JEE/base + 137 AP), 185 indexable (177 + 8), 129 AP noindex,follow. NEET, TG EAPCET, JEE Advanced, school STEM and faculty workspaces are not promoted by this phase. These counts are acceptance assertions, not proof the combined build has passed.
- Public domain and Firebase web.app URL could not be retrieved by the chat web tool. Search results yielded no AP page; this does not prove non-indexation. Current live Hosting version, file inventory, domain binding and real indexing remain unverified.

## Implementation

AP guide headers link to Academy home, JEE Main and student practice; student workspace footer links back to both programmes. AP interactive practice gets a canonical URL and remains noindex,follow. Existing Academy homepage gets a plain discovery link outside React hydration; no broad shell rewrites. Existing JEE files are preserved except home discovery and sitemap addition. The build does not include faculty evidence or review-only pages.

The new read-only PR workflow checks exact AP head, separately checks out pinned JEE Main, builds both, checks JEE build evidence, assembles complete candidate, validates all AP page links and metadata, route counts and sitemap membership, preserves Hosting security headers, then serves it via a synthetic Firebase Hosting emulator. Browser assertions cover home-to-AP, mobile question practice with four explanations, timed mock response/flag/submit, analytics and AP-to-JEE return. No screenshots produced by this AP workflow. Other existing CI may still generate its own evidence. The workflow never authenticates to production or deploys.

Initial CI runs 46254212700 and 46254213012 and their reruns returned failure with empty job steps and unavailable log blobs. No cause inferred. Exact subsequent head must pass both workflows; no deployment or release acceptance until verified.

## Local integration rehearsal

From authorized checkout of dev/edx-22b-ap-eapcet, after fetching current refs, with Node 22.22.1 and dependencies installed. Set a fresh local working directory (not a repository deployment directory):

```sh
WORK=$(mktemp -d)
AP_SHA=$(git rev-parse HEAD)
JEE_SHA=3a553b77aa4f3ea863baf216defaf24527be4a39
git worktree add --detach "$WORK/jee-base" "$JEE_SHA"
(cd "$WORK/jee-base" && npm ci --ignore-scripts --no-fund --no-audit && npm run build:academy-public && node scripts/academy-public-seo-audit.mjs)
npm ci --ignore-scripts --no-fund --no-audit
node scripts/build-ap-eapcet-provisional.mjs "$WORK/ap-student"
mkdir -p "$WORK/integrated"
node scripts/verify-ap-integrated-release.mjs \
  "$WORK/jee-base/apps/academy-public/dist" "$WORK/ap-student" \
  "$WORK/integrated/combined" "$WORK/jee-base/release-evidence/academy-public-build.json" \
  "$WORK/jee-base/firebase.academy-public.json" "$JEE_SHA" "$AP_SHA" \
  "$WORK/integrated/release.json"
```

CI emulator and browser checks must pass. Do not deploy the AP subtree alone, the faculty workbench, or the historical source checkout itself.

## Production preflight and controlled promotion

Target only site/project tiny-steps-academy-7a886. Confirm domain mapping in Firebase Hosting console. Read-only script uses documented Firebase Hosting REST channel GET and version-file list with ACTIVE status, fully paginated. Provide local authorized OAuth access token using existing Google Cloud authentication, e.g. set EDX_HOSTING_ACCESS_TOKEN in a local subshell (never paste token into chat, commit or print it). Token requires Hosting read access. No authentication changes.

```sh
EDX_HOSTING_ACCESS_TOKEN="$(gcloud auth print-access-token)" \
  node scripts/ap-integrated-live-validation.mjs --before \
  "$WORK/integrated/release.json" "$WORK/integrated/preflight.json"
```

This captures the live version for rollback, rechecks channel version after inventory, rejects missing non-asset files, loss of existing sitemap entries, insufficient retained release count, incomplete evidence or target mismatch. Retired old hashed JEE assets are listed separately, not deemed safe for active cached sessions automatically. Manual review: compare live config with candidate, confirm exact expected scope, review all changed resources and retained assets, confirm custom domain and current live version/rollback, do not proceed on unknown/new programme or route. API availability and live inventory must be established locally. Preflight success is not approval or deployment.

Use the complete assembled directory with the accepted JEE Firebase hosting config, changing only hosting.public to combined relative to a config saved alongside the artifact. Preview via an authenticated local Firebase CLI on a distinct preview channel, not the live site. Verify all routes and both student journeys on preview; confirm exact build digest and compare current live version again immediately before Hosting-only production promotion. No automatic promotion is provided. Rollback through Hosting release history if validation fails; record version ID before release. Keep Admissions and Tiny Steps English-learning sites untouched.

After actual production promotion:

```sh
node scripts/ap-integrated-live-validation.mjs --after \
  "$WORK/integrated/release.json" "$WORK/integrated/live-validation.json"
```

Checks all candidate page bodies plus sitemap/robots byte hashes, AP canonical and robots meta, CSP and faculty-route 404. No Google Search Console credentials or indexing verification. Submit existing sitemap in verified Search Console property, inspect AP root and both stream pages, confirm eligible URLs and intentionally excluded chapter/workspace pages, and assess actual index coverage separately. No guarantee of indexing, ranking or AEO/GEO inclusion. Production and Search Console operations have not been performed in this phase.
