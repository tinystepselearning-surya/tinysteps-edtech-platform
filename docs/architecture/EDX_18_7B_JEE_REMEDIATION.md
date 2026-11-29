# EDX 18.7B.1 — Targeted academic quality remediation

Base: verified Phase 18.7 commit 0a07ff995e7d6f96b6d63c373caef3072b16ebca (CI 46238375304). Follow the ten-item audit register. This is a first correction batch, not comprehensive faculty certification.

## Implemented
- All 54 questions in fifth, sixth and seventh academic batches, plus q-matter-wave-momentum, q-refraction-critical-angle and q-bridge-resistance-observation: 57 re-derived answers (39 numerical, 18 MCQ), expanded solutions and 72 revised option explanations. Readback confirms keys, choice IDs and texts, concepts, titles, difficulties and provenance unchanged. Sixteen stems clarified or varied. No lessons or questions added/deleted.
- Rework the repeated Physics matter-wave question into a nonrelativistic kinetic-energy-to-momentum-to-wavelength problem, preserving its original correct choice. The Chemistry item stays unchanged. This is targeted semantic diversification, not an equivalence-family engine.
- Correct three canonical formula entries (Q/K reaction direction, nonobtuse spatial angle, approximate molecular dipole model), preserving formula IDs so recall cards inherit changes.
- Normalize Argand principal argument to (-180,180] including signed zero. Zero complex number remains undefined.
- Add explicit numeric derivations and expected option text, schema checks, rationale/solution screens and signed-zero/condition regression tests; update historical inventory screen expectations (57 fewer flagged solutions). No assessment-engine change.

## Measured impact
Source-record readback: short solutions 255 → 198, flagged MCQs 175 → 157, short option rationales 534 → 472, bare Correct rationales 143 → 126. Thresholds are editorial heuristics, not accuracy proof. Three previous nonoverlapping suites cover 111 expected keys; this batch adds 57 distinct keys, for a documented total of 168/459. Additional checks may exist in other tests. AI re-derivation is not human independent faculty approval. Integrated CI and visual checks remain required.

## Remaining
See [machine-readable evidence](evidence/EDX_18_7B_JEE_REMEDIATION.json). All 459 questions remain drafts; no new current-cycle certification. Continue independent review for other questions and options, especially the 198 remaining short solutions and 157 flagged MCQs. Single-question concepts, official atomic syllabus mapping, semantic families and representative mock blueprint remain open. No merge or deployment.
