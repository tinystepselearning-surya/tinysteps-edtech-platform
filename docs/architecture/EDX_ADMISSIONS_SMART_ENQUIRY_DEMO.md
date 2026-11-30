# Smart admission inquiry — owner demo

Build an isolated local demo from the existing admissions multi-brand preview:

```bash
npm ci --ignore-scripts
node --test tests/admissions-smart-demo.test.mjs
node scripts/build-admissions-smart-demo.mjs
node scripts/serve-admissions-multibrand.mjs --smart-demo
```

Open http://127.0.0.1:4176/sri-rama/ (stop the server before reusing port 4176).

The demo covers institutional routes including campus, programme and fees pages. Browser autofill can assist with parent name and mobile; the website does not infer a visitor's identity. Parent and optional student names share a two-column row; parent mobile occupies its own row. General pages default to JEE Main & Advanced; programme-specific pages retain their contextual selection. Campus defaults come from the editorial catalogue. Programme buttons use concise labels, and all preferences remain editable. Use sample contact details only. The floating WhatsApp icon opens a labelled demo inquiry rather than sending a message. Submission is local validation and confirmation only. No outbound request, personal-data persistence, lead creation, live WhatsApp or production changes. Existing phone/email handoff remains available.

The demo is deliberately generated into a different noindex directory. Do not deploy it or use it as a release artifact. A verified intake endpoint and institution-authorised WhatsApp destination remain separate activation gates.

## Public Hosting candidate (owner-approved demonstration)

The isolated local output remains nondeployable. The separate informational Hosting release explicitly composes the same demonstration onto all 25 Sri Raama institutional routes, including held routes without changing their noindex policy. The ecosystem homepage and owner portal remain unchanged. Two assets are manifest-hashed; the exact client-script SRI hash is separately allowlisted by institutional CSP, alongside the existing gallery hash. `connect-src 'none'` and `form-action 'none'` remain enforced. No external WhatsApp destination, CRM, storage, analytics, server or Firebase data change. The notice and confirmation clearly state that the inquiry is only a demo and nothing is saved or sent. Actual admissions remain available through existing contact links. Production deployment is a separate owner action after candidate CI and final artifact verification.

Public release route composition follows the canonical `/sri-raama/` migration, including `/sri-raama/programmes/eapcet/`. Internal preview identifiers remain unchanged. The demo manifest and browser checks use migrated public paths.
