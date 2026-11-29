import {validateItem,learnerItem} from './scoring.mjs';
export const subjectOrder=Object.freeze(['physics','chemistry','mathematics']);
export const practiceQuota=Object.freeze({'single-choice':3,'multiple-correct':6,numeric:9});
export function mockCapacity(bank){
 if(!Array.isArray(bank)||new Set(bank.map(q=>q.id)).size!==bank.length)throw Error('Duplicate or invalid bank');
 const pools=Object.fromEntries(subjectOrder.map(s=>[s,Object.fromEntries(Object.keys(practiceQuota).map(f=>[f,[]]))]));
 for(const q of bank){validateItem(q);if(!subjectOrder.includes(q.subject)||!Object.hasOwn(practiceQuota,q.format))throw Error('Unsupported subject or format');pools[q.subject][q.format].push(q);}
 const counts=Object.fromEntries(subjectOrder.map(s=>[s,Object.fromEntries(Object.keys(practiceQuota).map(f=>[f,pools[s][f].length]))]));
 const limits=subjectOrder.flatMap(s=>Object.entries(practiceQuota).map(([format,n])=>({subject:s,format,count:counts[s][format],maxPairs:Math.floor(counts[s][format]/(2*n))})));
 const maxPairs=Math.min(...limits.map(x=>x.maxPairs));
 return {counts,maxPairs,limiting:limits.filter(x=>x.maxPairs===maxPairs),quota:{...practiceQuota}};
}
export function makeDisjointMockSeries(bank,pairCount=4,seed=1){
 if(!Number.isSafeInteger(seed)||seed<0||seed>2147483647)throw Error('Invalid seed');
 if(!Number.isSafeInteger(pairCount)||pairCount<1)throw Error('Invalid pair count');
 const capacity=mockCapacity(bank);if(pairCount>capacity.maxPairs)throw Error('Insufficient format capacity for '+pairCount+' mock pairs');
 const paperCount=2*pairCount;let state=seed>>>0;
 const shuffle=arr=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=state%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
 const papers=Array.from({length:paperCount},(_,i)=>({id:'mock-'+(Math.floor(i/2)+1)+'-paper-'+(i%2+1),durationMinutes:180,items:[]}));
 for(const subject of subjectOrder)for(const [format,n] of Object.entries(practiceQuota)){
  const pool=shuffle(bank.filter(q=>q.subject===subject&&q.format===format).sort((a,b)=>a.id.localeCompare(b.id)));
  for(let i=0;i<paperCount;i++)papers[i].items.push(...pool.slice(i*n,(i+1)*n).map(learnerItem));
 }
 const mocks=Array.from({length:pairCount},(_,i)=>({id:'mock-'+(i+1),papers:papers.slice(2*i,2*i+2)}));
 return {mocks,capacity,uniqueItems:paperCount*54,unusedItems:bank.length-paperCount*54,officialPattern:false,facultyApproved:false,publicationReady:false};
}
