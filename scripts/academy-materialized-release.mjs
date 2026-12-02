// Phase 24.4: verify the materialized source itself, not an older reconstructed tree.
// This produces candidate artifacts only. It never authenticates, merges branches or deploys.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {spawnSync} from 'node:child_process';
import {verifyProvisionalScope} from '../packages/academy/site/provisional-release-scope.mjs';
import {verifySourceReconciliation} from './academy-source-reconciliation.mjs';
const root=process.cwd(),dest=resolve(process.argv[2]??'');
assert.equal(process.argv.length,3,'Usage: node scripts/academy-materialized-release.mjs NEW_OUTPUT_DIRECTORY');
assert.ok(dest!==root&&!dest.startsWith(root+sep)&&!existsSync(dest),'Use a new external output directory');
const evidence=resolve(root,'release-evidence/academy-combined-rehearsal.json');
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const manifest=json('docs/architecture/evidence/EDX_24_4_CONSOLIDATED_SOURCE_INPUTS.json');
const overlay=json('docs/architecture/evidence/EDX_24_2_PROVISIONAL_RELEASE_INPUTS.json');
function git(args){const r=spawnSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});if(r.error)throw r.error;assert.equal(r.status,0,r.stderr||r.stdout);return r.stdout.trim();}
const head=git(['rev-parse','HEAD']),tree=git(['rev-parse','HEAD^{tree}']);
const report={mode:'EXACT_MATERIALIZED_SOURCE_NO_DEPLOYMENT',sourceHead:head,sourceTree:tree,main:manifest.main,inputs:manifest.programmes,steps:[],publicationAuthorized:false,deployAuthorized:false};
const save=()=>{mkdirSync(resolve(root,'release-evidence'),{recursive:true});writeFileSync(evidence,JSON.stringify(report,null,2)+'\n')};
function step(label,cmd,args){const s={label,status:'started'};report.steps.push(s);save();const r=spawnSync(cmd,args,{cwd:root,stdio:'inherit',env:{...process.env,CI:'true'}});s.exitCode=r.status;s.status=r.status===0?'passed':'failed';save();if(r.error)throw r.error;assert.equal(r.status,0,label+' failed')}
try{
 assert.equal(manifest.scope,'ACADEMY_CONSOLIDATED_SOURCE_CANDIDATE_NO_DEPLOYMENT');
 assert.equal(manifest.publicationAuthorized,false);assert.equal(manifest.deployAuthorized,false);
 assert.equal(overlay.publicationAuthorized,false);assert.equal(overlay.deployAuthorized,false);
 assert.equal(git(['status','--porcelain','--untracked-files=no']),'','Tracked source must be clean');
 assert.deepEqual(manifest.programmes.map(p=>p.id).sort(),['ap-eapcet','jee-advanced','jee-main','neet','school-stem','tg-eapcet']);
 for(const sha of [manifest.main,...manifest.programmes.map(p=>p.sha)]){
  assert.match(sha,/^[a-f0-9]{40}$/);
  git(['merge-base','--is-ancestor',sha,head]);
 }
 // Do not silently claim main reconciliation from a stale source checkout.
 const main=git(['rev-parse','refs/remotes/origin/main']);
 const r06Path='docs/architecture/evidence/EDX_ACADEMY_R06_SOURCE_SUCCESSOR.json';
 const successorPath=existsSync(r06Path)?r06Path:'docs/architecture/evidence/EDX_ACADEMY_R04_SOURCE_SUCCESSOR.json';
 const successor=existsSync(successorPath)?json(successorPath):null;
 const reconciliationPath='docs/architecture/evidence/EDX_CI_ACADEMY_SOURCE_RECONCILIATION.json';
 const reconciliation=existsSync(reconciliationPath)?json(reconciliationPath):null;
 if(reconciliation){
  report.ciSourceReconciliation=verifySourceReconciliation({git,successor,reconciliation,main,head});
  save();
 }else assert.equal(main,successor?.baselineMain??manifest.main,'Main advanced: refresh consolidated source manifest and reconcile again');
 if(successor){
  assert.equal(successor.scope,successorPath===r06Path?'ACADEMY_R06_SOURCE_SUCCESSOR_NO_DEPLOYMENT':'ACADEMY_R04_SOURCE_SUCCESSOR_NO_DEPLOYMENT');
  assert.equal(successor.publicationAuthorized,false);assert.equal(successor.deployAuthorized,false);
  for(const sha of [successor.priorAcceptedSource,successor.baselineMain]){assert.match(sha,/^[0-9a-f]{40}$/);git(['merge-base','--is-ancestor',sha,head]);}
  git(['merge-base','--is-ancestor',successor.priorAcceptedSource,successor.baselineMain]);
  assert.equal(git(['rev-parse',successor.baselineMain+'^{tree}']),successor.baselineTree);
  const changedBetween=(a,b)=>git(['diff','--name-only','--no-renames','-z',a,b]).split('\0').filter(Boolean).sort();
  assert.deepEqual(changedBetween(successor.priorAcceptedSource,successor.baselineMain),[...successor.priorAcceptedChanges].sort(),'Unexpected accepted baseline delta');
  if(!reconciliation)assert.deepEqual(changedBetween(successor.baselineMain,head),[...successor.allowedCandidateChanges].sort(),'Unexpected successor candidate delta');
  report.successorSource={baselineMain:successor.baselineMain,baselineTree:successor.baselineTree,priorAcceptedSource:successor.priorAcceptedSource,changedPaths:changedBetween(successor.baselineMain,head)};save();
 }
 assert.equal(git(['rev-parse','HEAD']),head);
 // A materialized release is not a disposable historical merge. Verify the frozen
 // exact tree and every input lineage, then allow only explicitly recorded CI fixes.
 const freezePath='docs/architecture/evidence/EDX_PLATFORM_R01_SOURCE_FREEZE.json';
 if(existsSync(freezePath)){
  const freeze=json(freezePath);
  assert.equal(freeze.scope,'PLATFORM_R01_EXACT_SOURCE_FREEZE_NO_DEPLOYMENT');
  assert.equal(freeze.publicationAuthorized,false);assert.equal(freeze.deployAuthorized,false);
  for(const sha of [freeze.frozenSource,...freeze.sourceInputs]){
   assert.match(sha,/^[a-f0-9]{40}$/);
   git(['merge-base','--is-ancestor',sha,head]);
  }
  assert.equal(git(['rev-parse',freeze.frozenSource+'^{tree}']),freeze.frozenTree);
  const changed=git(['diff','--name-only','--no-renames','-z',freeze.frozenSource,successor?.priorAcceptedSource??head]).split('\0').filter(Boolean).sort();
  assert.deepEqual(changed,[...freeze.allowedFollowupPaths].sort(),'Unexpected source changes after final integration freeze');
  report.sourcePreservation={frozenSource:freeze.frozenSource,frozenTree:freeze.frozenTree,verifiedBaselinePaths:freeze.verifiedLeafPaths,approvedControlChanges:changed,inputAncestryVerified:true};save();
 }
 const ap=manifest.programmes.find(p=>p.id==='ap-eapcet'),jee=manifest.programmes.find(p=>p.id==='jee-main');
 assert.equal(ap.sha,overlay.programmeOverrides[0].sha);
 step('install exact lockfile','npm',['ci','--ignore-scripts','--no-fund','--no-audit']);
 step('full regression suite','npm',['test']);
 step('platform and Admissions build','npm',['run','build']);
 step('existing Academy review build','npm',['run','build:academy-review']);
 step('existing Academy public build','npm',['run','build:academy-public']);
 // Preserve #147 TG depth and isolation acceptance on the actual materialized checkout.
 step('TG EAPCET isolated search preview acceptance',process.execPath,['scripts/build-tg-eapcet-search-preview.mjs']);
 const tgEvidence=json('release-evidence/tg-eapcet-search-preview.json');
 assert.equal(tgEvidence.authored,135);assert.equal(tgEvidence.planned,731);
 assert.equal(tgEvidence.publiclyIndexable,0);assert.equal(tgEvidence.deployAuthorized,false);
 assert.equal(tgEvidence.depthAudit.chaptersWithDepth,123);assert.equal(tgEvidence.depthAudit.blocks,132);
 assert.equal(tgEvidence.depthAudit.historicalTopicExplanationCandidates,88);assert.equal(tgEvidence.depthAudit.publicationReady,false);
 assert.ok(!tgEvidence.files.some(f=>f.path==='sitemap.xml'||f.path.endsWith('.js')||f.path.endsWith('.json')));
 report.tgSearchAcceptance={sourceSha:manifest.programmes.find(p=>p.id==='tg-eapcet').sha,authored:tgEvidence.authored,planned:tgEvidence.planned,chapters:tgEvidence.depthAudit.chaptersWithDepth,blocks:tgEvidence.depthAudit.blocks,indexable:0,deployAuthorized:false,publicationReady:false};save();
 mkdirSync(dest,{recursive:true});
 step('AP student subtree',process.execPath,['scripts/build-ap-eapcet-provisional.mjs',join(dest,'ap-student')]);
 step('combined public artifact acceptance',process.execPath,['scripts/verify-ap-integrated-release.mjs','apps/academy-public/dist',join(dest,'ap-student'),join(dest,'combined'),'release-evidence/academy-public-build.json','firebase.academy-public.json',jee.sha,ap.sha,join(dest,'release.json')]);
 const candidate=json(join(dest,'release.json'));
 report.provisionalCandidate=verifyProvisionalScope(candidate,overlay);
 // Preserve existing manifest fields for consumer compatibility; source is the actual checkout.
 candidate.sourceHead=head;candidate.sourceTree=tree;candidate.sourceMode='EXACT_MATERIALIZED_SOURCE';
 candidate.syntheticSourceHead=head;candidate.reconciledTree=tree;candidate.unifiedFoundationHead=head;
 candidate.programmeInputs=manifest.programmes;
 writeFileSync(join(dest,'release.json'),JSON.stringify(candidate,null,2)+'\n');
 const {buildOwnerPreview}=await import('./build-academy-owner-preview.mjs');
 const review=await buildOwnerPreview({root,releaseDir:dest,candidate});
 assert.equal(review.sourceHead,head);assert.equal(review.sourceTree,tree);
 review.sourceMode='EXACT_MATERIALIZED_SOURCE';review.programmeInputs=manifest.programmes;
 writeFileSync(join(dest,'owner-review-manifest.json'),JSON.stringify(review,null,2)+'\n');
 report.ownerPreview={routes:review.routes,files:review.files.length,programmes:review.programmes,sourceHead:head,sourceTree:tree};
 assert.equal(git(['rev-parse','HEAD']),head);
 assert.equal(git(['status','--porcelain','--untracked-files=no']),'','Build modified tracked source');
 report.combinedBuildVerified=true;save();console.log(JSON.stringify(report,null,2));
}catch(e){report.error=String(e);save();throw e;}
