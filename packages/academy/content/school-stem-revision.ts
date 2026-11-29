import {chapters,links,prerequisites} from './school-stem-curriculum.ts';
import {lessons,pathways,type Lesson} from './school-stem.ts';
import type {MixedPlan,MixedAnswers} from './school-stem-mixed-assessment.ts';
import {evaluateMixedAssessment} from './school-stem-mixed-assessment.ts';
export type RevisionGrade=6|7;
export type RecallRating='again'|'remembered';
export type RecallCard={id:string;lessonId:string;chapterId:string;grade:number;prompt:string;answer:string;explanation:string};
export const recallCards:readonly RecallCard[]=lessons.flatMap(l=>{
 const mapping=links.find(m=>m.lessonId===l.id&&m.kind==='selected-concept');const chapter=chapters.find(c=>c.id===mapping?.chapterId);const q=l.questions[0];
 if(!chapter||!q)return [];
 return [{id:'recall-'+l.id,lessonId:l.id,chapterId:chapter.id,grade:chapter.grade,prompt:q.prompt,answer:q.choices[q.correct],explanation:q.explanation}];
});
export type RevisionPlan={grade:RevisionGrade;chapterIds:readonly string[];lessonIds:readonly string[];prerequisiteIds:readonly string[];cards:readonly RecallCard[]};
export function buildRevisionPlan(grade:RevisionGrade,chapterIds:readonly string[]):RevisionPlan{
 if(grade!==6&&grade!==7)throw Error('Unsupported revision grade');
 if(!chapterIds.length||chapterIds.length>3||new Set(chapterIds).size!==chapterIds.length||chapterIds.some(id=>!chapters.some(c=>c.id===id&&c.grade===grade)))throw Error('Choose one to three chapters in this grade');
 const targets=[...new Set(links.filter(l=>chapterIds.includes(l.chapterId)&&l.kind==='selected-concept').map(l=>l.lessonId))];
 const graph=new Map(prerequisites.map(p=>[p.lessonId,p.requires]));const seen=new Set<string>(),active=new Set<string>(),ordered:string[]=[];
 function visit(id:string){if(active.has(id))throw Error('Revision prerequisite cycle');if(seen.has(id))return;if(!lessons.some(l=>l.id===id))throw Error('Unknown prerequisite');active.add(id);for(const dep of graph.get(id)??[])visit(dep);active.delete(id);seen.add(id);ordered.push(id);}
 for(const id of targets)visit(id);
 return {grade,chapterIds:[...chapterIds],lessonIds:targets,prerequisiteIds:ordered.filter(id=>!targets.includes(id)),cards:ordered.flatMap(id=>recallCards.filter(c=>c.lessonId===id))};
}
export function revisionChaptersFromAttempt(plan:MixedPlan,answers:MixedAnswers){
 const result=evaluateMixedAssessment(plan,answers);
 return [...new Set(result.outcomes.filter(x=>x.status!=='correct').map(x=>x.chapterId))];
}
export function recallQueue(plan:RevisionPlan,ratings:Readonly<Record<string,RecallRating>>){
 for(const [id,rating] of Object.entries(ratings))if(!plan.cards.some(c=>c.id===id)||!['again','remembered'].includes(rating))throw Error('Invalid recall rating');
 return [...plan.cards.filter(c=>ratings[c.id]===undefined),...plan.cards.filter(c=>ratings[c.id]==='again')];
}
export function revisionLessonTitle(id:string){const l=lessons.find(x=>x.id===id);return l?{title:l.title,grade:pathways.find(p=>p.id===l.pathwayId)?.grade}:undefined;}
type Reference={chapterId:string;title:string;rule:string;example:string;condition:string};
export const revisionReferences:readonly Reference[]=[
 {chapterId:'g6-math-2',title:'Angle sums',rule:'Right angle = 90°; straight angle = 180°; full turn = 360°.',example:'180° − 37° = 143°.',condition:'Use the appropriate angle relationship, not arbitrary pairs.'},
 {chapterId:'g6-math-5',title:'Factor pair',rule:'If a × b = n with positive integers, a and b are factors of n.',example:'4 × 9 = 36.',condition:'For an unordered pair, test a up to the square root of n.'},
 {chapterId:'g6-math-6',title:'Rectangle area and perimeter',rule:'Area = length × width; perimeter = 2(length + width).',example:'8 m × 3 m gives 24 m² and perimeter 22 m.',condition:'Use consistent length units; area uses square units.'},
 {chapterId:'g6-math-7',title:'Fraction operations',rule:'Use common denominators for addition; multiply numerators and denominators for products.',example:'1/3 + 1/4 = 7/12; 2/3 × 3/4 = 1/2.',condition:'Denominators nonzero; equivalent fractions preserve the same whole.'},
 {chapterId:'g6-math-10',title:'Signed change',rule:'Change = final − initial; number-line distance = absolute difference.',example:'−2 to 5: change +7, distance 7.',condition:'For a direct move on a number line; a multi-stage path may have greater total distance.'},
 {chapterId:'g6-science-5',title:'Ruler measurement',rule:'Length = ending reading − starting reading.',example:'12.5 cm − 2 cm = 10.5 cm.',condition:'Same calibrated scale; read endpoints without parallax.'},
 {chapterId:'g6-science-7',title:'Temperature difference',rule:'Temperature change = final reading − initial reading.',example:'31°C − 18°C = 13 Celsius degrees.',condition:'Use the same temperature scale.'},
 {chapterId:'g6-science-8',title:'Water states',rule:'Melting: solid to liquid; evaporation: liquid to gas at surface; condensation: gas to liquid; freezing: liquid to solid.',example:'Droplets outside a cold glass can form by condensation.',condition:'Phase change does not imply a change of chemical identity.'},
 {chapterId:'g6-science-11',title:'Storage balance',rule:'New storage = initial + inflow − outflow, when capacity and availability are not exceeded.',example:'80 + 25 − 40 = 65 L.',condition:'Account for overflow and unmet demand when storage is bounded.'},
 {chapterId:'g7-math-1-1',title:'Indian and international number scale',rule:'1 lakh = 100,000; 1 crore = 10,000,000; 1 million = 10 lakh.',example:'3 million = 30 lakh.',condition:'Comma grouping does not change value.'},
 {chapterId:'g7-math-1-2',title:'Arithmetic precedence',rule:'Grouping first; multiplication/division before addition/subtraction; equal precedence left to right.',example:'24 ÷ 6 × 2 = 8.',condition:'Explicit parentheses override default grouping.'},
 {chapterId:'g7-math-1-4',title:'Distributive law',rule:'a(b+c) = ab+ac.',example:'3(x+4) = 3x+12.',condition:'Multiply every term inside the group.'},
 {chapterId:'g7-math-1-5',title:'Parallel line relationships',rule:'Corresponding and alternate interior angles are equal; same-side interior angles sum to 180°.',example:'A same-side angle of 118° has partner 62°.',condition:'Parallel coplanar lines crossed by a transversal.'},
 {chapterId:'g7-math-1-7',title:'Triangle angles',rule:'Interior angles sum to 180°.',example:'45° + 70° leaves 65°.',condition:'Nondegenerate Euclidean plane triangle.'},
 {chapterId:'g7-math-1-8',title:'Fraction division',rule:'a/b ÷ c/d = a/b × d/c.',example:'3/4 ÷ 1/8 = 6.',condition:'b, c and d must be nonzero.'},
 {chapterId:'g7-math-2-3',title:'Prime-power HCF and LCM',rule:'HCF uses minimum prime exponents; LCM uses maximum exponents.',example:'18 and 24: HCF 6; LCM 72.',condition:'Positive integers; missing prime exponent is zero.'},
 {chapterId:'g7-math-2-5',title:'Data summaries',rule:'Mean = sum/count; median = middle ordered value (mean of middle pair for even count); range = max−min.',example:'2,4,9: mean 5, median 4, range 7.',condition:'Nonempty numerical dataset; mean can be sensitive to extreme values.'},
 {chapterId:'g7-math-2-7',title:'Two-step equation',rule:'For ax+b=c, x=(c−b)/a.',example:'4x+3=23 gives x=5.',condition:'a nonzero; apply inverse operations to both sides.'},
 {chapterId:'g7-science-7',title:'Ideal equal-mass thermal mixing',rule:'Final temperature = (T1+T2)/2.',example:'20°C and 40°C give 30°C.',condition:'Equal masses of liquid water, ideal insulation, negligible container heat capacity and no phase change.'},
 {chapterId:'g7-science-8',title:'Average speed',rule:'Average speed = total distance / total elapsed time.',example:'90 m / 50 s = 1.8 m/s.',condition:'Include stops; use consistent units and positive elapsed time.'},
 {chapterId:'g7-science-11',title:'Reflection',rule:'Angle of incidence = angle of reflection.',example:'35° incidence gives 35° reflection.',condition:'Measure angles from the normal.'},
 {chapterId:'g7-science-11',title:'Point-source shadow height',rule:'Shadow height = object height × screen distance / object distance.',example:'2 × 40 / 20 = 4 cm.',condition:'Ideal point source, parallel object and screen, distances measured from source.'}
];
export function referencesFor(grade:RevisionGrade,chapterId='all'){return revisionReferences.filter(r=>chapters.some(c=>c.id===r.chapterId&&c.grade===grade)&&(chapterId==='all'||r.chapterId===chapterId));}
