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
