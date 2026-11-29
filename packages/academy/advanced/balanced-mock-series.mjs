import {learnerItem} from './scoring.mjs';
import {mockCapacity,subjectOrder,practiceQuota} from './mock-series.mjs';
import registry from './syllabus-registry-2026.json' with {type:'json'};
const formats=Object.keys(practiceQuota);
const int=(x,lo,hi)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi;
const advanced=q=>q.difficulty==='advanced-candidate';
const chapterSubject=new Map(registry.chapters.map(c=>[c.id,c.subject]));
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
function rng(seed){
 let state=seed>>>0;return arr=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=state%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
}
// Compute necessary format and candidate-count bounds. The latter are upper bounds,
// not a proof that the chapter constraints can also be satisfied.
export function balancedCapacity(bank){
 const base=mockCapacity(bank);
 for(const q of bank)if(chapterSubject.get(q.chapterId)!==q.subject)throw Error('Missing or mismatched canonical chapter: '+q.id);
 const bySubject=Object.fromEntries(subjectOrder.map(s=>[s,Object.fromEntries(formats.map(f=>{const p=bank.filter(q=>q.subject===s&&q.format===f);return [f,{advanced:p.filter(advanced).length,other:p.filter(q=>!advanced(q)).length}];}))]));
 return {...base,bySubject,difficultyBasis:'author-assigned-candidate-labels'};
}
function difficultyTargets(pools,papers,minAdvanced,targetAdvanced){
 const groups=formats.map(f=>{const quota=practiceQuota[f],a=pools[f].advanced.length,b=pools[f].other.length,n=quota*papers;return {f,quota,lo:Math.max(0,n-b),hi:Math.min(a,n),count:0};});
 if(groups.some(g=>g.lo>g.hi))throw Error('Insufficient format capacity');
 const upper=groups.reduce((n,g)=>n+g.hi,0),lower=groups.reduce((n,g)=>n+g.lo,0);
 if(upper<minAdvanced*papers)throw Error('Insufficient author-labelled candidate capacity');
 const wanted=clamp(targetAdvanced*papers,Math.max(lower,minAdvanced*papers),upper);
 for(const g of groups)g.count=clamp(Math.round(wanted*g.quota/18),g.lo,g.hi);
 let total=groups.reduce((n,g)=>n+g.count,0);
 while(total!==wanted){
  const direction=Math.sign(wanted-total),choices=groups.filter(g=>direction>0?g.count<g.hi:g.count>g.lo);
  if(!choices.length)throw Error('Difficulty allocation failed');
  choices.sort((a,b)=>direction*(a.count/a.quota-b.count/b.quota)||a.f.localeCompare(b.f));choices[0].count+=direction;total+=direction;
 }
 return groups;
}
function subjectAllocation(items,paperCount,config,shuffle){
 const pools=Object.fromEntries(formats.map(f=>[f,{advanced:items.filter(q=>q.format===f&&advanced(q)),other:items.filter(q=>q.format===f&&!advanced(q))}]));
 const groups=difficultyTargets(pools,paperCount,config.minAdvanced,config.targetAdvanced),indices=Array.from({length:paperCount},(_,i)=>i);
 for(let attempt=0;attempt<config.attemptLimit;attempt++){
  const tally=indices.map(()=>0),needs=[];
  for(const g of shuffle(groups)){
   const base=Math.floor(g.count/paperCount),extra=g.count%paperCount;
   const extraFor=new Set(shuffle(indices).sort((a,b)=>tally[a]-tally[b]).slice(0,extra));
   const av=indices.map(i=>base+(extraFor.has(i)?1:0));av.forEach((n,i)=>tally[i]+=n);
   needs.push({format:g.f,tier:'advanced',counts:av,pool:pools[g.f].advanced});
   needs.push({format:g.f,tier:'other',counts:av.map(n=>g.quota-n),pool:pools[g.f].other});
  }
  const selected=indices.map(()=>[]),chapters=indices.map(()=>new Map()),global=new Map();
  let success=true;
  // Allocate scarce pools first; random restarts explore different tie orders.
  const ordered=shuffle(needs).filter(g=>g.counts.some(n=>n>0)).sort((a,b)=>(a.pool.length-a.counts.reduce((x,y)=>x+y,0))-(b.pool.length-b.counts.reduce((x,y)=>x+y,0)));
  for(const g of ordered){
   const remaining=shuffle(g.pool),left=g.counts.slice();
   while(left.some(n=>n>0)){
    for(const i of shuffle(indices).filter(i=>left[i]>0)){
     let best=-1,bestScore=Infinity;
     for(let j=0;j<remaining.length;j++){
      const q=remaining[j],count=chapters[i].get(q.chapterId)||0;if(count>=config.maxPerChapter)continue;
      const score=count*1000+(global.get(q.chapterId)||0);
      if(score<bestScore){best=j;bestScore=score;}
     }
     if(best<0){success=false;break;}
     const [q]=remaining.splice(best,1);selected[i].push(q);chapters[i].set(q.chapterId,(chapters[i].get(q.chapterId)||0)+1);global.set(q.chapterId,(global.get(q.chapterId)||0)+1);left[i]--;
    }
    if(!success)break;
   }
   if(!success)break;
  }
  if(success&&selected.every((p,i)=>p.length===18&&chapters[i].size>=config.minDistinctChapters&&p.filter(advanced).length>=config.minAdvanced&&Math.max(...chapters[i].values())<=config.maxPerChapter&&formats.every(f=>p.filter(q=>q.format===f).length===practiceQuota[f]))){
   const actual=selected.map(p=>p.filter(advanced).length);if(Math.max(...actual)-Math.min(...actual)<=1)return selected;
  }
 }
 throw Error('No feasible chapter/difficulty allocation found within search budget; infeasibility is not proven');
}
export function makeBalancedMockSeries(bank,options={}){
 const config={pairCount:5,seed:1,maxPerChapter:3,minDistinctChapters:8,minAdvanced:7,targetAdvanced:9,attemptLimit:80,...options};
 if(!int(config.pairCount,1,20)||!int(config.seed,0,2147483647)||!int(config.maxPerChapter,1,18)||!int(config.minDistinctChapters,1,18)||!int(config.minAdvanced,0,18)||!int(config.targetAdvanced,config.minAdvanced,18)||!int(config.attemptLimit,1,200))throw Error('Invalid balanced mock settings');
 const capacity=balancedCapacity(bank);if(config.pairCount>capacity.maxPairs)throw Error('Insufficient format capacity');
 const count=2*config.pairCount,shuffle=rng(config.seed),sorted=bank.slice().sort((a,b)=>a.id.localeCompare(b.id));
 const bySubject=subjectOrder.map(s=>subjectAllocation(sorted.filter(q=>q.subject===s),count,config,shuffle));
 const papers=Array.from({length:count},(_,i)=>{
  const items=bySubject.flatMap(p=>p[i]),summary=Object.fromEntries(subjectOrder.map((s,j)=>{const q=bySubject[j][i],chapters={};for(const x of q)chapters[x.chapterId]=(chapters[x.chapterId]||0)+1;return [s,{distinctChapters:Object.keys(chapters).length,chapterCounts:chapters,advancedCandidates:q.filter(advanced).length,otherCandidates:q.filter(x=>!advanced(x)).length}];}));
  return {id:'balanced-'+(Math.floor(i/2)+1)+'-paper-'+(i%2+1),durationMinutes:180,items:items.map(learnerItem),summary};
 });
 const ids=papers.flatMap(p=>p.items.map(q=>q.id));if(new Set(ids).size!==ids.length||ids.length!==54*count)throw Error('Allocation integrity failure');
 return {mocks:Array.from({length:config.pairCount},(_,i)=>({id:'balanced-'+(i+1),papers:papers.slice(2*i,2*i+2)})),uniqueItems:ids.length,unusedItems:bank.length-ids.length,config,capacity,difficultyBasis:'author-assigned-candidate-labels',officialPattern:false,facultyApproved:false,publicationReady:false};
}
