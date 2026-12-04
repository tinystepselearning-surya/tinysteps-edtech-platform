# DAL05 — Local academic publishing studio

Run `node scripts/serve-admissions-dal05-studio.mjs` and open http://127.0.0.1:4182/. Node 22; no external dependencies. Stop with Ctrl-C. State is in-memory and resets when stopped. Use only synthetic test material; no confidential or production content. This is a rehearsal: all actors are synthetic and the action determines their role. It is not real authentication, a multi-user CMS or a deployment endpoint.

The interface supports editing titles, summaries and sections, choosing research references, assigning a synthetic author, submitting for review, requesting changes, approving attribution, generating a local publication metadata candidate, reopening, and viewing audit history. Exam scope is supported by the pure workflow contract and tested separately; no exam-fact editing UI yet. An approved article is not made public. There is no connection to Firebase, owner portal, production release, external analytics, search indexing or persistence.

Workflow uses version conflict checks, revision digest binding, distinct review/approval/release actor identities, explicit evidence and attribution confirmation, and revalidation of dated facts before release. The digest is a consistency mechanism, not an authenticated signature or tamper-proof log. The validator cannot verify factual prose, author consent, academic quality or classify exam claims automatically. Those require human review. Loopback server requires exact Host/Origin and per-process CSRF token, uses no-store and a restrictive CSP. Do not expose it through a tunnel or public interface.

Production integration requires verified owner identity and consent, existing authenticated backend role checks, server-owned time, persistent transactions, immutable audit storage, content sanitization, source review, authenticated editorial UI and end-to-end security tests. Existing owner portal is untouched. No production release integration or deployment authorized.

Tests: `node --test tests/admissions-dal0*.test.mjs`. Browser verification remains separate.
