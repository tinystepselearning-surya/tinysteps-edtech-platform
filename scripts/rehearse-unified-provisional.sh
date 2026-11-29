#!/usr/bin/env bash
# Unified source rehearsal + actual public candidate browser checks. Never deploys.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
test -z "$(git status --porcelain --untracked-files=no)" || { echo "Use a clean tracked checkout." >&2; exit 1; }
test "$(node -v)" = "v22.22.1" || { echo "Use Node 22.22.1." >&2; exit 1; }
work="$(mktemp -d)"
echo "Unified release rehearsal: $work"
trap 'echo "Rehearsal stopped; retain logs under $work and release-evidence/. No production changes." >&2' ERR
unset GOOGLE_APPLICATION_CREDENTIALS FIREBASE_TOKEN GOOGLE_CLOUD_PROJECT GCLOUD_PROJECT EDX_HOSTING_ACCESS_TOKEN
export CI=true FIREBASE_CLI_DISABLE_UPDATE_CHECK=true
if [ -f docs/architecture/evidence/EDX_24_4_CONSOLIDATED_SOURCE_INPUTS.json ]; then
 node scripts/academy-materialized-release.mjs "$work/candidate" 2>&1 | tee "$work/combined-build.log"
else
 node scripts/academy-combined-rehearsal.mjs --provisional-ap "$work/candidate" 2>&1 | tee "$work/combined-build.log"
fi
ap_sha="$(node -p "require('./docs/architecture/evidence/EDX_24_2_PROVISIONAL_RELEASE_INPUTS.json').programmeOverrides[0].sha")"
git show "$ap_sha:scripts/ap-integrated-hosting-smoke.mjs" > "$work/ap-integrated-hosting-smoke.mjs"
npm install --prefix "$work/edx-tools" --ignore-scripts --no-fund --no-audit playwright@1.65.1 firebase-tools@15.37.0
export EDX_TOOL_DIR="$work/edx-tools"
if [ "$(uname -s)" = Linux ] && [ "$(printenv EDX_INSTALL_BROWSER_DEPS || true)" = 1 ]; then
 "$EDX_TOOL_DIR/node_modules/.bin/playwright" install --with-deps chromium
else
 "$EDX_TOOL_DIR/node_modules/.bin/playwright" install chromium
fi
"$EDX_TOOL_DIR/node_modules/.bin/firebase" emulators:exec --non-interactive --only hosting \
 --project demo-edx-ap-integrated --config "$work/candidate/firebase.integrated-emulator.json" \
 "node '$work/ap-integrated-hosting-smoke.mjs' '$work/candidate/release.json' '$work/candidate/hosting.json'" \
 2>&1 | tee "$work/hosting-smoke.log"
"$EDX_TOOL_DIR/node_modules/.bin/firebase" emulators:exec --non-interactive --only hosting \
 --project demo-edx-academy-owner --config "$work/candidate/firebase.owner-review-emulator.json" \
 "node scripts/academy-owner-preview-smoke.mjs '$work/candidate/owner-review-manifest.json' '$work/candidate/owner-review-hosting.json'" \
 2>&1 | tee "$work/owner-review-hosting.log"
mkdir -p release-evidence
cp "$work/candidate/owner-review-manifest.json" release-evidence/
cp "$work/candidate/owner-review-hosting.json" release-evidence/
# Artifact contains only review site, its preview config and exact file evidence.
tar -czf release-evidence/academy-owner-review-preview.tar.gz -C "$work/candidate" owner-review firebase.owner-review-preview.json owner-review-manifest.json owner-review-hosting.json
cp "$work/candidate/release.json" release-evidence/unified-provisional-release.json
cp "$work/candidate/hosting.json" release-evidence/unified-provisional-hosting.json
echo "Unified candidate passed local rehearsal; complete artifact: $work/candidate/combined"
echo "No deployment performed. Production preflight, preview and promotion remain separately gated."
