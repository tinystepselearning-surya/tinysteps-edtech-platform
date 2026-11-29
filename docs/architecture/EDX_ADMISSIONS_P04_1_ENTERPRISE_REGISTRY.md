# Admissions P04.1 — Enterprise metadata foundation (offline candidate)

Owner confirmed successful sign-in on 29 November 2026 and directed commencement of the P04–P14 development roadmap. Screenshot is owner-reported login evidence, not broad production authorization. Public development at W07.4 preserved.

## Reconciled source
- Admissions baseline e633869cd7dd217980135127c8155c55a47b508c, four commits ahead of owner-login release 29d04c4.
- OS V2 PR #968 remains open at a0bc68125036110a1f07513c313e256e05a5cd4c. Programme 9bf75212f05db01135a7d7c4c3792915dc7f05c4; frozen blueprint 7f8355f0bf7151eb999f8ed325004f66c1c36939; adopted standard 3c740f6abaa388fd387a917cc35fd505bb53f8ae; design registry 0.6-draft manifest 7f0464dfb6b79a22ddfa43d412081b13930f04c3. Central registry counts 129 records/971 items; existing Admissions crosswalk covers 45/316. No allocation or shared runtime adoption. The existing pinned crosswalk and relationship manifest are used unchanged; central shard contents have not been independently revalidated this increment.
- Preserve TEN, AUT and ARQ (AdmissionRecommendation, not application). Application remains an unallocated gap. Existing six review role IDs and eleven held commands are authoritative for the experiment; the twelve proposed workspaces are display templates only, not new grant types.
- Owner bootstrap exception covers nine local records only. Current owner endpoint grants owner-session only; client Firestore rules deny all. Do not widen or recreate them.

## Implemented candidate
Read-only immutable metadata projection, lookups, relationship and binding drift guards, proposed workspace crosswalk and regression tests. No Firebase SDK, network, persistent state, schema allocation, runtime permissions, infrastructure or deployment changes. Projection consumes existing local manifests rather than duplicating the central registry.

## Programme increments
| Phase | Deliverable | Gate |
|---|---|---|
| P04.1 | Registry projection and role mapping | Offline tests and review |
| P04.2 | Gap disposition, command/query/screen registry and ownership | Central registry and applicable ADR review |
| P05 | Staff lifecycle, memberships and scoped grants | Trusted authority, emulator negative tests, revocation, approval; existing owner grant is not a blanket grant |
| P06 | Institution, partnership and campus master data | Approved binding, separate partner delegation, verified campus evidence |
| P07 | Programme, offerings, academic years and capacity | Catalogue/seat invariant review |
| P08 | Enquiry, qualification, assignment and case workflows | Purpose-limited contact/consent, tenant/funnel isolation |
| P09 | Applications, decisions, referral and enrolment | Destination ownership and reconciliation; no implied acceptance |
| P10 | Annual fee obligations, payments and reconciliation | Finance/commerce contract ownership and approval; no monthly billing |
| P11 | Shared role workspaces | Accessible, scoped UI; no UI-only security |
| P12 | Founder intelligence | Current operational queues; T-1 analytics, bounded pages and measured read budgets |
| P13 | Parent/student self-service | Guardian verification, privacy/consent, restricted access |
| P14 | Enterprise release certification | Recovery, security, parity, measured costs and explicit approval before production |

## Verification and hold
Run `node --test tests/admissions-enterprise-registry.test.mjs` under pinned Node 22.22.1. New tests not yet executed at document creation. No independent acceptance, no live access, no deploy or merge. Prior owner portal dependency audit reported moderate residual vulnerabilities; re-audit before widening access. Existing public UI and backend untouched. No new production reads/writes; future query budgets unmeasured and indexes unbound. Rollback is discarding this isolated branch, not deleting production records.
