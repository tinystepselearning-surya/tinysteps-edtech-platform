# AR05–AR07 — integrated academic knowledge review

The existing /sri-rama/achievements/ is the sole primary academic achievements page. No competing /achievements/records/ landing page. The existing H1, brochure panels, original source links and historical sections stay intact. Approved student-level details are added to that existing page, and distinct nonempty category/year detail pages live beneath it. No duplicated existing brochure counts are calculated as student totals.

The programme selector uses historical institutional attribution and relevant approved categories only. No campus, EAPCET state or online crash-course outcome is inferred. JSON and CollectionPage/ItemList schema candidates use the same allowlisted facts; sidecars are private, outside the review site. No public schema or sitemap yet. No dashboard, credentials or student records in Git.

Local-only integrated review after npm ci: prepare a private approval packet outside the repository (empty records array is safe for a held preview), then run:
`node scripts/build-admissions-academic-integrated-review.mjs /absolute/private-packet.json /absolute/new-private-review`
The command runs the existing certified public builder and verifier before creating an isolated copy outside Git. All review HTML is noindex,nofollow; robots disallows crawling; no sitemap. Never deploy or expose this review site. The canonical production build and current hosting configuration remain unchanged.

Run `node --test tests/admissions-academic-knowledge.test.mjs tests/admissions-academic-distribution.test.mjs`. Actual Firestore read-only export, evidence-bound approvals and production integration with the existing verifier/sitemap must precede publication. Academy cross-domain and commercial integration beyond the existing institutional routes remain held. No live Firestore access or writes.
