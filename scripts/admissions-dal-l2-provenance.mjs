// L2-R04B: exact-source, GitHub Actions-origin evidence verification. No deployment.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {reconcileHeldEditorialEvidence} from './admissions-dal-l1-acceptance.mjs';
export const repository='tinystepselearning-surya/tinysteps-edtech-platform';
export const repositoryId=1475540162;
export const producers=Object.freeze({
 runtime:{workflow:'.github/workflows/admissions-emulator-review.yml',job:'DAL exact-head Auth, Firestore and browser verification',steps:['Verify DAL source syntax and unit tests','Verify DAL two-role editorial persistence and authenticated browser in isolated Firebase'],files:{'runtime.json':'admissions-dal-r02e/production-runtime-rehearsal.json'}},
 hosting:{workflow:'.github/workflows/admissions-hosting-release.yml',job:'candidate',steps:['DAL editorial unit regression (all ten batches)','Assemble held private editorial workspace overlay (no deployment)','Validate final Admissions search artifact'],files:{'hosting.json':'admissions-dal-private-overlay/acceptance.json','preparation.json':'admissions-dal-production-preparation.json'}},
 academy:{workflow:'.github/workflows/academy-unified-public.yml',job:'student',steps:['Validate Academic Insights resource mappings against exact full-learning candidate','Verify full-learning public Hosting (no deployment)'],files:{'academy.json':'academy-full-learning-public/dal-r10c-resource-verification.json'}}
});
const sha=/^[a-f0-9]{40}$/,hex=/^[a-f0-9]{64}$/;
const id=x=>Number.isSafeInteger(x)&&x>0;
export const evidenceHash=x=>createHash('sha256').update(x).digest('hex');
export const maxReportBytes=2*1024*1024;
export const maxArchiveBytes=8*1024*1024;
export const artifactName=(kind,attempt)=>'dal-acceptance-'+kind+'-'+attempt;
function context(c){
 assert.ok(Object.hasOwn(producers,c.kind)&&sha.test(c.sourceHead)&&sha.test(c.sourceTree)&&id(c.runId)&&id(c.runAttempt));
 assert.equal(c.repository,repository);
 return {schema:1,kind:c.kind,repository,sourceHead:c.sourceHead,sourceTree:c.sourceTree,runId:c.runId,runAttempt:c.runAttempt,workflow:producers[c.kind].workflow,productionAuthorized:false,deployAuthorized:false,publicationAuthorized:false};
}
function reportObject(bytes){
 assert.ok(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=maxReportBytes,'Invalid report size');
 const v=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));assert.ok(v&&Object.getPrototypeOf(v)===Object.prototype,'Invalid report');return v;
}
export function describeReports(c,files){
 const expected=Object.keys(producers[c.kind]?.files??{}).sort();assert.deepEqual(Object.keys(files).sort(),expected,'Unexpected report set');
 const descriptor={...context(c),files:expected.map(name=>{const bytes=files[name],v=reportObject(bytes);assert.equal(name==='preparation.json'?v.checkout:v.sourceHead,c.sourceHead,'Report checkout mismatch');assert.equal(v.productionAuthorized,false);assert.equal(v.deployAuthorized,false);if(name==='runtime.json'||name==='hosting.json')assert.equal(v.sourceTree,c.sourceTree);if(name==='preparation.json')assert.equal(v.tree,c.sourceTree);return {name,bytes:bytes.length,sha256:evidenceHash(bytes)};})};
 return descriptor;
}
// Inputs to this pure verifier must come directly from authenticated GitHub REST requests,
// not caller-supplied JSON files. The CLI below this module establishes that boundary.
export function verifyProducerMetadata(c,{run,jobs,artifacts}){
 context(c);const p=producers[c.kind];
 assert.equal(run.id,c.runId);assert.equal(run.run_attempt,c.runAttempt);assert.equal(run.path,p.workflow);assert.equal(run.head_sha,c.sourceHead);
 assert.equal(run.repository?.id,repositoryId);assert.equal(run.head_repository?.id,repositoryId);
 assert.equal(run.repository?.full_name,repository);assert.equal(run.head_repository?.full_name,repository);
 assert.ok(['pull_request','workflow_dispatch','push'].includes(run.event),'Unsupported producer event');
 assert.equal(run.status,'completed');assert.equal(run.conclusion,'success');
 assert.ok(Array.isArray(jobs.jobs)&&jobs.total_count===jobs.jobs.length,'Incomplete job inventory');
 const matching=jobs.jobs.filter(j=>j.name===p.job);
 assert.equal(matching.length,1,'Required producer job missing or ambiguous');const job=matching[0];
 assert.equal(job.run_id,c.runId);assert.equal(job.run_attempt,c.runAttempt);assert.equal(job.status,'completed');assert.equal(job.conclusion,'success');assert.ok(id(job.id));
 for(const name of [...p.steps,'Pack DAL provenance reports','Upload DAL provenance reports']){
  const rows=job.steps.filter(s=>s.name===name);assert.equal(rows.length,1,'Missing or ambiguous step '+name);assert.equal(rows[0].status,'completed');assert.equal(rows[0].conclusion,'success');
 }
 assert.ok(Array.isArray(artifacts.artifacts)&&artifacts.total_count===artifacts.artifacts.length,'Incomplete artifact inventory');
 const matches=artifacts.artifacts.filter(a=>a.name===artifactName(c.kind,c.runAttempt));
 assert.equal(matches.length,1,'Missing or ambiguous attempt-specific artifact');const a=matches[0];
 assert.ok(id(a.id)&&a.expired===false&&id(a.size_in_bytes)&&a.size_in_bytes<=maxArchiveBytes&&/^sha256:[a-f0-9]{64}$/.test(a.digest),'Artifact unavailable or missing server digest');
 assert.equal(a.workflow_run?.id,c.runId);assert.equal(a.workflow_run?.head_sha,c.sourceHead);assert.equal(a.workflow_run?.repository_id,repositoryId);assert.equal(a.workflow_run?.head_repository_id,repositoryId);
 return {artifactId:a.id,archiveSha256:a.digest.slice(7),archiveBytes:a.size_in_bytes,jobId:job.id,runId:c.runId,runAttempt:c.runAttempt,workflow:p.workflow};
}
export function verifyArchiveBytes(bytes,metadata){
 assert.ok(Buffer.isBuffer(bytes)&&bytes.length<=maxArchiveBytes);
 assert.equal(bytes.length,metadata.archiveBytes,'Archive length mismatch');assert.ok(hex.test(metadata.archiveSha256));assert.equal(evidenceHash(bytes),metadata.archiveSha256,'GitHub archive digest mismatch');
}
export function verifyReportBundle(c,entries){
 const expected=['provenance.json',...Object.keys(producers[c.kind]?.files??{})].sort();
 assert.deepEqual(Object.keys(entries).sort(),expected,'Unexpected archive entries');
 const {['provenance.json']:descriptor,...files}=entries;
 assert.deepEqual(reportObject(descriptor),describeReports(c,files),'Report provenance descriptor mismatch');
 return Object.fromEntries(Object.entries(files).map(([name,bytes])=>[name,reportObject(bytes)]));
}
export function reconcileProvenanceReports({sourceHead,sourceTree,bundles}){
 assert.deepEqual(Object.keys(bundles).sort(),['academy','hosting','runtime']);
 const report=reconcileHeldEditorialEvidence({sourceHead,sourceTree,runtime:bundles.runtime['runtime.json'],hosting:bundles.hosting['hosting.json'],academy:bundles.academy['academy.json'],preparation:{...bundles.hosting['preparation.json'],sourceHead:bundles.hosting['preparation.json'].checkout}});
 assert.equal(report.status,'REHEARSAL_REPORTS_RECONCILED');
 return {...report,mode:'HELD_EDITORIAL_GITHUB_ARTIFACT_ACCEPTANCE',status:'REHEARSAL_REPORTS_RECONCILED',limitations:'Report contents reconciled. GitHub origin and archive integrity must be established by the authenticated consumer. No signed attestation, faculty approval, production authorization or deployment.'};
}
