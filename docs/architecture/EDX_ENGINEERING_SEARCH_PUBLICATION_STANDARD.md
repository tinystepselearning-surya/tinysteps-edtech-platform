# EDX — Permanent engineering and search publication standard (R12)

Applies to every future Academy and Admissions increment, whether created by a developer or AI agent. Root AGENTS.md points here. Machine-readable crawler and publication settings: infrastructure/search/publication-policy.json.

## Publication lifecycle

1. Define route intent and audience, origin, canonical path, programme/campus and whether publicly indexable, held/noindex, or private/authenticated. Register it in the applicable existing public route catalogue. Do not create competing route or sitemap systems.
2. Build accurate substantive content, with differentiated page intent, answer-first explanations, meaningful examples, source evidence and truthful structured data. Avoid duplicated templates that merely swap a location or keyword. Academic publication requires age/grade relevance, correct syllabus and assessment content, explicit year and approval status; institutional achievements require approved aggregate evidence. Do not expose named student data or unapproved fees.
3. Use server-rendered/prerendered content for discovery pages; ensure unique title/description, one H1, canonical, meaningful internal linking and accessible responsive layout. Use accurate schema where applicable; JSON-LD is not a ranking guarantee. Interactive tools can remain noindex without reducing their usability.
4. Build final public Hosting artifacts through the existing unified release paths. Sitemaps contain only approved canonical URLs. Preserve noindex for held routes and authentication for private pages. Preview builds remain isolated. Existing strict security, privacy, IAM, CSP and release tests remain mandatory.
5. Run exact-head CI, compare against latest main, preserve all parallel changes, review artifact hashes, route counts, content and browser evidence. The shared search acceptance is executed by both Hosting workflows and applies to final artifacts. Broad source-path triggers include shared packages, content, infrastructure, scripts and tests. A new or renamed release workflow must preserve the shared gate.
6. Only an owner-approved exact production artifact may be deployed; verify correct Firebase target and live HTTP 200, sitemap/robots hashes, canonical and index restrictions. Run owner-local post-deployment search audit and approved IndexNow invocation. Retain per-host accepted notification baselines and inspect Google/Bing webmaster processing. Sitemap discovery and accepted IndexNow notification do not guarantee indexation, rankings or AI citations.

## Acceptance matrix

| Control | Enforcement |
|---|---|
| Sitemap URL structure, host, duplicates, canonicals, private-route exclusion | Blocking automated final-artifact gate |
| All manifest HTML routes outside sitemap | Blocking noindex and hash verification |
| Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot | Blocking robots policy checks on eligible paths |
| ChatGPT-User, Claude-User, Perplexity-User | Advisory robots compatibility checks enforced as site policy; actual user-triggered fetch behavior varies by provider |
| Nonempty title, description, exactly one H1 and visible static text | Blocking structural checks |
| Duplicate normalized title/description and missing structured data | Report for human review; no silent publication of unresolved newly introduced issues |
| JSON-LD syntax when present | Blocking structural check; semantic truth and relevance require review |
| AEO/GEO, academic quality, source accuracy, content intent and internal links | Review evidence plus existing programme-specific gates; not automatically proven by markup |
| Mobile, accessibility, security and performance | Existing applicable browser and security gates plus manual review; do not claim unmeasured compliance |
| Training crawlers (GPTBot, ClaudeBot, Google-Extended etc.) | Preserve current policy; separate owner decision required |
| Live crawler access | Verify actual production responses; robots simulation alone does not establish bot-IP/WAF reachability |
| Search indexing, AI visibility | Monitor in webmaster tools and independent search audits; no guarantee |

## Governance

PR authors must document publication disposition, source and factual review, new routes/metadata, test evidence, changes in sitemap counts, privacy/security impact, and exact deploy status. Root AGENTS.md and PR template guide future work; neither is a substitute for branch protection. Repository administrators should require the applicable final Hosting workflow checks and EDX verification before main integration. No automation here changes GitHub rulesets or grants production authority. Review crawler vendor documentation when agents change; no blanket permission for unknown training bots. For live and IndexNow procedures see EDX_SEARCH_INFRASTRUCTURE_R09.md.
