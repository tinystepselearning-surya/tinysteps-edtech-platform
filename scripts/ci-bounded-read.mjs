import assert from 'node:assert/strict';
// Bounded independent reads. Do not use for state-changing operations or
// timing-sensitive browser probes. Await all active workers before failing.
export async function forEachBounded(items,limit,visit){
 assert.ok(Array.isArray(items)&&items.length>0,'Missing read inventory');
 assert.ok(Number.isInteger(limit)&&limit>=1&&limit<=16,'Invalid concurrency');
 assert.equal(typeof visit,'function');
 let next=0;const failures=[];
 await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{
  while(next<items.length&&failures.length===0){
   const index=next++;
   try{await visit(items[index],index);}catch(error){failures.push({index,error});}
  }
 }));
 if(failures.length)throw failures.sort((a,b)=>a.index-b.index)[0].error;
 assert.equal(next,items.length,'Incomplete read inventory');
}
