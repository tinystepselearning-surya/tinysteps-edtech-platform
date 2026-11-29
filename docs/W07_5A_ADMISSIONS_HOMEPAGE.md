# W07.5A admissions homepage candidate

Development branch only. Asset commit 2916fc0f0e3855cdeedb01861f14c48c97410acd. The base monorepo contains only a foundation admissions screen, not the deployed Sri Raama microsite. This candidate implements the React root homepage and must not replace the current live build until the complete institutional route inventory, admin integration and release source have been reconciled. The Sri Raama link points to the intended production /sri-rama/ route; availability has not been certified. Cards and hero use illustrative imagery, not actual student or campus photographs. The original logo is not yet integrated.

CSS/SVG motion and a single static photographic scene are implemented; there is no independent foreground mask or natural facial animation. The experimental video is excluded. The preview maintains noindex, CSP, no network/data collection, no cloud SDK and no deployment. The release asset exception is exact and division-specific.

Local: npm ci --ignore-scripts; npm test; npm run build; npm run dev:admissions. Review http://127.0.0.1:4174/. CI checks the emulator at desktop and mobile sizes, the two hero CTAs, three ecosystem card destinations, absence of the redundant hero pathway selector, navigation and motion toggle, WebP responses, no-JS and network isolation. Do not deploy or merge without explicit approval and source reconciliation.

Owner-directed refinement: removed the hero pathway selector entirely. Explore our programmes leads to the three ecosystem cards; Discover partnerships leads to the partner section. The cinematic scene and motion controls remain intact.

W07.5B: moved motion control to footer, retains continuous hero animation and OS reduced-motion support. Added programme topic tags, learning principles and four visible, native HTML FAQ disclosures. Added browser assertions for the clean hero, footer preference, device reduced-motion and FAQ interaction. No new routes, assets, dependencies or publication changes.
