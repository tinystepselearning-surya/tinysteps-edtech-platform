import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {reconcileNeetCohort} from './reconcile-academy-neet-cohort.mjs';
import {provisionalApInputs,verifyProvisionalScope} from '../packages/academy/site/provisional-release-scope.mjs';
const root=process.cwd(),out=resolve(root,'release-evidence/academy-combined-rehearsal.json');
const baseManifest=JSON.parse(readFileSync(new URL('../docs/architecture/evidence/EDX_24_4_REFRESHED_INTEGRATION_INPUTS.json',import.meta.url),'utf8'));
const args=process.argv.slice(2),provisional=args[0]==='--provisional-ap';
assert.ok(args.length===0||(provisional&&args.length===2),'Usage: node scripts/academy-combined-rehearsal.mjs [--provisional-ap NEW_OUTPUT_DIRECTORY]');
const overlay=provisional?JSON.parse(readFileSync(new URL('../docs/architecture/evidence/EDX_24_2_PROVISIONAL_RELEASE_INPUTS.json',import.meta.url),'utf8')):null;
const m=provisional?provisionalApInputs(baseManifest,overlay):baseManifest;
const releaseDir=provisional?resolve(args[1]):null;
if(provisional){assert.ok(releaseDir!==root&&!releaseDir.startsWith(root+'/'),'Output must be outside source checkout');assert.ok(!existsSync(releaseDir),'Use a new output directory');}

const temporary=mkdtempSync(join(tmpdir(),'academy-integration-')),index=join(temporary,'index'),worktree=join(temporary,'candidate');
const env={...process.env,GIT_AUTHOR_NAME:'Academy integration rehearsal',GIT_AUTHOR_EMAIL:'rehearsal@example.invalid',GIT_COMMITTER_NAME:'Academy integration rehearsal',GIT_COMMITTER_EMAIL:'rehearsal@example.invalid'};
const report={mode:'DISPOSABLE_COMBINED_REHEARSAL_NO_BRANCH_MERGE',inputs:m.programmes,steps:[],sourcePreservation:null,combinedBuildVerified:false,publicationAuthorized:false,deployAuthorized:false};
function save(){mkdirSync(resolve(root,'release-evidence'),{recursive:true});writeFileSync(out,JSON.stringify(report,null,2)+'\n');}
function run(args,extra={}){const r=spawnSync('git',args,{cwd:root,env,maxBuffer:32*1024*1024,encoding:'utf8',...extra});if(r.error)throw r.error;return r;}
function git(args,extra={}){const r=run(args,extra);assert.equal(r.status,0,r.stderr||r.stdout);return r.stdout.trim();}
function read(ref,path){const r=run(['show',ref+':'+path]);assert.equal(r.status,0,r.stderr);return r.stdout;}
function replaceOnce(s,a,b){assert.ok(s.includes(a)&&s.indexOf(a)===s.lastIndexOf(a),'Resolution anchor missing or repeated: '+a.slice(0,100));return s.replace(a,b);}
function resolveHome(current,incoming,path){
 let s=read(current,path),other=read(incoming,path);
 for(const marker of ["import {AdvancedLabPreview} from './AdvancedLabPreview';","import {AdvancedAssessmentPreview} from './AdvancedAssessmentPreview';","Open JEE Advanced programme development preview","<AdvancedLabPreview/>","<AdvancedAssessmentPreview/>"])assert.ok(other.includes(marker),marker);
 if(!s.includes('reference types="vite/client"'))s='/// <reference types="vite/client" />\n'+s;
 s=replaceOnce(s,"import {InteractiveLab} from './InteractiveLab';","import {InteractiveLab} from './InteractiveLab';\nimport {AdvancedLabPreview} from './AdvancedLabPreview';\nimport {AdvancedAssessmentPreview} from './AdvancedAssessmentPreview';");
 s=replaceOnce(s,'<InteractiveLab go={go}/>','<InteractiveLab go={go}/>\n {import.meta.env.DEV&&<p className="inst-note"><a href="/jee-advanced/">Open JEE Advanced programme development preview</a></p>}{import.meta.env.DEV&&<><AdvancedLabPreview/><AdvancedAssessmentPreview/></>}');
 assert.ok(s.includes('disabled={!ready}'),'JEE hydration safeguard lost');return s;
}
function resolveBuild(current,incoming,path){
 const s=read(current,path),other=read(incoming,path);
 for(const marker of ['Advanced draft route leaked into public catalogue','Advanced draft route leaked into sitemap','Advanced preview link leaked into public HTML','Advanced draft asset leaked into public JS'])assert.ok(s.includes(marker)&&other.includes(marker),marker);
 assert.ok(s.includes('verifyExistingPublicScope(publicRoutes)')&&s.includes('Review-only programme link leaked')&&s.includes('{8,}'),'Release guard missing');return s;
}
function resolveStem(current,incoming,path){
 const ancestor=read(m.commonAncestor,path).split('\n'),other=read(incoming,path).split('\n'),ours=read(current,path);
 let pre=0,post=0;while(pre<ancestor.length&&ancestor[pre]===other[pre])pre++;
 while(post<ancestor.length-pre&&ancestor[ancestor.length-1-post]===other[other.length-1-post])post++;
 assert.equal(pre+post,ancestor.length,'STEM smoke changes no longer a pure insertion; review manually');
 const inserted=other.slice(pre,other.length-post).join('\n');
 assert.ok(inserted.includes("await page.goto(origin+'/classes-6-10/');")&&inserted.includes('STEM curriculum quality review'),'STEM browser block missing');
 const anchor=ancestor[pre-1]+'\n';return replaceOnce(ours,anchor,anchor+inserted+'\n');
}
const resolutions={'jee-advanced':{'apps/academy-public/src/AcademyHome.tsx':resolveHome,'scripts/build-academy-public-routes.mjs':resolveBuild},'school-stem':{'scripts/academy-lab-smoke.mjs':resolveStem}};
let worktreeCreated=false;
try{
 assert.equal(m.publicationAuthorized,false);assert.equal(m.deployAuthorized,false);assert.equal(m.programmes.length,6);assert.equal(new Set(m.programmes.map(p=>p.id)).size,6);
 let current=git(['rev-parse','HEAD']);report.foundationCheckout=current;
 if(provisional){git(['merge-base','--is-ancestor',overlay.foundation,current]);git(['merge-base','--is-ancestor',overlay.programmeOverrides[0].acceptedPredecessor,overlay.programmeOverrides[0].sha]);report.provisionalScope=overlay;save();}
 for(const p of m.programmes){assert.match(p.sha,/^[a-f0-9]{40}$/);git(['cat-file','-e',p.sha+'^{commit}']);git(['merge-base','--is-ancestor',m.commonAncestor,p.sha]);}
 git(['merge-base','--is-ancestor',m.foundation,current]);git(['merge-base','--is-ancestor',m.programmes.find(p=>p.id==='jee-main').sha,current]);
 for(const p of m.programmes.filter(p=>p.id!=='jee-main')){
  const step={programme:p.id,sha:p.sha,conflicts:[],resolved:[],status:'started'};report.steps.push(step);save();
  const result=run(['merge-tree','--write-tree','--name-only',current,p.sha]);
  assert.ok(result.status===0||result.status===1,result.stderr||result.stdout);
  const lines=result.stdout.split('\n'),tree=lines[0].trim();assert.match(tree,/^[a-f0-9]{40}$/);
  const conflicts=result.status===1?lines.slice(1,lines.indexOf('',1)):[];step.conflicts=conflicts;
  const known=resolutions[p.id]||{};
  for(const path of conflicts)assert.ok(Object.hasOwn(known,path),'Unexpected conflict: '+path);
  const indexEnv={...env,GIT_INDEX_FILE:index};
  git(['read-tree',tree],{env:indexEnv});
  for(const [path,resolver] of Object.entries(known)){
   const content=resolver(current,p.sha,path);
   const blob=git(['hash-object','-w','--stdin'],{input:content});
   git(['update-index','--add','--cacheinfo','100644',blob,path],{env:indexEnv});step.resolved.push(path);
  }
  const resolvedTree=git(['write-tree'],{env:indexEnv});
  current=git(['-c','commit.gpgsign=false','commit-tree',resolvedTree,'-p',current,'-p',p.sha,'-m','Disposable rehearsal: '+p.id]);step.syntheticCommit=current;step.status='assembled';save();
 }
 report.syntheticHead=current;
 const changed=new Map();
 for(const p of m.programmes){git(['merge-base','--is-ancestor',p.sha,current]);const r=run(['diff','--name-only','-z',m.commonAncestor,p.sha]);assert.equal(r.status,0,r.stderr);for(const path of r.stdout.split('\0').filter(Boolean)){const owners=changed.get(path)||[];owners.push(p);changed.set(path,owners);}}
 const exceptions=new Set(Object.values(resolutions).flatMap(x=>Object.keys(x))),mismatches=[];let verified=0;
 for(const [path,owners] of changed){if(exceptions.has(path))continue;assert.equal(owners.length,1,'Unexpected shared path '+path);
 const expected=run(['rev-parse','--verify',owners[0].sha+':'+path]),actual=run(['rev-parse','--verify',current+':'+path]);
 if(expected.status!==actual.status||expected.status===0&&expected.stdout.trim()!==actual.stdout.trim())mismatches.push({path,programme:owners[0].id});else verified++;
 }
 report.sourcePreservation={distinctChangedPaths:changed.size,verifiedUnchangedProgrammePaths:verified,explicitResolutionPaths:[...exceptions],mismatches};save();assert.deepEqual(mismatches,[]);
 git(['worktree','add','--detach',worktree,current]);worktreeCreated=true;
 const neet=m.programmes.find(p=>p.id==='neet');
 git(['merge-base','--is-ancestor',m.historicalNeetCohort,neet.sha]);
 git(['merge-base','--is-ancestor',m.mainBaseline,current]);
 report.mainBaseline=m.mainBaseline;report.mainAncestryVerified=true;
 const reconciled=await reconcileNeetCohort({worktree,readHistorical:path=>read(neet.sha,path),readPriorHistorical:path=>read(m.historicalNeetCohort,path),neetSha:neet.sha});
 // Prevent the public React metadata effect from re-enabling indexing on a separate owner artifact.
 const metaPath='apps/academy-public/src/PublicAcademy.tsx',metaSource=readFileSync(join(worktree,metaPath),'utf8');
 const metaAnchor='useEffect(()=>{const m=publicMetadata(view);document.title=m.title;';
 const reviewMeta="useEffect(()=>{const m=publicMetadata(view);document.title=m.title;if(document.head.querySelector('meta[name=\\\"academy-owner-preview\\\"][content=\\\"true\\\"]')){const robots=document.head.querySelector<HTMLMetaElement>('meta[name=\\\"robots\\\"]');if(robots)robots.content='noindex,nofollow,noarchive';document.head.querySelector('link[rel=\\\"canonical\\\"]')?.remove();document.head.querySelector('script[data-academy-schema]')?.remove();return;}";
 writeFileSync(join(worktree,metaPath),replaceOnce(metaSource,metaAnchor,reviewMeta));
 reconciled.paths.push(metaPath);
 report.neetSharedCohort=reconciled.report;report.explicitIntegrationPatches=reconciled.paths;save();
 const stepCommit=(args)=>{const r=run(args,{cwd:worktree});assert.equal(r.status,0,r.stderr||r.stdout);return r.stdout.trim();};
 stepCommit(['add','--',...reconciled.paths]);
 stepCommit(['-c','commit.gpgsign=false','commit','-m','Explicit integration reconciliation: historical NEET candidate cohort']);
 current=stepCommit(['rev-parse','HEAD']);
 report.syntheticHead=current;report.reconciledTree=stepCommit(['rev-parse','HEAD^{tree}']);save();

 for(const [label,args] of [['dependency install',['ci','--ignore-scripts','--no-fund','--no-audit']],['unit tests',['test']],['platform build',['run','build']],['review build',['run','build:academy-review']],['public build',['run','build:academy-public']]]){
  const step={label,status:'started'};report.steps.push(step);save();const result=spawnSync('npm',args,{cwd:worktree,stdio:'inherit',env:{...env,CI:'true'}});step.exitCode=result.status;step.status=result.status===0?'passed':'failed';save();if(result.error)throw result.error;assert.equal(result.status,0,label+' failed');
 }
 // TG editorial preview is independently verified inside the combined worktree, never the public output.
 const tgStep={label:'TG EAPCET isolated search preview acceptance',status:'started'};report.steps.push(tgStep);save();
 const tgBuild=spawnSync(process.execPath,['scripts/build-tg-eapcet-search-preview.mjs'],{cwd:worktree,stdio:'inherit',env:{...env,CI:'true'}});
 if(tgBuild.error)throw tgBuild.error;assert.equal(tgBuild.status,0,'TG search preview build failed');
 const tgEvidence=JSON.parse(readFileSync(join(worktree,'release-evidence/tg-eapcet-search-preview.json'),'utf8'));
 assert.equal(tgEvidence.authored,135);assert.equal(tgEvidence.planned,731);
 assert.equal(tgEvidence.publiclyIndexable,0);assert.equal(tgEvidence.deployAuthorized,false);
 assert.equal(tgEvidence.depthAudit.chaptersWithDepth,123);assert.equal(tgEvidence.depthAudit.blocks,132);
 assert.equal(tgEvidence.depthAudit.historicalTopicExplanationCandidates,88);assert.equal(tgEvidence.depthAudit.publicationReady,false);
 assert.ok(!tgEvidence.files.some(f=>f.path==='sitemap.xml'||f.path.endsWith('.js')||f.path.endsWith('.json')));
 report.tgSearchAcceptance={sourceSha:m.programmes.find(p=>p.id==='tg-eapcet').sha,authored:tgEvidence.authored,planned:tgEvidence.planned,chapters:tgEvidence.depthAudit.chaptersWithDepth,blocks:tgEvidence.depthAudit.blocks,indexable:0,deployAuthorized:false,publicationReady:false};
 tgStep.status='passed';save();
 report.combinedBuildVerified=true;save();
 if(provisional){
  const step={label:'unified AP provisional artifact rehearsal',status:'started'};report.steps.push(step);save();
  mkdirSync(releaseDir,{recursive:true});
  const apSha=m.programmes.find(p=>p.id==='ap-eapcet').sha,jeeSha=m.programmes.find(p=>p.id==='jee-main').sha;
  const exec=(args)=>{const r=spawnSync(process.execPath,args,{cwd:worktree,stdio:'inherit',env:{...env,CI:'true'}});if(r.error)throw r.error;assert.equal(r.status,0,args[0]+' failed');};
  exec(['scripts/build-ap-eapcet-provisional.mjs',join(releaseDir,'ap-student')]);
  exec(['scripts/verify-ap-integrated-release.mjs',join(worktree,'apps/academy-public/dist'),join(releaseDir,'ap-student'),join(releaseDir,'combined'),join(worktree,'release-evidence/academy-public-build.json'),join(worktree,'firebase.academy-public.json'),jeeSha,apSha,join(releaseDir,'release.json')]);
  const result=JSON.parse(readFileSync(join(releaseDir,'release.json'),'utf8'));
  report.provisionalCandidate=verifyProvisionalScope(result,overlay);
  report.provisionalCandidate.syntheticSourceHead=current;
  report.provisionalCandidate.outputDirectory=releaseDir;
  result.syntheticSourceHead=current;result.unifiedFoundationHead=report.foundationCheckout;result.reconciledTree=report.reconciledTree;
  writeFileSync(join(releaseDir,'release.json'),JSON.stringify(result,null,2)+'\n');
  step.status='passed';save();
  const ownerStep={label:'six-programme owner-review package',status:'started'};report.steps.push(ownerStep);save();
  const ownerScript=join(worktree,'scripts/build-academy-owner-preview.mjs');
  const {buildOwnerPreview}=await import(pathToFileURL(ownerScript).href);
  const owner=await buildOwnerPreview({root:worktree,releaseDir,candidate:result});
  report.ownerPreview={routes:owner.routes,programmes:owner.programmes,deployAuthorized:false};ownerStep.status='passed';save();
 }
}catch(error){report.error=String(error);save();throw error;}
finally{if(worktreeCreated)git(['worktree','remove','--force',worktree]);rmSync(temporary,{recursive:true,force:true});console.log(JSON.stringify(report,null,2));}
