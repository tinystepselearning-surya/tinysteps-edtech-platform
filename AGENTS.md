# Tiny Steps EdTech Platform — permanent engineering instructions

Scope: entire Academy and Admissions monorepo, including all human and AI-assisted development. Read [Engineering and Search Publication Standard](docs/architecture/EDX_ENGINEERING_SEARCH_PUBLICATION_STANDARD.md) before changing public routes, content, UI, release automation or security.

## Non-negotiable rules
- Inspect actual source, latest main, parallel integration streams, release manifests and CI; preserve existing functionality and production security. Do not independently deploy programme-specific builds or touch the separate English platform.
- Keep Academy and Admissions origins, hosting targets, data, permissions and search state independent. Coordinate Academy through the unified release and Admissions through its integrated release.
- Every new public route must have an explicit publication disposition. Use the existing route registries, canonical metadata and generated sitemap/robots; never hand-maintain a competing sitemap. Hold unreviewed, thin, duplicate or private pages out of indexing.
- For every eligible page, provide unique intent-specific title/description, one clear H1, meaningful server-rendered content, canonical URL, contextual internal links and truthful structured data when applicable. Design answer-first and citation-friendly content without keyword stuffing or invented results.
- Preserve Googlebot, Bingbot and approved AI search/retrieval access on eligible pages; do not conflate search/retrieval with model training. Do not change training crawler policy without explicit owner approval.
- Review academic facts, sources, exam-year validity, claims, assessment answers and syllabus evidence; never invent verification, results or fees. Admissions public fee details remain undisclosed unless separately authorized.
- Respect mobile usability, accessibility, performance, privacy, authentication, authorization and least privilege. noindex/robots are not authentication. Never commit credentials or personal/student data.
- Run unit tests, typecheck, applicable production builds, final search artifact validation and existing browser/security acceptance. Do not bypass failed tests, weaken CSP, broaden indexability, or replace academic scope to make CI green. Update evidence and acceptance tests when approved routes change.
- Report developed, committed, tested, merged and deployed separately; exact-head CI and current main reconciliation required before merge. Deploy only with explicit owner approval and verified target/artifact. Run live search verification and owner-authorized IndexNow after deployment; no notifications from CI or previews.
