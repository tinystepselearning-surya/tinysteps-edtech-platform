# Admissions enquiry release — scoped registry and storage acceptance

Status: REVIEW REQUIRED. No production authorization. This is the final reconciliation for the enquiry-only release, not adoption of the Tiny Steps OS draft or an exception to its identity rules.

## Reviewed sources
- OS repository `tinystepselearning-surya/tinysteps-react-v1`, PR #968, commit `a0bc68125036110a1f07513c313e256e05a5cd4c`.
- Registry 0.6-draft manifest: design-only, proposed record/item reservations are not document identifiers.
- Gate B 0.7 candidate manifest: candidate-not-adopted; 9 identity/institution bindings, no academic/CRM storage binding.
- Reviewed shard blobs: academic-delivery `3d661e8dd3bc09feed5b666a7ebf7fc0648f8601`, identity-institutional `f4f0efc8e54b749148f5b54e1b1d37ee807e5ee1`, platform `1f116526d1bbd9017dbcd26aaed0277766e5079d`. Commerce-operations shard reviewed at same commit.
- Admissions implementation: PR #268 stacked on #263; prior exact head `71745d1c6336887a76f42b3dd51852293f9a962c` passed all eight CI workflows and actual SDK acceptance.
- Owner-reported production inventory 2026-12-04 09:27:58 IST is historical evidence, not a current transaction approval.

## Reconcile before approval

| Registry family | Existing design | Admissions release candidate | Required acceptance |
| --- | --- | --- | --- |
| PRG | programmes, PRG-1001..1006; draft/active/retired | Same six fields, tenantOwned, UUIDv4 doc key equals programmeId | Approve target-specific storage/key/ownership |
| CRS | courses, CRS-1001..1008; courseArea Phonics/Grammar/Speaking; active/inactive/draft | Same fields, adds Intermediate, CompetitiveExam, STEM area codes | Extend existing value set, preserve existing codes |
| PCM | ProgrammeCourse already exists; programmeCourses, programmeCourseId, programmeId, courseId, nullable sortOrder, activeInactive | programmeCourseLinks, programmeCourseLinkId, tenantId, programmeId, courseId, draft/active/retired, stable UUID and unique tenant/programme/course tuple | **Explicit incompatibility**. Do not allocate a second record code. Prefer a single PCM semantic family; approve an Admissions-specific physical binding and lifecycle/tenant extension (including mapping identifier names and absent sortOrder), or change implementation to PCM canonical storage and re-inventory that collection. No write until chosen. |
| ORG | organisations, ORG-1001..1007, identityAuditV1; countryCode and legacySchoolCode nullable | Sri Raama active partner within existing tenant, audit fields; nullable countryCode/legacySchoolCode omitted | Approve omission vs explicit null and existing tenantId relation; do not claim Gate B OTB adoption or legal ownership |
| AUD | auditLogs, AUD-1001..1007 | Same base event fields; add crmExpiresAt, crmWorkflowReceipt, crmPreferenceReceipt for derived CRM audits | Approve bounded nested receipt and TTL extension; initial catalogue/publication audit events have no CRM TTL |
| CFG | config, CFG-1001..1006 | Two specific platform keys, explicit same-tenant institutional scope, owner grant revision, mappings and approval flags | Approve structured nested value contract, separate contact/web/privacy/retention approval |
| LED / INQ | leads and leads/{leadId}/inquiries | Existing release extensions, original interest retained, selected active programmeId | Approve scoped extensions and expiry; no contact copy |
| Existing publicEnquiries | Source reservation; distinct v3 online, v4 admin physical, v5 web physical | crmDelivery + crmPreferenceResolution, HMAC-bound v4 null programmeId only for explicit pending preference | Approve exact source versions, immutable original source, pending callback read and retention |
| DLV | deliveryOfferings, DLV-1001..1011, offeringMode oneToOne/smallGroup/schoolProgramme | groupBatch proposed, no records created | Defer value-set change and all offering activation; not an enquiry release dependency |
| ADC | admissionCases | no case policy enabled | Defer qualification/case workflow adoption |

The proposal in `crm-admin-release-allocation.proposed.json` now reflects the actual pending preference fields. No new registry item IDs are allocated here. Gate B's proposed tsosV2 identity collections and OTB are not a migration authority for the existing Admissions owner bootstrap. The existing owner exception is limited to its original nine records.

## Production operator sequence (not authorized by this document)

1. Review and adopt the narrowly scoped registry/storage/key contracts; record a real approved registry commit and exact source acceptance. Reconcile the stacked CRM and catalogue branches against main, then obtain green CI at the actual release head. Do not enable production flags merely to make a preview pass.
2. Owner-local authenticated ADC and separate fresh verified Firebase owner ID token through private stdin (never chat, args, logs, or files). Install pinned owner-portal functions dependencies from reviewed lockfile. Use a clean exact checkout. `provision-academic-catalogue.mjs --preview <40-character-commit>` is read-only. Recheck target/project number/database/region, rules, owner/grant revision, all 44 academic candidate/alternative IDs, partner and audit paths; verify runtime permissions, 9 CRM indexes, 6 TTL policies and exclusive writer assumptions. Verify the mixed version IN inbox queries with/without programme filter against actual live indexes; do not create speculative indexes.
3. Only after separate documented approval of exact initial create digest: `--apply` with its own confirmation. Atomic 43 creates; verify readback and zero-change replay **before** publication.
4. `--preview-publication` checks the exact initial records and proposes 11 programme updates, two binding creates, one audit create. Requires a pinned adopted registry before an approval candidate digest exists. Separately approve the publication digest, contact/privacy/retention/web/runtime and exclusive writer gates; `--apply-publication` has separate confirmation and requires update permission. Verify 14 operations and exact zero-change replay. Courses and links remain draft; no offerings or cases.
5. Independently review the exact production functions/Hosting package, environment flags, App Check, runtime IAM, rate secret, retention and rollback. Release only approved intake/CRM paths. Run live acceptance with explicitly authorized synthetic records and approved cleanup/retention; verify both forms, pending preference contact/selection, exact retries, correct scopes and dashboard. Do not activate qualification, enrolment or marketing. Preserve client deny-all rules.

## Remaining release stops
Registry PR #968 remains draft and unmerged. PCM conflict is not resolved by a green build. New operator, pending callback route, responsive browser test and allocation proposal await exact-head CI; verify actual SDK/browser steps and any failed checks, not merely presence of workflow runs. Production authorization, approved registry pin, current live evidence and runtime IAM remain absent. No production write or deployment has occurred.
