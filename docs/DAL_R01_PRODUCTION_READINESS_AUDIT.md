# DAL-R01 — Reconciliation and production-readiness audit

## Source reconciliation
Reconciled six commits from main 6d0b64ba8c7f1eb894cc90bd3ab6aae2b3f07204 into the DAL branch after comparing all changed paths; no overlaps. Prior DAL10 exact-head EDX, Admissions Hosting and Unified Academy workflows passed. Existing npm test runs all tests/*.test.mjs, including DAL unit tests. However those green workflows did not include the editorial preview browser matrix or a studio browser walkthrough. The Admissions workflow now explicitly runs all DAL tests and a local browser acceptance script; the new workflow result is required before claiming verification.

## Corrective actions
- Bind editorial approval digest to revision number as well as content, so a reopened unchanged article cannot reuse a translation approval.
- Validate question records, decision chronology and distinct actor identities; regenerate candidate metadata rather than trusting a serialized copy.
- Bind multimedia approval to the exact approved profile record.
- Snapshot analytics catalogue at tracker creation, reset dwell on consent withdrawal, ignore non-middle auxiliary clicks.
- Harden rehearsal URL and CSRF validation; no public service or credential changes.
- Browser acceptance: 34 preview routes at 390/768/1440, 102 visits, one H1/main, unique titles, metadata/robots, correct language, no overflow, fragments/links, no scripts/forms, blocked external requests; selected screenshots and synthetic studio workflow, incorrect Origin and token. Capture evidence outside Hosting. These are automated structural checks, not visual approval, WCAG certification, or real auth tests.

## Release gates (not cleared)
- R02: authenticated tenant-scoped roles, trusted identity, server-owned approval timestamps, Firestore transactions, immutable audit persistence and tested access rules. Existing owner-session is read-only and is not permission to write.
- R03: production shell, final institutional design, navigation, browser screenshots and manual accessibility review. Candidate shell still minimal.
- R04: twenty short first drafts and one Telugu translation need editorial review; actual founder biography, portrait, consent, claim and source verification, original media and permissions outstanding. Three official authorities pending direct check; one dated sample expires and requires revalidation. No source freshness automation.
- R05: no public DAL routes/sitemap; candidate planner remains in-memory. Full route manifest, security/CSP, search artifact, canonical/hreflang and duplicate intent verification required before release.
- R06: no live GA4 tags or consent integration, CRM attribution, GSC reporting or deployment. Distinguish guidance clicks from enquiries; real aggregate exporter required.
- DAL06 hold must stay active. No owner authorization to publish or deploy. No actual personal data, real credentials or real media in this rehearsal.

## Commands
node --test tests/admissions-dal*.test.mjs
node scripts/build-admissions-dal01-preview.mjs
# With existing pinned Playwright and Chromium installed:
node scripts/verify-admissions-dal-r01.mjs

Status: fixes committed; exact-head browser and full CI results must be checked. A digest is a consistency check, not a cryptographic authorization or proof of consent.
