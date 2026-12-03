import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>JSON.parse(readFileSync(new URL('../docs/architecture/'+name,import.meta.url),'utf8'));
const plan=read('EDX_CRM_01D_STORAGE_PLAN.json'),prior=read('EDX_CRM_01B_RECONCILIATION.json');
function verify(p,cross){
 const ok=(v,msg)=>{if(!v)throw Error(msg)};
 ok(p.status==="held-storage-proposal"&&!p.productionAuthorized&&!p.deployable&&!p.clientFirestoreAccess,"production hold");
 ok(p.projectId==="tiny-steps-admissions"&&p.databaseId==="(default)","target");
 ok(p.os.state==="open"&&p.scope.allocated===false&&p.scope.crossPartitionQuery==="held","authority hold");
 ok(new Set(p.bindings.map(b=>b.code)).size===p.bindings.length,"duplicate binding");
 for(const b of p.bindings){const r=cross.records.find(x=>x.code===b.code);ok(r&&r.owner===b.owner&&r.collectionCandidate===b.candidatePath&&b.allocatedByThisPlan===false,"registry drift "+b.code);}
 ok(p.preservedPaths.includes("publicEnquiries")&&p.preservedPaths.includes("publicEnquiryRateLimits")&&p.preservedPaths.includes("admissionsAdministrationGrants"),"existing stores");
 const gaps=new Set([...cross.existingGaps,...cross.additionalQuestions].map(g=>g.id));
 for(const g of p.held){ok(g.recordCode===null&&g.storageBinding===null&&g.gapRefs.every(x=>gaps.has(x)),"gap allocation or drift "+g.id);}
 ok(new Set(p.queries.map(q=>q.id)).size===p.queries.length,"query IDs");
 ok(new Set(p.indexes.map(i=>i.id)).size===p.indexes.length,"index IDs");
 for(const q of p.queries){
  ok(q.currentAuthorityRequired&&!q.rawFallback&&!q.readBudgetMeasured&&Number.isInteger(q.limit)&&q.limit>=1&&q.limit<=25,"query safety "+q.id);
  if(q.phase==="first-slice"&&q.mode==="scoped-page")ok(q.equality.includes("scopeKey")&&q.index!==null,"scope/index "+q.id);
  if(q.order.length)ok(q.order.at(-1)[0]==="__name__"&&q.order.at(-1)[1]===q.order.at(-2)[1],"cursor order "+q.id);
  if(q.index!==null){const i=p.indexes.find(i=>i.id===q.index);ok(i&&i.query===q.id&&i.record===q.record&&i.deployable===false,"index binding "+q.id);ok(JSON.stringify(i.fields)===JSON.stringify([...q.equality.map(k=>[k,"asc"]),...q.order.slice(0,-1)])&&i.documentIdDirection===q.order.at(-1)[1],"index fields "+q.id);}
 }
 for(const i of p.indexes)ok(p.queries.some(q=>q.index===i.id&&q.phase==="first-slice"),"unused index "+i.id);
 ok(p.budgets.maxPageSize===25&&p.budgets.maxPageResultDocuments===26&&!p.budgets.rawCollectionScans&&p.budgets.status==="targets-not-measured","budget");
 ok(!p.migration.destructiveCleanup&&p.migration.legacyBackfill==="none by default","migration");
}
test('storage proposal remains scoped, minimal and unallocated',()=>verify(plan,prior));
test("production stays held",()=>{const p=structuredClone(plan);(p=>{p.productionAuthorized=true})(p);assert.throws(()=>verify(p,prior));});
test("registry path drift",()=>{const p=structuredClone(plan);(p=>{p.bindings.find(b=>b.code==="LED").candidatePath="otherLeads"})(p);assert.throws(()=>verify(p,prior));});
test("new gap allocation",()=>{const p=structuredClone(plan);(p=>{p.held[0].storageBinding="prospects"})(p);assert.throws(()=>verify(p,prior));});
test("unscoped queue",()=>{const p=structuredClone(plan);(p=>{p.queries[0].equality=["status"]})(p);assert.throws(()=>verify(p,prior));});
test("unbounded page",()=>{const p=structuredClone(plan);(p=>{p.queries[0].limit=1000})(p);assert.throws(()=>verify(p,prior));});
test("missing cursor tie-breaker",()=>{const p=structuredClone(plan);(p=>{p.queries[0].order.pop()})(p);assert.throws(()=>verify(p,prior));});
test("unneeded composite index",()=>{const p=structuredClone(plan);(p=>{p.indexes.push({...p.indexes[0],id:"unused"})})(p);assert.throws(()=>verify(p,prior));});
test("wrong index direction",()=>{const p=structuredClone(plan);(p=>{p.indexes[0].fields[2][1]="asc"})(p);assert.throws(()=>verify(p,prior));});
test("reporting raw fallback",()=>{const p=structuredClone(plan);(p=>{p.queries.at(-1).rawFallback=true})(p);assert.throws(()=>verify(p,prior));});
test("destructive migration",()=>{const p=structuredClone(plan);(p=>{p.migration.destructiveCleanup=true})(p);assert.throws(()=>verify(p,prior));});
test("false measured budget",()=>{const p=structuredClone(plan);(p=>{p.budgets.status="measured"})(p);assert.throws(()=>verify(p,prior));});
test("missing existing intake store",()=>{const p=structuredClone(plan);(p=>{p.preservedPaths=p.preservedPaths.filter(x=>x!=="publicEnquiries")})(p);assert.throws(()=>verify(p,prior));});
