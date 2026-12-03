// Run only from an independently reviewed, clean checkout. Uses gh authenticated read-only REST requests.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {lstatSync,readFileSync,mkdirSync,writeFileSync,mkdtempSync,rmSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {repository,repositoryId,producers,describeReports,verifyProducerMetadata,verifyArchiveBytes,verifyReportBundle,reconcileProvenanceReports,maxReportBytes,maxArchiveBytes} from './admissions-dal-l2-provenance.mjs';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const sourceHead=git('rev-parse','HEAD'),sourceTree=git('rev-parse','HEAD^{tree}');
const positive=x=>{assert.match(String(x),/^[1-9][0-9]*$/);const n=Number(x);assert.ok(Number.isSafeInteger(n));return n;};
const base={repository,sourceHead,sourceTree};
const [mode,...args]=process.argv.slice(2);
function safeRead(p){const s=lstatSync(p);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size<=maxReportBytes,'Unsafe report file');return readFileSync(p);}
const gh=(endpoint,maxBuffer=4*1024*1024)=>execFileSync('gh',['api','--hostname','github.com','--method','GET','-H','X-GitHub-Api-Version: 2022-11-28',endpoint],{maxBuffer,timeout:120000,stdio:['ignore','pipe','pipe']});
const api=endpoint=>JSON.parse(gh(endpoint).toString('utf8'));
const root='/repos/'+repository;
function archiveEntries(bytes,kind){
 // Never extract an archive to disk. Exact allowlisted names, no duplicate members or traversal;
 // decompress only named reports with bounded output.
 const dir=mkdtempSync(join(tmpdir(),'dal-evidence-'));try{
  const zip=join(dir,'artifact.zip');writeFileSync(zip,bytes,{flag:'wx'});
  const listing=execFileSync('unzip',['-Z1',zip],{encoding:'utf8',maxBuffer:65536,timeout:10000}).trimEnd().split('\n');
  const expected=['provenance.json',...Object.keys(producers[kind].files)].sort();
  assert.deepEqual(listing.sort(),expected,'Unexpected ZIP members');
  return Object.fromEntries(expected.map(name=>[name,execFileSync('unzip',['-p',zip,name],{maxBuffer:maxReportBytes,timeout:10000})]));
 }finally{rmSync(dir,{recursive:true,force:true});}
}
if(mode==='pack'){
 const [kind,destination]=args;assert.equal(args.length,2);assert.ok(Object.hasOwn(producers,kind));
 assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.GITHUB_REPOSITORY,repository);
 assert.equal(sourceHead,process.env.CI_EXPECTED_HEAD,'Wrong producer checkout');
 const c={...base,kind,runId:positive(process.env.GITHUB_RUN_ID),runAttempt:positive(process.env.GITHUB_RUN_ATTEMPT)};
 const files=Object.fromEntries(Object.entries(producers[kind].files).map(([name,path])=>[name,safeRead(resolve('release-evidence',path))]));
 const descriptor=describeReports(c,files);assert.ok(!existsSync(destination),'Require a new bundle directory');mkdirSync(destination,{recursive:true});
 for(const [name,bytes] of Object.entries(files))writeFileSync(join(destination,name),bytes,{flag:'wx'});
 writeFileSync(join(destination,'provenance.json'),JSON.stringify(descriptor,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({mode:'HELD_PRODUCER_BUNDLE',kind,sourceHead,productionAuthorized:false}));
}else if(mode==='verify'){
 assert.equal(args.length,3,'Usage: node scripts/verify-admissions-dal-l2-provenance.mjs verify RUNTIME_RUN HOSTING_RUN ACADEMY_RUN');
 assert.equal(git('status','--porcelain','--untracked-files=no'),'','Require clean tracked checkout');
 const ids=args.map(positive);assert.equal(new Set(ids).size,3);
 const remote=api(root+'/git/commits/'+sourceHead);assert.equal(remote.sha,sourceHead);assert.equal(remote.tree.sha,sourceTree);
 const dir=resolve('release-evidence/admissions-dal-provenance');mkdirSync(dir,{recursive:true});
 const output=join(dir,sourceHead+'.json');
 writeFileSync(output,JSON.stringify({mode:'HELD_EDITORIAL_GITHUB_ARTIFACT_ACCEPTANCE',sourceHead,sourceTree,status:'EVIDENCE_INCOMPLETE',productionAuthorized:false,deployAuthorized:false,publicationAuthorized:false},null,2)+'\n');
 const bundles={},origins=[];
 for(const [i,kind] of Object.keys(producers).entries()){
  const runId=ids[i],path=root+'/actions/runs/'+runId,run=api(path),runAttempt=positive(run.run_attempt);
  const c={...base,kind,runId,runAttempt};
  const metadata=verifyProducerMetadata(c,{run,jobs:api(path+'/attempts/'+runAttempt+'/jobs?per_page=100'),artifacts:api(path+'/artifacts?per_page=100')});
  const bytes=gh(root+'/actions/artifacts/'+metadata.artifactId+'/zip',maxArchiveBytes);
  verifyArchiveBytes(bytes,metadata);bundles[kind]=verifyReportBundle(c,archiveEntries(bytes,kind));
  // Reconfirm the run is still the same completed successful attempt, not superseded during download.
  const after=api(path);assert.equal(after.run_attempt,runAttempt);assert.equal(after.status,'completed');assert.equal(after.conclusion,'success');
  origins.push({kind,...metadata});
 }
 const report={...reconcileProvenanceReports({...base,bundles}),status:'GITHUB_ORIGIN_AND_REPORTS_VERIFIED',repository,repositoryId,origins,verifiedAt:new Date().toISOString(),signedAttestationVerified:false,limitations:'Authenticated GitHub REST metadata and archive digests, exact checkout and report bytes verified. This does not attest to independently trusted workflow code, real faculty approvals, live infrastructure or deployment authority.'};
 writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}else throw Error('Unknown provenance operation');
