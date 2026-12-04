// Same-run, exact-manifest evidence fan-in. Never grants deployment authority.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,cpSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyManifestFiles,validateArtifact} from './search-release.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const lanes=['public','chromium','webkit'];
const publicFiles=['hosting-verification.json','csp-diagnostics.json','ilp-browser-baseline.json','ilp-canvas-probe.json','ilp-workspace-probe.json','ilp-block-builder.json'];
const publicEntries=[...publicFiles,'screenshots'];
function write(p,v){writeFileSync(p,JSON.stringify(v,null,2)+'\n',{flag:'wx'});}
function head(){return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}
function input(dir,expected){
 assert.match(expected,/^[a-f0-9]{64}$/);
 const bytes=readFileSync(join(dir,'manifest.json'));assert.equal(hash(bytes),expected,'Manifest identity mismatch');
 const m=JSON.parse(bytes);assert.equal(m.sourceHead,head());assert.equal(m.deployAuthorized,false);
 verifyManifestFiles(join(dir,'site'),m.files);
 validateArtifact('academy',join(dir,'site'),m,json(join(dir,'firebase.unified-public.json')));
 return m;
}
function scan(root,entries){
 const files=[];
 const visit=(p,r)=>{
  const s=lstatSync(p);assert.ok(!s.isSymbolicLink(),'Evidence symlink');
  if(s.isDirectory()){for(const n of readdirSync(p).sort())visit(join(p,n),r+'/'+n);}
  else{assert.ok(s.isFile());files.push({path:r,sha256:hash(readFileSync(p))});}
 };
 for(const n of entries)visit(join(root,n),n);
 assert.ok(files.length>=entries.length);return files;
}
export function joinExam(shards,{sourceHead,manifestSha256}){
 assert.equal(shards.length,2);
 const rows=[];
 for(const [i,engine] of ['chromium','webkit'].entries()){
  const s=shards[i];assert.equal(s.engine,engine);assert.equal(s.sourceHead,sourceHead);assert.equal(s.manifestSha256,manifestSha256);
  assert.equal(s.mode,'ISOLATED_PREVIEW_NOT_PUBLIC_ARTIFACT');assert.equal(s.deployAuthorized,false);assert.equal(s.liveVerified,false);
  assert.equal(s.rows.length,2);assert.deepEqual(s.rows.map(r=>r.width).sort((a,b)=>a-b),[390,1440]);
  for(const row of s.rows){assert.equal(row.engine,engine);assert.equal(row.status,'passed');for(const k of ['errors','violations','unexpected'])assert.deepEqual(row[k],[]);rows.push(row);}
 }
 return {sourceHead,mode:'ISOLATED_PREVIEW_NOT_PUBLIC_ARTIFACT',rows,deployAuthorized:false,liveVerified:false};
}
function entriesFor(lane){assert.ok(lanes.includes(lane));return lane==='public'?publicEntries:['ilp-exam-studio.'+lane+'.json'];}
function collect(dir,expected,lane,dest){
 const m=input(dir,expected);assert.ok(!existsSync(dest));mkdirSync(dest,{recursive:true});
 const entries=entriesFor(lane);
 for(const n of entries)cpSync(join(dir,n),join(dest,n),{recursive:true,errorOnExist:true,force:false});
 const files=scan(dest,entries);
 write(join(dest,'lane.json'),{lane,sourceHead:m.sourceHead,manifestSha256:expected,files,deployAuthorized:false});
}
function checkedLane(root,lane,m,expected){
 const dir=join(root,lane),entries=entriesFor(lane),meta=json(join(dir,'lane.json'));
 assert.deepEqual(readdirSync(dir).sort(),[...entries,'lane.json'].sort());
 assert.deepEqual(meta,{lane,sourceHead:m.sourceHead,manifestSha256:expected,files:scan(dir,entries),deployAuthorized:false});
 return dir;
}
async function joinAll(dir,expected,root){
 const m=input(dir,expected);
 const ds=Object.fromEntries(lanes.map(l=>[l,checkedLane(root,l,m,expected)]));
 const combined=joinExam(['chromium','webkit'].map(l=>json(join(ds[l],'ilp-exam-studio.'+l+'.json'))),{sourceHead:m.sourceHead,manifestSha256:expected});
 const {auditBrowserEvidence}=await import('./ilp-release-acceptance.mjs');
 auditBrowserEvidence(combined,m.sourceHead,true);
 auditBrowserEvidence(json(join(ds.public,'ilp-block-builder.json')),m.sourceHead,false);
 const report=json(join(ds.public,'hosting-verification.json'));
 assert.equal(report.fileHashesVerified,m.files.length);assert.equal(report.routes,m.routes);assert.equal(report.staticIndexChecks,m.routes);
 assert.equal(report.applicationCspViolations,0);assert.equal(report.screenshotFreeApplicationAcceptance,true);assert.equal(report.deployAuthorized,false);
 assert.deepEqual(report.cspControls.map(r=>r.engine),['chromium','webkit']);
 for(const n of publicEntries){assert.ok(!existsSync(join(dir,n)),'Unexpected pre-existing evidence: '+n);cpSync(join(ds.public,n),join(dir,n),{recursive:true,errorOnExist:true,force:false});}
 write(join(dir,'ilp-exam-studio.json'),combined);
 console.log('All three exact-input browser lanes accepted; four Exam Studio journeys retained.');
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [mode,expected,laneOrRoot,dest]=process.argv.slice(2),dir=resolve('release-evidence/academy-unified-public');
 if(mode==='verify-input')input(dir,expected);
 else if(mode==='collect')collect(dir,expected,laneOrRoot,dest);
 else if(mode==='join')await joinAll(dir,expected,laneOrRoot);
 else throw Error('Unknown evidence operation');
}
