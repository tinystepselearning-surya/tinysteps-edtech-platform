# Tiny Steps EdTech Platform
Permanent private monorepo for Academy and Institutional Admissions. Sri Rama showcase is reference only; English production is outside deployment scope.

## Local development
Node 22.22.1. Run npm ci --ignore-scripts, npm test, npm run build. Dependency changes require a reviewed lockfile update. Start npm run dev:academy and npm run dev:admissions in separate terminals. URLs: http://127.0.0.1:4173 and http://127.0.0.1:4174.
No cloud services required. Build renders preview HTML and hydrates it in the browser. No live SDK, lead collection, auth or analytics.
## Release preparation
npm run release:plan -- academy tiny-steps-academy-7a886 tiny-steps-academy-7a886
npm run release:plan -- admissions tiny-steps-admissions tiny-steps-admissions
Plans perform validation and hashing only. No deployments are authorized. See docs/EDX_HOSTING_RELEASE_RUNBOOK.md. Architecture PR #1 remains separate.
