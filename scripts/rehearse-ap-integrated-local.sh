#!/usr/bin/env bash
# Local recovery for a failed/unavailable CI runner. No Firebase login, preview or live mutation.
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
cd "$root"
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "Tracked checkout must be clean." >&2
  exit 1
fi
ap_sha="$(git rev-parse HEAD)"
jee_sha=3a553b77aa4f3ea863baf216defaf24527be4a39
test "$(node -v)" = "v22.22.1" || { echo "Use the repository Node version 22.22.1." >&2; exit 1; }
test -f scripts/verify-ap-integrated-release.mjs
git cat-file -e "$jee_sha^{commit}"
work="$(mktemp -d)"
echo "Local release evidence directory: $work"
trap 'echo "Stopped at local rehearsal. Evidence directory: $work. No production changes." >&2' ERR
unset GOOGLE_APPLICATION_CREDENTIALS FIREBASE_TOKEN GOOGLE_CLOUD_PROJECT GCLOUD_PROJECT EDX_HOSTING_ACCESS_TOKEN
export CI=true FIREBASE_CLI_DISABLE_UPDATE_CHECK=true
git worktree add --detach "$work/jee-base" "$jee_sha"
git worktree add --detach "$work/ap-source" "$ap_sha"
test "$(git -C "$work/jee-base" rev-parse HEAD)" = "$jee_sha"
test "$(git -C "$work/ap-source" rev-parse HEAD)" = "$ap_sha"
(
 cd "$work/jee-base"
 npm ci --ignore-scripts --no-fund --no-audit
 npm run build:academy-public
 node scripts/academy-public-seo-audit.mjs
) 2>&1 | tee "$work/jee-build.log"
(
 cd "$work/ap-source"
 npm ci --ignore-scripts --no-fund --no-audit
 npm run audit:academy-academic
 npm test
 npm run build
 node scripts/build-ap-eapcet-provisional.mjs "$work/ap-student"
 mkdir -p "$work/integrated"
 node scripts/verify-ap-integrated-release.mjs \
  "$work/jee-base/apps/academy-public/dist" "$work/ap-student" \
  "$work/integrated/combined" "$work/jee-base/release-evidence/academy-public-build.json" \
  "$work/jee-base/firebase.academy-public.json" "$jee_sha" "$ap_sha" \
  "$work/integrated/release.json"
) 2>&1 | tee "$work/ap-build.log"
npm install --prefix "$work/edx-tools" --ignore-scripts --no-fund --no-audit playwright@1.65.1 firebase-tools@15.37.0
"$work/edx-tools/node_modules/.bin/playwright" install chromium
export EDX_TOOL_DIR="$work/edx-tools"
(
 cd "$work/ap-source"
 "$EDX_TOOL_DIR/node_modules/.bin/firebase" emulators:exec --non-interactive --only hosting \
  --project demo-edx-ap-integrated --config "$work/integrated/firebase.integrated-emulator.json" \
  "node scripts/ap-integrated-hosting-smoke.mjs '$work/integrated/release.json' '$work/integrated/hosting.json'"
) 2>&1 | tee "$work/hosting-smoke.log"
echo "Local rehearsal passed. Evidence: $work/integrated/release.json and $work/integrated/hosting.json"
echo "This is not a production authorization. Retain exact evidence and reconcile Phase 24 registry."
