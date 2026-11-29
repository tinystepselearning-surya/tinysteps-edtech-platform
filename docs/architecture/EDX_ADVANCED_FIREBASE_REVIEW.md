# Isolated JEE Advanced review build

Exact academic baseline: 75a4225458c84b65de2a5dbdd0b8754d0efb0940, verification run 46254680345 passed. This branch adds a separate entry point and build artifact only; no change to public Academy route or publication controls. The review contains pending-review questions and solutions in browser assets. Noindex and robots directives are NOT authentication. Anyone with the preview URL can access it. Do not use a production/live Hosting deployment. Do not share the URL beyond authorised reviewers; delete the preview when review is complete.

Build from repository root with Node version in .nvmrc: npm ci --ignore-scripts --no-fund --no-audit; npm run build:academy-advanced-review. The build checks that the latest bank markers are present, noindex and robots rules exist, and the preview config rewrites deep links to the review entry point.

Deploy only with authenticated owner CLI to Firebase Hosting preview channel: npx --yes firebase-tools@15.37.0 hosting:channel:deploy jee-advanced-c5-review --project tiny-steps-academy-7a886 --config firebase.academy-advanced-review.json --expires 7d

Open the URL printed by Firebase at /jee-advanced/. Check subjects, chapter deep links, lab and test/revision workspace. Do not run firebase deploy. No service account secret is introduced or stored. Existing public Academy build remains unchanged and continues to exclude draft routes. Dedicated five-mock selection UI is not yet implemented. The review has not been deployed or browser-tested by this commit.
