import a from './series-mathematics-a.json' with {type:'json'};
import b from './series-mathematics-b.json' with {type:'json'};
import physical from './series-physical-sciences.json' with {type:'json'};
import botany from './series-botany.json' with {type:'json'};
import zoology from './series-zoology.json' with {type:'json'};
import stimuli from './series-stimuli.json' with {type:'json'};
import registry from './registry.json' with {type:'json'};
import {coverageBank} from './coverage-bank.ts';
import {subjects,examProfile,validateInventory,planChapterDrill,type Question,type Subject,type Stream} from './programme.ts';
const targets:Record<Subject,number>={mathematics:240,physics:120,chemistry:120,botany:120,zoology:120};
const key=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,'');
const template=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,' ').trim().replace(/\d+(?:[.,]\d+)?/g,'#');
type Stimulus=typeof stimuli[number];
export function seriesBank(){
 const prior=coverageBank(),byChapter=new Map(registry.chapters.map(c=>[c.id,c]));
 const visualIds=new Set<string>(),visualMap=new Map<string,Stimulus>();
 for(const s of stimuli){if(visualIds.has(s.questionId)||!s.title.trim()||!s.accessibleText.trim()||s.lines.some(l=>l.length!==4||l.some((x,i)=>!Number.isFinite(x)||x<0||x>(i%2===0?300:180)))||s.circles.some(c=>!Number.isFinite(c.r)||c.r<=0||c.x-c.r<0||c.x+c.r>300||c.y-c.r<0||c.y+c.r>180)||s.labels.some(l=>!l.text.trim()||!Number.isFinite(l.x)||!Number.isFinite(l.y)||l.x<0||l.x>300||l.y<0||l.y>180))throw Error('Invalid stimulus: '+s.questionId);visualIds.add(s.questionId);visualMap.set(s.questionId,s);}
 const newQuestions=[...a,...b,...physical,...botany,...zoology].map(q=>{
  const c=byChapter.get(q.chapterId),stimulusId='stimulusId' in q?q.stimulusId:undefined;
  if(!c||c.subject!==q.subject||q.referenceCycle!==2026||q.review!=='draft'||q.authoring!=='independent-original'||!['application','multi-step'].includes(q.difficulty)||q.conceptIds.length!==1||!c.topics.some(t=>t.id===q.conceptIds[0])||q.optionRationales.length!==4||q.optionRationales.some(x=>!x.trim())||q.optionRationales[q.correctIndex]!==q.solution||q.choices.length!==4||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3||q.targetSeconds<30||q.targetSeconds>120||(stimulusId!==undefined&&(stimulusId!==q.id||!visualMap.has(q.id))))throw Error('Invalid series item: '+q.id);
  if(stimulusId)visualIds.delete(q.id);
  return {...q,subject:q.subject as Subject,review:'draft' as const,choices:q.choices as unknown as Question['choices'],correctIndex:q.correctIndex as Question['correctIndex']};
 });
 if(visualIds.size)throw Error('Orphan stimulus');
 const items=[...prior.items,...newQuestions];validateInventory(items);
 const stems=new Set<string>();for(const q of items){const k=key(q.stem);if(!k||stems.has(k))throw Error('Duplicate normalized question stem: '+q.id);stems.add(k);}
 for(const s of subjects)if(items.filter(q=>q.subject===s).length!==targets[s])throw Error('Unexpected subject count: '+s);
 const tagged=[...prior.tagged,...newQuestions.map(q=>({id:q.id,chapterId:q.chapterId,subject:q.subject,conceptIds:q.conceptIds}))];
 return {items:structuredClone(items),newQuestions:structuredClone(newQuestions),tagged:structuredClone(tagged),stimuli:structuredClone(stimuli),publicationReady:false as const,facultyReview:'pending' as const,currentCycleVerified:false as const};
}
export function seriesStimulus(id:string){const s=seriesBank().stimuli.find(x=>x.questionId===id);return s?structuredClone(s):null;}
// Reserve one item per chapter in each paper when supply allows, then balance remaining chapter counts.
export function independentSeries(stream:Stream){
 const profile=examProfile(stream),bank=seriesBank();
 const papers=Array.from({length:3},(_,i)=>({index:i+1,cells:[] as {subject:Subject;required:number;selected:Question[];chapterGroupsRepresented:number;registeredChapterGroups:number;answerPositions:number[]}[]}));
 for(const subject of subjects.filter(s=>profile.quotas[s]>0)){
  const quota=profile.quotas[subject],groups=registry.chapters.filter(c=>c.subject===subject).map(c=>bank.items.filter(q=>q.chapterId===c.id).sort((x,y)=>x.id.localeCompare(y.id)));
  const slots:Question[][]=[[],[],[]],rest:Question[]=[];
  const choose=(q:Question)=>[0,1,2].filter(i=>slots[i].length<quota).sort((i,j)=>slots[i].filter(x=>x.chapterId===q.chapterId).length-slots[j].filter(x=>x.chapterId===q.chapterId).length||slots[i].length-slots[j].length||i-j)[0];
  for(const g of groups){for(const q of g.slice(0,3)){const i=choose(q);if(i===undefined)throw Error('Quota exhausted during chapter allocation');slots[i].push(q);}rest.push(...g.slice(3));}
  for(const q of rest){const i=choose(q);if(i===undefined)throw Error('Quota exhausted');slots[i].push(q);}
  for(let i=0;i<3;i++){const selected=slots[i];if(selected.length!==quota)throw Error('Incomplete series allocation');papers[i].cells.push({subject,required:quota,selected,chapterGroupsRepresented:new Set(selected.map(q=>q.chapterId)).size,registeredChapterGroups:groups.length,answerPositions:[0,1,2,3].map(k=>selected.filter(q=>q.correctIndex===k).length)});}
 }
 return papers.map(p=>({...p,profile,complete:true as const,missing:0,publicationReady:false as const,facultyReview:'pending' as const}));
}
export function seriesDrill(stream:Stream,chapterId:string,limit:number){return planChapterDrill(stream,chapterId,limit,seriesBank().items);}
export function seriesAudit(){
 const b=seriesBank(),covered=new Set(b.tagged.flatMap(q=>q.conceptIds)),templates=new Map<string,string[]>();
 for(const q of b.items){const k=q.chapterId+'|'+template(q.stem),ids=templates.get(k)||[];ids.push(q.id);templates.set(k,ids);}
 const rows=subjects.map(subject=>{const pool=b.items.filter(q=>q.subject===subject),fresh=b.newQuestions.filter(q=>q.subject===subject),chapters=registry.chapters.filter(c=>c.subject===subject);return {subject,total:pool.length,added:fresh.length,target:targets[subject],targetShortage:0,chapterGroups:chapters.length,concepts:chapters.flatMap(c=>c.topics).length,conceptsRepresented:chapters.flatMap(c=>c.topics).filter(t=>covered.has(t.id)).length,newApplication:fresh.filter(q=>q.difficulty==='application').length,newMultiStep:fresh.filter(q=>q.difficulty==='multi-step').length,answerPositions:[0,1,2,3].map(k=>fresh.filter(q=>q.correctIndex===k).length)};});
 return {rows,total:b.items.length,added:b.newQuestions.length,conceptsRepresented:covered.size,possibleTemplateDuplicates:[...templates.values()].filter(ids=>ids.length>1),newOptionRationales:b.newQuestions.reduce((n,q)=>n+q.optionRationales.length,0),stimuli:b.stimuli.length,facultyApproved:0,currentCycleVerified:false as const,publicationReady:false as const};
}
