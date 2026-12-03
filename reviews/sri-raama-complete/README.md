# Sri Raama complete owner review
This branch contains the six-value institutional redesign plus a proposed scholarship presentation. The scholarship source resides outside every generated Hosting public directory. The repository is public: a review branch is not a confidentiality boundary. Do not commit personal or confidential data.
## Local startup
```sh
npm ci
node scripts/build-admissions-multibrand.mjs
node reviews/sri-raama-complete/serve.mjs
```
Open http://127.0.0.1:4176/sri-rama/ . The loopback-only server inserts the review section in memory into relevant Sri Raama pages. Normal preview (node scripts/serve-admissions-multibrand.mjs) does not insert it. No application form, assessment activation, tracking, deployment or automatic publication.
## Publication gate
Do not merge this review branch or promote its proposal before explicit owner and regulatory approval. PR #255 is the independently releasable six-value commercial integration. Once the scholarship programme is approved, develop an explicit production integration and secure intake, review its policy and validate it independently. Do not deploy a local review as the public site.
