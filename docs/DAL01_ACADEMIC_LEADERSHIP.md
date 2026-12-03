# DAL01 — Digital Academic Leadership

## Scope

A local-only editorial prototype for Sri Raama Admissions, separate from the frozen legacy and production Hosting release registries. Academic Insights is the navigation label; Digital Academic Leadership is the initiative. Canonical future prefix: /sri-raama/insights/. No public release, personal attribution, new Firebase rules, CMS, production navigation, lead handling or sitemap change in this batch.

## Preview

- Run `node --test tests/admissions-dal01-preview.test.mjs`.
- Run `node scripts/build-admissions-dal01-preview.mjs`.
- Serve `release-evidence/admissions-dal01-preview/site` using a localhost-only static server (e.g. `python3 -m http.server 4181 --bind 127.0.0.1 --directory release-evidence/admissions-dal01-preview/site`).
- Open http://127.0.0.1:4181/sri-raama/insights/.

This builds the hub, leadership placeholder, six topic hubs and one clearly labelled unattributed article draft. All pages are noindex/nofollow/noarchive; robots disallows all crawling and there is no sitemap. The preview is not an access control mechanism and must never be uploaded to Hosting.

## Next batch

1. Confirm founder's preferred display name, designation, approved professional portrait, biography and consent. Existing institutional descriptions are not article approval.
2. Define publication and author records, reviewer roles, attribution and source verification; keep drafts out of public files.
3. Integrate approved editorial pages with the production Admissions layout, internal navigation, exact release file allowlists, sitemap, route manifest, schema, release verification and browser checks as one reviewed change. Do not loosen existing checks.
4. Review original topic clusters against existing discovery guides to avoid duplicated search intent. Add approved articles, with official sources for examination/counselling facts, before enabling indexing.
5. Add editorial CMS, analytics and permissions in later reviewed phases.
