# TSOS-EDX — Enterprise Implementation Programme
Revision 2 — 2026-11-28 | Owner-authorized repository integration | EDX-00

## Decisions and baseline
- Tiny Steps owns the new online education platform and operations. Sri Rama is the first academic/institutional partner, not platform owner. Partner agreements and evidence permissions must be confirmed before public claims or transfers of personal data.
- One private monorepo for Academy and Admissions. Existing English repository and OS V2 gates remain independent. The Sri Rama showcase is reference only; no synthetic records, credentials or demonstration deployment settings may enter production.
- Three production Firebase projects, with distinct operational ownership. Actual IDs from owner console:
| Division | Project ID | Intended database | Public hostname |
|---|---|---|---|
| English | tinysteps-react-v1 | (default), existing, protected | tinystepslearning.com |
| Academy | tiny-steps-academy-7a886 | (default), created | academy.tinystepslearning.com |
| Admissions | tiny-steps-admissions | (default), created | admissions.tinystepslearning.com |
- Owner CLI evidence confirms both default databases: Standard Native, asia-south1, freeTier true, deletion protection enabled, Spark billing, PITR disabled. Web app identity verified from CLI output; Admissions rules screenshot and Academy owner attestation show deny-all client access. Direct project IAM reviewed; inherited IAM, keys and resource grants not inspected. GA4 identifiers confirmed, collection not enabled. Backup/PITR decision required before live data. See evidence files.
- Old Hosting sites tinysteps-learning-academy and tinysteps-learning-admissions are in English project; CNAMEs currently point there. Do not delete, detach or change DNS until replacement sites, release targets and controlled domain cutover/rollback are reviewed. Custom-domain TLS status unverified.
- Proposed GA4 properties distinct under central account where possible; no personal data in analytics. No tracking enabled by this document.

## Source baseline and reuse
English main inspected at 6b289bf1bd30c151328f2582bdec1b31e6f2d977; React/TypeScript, prerendering, attribution and Firebase deployment patterns reusable after review, not production config or English-specific contracts. Showcase main f1103e6f735e68a5b1b5b1d5e805ee22b07280ed; active dev/showcase-v1 b314f37c9c03967d27bcb7868b038c27731c7e82 contains sample academic, assessment, campus and CRM experiences; adapt presentation only after content/evidence review. Initial inventory, not exhaustive audit. New repo base 930509d67e583400673b575588e58968fd12003e.

## Ownership and integration
- Academy owns its courses, enrolments, faculty allocation, learning and assessment records. Admissions owns partner/campus referral pipeline, lead assignment, outcomes and settlement evidence. Shared partner facts have one nominated owner (proposed Admissions registry), approved projections only. Existing English owns its current records.
- Enterprise person/student/family IDs must be opaque and stable, distinct from local document IDs and project-qualified Auth UIDs. A future identity registry holds verified links, provenance, consent, merge/reversal audit; no auto-link based solely on phone/name. Final identity contracts and hosting location depend on OS V2 review. Do not modify legacy IDs.
- Cross-project access through authorised server APIs and scoped workload identities, not browser credentials or broad shared service accounts. No default project fallback. Local auth initially independent; future SSO requires token issuer/audience validation, scoped membership, revocation and session controls.
- Referrals use minimum permitted data, explicit purpose and permissions, stable correlation and idempotency keys. Source-owned state, transactional outbox where applicable, retry/deduplication, dead-letter and reconciliation; no claim of cross-project atomicity. Use synthetic tests until approval.
- Analytics: incremental approved events to a region-compatible central reporting layer, proposed BigQuery; pseudonymous identifiers, access segregation, retention/deletion propagation and reconciled metric definitions. No direct raw PII exports by default.

## Implementation ledger
| ID | Work | Status / exit evidence |
|---|---|---|
| EDX-00 | Architecture and programme | Repository integration authorized; partner agreements and detailed contracts remain gated |
| EDX-01 | Code reuse and OS V2 assessment | Initial inventory; detailed identity, privacy and compatibility review pending |
| EDX-02 | Repository and infrastructure | Both projects and databases verified by owner evidence; scaffold and CI passed; cloud release, domain transfer and cleanup pending |
| EDX-03 | Security and identity | Pending; rules, IAM, auth, isolation negative tests |
| EDX-04 | Partner/campus registry | Pending; validated facts, approvals and audit |
| EDX-05 | Shared design | Pending; accessibility and responsive review |
| EDX-06 | Admissions public site | Pending; approved campus content, inquiry journey |
| EDX-07 | Academy public site | Pending; approved courses, academic content |
| EDX-08 | SEO/AEO/GEO | Pending; rendered HTML, canonical, robots, sitemap and metadata gates from first release |
| EDX-09 | CRM | Pending; consent, attribution, deduplication, routing and reconciliation |
| EDX-10 | Partner portal | Pending; campus isolation and access tests |
| EDX-11 | Enrolment/payments | Pending; commercial approval, reconciliation |
| EDX-12 | Academic management | Pending; curriculum and faculty approval |
| EDX-13 | LMS | Pending; approved delivery, attendance and progress |
| EDX-14 | Examinations | Pending; validated questions and scoring |
| EDX-15 | Enterprise integration | Pending; OS V2 approved interfaces and reporting reconciliation |

## Release constraints
R1 lead generation first; R2 commercial operations; R3 pilot academic delivery; R4 broader integration. Dates not committed. Independent build/test/deploy paths and explicit project/site allowlists; deny English and demo deployment targets. No production credentials in repo, no live deployment on PR, no shared privileged CI identity. Separate deploy identities and manual approval gates before activation. Previews noindex and no live collection. Test target mismatch, unauthorised access, malformed requests and duplicate events; verify rollback and monitoring before release. No changes to existing English production or demo project under this programme without separate approval.
## Immediate next gate
Owner authorized review and merge of architecture and application code. This does not authorize cloud deployment, DNS edits, deletion or data collection. Verify integrated main CI before exact preview release approval. Review OS V2 identity contract before shared identity activation. Plan domain transfer separately.
