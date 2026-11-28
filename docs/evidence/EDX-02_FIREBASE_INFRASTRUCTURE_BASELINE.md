# EDX-02 — Firebase infrastructure evidence
Date: 2026-11-28. Source: owner-provided Firebase CLI and gcloud CLI terminal output; not a direct cloud inspection. Supplements the EDX-00 draft programme.

| Attribute | Academy | Admissions |
|---|---|---|
| Project ID | tiny-steps-academy-7a886 | tiny-steps-admissions |
| Project number | 207685255578 | 528333125571 |
| Hosting site ID | tiny-steps-academy-7a886 | tiny-steps-admissions |
| Database ID | (default) | (default) |
| Location | asia-south1 | asia-south1 |
| Edition | STANDARD | STANDARD |
| Type | FIRESTORE_NATIVE | FIRESTORE_NATIVE |
| Free tier | true | true |
| Delete protection | DELETE_PROTECTION_ENABLED | DELETE_PROTECTION_ENABLED |
| PITR | POINT_IN_TIME_RECOVERY_DISABLED | POINT_IN_TIME_RECOVERY_DISABLED |
| Version retention | 3600s | 3600s |
| Concurrency | PESSIMISTIC | PESSIMISTIC |
| Real-time updates | REALTIME_UPDATES_MODE_ENABLED | REALTIME_UPDATES_MODE_ENABLED |
| Billing enabled | false | false |
| Billing account | none | none |

Firestore API enabled in each new project; initial lists showed zero databases, subsequently owner created default databases and successfully enabled deletion protection. Database creation timestamps: Academy 2026-11-28T12:20:40.751874Z; Admissions 2026-11-28T12:19:56.775675Z. Both were listed after successful protection updates. Spark/free development baseline; Blaze upgrade gated on actual backend needs, per-project budgets and access controls.

## Remaining gates
- Inspect deployed Firestore rules in both projects; deny all client access until security contracts and emulator tests are approved. Admin SDK/IAM access is separately controlled. Database metadata does not establish the rules or IAM state.
- Register distinct web apps, validate project-specific SDK config, review GA4 links and keep live collection disabled until privacy acceptance.
- Confirm Hosting default site IDs; earlier CLI inventory showed both default sites with no associated app ID. Existing English project contains two unused new-domain sites and the existing English site. Do not alter English site or demo resources.
- Build independent local apps and CI verification without production credentials or deployment. Plan custom-domain cutover from old sites to new sites and validate HTTPS; DNS and certificate state not verified in this evidence.
- Before accepting production records, establish backups/PITR decision and recovery testing, least privilege IAM and rules, abuse controls, monitoring, and billing approval if required.
- EDX-02 infrastructure inventory and database configuration evidence PASS; full EDX-02 closure remains pending. No cloud mutation or deployment by this repository commit.
