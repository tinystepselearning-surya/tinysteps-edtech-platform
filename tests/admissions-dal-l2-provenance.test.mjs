import test from 'node:test';
import assert from 'node:assert/strict';
import {repository,repositoryId,producers,artifactName,evidenceHash,describeReports,verifyProducerMetadata,verifyArchiveBytes,verifyReportBundle} from '../scripts/admissions-dal-l2-provenance.mjs';
const c={kind:'runtime',repository,sourceHead:'a'.repeat(40),sourceTree:'b'.repeat(40),runId:101,runAttempt:2};
const bytes=Buffer.from('archive fixture'),p=producers.runtime,repo={id:repositoryId,full_name:repository};
function fixture(){
 return {run:{id:101,run_attempt:2,path:p.workflow,head_sha:c.sourceHead,repository:repo,head_repository:repo,event:'pull_request',status:'completed',conclusion:'success'},
 jobs:{total_count:1,jobs:[{id:102,run_id:101,run_attempt:2,name:p.job,status:'completed',conclusion:'success',steps:[...p.steps,'Pack DAL provenance reports','Upload DAL provenance reports'].map(name=>({name,status:'completed',conclusion:'success'}))}]},
 artifacts:{total_count:1,artifacts:[{id:103,name:artifactName('runtime',2),expired:false,size_in_bytes:bytes.length,digest:'sha256:'+evidenceHash(bytes),workflow_run:{id:101,head_sha:c.sourceHead,repository_id:repositoryId,head_repository_id:repositoryId}}]}};
}
test('exact repository, head, completed workflow, attempt, job, steps and artifact are required',()=>{
 const f=fixture(),m=verifyProducerMetadata(c,f);verifyArchiveBytes(bytes,m);assert.equal(m.artifactId,103);
 for(const change of [f=>f.run.head_sha='c'.repeat(40),f=>f.run.run_attempt=1,f=>f.run.path='other.yml',f=>f.run.head_repository={id:1,full_name:'fork/repo'},f=>f.run.conclusion='failure',f=>f.jobs.jobs[0].steps[0].conclusion='skipped',f=>f.jobs.jobs[0].run_attempt=1,f=>f.jobs.total_count=2,f=>f.artifacts.artifacts[0].name=artifactName('runtime',1),f=>f.artifacts.artifacts[0].expired=true,f=>delete f.artifacts.artifacts[0].digest,f=>f.artifacts.artifacts[0].workflow_run.id=99,f=>f.artifacts.artifacts.push(f.artifacts.artifacts[0])]){
  const bad=structuredClone(fixture());change(bad);assert.throws(()=>verifyProducerMetadata(c,bad));
 }
 assert.throws(()=>verifyArchiveBytes(Buffer.from('archive fixturE'),m));
});
test('bundle verifies exact file bytes and producer identity; missing or injected entries fail',()=>{
 const report=Buffer.from(JSON.stringify({sourceHead:c.sourceHead,sourceTree:c.sourceTree,productionAuthorized:false,deployAuthorized:false}));
 const files={'runtime.json':report},descriptor=Buffer.from(JSON.stringify(describeReports(c,files))),entries={...files,'provenance.json':descriptor};
 assert.equal(verifyReportBundle(c,entries)['runtime.json'].sourceHead,c.sourceHead);
 assert.throws(()=>verifyReportBundle(c,{...entries,'extra.json':report}));
 assert.throws(()=>verifyReportBundle({...c,runAttempt:3},entries));
 assert.throws(()=>verifyReportBundle(c,{...entries,'runtime.json':Buffer.concat([report,Buffer.from('\n')])}));
 assert.throws(()=>describeReports(c,{'runtime.json':Buffer.from(JSON.stringify({sourceHead:'c'.repeat(40),sourceTree:c.sourceTree,productionAuthorized:false,deployAuthorized:false}))}));
 assert.throws(()=>describeReports(c,{'runtime.json':Buffer.from(JSON.stringify({sourceHead:c.sourceHead,sourceTree:c.sourceTree,productionAuthorized:true,deployAuthorized:false}))}));
});
