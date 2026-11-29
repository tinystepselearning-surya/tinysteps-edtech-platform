# P05.13 — Business acceptance and controlled release readiness

## Baseline and defect
P05.12 PR #85 exact b8e8f16ea5af997e3e472ce3b47e7572fd85b616. EDX 46241653857 passed. Emulator 46241653919 job 141279592893 passed syntax, earlier Firebase integration, REST wire, canonical service and earlier browser checks; canonical integrated browser failed at test line 47 waiting for reconciliation. The preceding assertion matched default "Assignment held" text, so a plausible cause is an overlapping click discarded by the busy guard; this diagnosis requires rerun. The artifact 15302271320 was generated but the canonical test did not reach screenshot capture. No independent visual inspection. Central OS PR #968 remains open at a0bc68125036110a1f07513c313e256e05a5cd4c.

## Corrective candidate
Wait for actual candidate command response and completed request rather than default label, retain reconciliation assertion, include observed status on failure. Expose aria-busy, clear stale preview/reconciliation results when issuing request or changing role/funnel/campus, constrain incompatible funnel options, gate invitation actions on available adapter, preserve selected completed profile on refresh outside page. Separate login session authorization from inventory query; same actor validation, no staff inventory reads for authorization. Add browser assertions for default-disabled options and role/channel selection. No weakening of backend authorization, earlier tests or production controls.

## Source security and read review (not independent certification)
Dedicated loopback host/origin; explicit route allowlist, 4096-byte body and eight in-flight request limit, 12/minute process-local login/accept attempts, CSP/no-store, memory token, server-side current actor authority. Shared lab mailbox key is not recipient authentication; no real recipient setup. Synthetic provider fixture activation is opt-in. No business grants; role assignment remains held. Prior production owner session separate, all twelve release gates unchanged.
Successful session actor path reads 7 known document snapshots plus one matching provider alias (8 document results, excluding SDK/index/retry overhead). Old login fetched inventory as well; new session removes that duplicated inventory query. On fully populated successful directory page, nominal document read/minimum-query accounting: 8 actor + 9 reservation results + up to 8 x 15 retained-target/lifecycle reads = approximately 137 read units before index reads/retries, plus cursor lookup on subsequent pages. This is a source-derived estimate, not measured Firebase billing. Empty query minimums included; exact metering and index costs unverified. Do not relax uniqueness/authority checks to save reads. Future approved bounded directory projection and reconciliation budget required before production.

## Local business acceptance checklist (only after green exact-head CI)
Use fictional data on isolated demo project. Do not use the real owner login or deploy. Record pass/fail and screenshots without credentials.
1. Login and logout: canonical local pilot; no production authority. Confirm clear review banner.
2. Directory: reserve two fictional identities, check search, pagination if applicable, counts are loaded-page only.
3. Provision: recover disabled account; check PER active, AUT disabled, MEM/TMB inactive. Cancel a separate never-claimed reservation.
4. Invitation: issue, replace, accept synthetic proof in separate private browser window with lab key; check proof state then activation review. Default session must not enable provider.
5. Activated fixture (automated browser evidence or trusted separately prepared synthetic fixture only): check active-no-role, candidate responsibility preview and no business access; reconcile; audit evidence.
6. Revocation, restore profile and archive (activated fixture only): provider disabled; memberships ended; no login restored; historical record retained.
7. Visual review: desktop, tablet, mobile layout; navigation, action clarity, density, no horizontal overflow, keyboard focus. Mark any UI defects. Audit order is identifier order, not timeline.
8. Explicit owner acceptance of local review only; record unresolved blockers. This is not production approval.

## Local startup
From a clean repository worktree at approved candidate, use pinned Node (.nvmrc) and Java 21, existing isolated dependencies. Commands documented in P05.12. Default preview without ADMISSIONS_DEMO_ACTIVATION is recommended for owner review; automated test covers fixture-based activation. Never provide production credentials. No manual test requested until new CI is green.

## Disposition
Local acceptance: pending exact-head integrated browser success, screenshot inspection and owner decision. Independent security review: outstanding. Production: HOLD, all twelve release gates unchanged, including shared registry/storage, role/delegation, real recipient proof/transport, IAM, provider reconciliation, measured cost/indexes, privacy/retention, rollback and explicit release approval. The user may approve local UX separately; P06 institution/campus design can be planned independently without granting live staff access. No deployment, production reads/writes or merge.
