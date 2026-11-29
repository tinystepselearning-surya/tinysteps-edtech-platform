# EDX 22B.7 — AP EAPCET student experience (internal review only)

## Baseline and scope
22B.6 commit c15be76c0a9abc4e587ee438413e538da9eeed20, CI 46237707473 succeeded. Continue dev/edx-22b-ap-eapcet and draft PR 46. Existing Academy review/public apps and release allowlists remain unchanged. Separate Vite app apps/ap-eapcet-review uses shared Academy design tokens and the committed AP resource, bank, revision and mock modules. No public route registration, public SEO, deployment, authentication, billing or database changes.

## Review experience
Six hash-addressable views (overview, chapters, revision, questions, mock, performance), Engineering and Agriculture/Pharmacy stream selector. Programme overview reads real scoped inventory and historical source links. Searchable chapter explorer lists all eligible historical headings, clusters, AP draft lessons where available, formula references and unapproved shared-resource counts. Revision centre offers filtered reference cards and two derived recall cards per heading; known/review ratings exist only during that view. Question bank offers subject/chapter/difficulty/text filtering, pagination, worked solutions and scoped local practice; completed practice feeds scored evidence into adaptive recommendations. Mock centre consumes the same reproducible pair of independent papers per stream. Browser interval and visibility-change events call existing session logic, with navigation, palette, answer clearing, flags, manual submission and deadline submission. Active mock blocks in-app view and stream switches; refresh/exit may lose the session. Local result dashboard renders actual scores, accuracy, completion, timing, subject/chapter/concept/difficulty breakdown, worked solution review and revision priorities. No fabricated student scores. Review session and attempt history are in memory only.

## Visual and accessibility direction
Navy, teal and restrained gold using existing Academy tokens, responsive header/nav, grids, mobile stacking, no wide data tables, focus-visible outlines, labelled controls and reduced-motion support. JSX is isolated JavaScript, not covered by TypeScript's existing TSX-only include; Vite compilation is tested explicitly. No browser/phone screenshots, automated DOM interaction, accessibility conformance or visual regression claims yet. Review build bundles local draft keys and is not a secure exam-delivery service. Wall-clock timer is caller-driven and local, not a trusted server clock. Use localhost only; noindex/robots are crawler instructions, not access control.

## Commands
From the repository root on the review branch after npm ci:
```sh
npm run dev:ap-eapcet-review
npm run build:ap-eapcet-review
npm run preview:ap-eapcet-review
```
Dev/preview use 127.0.0.1:4177, strict port. Build output apps/ap-eapcet-review/dist is not a release target. Five regression tests cover actual inventory, chapter/adaptive wiring, session-to-revision evidence, hash route and noindex contract, and isolated Vite build in temporary output; integrated CI pending. No merge or deployment authorized.

## Next
22B.8: public route and content eligibility planning, metadata/structured data, internal links and sitemap rules for eligible static pages; keep current review experience noindex and academic/publication holds intact. 2027 official syllabus, exhaustive clause mapping, faculty review, semantic duplicate checks, responsive browser validation and secure public student delivery remain pending.
