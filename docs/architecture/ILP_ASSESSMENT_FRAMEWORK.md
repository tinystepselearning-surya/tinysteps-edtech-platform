# ILP Phase 09A — local concept assessment framework

Reviewed 2026-12-02. Separate from the existing Academy approved-content PracticeEngine, JEE Advanced draft AdvancedSession, and EAPCET/NEET test centres. No changes to those engines or release routes.

## Contract
- Adapter reads existing Predict/Apply/Extend drafts and programme-specific syllabus links. 825 eligible slots across 275 associations; these are not 825 unique or approved questions. Seven core JEE Main prediction questions copied exactly from current UI; no synthetic question filler. Strict four-option single-choice filter exposes only actual four-option questions. Supplementary associations excluded by default; TG provenance provisional.
- Seeded selection balances subject then concept, uses normalized-stem duplicate exclusion, rejects shortage instead of silently shortening the paper. Subject, unit, concept and format filters; 1–60 engine questions and 1–120 minutes. UI offers a bounded subset.
- Fixed local practice marking: Main/NEET +4/-1, TG/AP +1/0, Advanced single +3/-1, multiple +4/-2 and +1 per correct choice with no incorrect choice (strictly below full), numeric +4/0. Blank 0. These are practice settings, NOT official exam-format or marking claims. Existing Academy engines remain untouched.
- Local session pins item snapshots; injected clock, monotonic deadline, answer validation, navigation, clear, review flags, idempotent submission and deadline auto-submit. Learner view omits keys, hints and explanations until review. Client JS contains draft answers; this is not an integrity/security boundary or proctored examination.
- Score, correct/partial/incorrect/blank and subject/concept evidence, answer explanations after submission. No mastery inference, student data, browser persistence, authentication, backend writes, release flag change or publication.
- Browser entry in existing preview Browse laboratories; separate viewport and scrollable assessment workspace. Explicit confirmation to submit/discard. Refresh loses session. Academic review and exact CI/device acceptance required.

## Next
09B: assessment UX and evidence integration, review filters, timing/accessibility and official pattern validation; reconcile three-option legacy questions, numerical conventions, and draft-to-approved question provenance. 09C: approved-content integration and test-centre handoff only after design/academic approval. 10: mastery and adaptive evidence; 11: production readiness and controlled release. Original ILP00–28 master plan and 600 activity target remain separate.
