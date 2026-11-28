import {additionalVisuals,modelsFor} from './science-models.ts';
export type GuidedExperiment={modelId:typeof additionalVisuals[number]['id'];conceptId:string;prompt:string;experiment:string;options:readonly string[];answer:number;explanation:string;questionIds:readonly string[]};
export const guidedExperiments:readonly GuidedExperiment[]=[
  {
    "modelId": "integral-area",
    "conceptId": "math-curve-area",
    "prompt": "If the upper limit doubles from 1 to 2, by what factor does the area increase?",
    "experiment": "Set upper limit to 1, record the area, then set it to 2.",
    "options": [
      "Two",
      "Four",
      "Eight"
    ],
    "answer": 2,
    "explanation": "The area is b³/3. Doubling b multiplies the area by 2³ = 8.",
    "questionIds": [
      "question-integral-area-lines",
      "question-integral-area-parabola"
    ]
  },
  {
    "modelId": "isothermal",
    "conceptId": "physics-thermo-processes",
    "prompt": "At 4 L, what is the pressure relative to the initial 1 L state?",
    "experiment": "Set final gas volume to 1 L, then 4 L. Compare pressure and work.",
    "options": [
      "One quarter",
      "One half",
      "Four times"
    ],
    "answer": 0,
    "explanation": "For this ideal isothermal model, pV is constant. Quadrupling volume reduces pressure to one quarter; expansion work is positive.",
    "questionIds": [
      "question-thermal-isobaric-work",
      "question-thermal-adiabatic-condition"
    ]
  },
  {
    "modelId": "kinetics",
    "conceptId": "chem-integrated-rate",
    "prompt": "After 20 seconds, which model still has reactant remaining?",
    "experiment": "Set reaction time to 20 seconds and compare both concentrations.",
    "options": [
      "Zero order only",
      "Both at the same concentration",
      "First order only"
    ],
    "answer": 2,
    "explanation": "The zero-order model reaches zero at 20 s. First order retains one quarter after two half-lives.",
    "questionIds": [
      "question-kinetics-zero-order-time",
      "question-kinetics-half-lives"
    ]
  },
  {
    "modelId": "conics",
    "conceptId": "math-conic-forms",
    "prompt": "Which standard conic has eccentricity greater than one?",
    "experiment": "Select ellipse, parabola and hyperbola in turn; compare eccentricities.",
    "options": [
      "Ellipse",
      "Hyperbola",
      "Parabola"
    ],
    "answer": 1,
    "explanation": "The hyperbola has c² = a² + b², hence c/a exceeds one. A parabola has eccentricity one.",
    "questionIds": [
      "q-coordinate-conic"
    ]
  },
  {
    "modelId": "straight-lines",
    "conceptId": "math-straight-lines",
    "prompt": "What is the relationship between slopes 2 and −0.5?",
    "experiment": "Set Line 1 slope to 2 and Line 2 slope to −0.5. Change either intercept.",
    "options": [
      "Parallel",
      "Coincident",
      "Perpendicular"
    ],
    "answer": 2,
    "explanation": "The slope product is −1. Changing intercepts shifts the intersection but does not change perpendicularity.",
    "questionIds": [
      "q-coordinate-normal",
      "q-coordinate-circle-intersection"
    ]
  },
  {
    "modelId": "shm",
    "conceptId": "physics-shm",
    "prompt": "Starting at positive amplitude, what happens after one quarter of the period?",
    "experiment": "Reset oscillator; keep frequency 1 Hz and set time to 0.25 s.",
    "options": [
      "Speed is maximum and acceleration is zero",
      "Speed is zero and acceleration is maximum",
      "Both speed and acceleration are maximum"
    ],
    "answer": 0,
    "explanation": "At equilibrium x = 0, acceleration is zero. The magnitude of velocity reaches Aω; energy is entirely kinetic.",
    "questionIds": [
      "q-shm-angular-frequency",
      "q-shm-phase"
    ]
  },
  {
    "modelId": "waves",
    "conceptId": "physics-traveling-waves",
    "prompt": "For two identical co-propagating waves with phase difference 180°, what is the resultant amplitude?",
    "experiment": "Select Interference, then set phase difference to 180°. Compare the two component curves and their sum.",
    "options": [
      "Twice the individual amplitude",
      "Zero",
      "The individual amplitude"
    ],
    "answer": 1,
    "explanation": "At every position the two displacements have opposite signs and equal magnitude, so their sum is zero.",
    "questionIds": [
      "q-wave-direction",
      "q-wave-beat-harmonic"
    ]
  },
  {
    "modelId": "vsepr",
    "conceptId": "chem-molecular-shape",
    "prompt": "Why does water have a bent molecular shape despite four electron domains?",
    "experiment": "Compare CH₄ and H₂O; enable lone pairs and inspect the domain counts.",
    "options": [
      "Water has only two electron domains",
      "Water has two bonding domains and two lone pairs",
      "All four-domain molecules are linear"
    ],
    "answer": 1,
    "explanation": "Water has tetrahedral electron-domain geometry but only two bonded atoms. The two lone pairs give a bent molecular shape.",
    "questionIds": [
      "question-ammonia-shape",
      "question-carbon-dioxide-polarity"
    ]
  },
  {
    "modelId": "periodic-trends",
    "conceptId": "chem-periodic-trends",
    "prompt": "Which atom has lower first ionisation energy, Be or B?",
    "experiment": "Choose period 2, then compare Be and B and inspect their orbital configurations.",
    "options": [
      "Be",
      "They are equal",
      "B"
    ],
    "answer": 2,
    "explanation": "B loses a 2p electron, which is easier to remove than Be's 2s electron. The general trend has a subshell exception.",
    "questionIds": [
      "question-periodic-ionization-exception",
      "question-periodic-isoelectronic-size"
    ]
  },
  {
    "modelId": "p-block",
    "conceptId": "chem-p-block",
    "prompt": "How many valence electrons does a typical group 17 neutral atom have?",
    "experiment": "Select group 17, inspect the outer configuration and count occupied s and p electrons.",
    "options": [
      "Five",
      "Seven",
      "Eight"
    ],
    "answer": 1,
    "explanation": "The typical outer configuration is ns²np⁵, giving seven valence electrons.",
    "questionIds": [
      "q-pblock-group"
    ]
  }
];
export function experimentsFor(unitId?:string,lessonId?:string){const ids=new Set(modelsFor(unitId,lessonId).map(v=>v.id));return guidedExperiments.filter(x=>ids.has(x.modelId));}
export function evaluateExperiment(experiment:GuidedExperiment,choice:number){if(!Number.isInteger(choice)||choice<0||choice>=experiment.options.length)throw Error('Invalid experiment answer');return {correct:choice===experiment.answer,explanation:experiment.explanation};}
