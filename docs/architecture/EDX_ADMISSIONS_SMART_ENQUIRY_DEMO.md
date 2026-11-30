# Smart admission inquiry — owner demo

Build an isolated local demo from the existing admissions multi-brand preview:

```bash
npm ci --ignore-scripts
node --test tests/admissions-smart-demo.test.mjs
node scripts/build-admissions-smart-demo.mjs
python3 -m http.server 4174 --bind 127.0.0.1 --directory release-evidence/admissions-smart-demo/site
```

Open http://127.0.0.1:4174/sri-rama/ (stop the server before reusing port 4174).

The demo covers institutional routes including campus, programme and fees pages. Browser autofill can assist with parent name and mobile; the website does not infer a visitor's identity. Student name is optional. Programme and campus defaults are derived from the editorial catalogue; programme buttons and campus dropdown remain editable. Use sample contact details only. The floating WhatsApp icon opens a labelled demo inquiry rather than sending a message. Submission is local validation and confirmation only. No outbound request, personal-data persistence, lead creation, live WhatsApp or production changes. Existing phone/email handoff remains available.

The demo is deliberately generated into a different noindex directory. Do not deploy it or use it as a release artifact. A verified intake endpoint and institution-authorised WhatsApp destination remain separate activation gates.
