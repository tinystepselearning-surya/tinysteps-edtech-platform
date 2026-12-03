// DAL-R10E: editorial desk review and distinct search-intent hypotheses, not faculty approval or keyword measurements.
export const reviewedOn='2026-12-03';
export const intentReview=Object.freeze({
  "weekly-error-review": {
    "query": "JEE practice error log and weekly review",
    "purpose": "Diagnose mistakes across regular practice, not full-mock strategy.",
    "academicNote": "Recompute 6/2 = 3 and 8/4 = 2; corrected dimensional reasoning; translation updated.",
    "overlap": "mock-test-feedback",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "spaced-revision-plan": {
    "query": "Intermediate spaced revision timetable",
    "purpose": "Plan delayed revisits across a term, not an entire two-year roadmap.",
    "academicNote": "Function values and inverse tasks checked: 7, 5, 4; intervals illustrative.",
    "overlap": "two-year-jee-learning-roadmap",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "biology-active-recall": {
    "query": "NEET Biology active recall and diagram revision",
    "purpose": "Reconstruct and explain biological relationships rather than a generic revision plan.",
    "academicNote": "Expanded circulation pathway with valves and vessels; arteries defined by direction.",
    "overlap": "chemistry-revision-three-types",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "board-and-entrance-study-plan": {
    "query": "Balance Intermediate board exams and entrance preparation",
    "purpose": "Share conceptual preparation while separating written and objective formats.",
    "academicNote": "Quadratic roots and distractors checked; not an official marking scheme.",
    "overlap": "written-answer-practice",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "curriculum-coverage-tracker": {
    "query": "Intermediate syllabus coverage and learning tracker",
    "purpose": "Record evidence of independent learning instead of a study timetable.",
    "academicNote": "Perpendicular components yield magnitudes 5 and 13; no invented mastery score.",
    "overlap": "academic-progress-beyond-marks",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "written-answer-practice": {
    "query": "Intermediate written answer practice and solution steps",
    "purpose": "Explain written reasoning, not entrance MCQ strategy.",
    "academicNote": "Density results 3 g/cm³ in both cases; resource explicitly supports unit reasoning only.",
    "overlap": "board-and-entrance-study-plan",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "two-year-jee-learning-roadmap": {
    "query": "Two year JEE preparation roadmap",
    "purpose": "Sequence prerequisites, independent practice and cumulative review across the preparation period.",
    "academicNote": "Velocity-time graph areas 20, 12 and 12 m; constant acceleration stated.",
    "overlap": "spaced-revision-plan",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "worked-examples-to-independent-solving": {
    "query": "JEE worked examples to independent problem solving",
    "purpose": "Fade support within a problem-learning sequence rather than mixing topics.",
    "academicNote": "Constant acceleration results 14 and 2 m/s; signed direction stated.",
    "overlap": "mixed-mathematics-practice",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "mixed-mathematics-practice": {
    "query": "JEE mixed maths practice method selection",
    "purpose": "Contrast methods after focused learning, rather than a generic problem-solving plan.",
    "academicNote": "Quadratic roots 2,3 and 3,4; progression explicitly assumed geometric; 48 and 135.",
    "overlap": "worked-examples-to-independent-solving",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "physics-concept-to-calculation": {
    "query": "NEET Physics concepts and numerical problem solving",
    "purpose": "Build a physical model, convert units and reason from equations.",
    "academicNote": "Replaced repeated resistor example: 250 mA=0.250 A, 24 Ω, 0.500 A, 30 Ω; potential difference clarified.",
    "overlap": "worked-examples-to-independent-solving",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "chemistry-revision-three-types": {
    "query": "NEET Chemistry revision facts calculations reasoning",
    "purpose": "Select different practice methods for different chemistry learning goals.",
    "academicNote": "Water molar mass approximation explicit; 18/18=1 and 36/18=2 mol; AP lab shared concept only.",
    "overlap": "biology-active-recall",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "eapcet-topic-practice": {
    "query": "TG AP EAPCET topic wise practice strategy",
    "purpose": "Choose and vary studied topics, keeping state scope separate.",
    "academicNote": "Ohmic resistor voltages 8 V and 15 V; verify state syllabus independently.",
    "overlap": "mock-test-feedback",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "mock-test-feedback": {
    "query": "EAPCET mock test error analysis",
    "purpose": "Analyse completed test attempts and prioritise follow-up, not daily topic selection.",
    "academicNote": "6+2+2=10, guessed correct included within six; no predicted rank.",
    "overlap": "weekly-error-review",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "accuracy-before-speed": {
    "query": "EAPCET speed and accuracy practice",
    "purpose": "Develop reliable methods before adding time pressure.",
    "academicNote": "15% of 240=36 and of 360=54; labelled foundational not exam benchmark.",
    "overlap": "eapcet-topic-practice",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "exploring-mpc-bipc-pathways": {
    "query": "How to choose MPC or BiPC after school",
    "purpose": "Compare subject learning and interests before course or seat selection.",
    "academicNote": "Fictional scenario; official eligibility remains separate; no stream guarantees.",
    "overlap": "engineering-seat-choice-framework",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "engineering-seat-choice-framework": {
    "query": "Compare engineering college admission preferences",
    "purpose": "Compare documented programmes, costs and preferences before counselling decisions.",
    "academicNote": "Fictional comparison, no seat forecast; verify current counselling authority.",
    "overlap": "medical-admission-decision-framework",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "medical-admission-decision-framework": {
    "query": "Medical admission planning NEET counselling requirements",
    "purpose": "Separate profession fit from exam and counselling evidence.",
    "academicNote": "Named NTA, MCC within scope, and relevant state authority; no eligibility or seat claims.",
    "overlap": "engineering-seat-choice-framework",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "weekly-parent-student-conversation": {
    "query": "How parents talk to teenagers about studies",
    "purpose": "Conduct a constructive weekly conversation, not an academic progress measurement system.",
    "academicNote": "Fictional discussion preserves student agency and teacher support.",
    "overlap": "academic-progress-beyond-marks",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "academic-progress-beyond-marks": {
    "query": "How parents assess academic progress beyond marks",
    "purpose": "Compare actual work with support and feedback, not provider selection.",
    "academicNote": "Quadratic factors (x−3)(x−4) and roots checked; no mastery claim.",
    "overlap": "curriculum-coverage-tracker",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  },
  "choosing-study-support": {
    "query": "How parents choose academic coaching and study support",
    "purpose": "Evaluate teaching, feedback and independence, not college or subject choice.",
    "academicNote": "Equation examples now have distinct results x=4 and x=5; Class 6–7 only.",
    "overlap": "weekly-parent-student-conversation",
    "measuredVolume": null,
    "searchDemandVerified": false,
    "facultyApproved": false
  }
});
