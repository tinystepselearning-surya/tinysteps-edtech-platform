# Phase 14.8 — Public release candidate

Owner approval: the owner explicitly confirmed no faculty validation or independent review workflow is required for now and approved release of the built academic resources. Phase 14.7 is deferred, not a production gate. This is a business authorization, not faculty certification. Current-cycle syllabus completeness remains unverified; label the original learning resources against the historical 2026 Paper 1 reference and link current official NTA documents.

## Release boundary

Separate public entry, build output and exact route allowlist: all historical chapter, subject, concept and solved-problem pages plus student learning, practice, question bank, daily practice, timed test, revision, concept explorer and session performance. Home/JEE/about/study guides use factual public learning copy. Exclude four internal review routes and five planned/unverified institutional programme pages (live, NEET, foundation, results, counselling). No registration, real student accounts, data collection, paid enrolment, protected exam, rank prediction or database. The current assessment engine intentionally runs locally with answers in the client bundle; suitable for self-practice, not secure high-stakes testing. No new dependencies. The original review bundle remains separate and non-indexable; no route fallback or rewrite.

Public content pages have static HTML, title, description, canonical, index/follow and truthful WebPage/BreadcrumbList schema where applicable; session tools noindex/follow and excluded from sitemap. Public robots permits crawling but disallows /review/. Hosting uses security headers and no outbound connection. The configured canonical domain and hosting target are taken from existing infrastructure/targets.json. The existing Academy hosting site currently serves preview material; promotion replaces its current Hosting release, so confirm actual domain mapping, project/site, release history and rollback before deploying.

## Promotion and rollback

1. Verify exact candidate CI passes (all existing tests and public build/hosting emulator checks); no deployment in CI. Retain build and hosting evidence.
2. On the authenticated machine, verify `firebase hosting:sites:list --project tiny-steps-academy-7a886`; verify the intended custom domain is attached to the Academy site in Firebase console and record current Hosting release/version for rollback. Confirm that replacing the current preview on this site is intended. Never use an admissions or English-learning project.
3. On a clean checkout at the verified SHA with Node 22.22.1, run `npm ci --ignore-scripts --no-fund --no-audit`, `npm test`, `npm run build:academy-public`. Verify the build manifest and exact target. Deploy first to a temporary Hosting preview channel using the public config if desired; public canonical still points at the intended domain.
4. After the release target is confirmed and technical verification passes, authenticated deployment command: `firebase deploy --only hosting --project tiny-steps-academy-7a886 --config firebase.academy-public.json`. Verify live HTTP status, headers, canonical, sitemap, real 404 and student journey before submitting sitemap in Search Console.
5. If verification fails, use Firebase Hosting release history to roll back to the recorded version. No Firestore, Authentication, Storage, Functions or admissions configuration changes. Review can continue via a distinct temporary channel or site; do not deploy the review bundle to the public site after promotion.

The GitHub connector can commit and inspect CI but cannot authenticate to Firebase or independently confirm the current Hosting site/domain mapping or rollback version. No production deployment claimed. 
