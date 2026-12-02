export const programmes=['JEE Main','JEE Advanced','TG EAPCET','AP EAPCET'] as const;
export type Programme=typeof programmes[number];
import {completionPhysicsEntry,type CompletionPhysicsLab} from './physics-completion-scenarios.ts';
import {mathScenarios,type MathLab} from './math-scenarios.ts';
import {physicsScenarios,type PhysicsLab} from './physics-scenarios.ts';
import {expansionPhysicsScenarios,type ExpansionPhysicsLab} from './physics-expansion-scenarios.ts';
import {fieldScenarios,type FieldLab} from './field-scenarios.ts';
import {chemistryScenarios,type ChemistryLab} from './chemistry-scenarios.ts';
import {physicalScenarios,type PhysicalLab} from './physical-scenarios.ts';
import {expansionBiologyScenarios} from './biology-expansion-scenarios.ts';
import {neetEntry,type BiologyLab} from './neet-scenarios.ts';
export type ExamLab=CompletionPhysicsLab|ExpansionPhysicsLab|BiologyLab|MathLab|PhysicsLab|FieldLab|ChemistryLab|PhysicalLab|'math'|'physics'|'chemistry'|'friction'|'energy'|'collision'|'circuit';
export type Question={question:string;options:readonly string[];answer:number;explanation:string};
const q=(question:string,options:readonly string[],answer:number,explanation:string):Question=>({question,options,answer,explanation});
export const examPractice:Record<Exclude<Programme,'JEE Main'>,Record<Exclude<ExamLab,BiologyLab|MathLab|PhysicsLab|FieldLab|ChemistryLab|PhysicalLab|ExpansionPhysicsLab|CompletionPhysicsLab>,Question>>={
 'JEE Advanced':{
 math:q('For x² − 4x + c = 0, both distinct real roots must be positive. Which condition on c is necessary and sufficient?',['c < 0','0 < c < 4','c > 4'],1,'The sum is 4, product c must be positive, and Δ = 16 − 4c must be positive. Hence 0 < c < 4.'),
 physics:q('At u = 20 m/s and g = 10 m/s², compare launches at 30° and 60°. What is H₆₀ / H₃₀?',['1','2','3'],2,'H is proportional to sin²θ. The ratio is (3/4)/(1/4) = 3, although both ranges are equal.'),
 chemistry:q('200 mL of 2 M solution is diluted by adding 300 mL water. How many moles remain and what is the final molarity?',['0.4 mol; 0.8 M','1 mol; 2 M','0.4 mol; 2 M'],0,'n = 2 × 0.2 = 0.4 mol. Final volume = 0.5 L, so C = 0.4/0.5 = 0.8 M.'),
 friction:q('A 40 N force is applied to the 4 kg block for 2 s after breakaway. How much work does kinetic friction do?',['−168 J','−56 J','168 J'],0,'a = (40−12)/4 = 7 m/s²; s = ½ × 7 × 4 = 14 m. Friction acts opposite displacement, so W = −12 × 14 = −168 J.'),
 energy:q('A 3 kg block starts at height 4 m and reaches height 1 m on a frictionless ramp (g = 10). What is its kinetic energy?',['30 J','90 J','120 J'],1,'The drop in gravitational potential energy is 3 × 10 × (4−1) = 90 J, all converted to kinetic energy.'),
 collision:q('Two 2 kg carts approach at +4 and −2 m/s. If e = 0.5, what are the final velocities?',['−0.5, +2.5 m/s','+1, +1 m/s','−2, +4 m/s'],0,'Momentum gives v₁ + v₂ = 2. Restitution gives v₂ − v₁ = 3. Thus v₁ = −0.5 and v₂ = 2.5 m/s.'),
 circuit:q('A 6 Ω and a 3 Ω resistor are connected across 12 V. What is the ratio of source power in parallel to series?',['2','4.5','9'],1,'Rseries = 9 Ω, Rparallel = 2 Ω. At fixed voltage P = V²/R, so Pparallel/Pseries = 9/2 = 4.5.')
 },
 'TG EAPCET':{
 math:q('The discriminant of 2x² − 4x + 2 = 0 is:',['0','4','16'],0,'Δ = (−4)² − 4 × 2 × 2 = 0; the roots coincide.'),
 physics:q('A projectile is launched at 20 m/s at 30° (g = 10). Its time of flight is:',['1 s','2 s','4 s'],1,'T = 2u sinθ/g = 2 × 20 × 0.5/10 = 2 s.'),
 chemistry:q('100 mL of 2 M solution is diluted to 400 mL. The final molarity is:',['0.25 M','0.5 M','1 M'],1,'C₂ = C₁V₁/V₂ = 2 × 100/400 = 0.5 M.'),
 friction:q('A 16 N horizontal force acts on a resting block with static friction limit 20 N. The actual friction is:',['12 N','16 N','20 N'],1,'Static friction balances the applied force until its limiting value, so it is 16 N.'),
 energy:q('A 2 kg block is at a height of 3 m (g = 10). Its gravitational potential energy is:',['15 J','30 J','60 J'],2,'U = mgh = 2 × 10 × 3 = 60 J.'),
 collision:q('A 3 kg cart moves at 2 m/s. Its linear momentum is:',['1.5 kg·m/s','5 kg·m/s','6 kg·m/s'],2,'p = mv = 3 × 2 = 6 kg·m/s.'),
 circuit:q('A 6 Ω resistor and a 2 Ω resistor are in series. Their equivalent resistance is:',['1.5 Ω','4 Ω','8 Ω'],2,'Series resistances add: 6 + 2 = 8 Ω.')
 },
 'AP EAPCET':{
 math:q('What is the sum of the roots of x² − 6x + 5 = 0?',['−6','5','6'],2,'The sum of roots is −b/a = 6. Set b = −6 and c = 5 to verify roots 1 and 5.'),
 physics:q('A projectile is launched at 20 m/s at 45° on level ground (g = 10). Its range is:',['20 m','40 m','80 m'],1,'R = u² sin(2θ)/g = 400 × 1/10 = 40 m.'),
 chemistry:q('How many moles of solute are present in 200 mL of a 1.5 M solution?',['0.3 mol','0.75 mol','3 mol'],0,'n = CV = 1.5 × 0.2 = 0.3 mol.'),
 friction:q('After breakaway, a 32 N force acts on a 4 kg block with kinetic friction 12 N. Its acceleration is:',['3 m/s²','5 m/s²','8 m/s²'],1,'a = (32−12)/4 = 5 m/s².'),
 energy:q('A block starts from rest at height 2 m and slides without friction (g = 10). Its bottom speed is:',['√20 m/s','√40 m/s','20 m/s'],1,'v = √(2gh) = √40 m/s.'),
 collision:q('A 2 kg cart moving at 4 m/s sticks to a stationary 2 kg cart. Their common velocity is:',['1 m/s','2 m/s','4 m/s'],1,'Conservation of momentum gives (2 × 4)/(2+2) = 2 m/s.'),
 circuit:q('A 6 Ω and a 12 Ω resistor are in parallel across 12 V. What is the total current?',['1 A','2 A','3 A'],2,'I₁ = 12/6 = 2 A and I₂ = 12/12 = 1 A; total = 3 A.')
 }
};
export function practiceFor(programme:Programme,lab:ExamLab,base:Question):Question{if(lab==='wave-interference'||lab==='diode-iv')return completionPhysicsEntry(programme,lab)?.question??base;if(Object.prototype.hasOwnProperty.call(expansionBiologyScenarios,lab))return neetEntry(lab)?.question??base;if(['cell-structure','membrane-transport','mitosis','meiosis','mendelian-genetics','circulation','respiration','digestion','excretion','neural-coordination','photosynthesis','transpiration','plant-transport','population-ecology','natural-selection'].includes(lab))return neetEntry(lab)?.question??base;if(lab in expansionPhysicsScenarios[programme])return expansionPhysicsScenarios[programme][lab as ExpansionPhysicsLab].question;if(lab in physicalScenarios[programme])return physicalScenarios[programme][lab as PhysicalLab].question;if(lab in chemistryScenarios[programme])return chemistryScenarios[programme][lab as ChemistryLab].question;if(lab in fieldScenarios[programme])return fieldScenarios[programme][lab as FieldLab].question;if(lab in physicsScenarios[programme])return physicsScenarios[programme][lab as PhysicsLab].question;if(lab in mathScenarios[programme])return mathScenarios[programme][lab as MathLab].question;return programme==='JEE Main'?base:examPractice[programme][lab as Exclude<ExamLab,BiologyLab|MathLab|PhysicsLab|FieldLab|ChemistryLab|PhysicalLab|ExpansionPhysicsLab|CompletionPhysicsLab>];}
