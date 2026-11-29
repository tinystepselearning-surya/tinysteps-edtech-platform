# Admissions P04.2 — Operations catalogue (review-only)

## Source reconciliation
P04.1 baseline 4cd3536af9b50c70dc7120c96a0fdab35c77639c. OS V2 PR #968 rechecked, still open at a0bc68125036110a1f07513c313e256e05a5cd4c; programme, blueprint, enterprise standard and draft registry pins unchanged from P04.1. Reuse the pinned crosswalk, existing G1c contract manifest (f306f2a83d516d483fd04ebdd4774cd65c508915), G1e relationship manifest and typed draft contract (22d71eacae8bba9b252944f7ae3fc74731348b22). No central registry allocations or approved new bindings. No P04.1 CI run was observed before this increment.

## Candidate deliverables
- Project the 11 existing held commands onto four operational screen candidates, including owner domain, record/gap references, role references, typed inputs, revision mode, audit/idempotency and event evidence.
- Project six scoped query contracts onto five distinct screen candidates (queue and case also contain commands); three are current and three are T-1. Bounded pages, no raw fallback, missing projection unavailable or last verified where allowed. Preserve four existing metric definitions; referral-ready is not conversion.
- Fifteen proposed screen metadata entries; local navigation keys only, not allocated identifiers, routes or access grants. Unimplemented staff, finance, campus and family screens remain held without executable bindings. Screen role references describe review workflow only; no query entitlement inferred.
- Route ten unresolved schema gaps to their target delivery phases while preserving original owners, reasons, hold conditions and null allocations. Application remains separate from ARQ, prospect contact and consent remain restricted and referral does not imply enrollment.
- Existing verifyContracts checks reused; regression tests check command/typed draft parity, source scope, relationship/query drift, held state, immutable metadata and screen coverage.

## P05 handoff
First functional administration candidate should reuse the existing staff-service emulator, role-policy, staff administration experiment and owner-session implementation. Inventory exact production owner grant semantics, scoped membership and identity records; define separate delegated staff authority, invite/activation, revoke/suspend/restore, expected revision, idempotent receipt, audit and failure recovery. Use synthetic isolated emulator only until trusted authority, schema/registry bindings, IAM, dependency security and explicit release acceptance are established. No auto-enablement of existing production owner session. No new runtime service or live record creation in P04.2.

## Verification
Run `node --test tests/admissions-enterprise-registry.test.mjs tests/admissions-enterprise-operations.test.mjs` on pinned Node 22.22.1. Full no-deployment CI also runs npm test. Source-level implementation is not runtime acceptance; no new production operations, deployment or merge authorized. No measured read costs or physical indexes established. P04 closure still requires independent acceptance and resolution/disposition of central holds. Existing public website and production owner login remain untouched.
