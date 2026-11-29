import {testSubjects,type TestItem} from './test-centre.ts';
import type {Reference,Subject} from '../knowledge/registry';
import type {DraftInput,Question} from '../content/library.ts';
export const paper1Pattern={cycle:2027,paper:1,standardMinutes:180,extendedMinutes:240,mcqPerSubject:20,numericPerSubject:5,rule:{correct:4,incorrect:-1,blank:0},source:'https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/10/202610241890224107.pdf',printedPages:[16,17,20]} as const;
type Format='subject'|'paper-1';
type Item=TestItem&{type:Question['answer']['type'];conceptIds:readonly string[];difficulty:Question['difficulty']};
// A small, explicit set of author-identified problem archetypes. This is not a full semantic review.
export const reviewedPracticeFamilies={
 'matter-wave-momentum':['question-matter-wave-ratio','q-matter-wave-momentum','p187b4-c-02'],
 'binomial-parity':['question-binomial-odd-sum','q-binomial-even-coefficients'],
 'aryl-halogen-connectivity':['q-halogen-aryl-count','q-halogen-bond-structure'],
 'capillary-radius':['q-fluid-capillary-radius-ratio','p187b4-p-12']
} as const;
type PaperCoverageContext={units:readonly {id:string;subject:Subject;title:string}[];unitIdsByConcept:Readonly<Record<string,readonly string[]>>;familyById:Readonly<Record<string,string>>};
export function paperCoverageContext(reference:Reference,families:Readonly<Record<string,readonly string[]>>=reviewedPracticeFamilies):PaperCoverageContext{
 const unitIdsByConcept:Record<string,string[]>={},familyById:Record<string,string>={};
 for(const m of reference.mappings){const ids=unitIdsByConcept[m.conceptId]||[];if(!ids.includes(m.unitId))ids.push(m.unitId);unitIdsByConcept[m.conceptId]=ids;}
 for(const [family,ids] of Object.entries(families)){if(!family.trim()||ids.length<2)throw Error('Invalid practice family');for(const id of ids){if(Object.hasOwn(familyById,id))throw Error('Question belongs to multiple practice families');familyById[id]=family;}}
 return {units:reference.units.map(({id,subject,title})=>({id,subject,title})),unitIdsByConcept,familyById};
}
// Only existing exact integer keys are eligible. Never round or change an authored key.
export function integerAnswerIds(drafts:readonly DraftInput[]){return drafts.flatMap(d=>d.body.kind==='question'&&d.body.answer.type==='numeric'&&/^-?(?:0|[1-9]\d*)$/.test(d.body.answer.value)?[d.id]:[]);}
export function planPaperPattern<T extends Item>(items:readonly T[],integerIds:readonly string[],format:Format,subject:Subject,excludedIds:readonly string[]=[],rotation=0,context?:PaperCoverageContext){
 if(!['subject','paper-1'].includes(format)||!testSubjects.includes(subject)||!Number.isSafeInteger(rotation)||rotation<0)throw Error('Invalid paper pattern configuration');
 const excluded=new Set(excludedIds),integers=new Set(integerIds),seen=new Set<string>(),usedFamilies=new Set(excludedIds.flatMap(id=>context?.familyById[id]?[context.familyById[id]]:[]));
 const family=(q:T)=>context?.familyById[q.id];const permitted=(q:T)=>!family(q)||!usedFamilies.has(family(q)!);
 const pool=items.filter(q=>{if(seen.has(q.id))throw Error('Repeated question ID in catalogue');seen.add(q.id);return !excluded.has(q.id)&&permitted(q);}).slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const selected:T[]=[],cells:{subject:Subject;type:Item['type'];requested:number;available:number;selected:number}[]=[],use=new Map<string,number>(),difficultyUse=new Map<string,number>(),unitUse=new Map<string,number>();
 const unitsFor=(q:T)=>[...new Set(q.conceptIds.flatMap(id=>context?.unitIdsByConcept[id]||[]))];
 for(const s of format==='paper-1'?testSubjects:[subject])for(const type of ['single-choice','numeric'] as const){
  const candidates=pool.filter(q=>q.subject===s&&q.type===type&&(type==='single-choice'||integers.has(q.id))&&permitted(q));
  const requested=type==='single-choice'?paper1Pattern.mcqPerSubject:paper1Pattern.numericPerSubject;
  const offset=rotation%candidates.length||0,remaining=[...candidates.slice(offset),...candidates.slice(0,offset)];
  let count=0;
  while(count<requested&&remaining.length){
   const score=(q:T)=>q.conceptIds.reduce((n,id)=>n+(use.get(id)||0),0)/Math.max(1,q.conceptIds.length);
   const unitNovelty=(q:T)=>unitsFor(q).filter(id=>!unitUse.has(id)).length;
   const difficultyCount=(q:T)=>difficultyUse.get(s+':'+q.difficulty)||0;
   let best=-1;for(let i=0;i<remaining.length;i++){const a=remaining[i];if(!permitted(a))continue;const b=remaining[best];if(best===-1||unitNovelty(a)>unitNovelty(b)||unitNovelty(a)===unitNovelty(b)&&(score(a)<score(b)||score(a)===score(b)&&difficultyCount(a)<difficultyCount(b)))best=i;}
   if(best===-1)break;const [q]=remaining.splice(best,1);selected.push(q);count++;if(family(q))usedFamilies.add(family(q)!);for(const id of unitsFor(q))unitUse.set(id,(unitUse.get(id)||0)+1);for(const id of new Set(q.conceptIds))use.set(id,(use.get(id)||0)+1);
   const key=s+':'+q.difficulty;difficultyUse.set(key,(difficultyUse.get(key)||0)+1);
  }
  cells.push({subject:s,type,requested,available:candidates.length,selected:count});
 }
 const requested=format==='paper-1'?75:25;
 const scope=format==='paper-1'?testSubjects:[subject];
 const coverage=scope.map(s=>{const units=context?.units.filter(u=>u.subject===s)||[],covered=units.filter(u=>unitUse.has(u.id));return {subject:s,mappedUnits:units.length,coveredUnits:covered.length,uncoveredUnits:units.filter(u=>!unitUse.has(u.id)).map(u=>({id:u.id,title:u.title})),difficulty:Object.fromEntries(['foundation','application','challenge'].map(d=>[d,selected.filter(q=>q.subject===s&&q.difficulty===d).length])),selectedConcepts:new Set(selected.filter(q=>q.subject===s).flatMap(q=>q.conceptIds)).size};});
 return structuredClone({items:selected,cells,coverage,requested,complete:selected.length===requested,missing:requested-selected.length,reviewedFamilyCount:context?new Set(Object.values(context.familyById)).size:0,publicationReady:false as const});
}
