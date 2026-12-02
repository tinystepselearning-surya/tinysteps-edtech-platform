// DAL-R10A: original editorial pilot, never an exam-frequency or publication claim.
import {expansion} from './admissions-dal-r10b-content.mjs';
const origin='https://academy.tinystepslearning.com';
const pilot={
 'worked-examples-to-independent-solving':{
  example:['Worked example: from model to independent motion problem','A cyclist has initial velocity 2 m/s and constant acceleration 3 m/s² along a straight line for 4 s. Choose v = u + at because time, initial velocity and constant acceleration are known. Substituting gives v = 2 + 3 × 4 = 14 m/s. Check units: acceleration times time has units of velocity. Now solve independently with u = 5 m/s, a = −1 m/s² and t = 3 s, using the same positive direction. The answer is 2 m/s; the negative acceleration reduces velocity here. If acceleration varies, the constant-acceleration formula cannot be applied without further information.'],
  questions:[
   ['Why should I identify the model before choosing a formula?','The model specifies the assumptions that make a relationship valid; matching symbols alone is insufficient.'],
   ['What should I write before substituting values?','Identify the known quantities, units, reference direction, unknown and applicable relationship.'],
   ['How can I study a worked solution actively?','Cover a step, predict it, explain why it follows and then compare with the model.'],
   ['How do I move from a model to a fresh question?','Change one given value or unknown and solve without consulting the original steps.'],
   ['What if I cannot choose an equation?','Return to the model and identify which relationship connects the known quantities to the unknown.'],
   ['What does negative acceleration mean?','It points opposite the chosen positive direction; it does not always mean speed decreases.'],
   ['Why is dimensional checking useful?','It can reveal inconsistent units or equations, although correct dimensions alone do not prove an answer.'],
   ['When should I remove hints?','When you can explain the step and reproduce it independently, try a new question with less support.'],
   ['How can I test whether the method transfers?','Try a changed-condition question and explain which original assumptions still hold.']
  ],
  resources:[['/jee-main/physics/kinematics/','Kinematics: model and practice','Use the motion relationships to attempt a fresh constant-acceleration problem.'],['/jee-main/question-bank/','JEE Main question bank','Choose an unfamiliar question and check your reasoning independently.']]
 },
 'mixed-mathematics-practice':{
  example:['Worked comparison: quadratic equation or geometric sequence?','For x² − 5x + 6 = 0, seek two numbers with product 6 and sum 5. Factor as (x − 2)(x − 3) = 0, giving x = 2 or x = 3. For the sequence 3, 6, 12, 24, the ratio of consecutive terms is 2, so the fifth term is 48. These tasks require different decisions: an equation asks for values satisfying an equality; a sequence asks for a pattern across indexed terms. Try x² − 7x + 12 = 0 and the sequence 5, 15, 45 independently. Answers: x = 3 or 4; next term 135.'],
  questions:[
   ['How do I distinguish a quadratic equation from a geometric sequence?','An equation seeks values satisfying an equality; a geometric sequence has a constant multiplier between successive terms.'],
   ['When is factoring a useful first method?','When a quadratic can be readily expressed as a product of linear factors; otherwise consider a general method.'],
   ['How can I check roots after factoring?','Substitute each root into the original equation and confirm the equality.'],
   ['What makes a sequence geometric?','Each term after the first equals the previous term multiplied by a fixed ratio.'],
   ['Does seeing a familiar symbol tell me the method?','No. Read the structure, conditions and requested quantity before choosing the method.'],
   ['How should I organise a mixed set?','Combine already taught problem types without chapter labels and record a reason for each method.'],
   ['What is a method-selection mistake?','Choosing an inappropriate technique even if the subsequent arithmetic is performed correctly.'],
   ['What if I repeatedly confuse two methods?','Contrast their defining features using focused examples before returning to a mixed set.'],
   ['When should I introduce a timer?','After you can choose and execute methods accurately enough for timing feedback to be useful.']
  ],
  resources:[['/jee-main/mathematics/complex-numbers-quadratics/','Quadratic equations','Practise checking roots and selecting a solution method.'],['/jee-main/mathematics/sequences-series/','Sequences and series','Contrast arithmetic and geometric patterns before mixing question types.']]
 },
 'physics-concept-to-calculation':{
  example:['Worked example: what changes when resistance changes?','Consider a single ohmic resistor at constant temperature connected to an ideal 12 V source. With R = 6 Ω, Ohm’s law gives I = V/R = 12/6 = 2 A. If R changes to 3 Ω while the source voltage remains 12 V, I = 4 A. The smaller resistance permits greater current under these assumptions. Try a new case: a 9 V source and a 3 Ω ohmic resistor give 3 A. Do not apply this single-resistor calculation to an arbitrary network without first finding the appropriate voltage and equivalent resistance.'],
  questions:[
   ['What should I draw before solving a circuit problem?','Sketch the components and connections, then mark the source and unknown quantities.'],
   ['When does Ohm’s law describe a resistor?','For an ohmic resistor under constant physical conditions, voltage is proportional to current.'],
   ['What is the difference between voltage and current?','Voltage is energy transferred per unit charge; current is the rate of flow of charge.'],
   ['What happens to current if resistance doubles at fixed voltage?','For an ohmic resistor, current halves because I = V/R.'],
   ['Why should I convert milliamperes to amperes?','Using consistent SI units prevents a factor-of-1000 error when combining volts, amperes and ohms.'],
   ['Can I use the source voltage for every resistor?','Not always. Determine the connections and potential difference across the individual resistor.'],
   ['How do I distinguish a conceptual mistake from arithmetic?','Check the diagram and chosen relationship first, then inspect substitutions, rearrangement and units.'],
   ['What does a sensible answer check look like?','Check units, sign, magnitude and whether the result follows the expected physical trend.'],
   ['How can I practise independently after studying a circuit solution?','Change one condition, predict the trend, calculate the result and compare it with your prediction.']
  ],
  resources:[['/jee-main/physics/current-electricity/','Current electricity — JEE Main learning resource','Use this for shared circuit concepts only; it is not a NEET syllabus or coverage claim.']]
 }
};
export const pilotSlugs=Object.freeze(Object.keys(pilot));
const allAcademic={...pilot,...expansion};
export const academicSlugs=Object.freeze(Object.keys(allAcademic));
export function enrichAcademicDraft(d){
 const item=allAcademic[d.slug];return item?{...d,sections:[...d.sections,[...item.example]]}:d;
}
export function enrichAcademicEvidence(entries){
 return Object.fromEntries(Object.entries(entries).map(([slug,e])=>{
  const item=allAcademic[slug];if(!item)return [slug,e];
  const questions=[...e.questions,...item.questions.map(([q,a])=>({q,a}))];
  if(questions.length!==10||new Set(questions.map(q=>q.q.trim().toLowerCase())).size!==10)throw Error('Invalid R10 student question set: '+slug);
  return [slug,{...e,questions}];
 }));
}
// Fixed, source-reviewed public-route candidates; preview only until link approval/persistence is designed.
export function academicPreviewResources(d){
 return (pilot[d.slug]?.resources||[]).map(([path,label,reason])=>({url:origin+path,path,label,reason}));
}
