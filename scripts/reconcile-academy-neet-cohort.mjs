// Reconcile the NEET historical assessment cohort against the combined JEE catalogue.
// Only the disposable integration tree is changed. The generic live structural scanner remains unchanged.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const sha='96de94513aefe151a35aa505adc8d29078467857';
const base='packages/academy/content/';
const folder='packages/academy/neet/';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
function records(read){
 const files=[...read(base+'draft-inventory.ts').matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
 assert.ok(files.length&&new Set(files).size===files.length);
 return files.flatMap(f=>JSON.parse(read(base+f))).filter(r=>r?.body?.kind==='question');
}
export async function reconcileNeetCohort({worktree,readHistorical,readPriorHistorical,neetSha}){
 assert.equal(neetSha,sha,'Historical cohort must be explicitly refreshed when NEET input changes');
 const old=records(readHistorical),current=records(p=>readFileSync(join(worktree,p),'utf8'));
 if(readPriorHistorical)assert.deepEqual(old,records(readPriorHistorical),'Latest NEET shared source differs from the accepted historical cohort');
 const {auditSharedCandidates}=await import(pathToFileURL(join(worktree,folder+'shared-candidate-audit.mjs')).href);
 const prior=auditSharedCandidates(old),latest=auditSharedCandidates(current);
 const ids=new Set(prior.candidates.map(r=>r.id)),currentIds=new Map(latest.candidates.map(r=>[r.id,r]));
 const before=new Map(old.map(r=>[r.id,r])),after=new Map(current.map(r=>[r.id,r]));
 assert.equal(ids.size,151);assert.equal(prior.counts.physics.mappedSingleChoice,69);assert.equal(prior.counts.chemistry.mappedSingleChoice,82);
 assert.equal(latest.candidates.length,228);assert.equal(latest.counts.physics.mappedSingleChoice,103);assert.equal(latest.counts.chemistry.mappedSingleChoice,125);
 const payload=r=>({id:r.id,conceptIds:r.conceptIds,body:r.body,provenance:r.provenance});
 const missing=[...ids].filter(id=>!currentIds.has(id)),changed=[...ids].filter(id=>currentIds.has(id)&&digest(payload(before.get(id)))!==digest(payload(after.get(id))));
 const additional=latest.candidates.filter(r=>!ids.has(r.id));
 const report={mode:'HISTORICAL_NEET_COHORT_RECONCILIATION',sourceSha:sha,historical:{physics:69,chemistry:82,total:151},currentStructural:{physics:103,chemistry:125,total:228},missing,changed,additional:additional.map(r=>({id:r.id,subject:r.subject,conceptIds:r.conceptIds,review:'pending-neet-scope-and-faculty-review',eligibleForPublication:false})),facultyApproved:0,publicationAuthorized:false};
 assert.equal(missing.length,0,'Historical candidate missing from current source');
 assert.equal(additional.length,77);
 // Historical review APIs use exact pinned question snapshots, never an implicitly expanded
 // pool. Current revisions and additions remain visible in the generic candidate audit.
 const snapshot={sourceSha:sha,requiredIds:[...ids],records:old,report};
 const paths=[];
 function put(path,content){writeFileSync(join(worktree,path),content);paths.push(path);}
 put(folder+'integration-shared-cohort.json',JSON.stringify(snapshot,null,2)+'\n');
 put(folder+'integration-shared-cohort.mjs',String.raw`import snapshot from './integration-shared-cohort.json' with {type:'json'};
export function historicalNeetSharedRecords(records){
 if(!Array.isArray(records))throw Error('Expected shared draft records');
 const ids=new Set(records.filter(r=>r?.body?.kind==='question').map(r=>r.id));
 const required=snapshot.requiredIds;
 // Validate caller supplied a catalogue containing the original cohort. Historical
 // question bodies come from the pinned source, not the potentially revised JEE data.
 if(required.some(id=>!ids.has(id)))throw Error('Incomplete historical shared catalogue');
 return structuredClone(snapshot.records);
}
export function integratedSharedCohortReport(){return structuredClone(snapshot.report);}
`);
 const patches=[
 ['mock-readiness.mjs','export function mockReadinessAudit(sharedRecords,additionalBatches=[]){','sharedRecords'],
 ['academic-review-19-8.mjs','export function academicReviewBank(shared){','shared'],
 ['shared-review-19-8f.mjs','export function sharedBankReview(shared){','shared'],
 ['final-target-19-7c.mjs','export function finalLexicalReview(sharedRecords,threshold=.72){','sharedRecords']
 ];
 for(const [name,anchor,arg] of patches){
  const path=folder+name,s=readFileSync(join(worktree,path),'utf8');assert.ok(s.includes(anchor)&&s.indexOf(anchor)===s.lastIndexOf(anchor),path);
  put(path,"import {historicalNeetSharedRecords} from './integration-shared-cohort.mjs';\n"+s.replace(anchor,anchor+'\n '+arg+'=historicalNeetSharedRecords('+arg+');'));
 }
 put('tests/neet-unified-cohort.test.mjs',String.raw`import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditSharedCandidates} from '../packages/academy/neet/shared-candidate-audit.mjs';
import {historicalNeetSharedRecords,integratedSharedCohortReport} from '../packages/academy/neet/integration-shared-cohort.mjs';
import {academicReviewBank} from '../packages/academy/neet/academic-review-19-8.mjs';
import {sharedBankReview,crossProgrammeReview} from '../packages/academy/neet/shared-review-19-8f.mjs';
import {clauseEvidenceReport} from '../packages/academy/neet/clause-evidence-19-9a2.mjs';
import {fullMockReadiness} from '../packages/academy/neet/test-engine.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const current=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].flatMap(m=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+m[1],import.meta.url),'utf8')));
test('unified NEET cohort preserves historical evidence and quarantines newer shared candidates',()=>{
 const r=integratedSharedCohortReport(),all=auditSharedCandidates(current),historical=auditSharedCandidates(historicalNeetSharedRecords(current));
 assert.equal(all.candidates.length,228);assert.equal(historical.candidates.length,151);assert.equal(r.additional.length,77);
 const ids=new Set(historical.candidates.map(q=>q.id));assert.ok(r.additional.every(q=>!ids.has(q.id)&&!q.eligibleForPublication));
 assert.equal(academicReviewBank(current).length,1200);
 const reviewed=sharedBankReview(current);assert.equal(reviewed.provisionalChecks,1200);assert.equal(reviewed.agreement,1200);assert.equal(reviewed.remaining,0);
 const cross=crossProgrammeReview(current);assert.equal(cross.sharedCount,151);assert.equal(cross.overlapReview.length,11);assert.equal(cross.overlapReview.filter(x=>x.crossSubject).length,1);
 const clauses=clauseEvidenceReport(current);assert.equal(clauses.clauses.length,373);assert.equal(clauses.lessonRemediations.length,4);assert.equal(clauses.exhaustiveCoverageCertified,false);assert.equal(clauses.publicationReady,false);assert.equal(fullMockReadiness().enabled,false);assert.equal(r.facultyApproved,0);assert.equal(r.publicationAuthorized,false);
 assert.throws(()=>historicalNeetSharedRecords([]),/Incomplete/);
});
`);
 return {report,paths};
}
