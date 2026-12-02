// 11B: exact-head evidence gate, read-only for source and Hosting. Never authorizes publication.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {lstatSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {assessmentPathways,buildAssessmentBank} from '../packages/interactive-learning/assessment/bank.ts';
import {auditBank,formatReferences} from '../packages/interactive-learning/assessment/quality.ts';
import {buildCurriculum} from '../packages/interactive-learning/curriculum/bridge.ts';
import {LocalAcademyHandoff} from '../packages/interactive-learning/assessment/academy-handoff.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
export const dimensions=[[360,640],[390,844],[844,390],[768,1024],[1024,768],[1280,720],[1440,900],[1920,1080]];
const marker=/__ilp_exam_studio__|__ilp_block_builder__|ISOLATED_PREVIEW_NOT_PUBLIC_ARTIFACT|TINY STEPS ACADEMY · CURRICULUM REVIEW|Workspace evidence limit reached|Start suggested revision/;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export function auditPublicArtifact(manifest,site,head){
 assert.match(head,/^[a-f0-9]{40}$/);
 assert.equal(manifest.mode,'UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT');
 assert.equal(manifest.sourceHead,head,'Stale manifest');
 for(const key of ['deployAuthorized','currentCycleVerified','independentFacultyApproved','productionBaselineVerified'])assert.equal(manifest[key],false,key+' must remain false');
 assert.ok(Array.isArray(manifest.files)&&manifest.files.length>0);
 const expected=new Map();
 for(const f of manifest.files){
  assert.ok(typeof f.path==='string'&&f.path&&!f.path.startsWith('/')&&!f.path.includes('\\')&&!f.path.split('/').some(p=>!p||p==='.'||p==='..'),'Unsafe manifest path');
  assert.match(f.sha256,/^[a-f0-9]{64}$/);
  assert.ok(!expected.has(f.path),'Duplicate manifest path');expected.set(f.path,f.sha256);
 }
 assert.ok(!lstatSync(site).isSymbolicLink(),'Symlink site root');
 const actual=new Set();let textFiles=0;
 function visit(dir){for(const name of readdirSync(dir)){const p=join(dir,name),s=lstatSync(p);assert.ok(!s.isSymbolicLink(),'Symlink in artifact');if(s.isDirectory()){visit(p);continue;}assert.ok(s.isFile());const rel=relative(site,p).split(sep).join('/');assert.ok(expected.has(rel),'Unmanifested file '+rel);assert.doesNotMatch(rel,/(?:^|\/)(?:ilp-preview|__ilp_exam_studio__|__ilp_block_builder__|release-evidence)(?:\/|$)/i,'Preview path leaked');const bytes=readFileSync(p);assert.equal(hash(bytes),expected.get(rel),'Artifact hash mismatch '+rel);actual.add(rel);if(/\.(?:html|js|mjs|css)$/i.test(rel)){textFiles++;assert.doesNotMatch(bytes.toString('utf8'),marker,'Preview marker leaked '+rel);}}}
 visit(site);assert.equal(actual.size,expected.size,'Missing manifest files');assert.ok(actual.has('index.html')&&textFiles>0);
 return {manifestFiles:actual.size,scannedTextFiles:textFiles,hashesVerified:true,knownPreviewMarkersAbsent:true};
}
export function auditBrowserEvidence(report,head,exam){
 assert.equal(report.sourceHead,head,'Stale browser evidence');
 assert.equal(report.mode,'ISOLATED_PREVIEW_NOT_PUBLIC_ARTIFACT');
 assert.equal(report.deployAuthorized,false);assert.equal(report.liveVerified,false);
 assert.ok(Array.isArray(report.rows));assert.equal(report.rows.length,4);
 const seen=new Set();let viewportChecks=0;
 for(const row of report.rows){
  assert.ok(['chromium','webkit'].includes(row.engine)&&[390,1440].includes(row.width));
  const key=row.engine+':'+row.width;assert.ok(!seen.has(key),'Duplicate browser journey');seen.add(key);
  assert.equal(row.status,'passed');for(const field of ['errors','violations','unexpected'])assert.deepEqual(row[field],[],field+' in '+key);
  if(exam){assert.equal(row.height,row.width===1440?900:844);assert.ok(Array.isArray(row.viewportChecks));
   if(row.width===1440){assert.equal(row.viewportChecks.length,76*dimensions.length);for(const [w,h] of dimensions){const checks=row.viewportChecks.filter(v=>v.width===w&&v.height===h);assert.equal(checks.length,76,'Laboratory count at '+w+'x'+h);assert.equal(new Set(checks.map(v=>v.lab)).size,76,'Duplicate laboratory check');assert.ok(checks.every(v=>typeof v.lab==='string'&&Number.isFinite(v.sceneHeight)&&v.sceneHeight>=120),'Scene below minimum');}}
   else assert.equal(row.viewportChecks.length,0);
   viewportChecks+=row.viewportChecks.length;
  }
 }
 return {journeys:seen.size,viewportChecks,engineTypes:['chromium','webkit'],physicalDevicesVerified:false};
}
export function auditAcademicInventory(){
 const distinct=new Set(),pathways=assessmentPathways.map(pathway=>{const bank=buildAssessmentBank(pathway),quality=auditBank(bank),curriculum=buildCurriculum(pathway);for(const q of bank)distinct.add(q.lab);const links=curriculum.units.flatMap(u=>u.labs);assert.equal(links.reduce((s,l)=>s+l.slots,0),bank.length);assert.equal(quality.reviewRequired,bank.length);assert.equal(quality.sourceVerificationPending,bank.length);assert.equal(quality.publicationReady,false);return {pathway,slots:bank.length,associations:links.length,unitOrHeadingCount:curriculum.units.length,represented:curriculum.units.filter(u=>u.labs.some(l=>l.mapping==='topic-linked')).length,explicitConceptLinks:links.filter(l=>l.concept).length,formatRegistryStatus:formatReferences[pathway].status,sourceVerificationPending:quality.sourceVerificationPending,structuralCandidates:quality.structuralCandidates,reviewRequired:quality.reviewRequired,provisional:curriculum.provisional};});
 assert.equal(distinct.size,76);assert.equal(pathways.reduce((n,p)=>n+p.slots,0),825);assert.equal(pathways.reduce((n,p)=>n+p.associations,0),275);
 const main=pathways.find(p=>p.pathway==='JEE Main');assert.equal(main.unitOrHeadingCount,54);assert.equal(main.represented,37);assert.equal(main.explicitConceptLinks,15);
 const queue=new LocalAcademyHandoff(academicReference).queue();assert.equal(queue.total,825);assert.equal(queue.facultyApproved,0);assert.equal(queue.publicationEligible,false);
 return {distinctModules:distinct.size,slots:825,associations:275,pathways,localHandoffStageable:queue.stageable,facultyApproved:0,sourceClaimsIndependentlyReverified:false};
}
export function releaseAcceptance({head,manifest,site,exam,builder}){
 return {mode:'ILP_CONSOLIDATED_ACCEPTANCE_NO_DEPLOYMENT',sourceHead:head,artifact:auditPublicArtifact(manifest,site,head),exam:auditBrowserEvidence(exam,head,true),builder:auditBrowserEvidence(builder,head,false),inventory:auditAcademicInventory(),automatedEvidenceAccepted:true,blockers:['Independent faculty review of draft questions and models','Primary-source syllabus and exam-pattern re-verification; historical/current-cycle crosswalk approval','Physical device and accessibility acceptance','Production authorization and live verification','Authenticated persistent learner evidence and approved multi-programme integration'],academicApproved:false,publicationReady:false,deployAuthorized:false,liveVerified:false};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const dir=resolve(process.argv[2]??'release-evidence/academy-unified-public'),head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),json=name=>JSON.parse(readFileSync(join(dir,name),'utf8'));
 const report=releaseAcceptance({head,manifest:json('manifest.json'),site:join(dir,'site'),exam:json('ilp-exam-studio.json'),builder:json('ilp-block-builder.json')});
 writeFileSync(join(dir,'ilp-release-acceptance.json'),JSON.stringify(report,null,2)+'\n');
 console.log('ILP exact-head acceptance evidence: '+report.inventory.distinctModules+' modules, '+report.inventory.slots+' draft slots, '+report.exam.viewportChecks+' layout checks; publication blocked.');
}
