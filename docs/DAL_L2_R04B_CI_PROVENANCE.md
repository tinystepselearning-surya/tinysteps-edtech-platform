# DAL L2-R04B — GitHub origin and artifact integrity

Three existing exact-head CI jobs now pack small, report-only bundles at the end of successful verification. Descriptor binds repository, source head/tree, producer workflow, run and attempt, file names/lengths/SHA-256; artifact names include attempt. Existing workflow checks/artifacts preserved. No additional permissions, credentials, privileged workflow, production writes or deployment.

Operator consumer: from independently reviewed clean exact-head checkout with Node, git, authenticated gh CLI and unzip, run:

    node scripts/verify-admissions-dal-l2-provenance.mjs verify RUNTIME_RUN HOSTING_RUN ACADEMY_RUN

Use actual exact-head run IDs in that order. Consumer queries GitHub directly (not locally supplied metadata); verifies repo ID, source commit/tree, successful completed run and attempt-specific job and steps, unexpired attempt artifact and server-reported ZIP digest, exact archive members and report bytes. No extraction to project filesystem. Reconfirms attempt after download and runs existing report reconciliation, including exact held gates. Reports fail closed if unavailable, expired, stale, mismatched, skipped or incomplete. Output release-evidence/admissions-dal-provenance/<HEAD>.json; initialized as incomplete before artifact checks. Old offline reconciler remains report-only and is not provenance acceptance.

GitHub provenance is not a signed attestation and cannot prove workflow code was independently trusted. Run only from reviewed source; do not use branch code with privileged credentials. All evidence synthetic/held; no independent faculty review, real scope, IAM, deployment or public publication approval. Test fixtures do not exercise actual GitHub downloads. Fresh CI and actual authenticated consumer execution remain required in R05.
