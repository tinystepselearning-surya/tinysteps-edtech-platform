# EDX-02C/D — build and release readiness evidence
Candidate 9f6ad1b59fa95dc788339143d5270084878c6362
GitHub Actions run 46145546255, job 140980683997: success. Source: verified job log and run metadata.
- npm generated lockfile in CI; npm ci --ignore-scripts completed using that exact lock.
- 15 tests passed, zero failed.
- Both rendered HTML and release-plan checks passed.
- npm audit --audit-level=high reported zero vulnerabilities at run time.
- Generated lockfile resolves React/react-dom 19.2.9, Vite 7.3.8, TypeScript 5.9.3, 71 non-root packages, registry URLs and integrity values present. Recovered exact bytes from CI log, validated against manifest, now committed; bootstrap generation removed. Exact new commit requires fresh CI evidence.
- CI warning: Node 20-based GitHub actions are forced to Node 24; action version upgrades remain a maintenance item.
- No browser hydration, Hosting emulator, live IAM/rules, or deployment verification yet. No production changes; no release approval. Audit result is point-in-time, not a comprehensive security assessment.
