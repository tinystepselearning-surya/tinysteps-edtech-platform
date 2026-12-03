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

## Local video manager
Open http://127.0.0.1:4176/surya/videos/ from the owner launcher. The manager saves the reviewed catalogue to ~/.tinysteps/sri-raama-video-review.json (mode 0600; outside Git). Enter actual YouTube publication time with timezone, duration, title, summary, category, permitted page placements and rights confirmation; verify the metadata with YouTube before publication. Mark a record for preview to insert it into selected pages. Each preview record has a dedicated local watch page with draft VideoObject metadata. Thumbnail availability and embeddability must be verified before production. JSON export is for local handoff only. No production authentication, Firebase persistence or public indexing is enabled. Avoid simultaneous edits in multiple tabs.

Local checks: node --test reviews/sri-raama-complete/video-review.test.mjs

## Homepage visual review
The six-value gallery has native horizontal scroll snapping, labelled jump links, keyboard access, responsive cards and optional scroll-driven motion with a reduced-motion fallback. No additional React or animation runtime is required. The six generated illustrative WebP images are now stored in `scripts/admissions-media/sri-raama-values/` and mapped automatically by the owner-review server. A Git pull and server restart is sufficient. If a repository image is missing, the legacy local folder remains a fallback (optional archive installation):
```sh
mkdir -p "$HOME/.tinysteps/sri-raama-value-photos"
unzip -o "$HOME/Downloads/sri-raama-value-photos.zip" -d "$HOME/.tinysteps/sri-raama-value-photos"
```
Restart the review server. It loads the six mapped repository images or local fallbacks. The local owner-review carousel omits the visible illustrative-image caption; the images remain AI-generated representative visuals, not verified campus photographs. Any public use requires separate media review and appropriate disclosure. Without either source the gallery has designed gradient artwork, not broken image URLs. Images are not included in the public Hosting build. Use authentic approved photographs for eventual public media.

## Final homepage acceptance (PDF audit)
Local owner server replaces the text results banner with six approved historical original panels in one compact right-to-left rail. The existing accessible gallery client provides pause, previous/next, drag, keyboard interaction and reduced-motion fallback. Historical NEET panels are not relabelled as confirmed ranks. The three withheld unclear panels remain excluded. Reuse the verified leadership portraits. The search-answer block and office details stay present but collapsed; existing counselling panel remains unchanged. New images needed: six 16:9 lifestyle images only (academic.webp, wellbeing.webp, sports.webp, character.webp, digital.webp, confidence.webp). Do not generate student rank panels or leadership portraits. Real campus photos are preferred for campus profiles, one per campus, as a later optional step. No public Hosting integration is implied by this review-only overlay.
Run: node --test reviews/sri-raama-complete/*.test.mjs
