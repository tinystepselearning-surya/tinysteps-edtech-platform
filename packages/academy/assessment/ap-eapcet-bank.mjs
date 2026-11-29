// Phase 22B.4 — offline authoring and practice only, never publication authority.
import mathematics from '../content/ap-eapcet-bank-mathematics.json' with {type:'json'};
import physics from '../content/ap-eapcet-bank-physics.json' with {type:'json'};
import chemistry from '../content/ap-eapcet-bank-chemistry.json' with {type:'json'};
import botany from '../content/ap-eapcet-bank-botany.json' with {type:'json'};
import zoology from '../content/ap-eapcet-bank-zoology.json' with {type:'json'};
export const apExpansionBanks={mathematics,physics,chemistry,botany,zoology};
const levels=['foundation','application','challenge'];
const targets={mathematics:80,physics:40,chemistry:40,botany:40,zoology:40};
const norm=s=>s.normalize('NFC').replace(/\s+/gu,' ').trim();
function need(ok,msg){if(!ok)throw Error(msg);}
function unique(xs){return new Set(xs).size===xs.length;}
const trigram=s=>{const w=norm(s).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];return new Set(w.slice(0,-2).map((_,i)=>w.slice(i,i+3).join(' ')));};
export function extendApBank(resolved,crosswalk,banks=apExpansionBanks){
 need(resolved.config.exam==='ap-eapcet'&&resolved.config.publicationReady===false&&crosswalk.referenceCycle===2026,'Draft baseline required');
 const units=new Map(crosswalk.units.map(u=>[u.id,u]));
 need(units.size===crosswalk.units.length,'Duplicate unit');
 need(Object.keys(banks).length===5&&Object.keys(targets).every(s=>Array.isArray(banks[s])),'Five subject banks required');
 const added=Object.entries(banks).flatMap(([subject,qs])=>{
  need(qs.length===targets[subject],'Unexpected subject authoring count');
  for(const q of qs){
   const u=units.get(q.chapterId);
   need(u?.subject===subject&&q.subject===subject&&u.conceptClusters.some(c=>c.id===q.conceptId),'Invalid concept/subject link '+q.id);
   need(/^ap26-bank-[a-z]+-\d{3}$/.test(q.id)&&levels.includes(q.difficulty)&&q.sourceStatus==='historical-cluster-candidate','Invalid authoring metadata');
  }
  return qs;
 });
 const questions=[...resolved.config.questions,...added];
 need(unique(questions.map(q=>q.id))&&unique(questions.map(q=>norm(q.stem))),'Duplicate AP item ID or normalized stem');
 for(const q of questions)need(units.has(q.chapterId)&&q.type==='single-correct-mcq'&&q.origin==='original-academy-draft'&&q.review==='pending'&&q.stem.trim()&&q.solution.trim()&&!q.solution.trim().endsWith('=')&&q.options.length===4&&q.options.every(o=>o.trim())&&unique(q.options.map(o=>norm(o).toLowerCase()))&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4,'Malformed question '+q.id);
 const rows=crosswalk.units.map(u=>{
  const items=questions.filter(q=>q.chapterId===u.id),newItems=added.filter(q=>q.chapterId===u.id);
  return {unitId:u.id,subject:u.subject,questionCount:items.length,newQuestions:newItems.length,clusterCount:u.conceptClusters.length,taggedClusters:u.conceptClusters.filter(c=>items.some(q=>q.conceptId===c.id)).length,untaggedItems:items.filter(q=>!q.conceptId).length,difficulty:Object.fromEntries([...levels,'unclassified'].map(d=>[d,items.filter(q=>(q.difficulty??'unclassified')===d).length])),missingClusterIds:u.conceptClusters.filter(c=>!items.some(q=>q.conceptId===c.id)).map(c=>c.id),review:'pending',publicationReady:false};
 });
 const grams=questions.map(q=>({id:q.id,unit:q.chapterId,g:trigram(q.stem)})),near=[];
 for(let i=0;i<grams.length;i++)for(let j=i+1;j<grams.length;j++){const a=grams[i],b=grams[j];if(a.unit!==b.unit||Math.min(a.g.size,b.g.size)<4)continue;let overlap=0;for(const g of a.g)if(b.g.has(g))overlap++;const score=overlap/(a.g.size+b.g.size-overlap);if(score>=.55)near.push({ids:[a.id,b.id],similarity:Number(score.toFixed(3))});}
 const summary={questions:questions.length,added:added.length,unitsWithQuestions:rows.filter(r=>r.questionCount).length,clustersWithTaggedQuestions:rows.reduce((n,r)=>n+r.taggedClusters,0),clustersWithoutTaggedQuestions:rows.reduce((n,r)=>n+r.missingClusterIds.length,0),nearStemPairs:near.length,subjects:Object.fromEntries(Object.keys(targets).map(subject=>[subject,questions.filter(q=>units.get(q.chapterId).subject===subject).length])),newDifficulty:Object.fromEntries(levels.map(d=>[d,added.filter(q=>q.difficulty===d).length]))};
 const config={...resolved.config,questions:structuredClone(questions),syllabusComplete:false,publicationReady:false};
 return {config,rows,summary,duplicateScreen:{exactStemDuplicates:0,nearStemPairs:near,scope:'AP bank; same-unit trigram advisory only'},facultyApproved:false,publicationReady:false};
}
// Stable seeded shuffle for reproducible practice variants, not cryptographic randomness.
function hash(s){let h=2166136261;for(const ch of s){h^=ch.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){let state=hash(seed)||1;return ()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};}
function shuffle(xs,random){const out=xs.slice();for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
export function planApChapterSet(bank,stream,{chapterIds,limit,difficulty='any',excludeIds=[],seed='ap-preview-1'}={}){
 const c=bank.config;need(Object.hasOwn(c.streams,stream),'Invalid stream');
 need(Array.isArray(chapterIds)&&chapterIds.length>=1&&chapterIds.length<=c.chapters.length&&unique(chapterIds),'Unique selected chapters required');
 need(Number.isInteger(limit)&&limit>=1&&limit<=60&&['any',...levels].includes(difficulty),'Invalid practice configuration');
 need(Array.isArray(excludeIds)&&excludeIds.every(id=>typeof id==='string')&&typeof seed==='string'&&seed.length>0&&seed.length<=128,'Invalid exclusion or seed');
 const ch=new Map(c.chapters.map(u=>[u.id,u]));
 for(const id of chapterIds)need(ch.get(id)?.streams.includes(stream)&&Object.hasOwn(c.streams[stream],ch.get(id).subject),'Chapter outside stream');
 const excluded=new Set(excludeIds),random=rng(seed);
 const cells=chapterIds.map(id=>({chapterId:id,items:shuffle(c.questions.filter(q=>q.chapterId===id&&!excluded.has(q.id)&&(difficulty==='any'||q.difficulty===difficulty)),random),selected:0}));
 const picked=[],conceptUse=new Map();let progress=true;
 while(picked.length<limit&&progress){
  progress=false;
  for(const cell of cells){
   if(picked.length===limit)break;
   if(!cell.items.length)continue;
   cell.items.sort((a,b)=>(conceptUse.get(a.conceptId??a.id)||0)-(conceptUse.get(b.conceptId??b.id)||0));
   const q=cell.items.shift();picked.push(q);const k=q.conceptId??q.id;conceptUse.set(k,(conceptUse.get(k)||0)+1);cell.selected++;progress=true;
  }
 }
 const items=shuffle(picked,random).map(q=>{const order=shuffle([0,1,2,3],random);return {...structuredClone(q),options:order.map(i=>q.options[i]),answer:order.indexOf(q.answer)};});
 const chapterCells=cells.map(cell=>({chapterId:cell.chapterId,available:cell.items.length+cell.selected,selected:cell.selected}));
 return {stream,mode:chapterIds.length===1?'chapter':'part-syllabus',difficulty,requested:limit,selected:items.length,missing:limit-items.length,quantityComplete:items.length===limit,allSelectedChaptersRepresented:chapterCells.every(x=>x.selected>0),complete:items.length===limit&&chapterCells.every(x=>x.selected>0),cells:chapterCells,items,durationSeconds:Math.ceil(limit*67.5),publicationReady:false};
}
