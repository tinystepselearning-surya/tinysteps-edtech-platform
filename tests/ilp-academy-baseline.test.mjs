import test from 'node:test';
import assert from 'node:assert/strict';
import {buildInventory,inspectUnifiedManifest} from '../scripts/ilp-academy-baseline.mjs';
import {programmeRegistry} from '../packages/academy/site/programme-registry.ts';
import {additionalVisuals} from '../packages/academy/content/science-models.ts';
import {advancedVisuals} from '../packages/academy/content/advanced-visuals.ts';
import {models} from '../packages/academy/advanced/lab-models.ts';
import {lessons,pathways} from '../packages/academy/content/school-stem.ts';
const head='a'.repeat(40);
const makeManifest=()=>{
 const paths=[...new Set(['/',...programmeRegistry.map(p=>p.entry)])];
 return {mode:'UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT',sourceHead:head,deployAuthorized:false,routes:paths.length,indexable:paths.length,held:0,programmes:programmeRegistry.map(p=>({id:p.id,path:p.entry})),files:paths.map(path=>({path:path==='/'?'index.html':path.slice(1)+'index.html',sha256:'b'.repeat(64)}))};
};
test('ILP source inventory uses live registries without claiming publication',()=>{
 const r=buildInventory({sourceHead:head});
 assert.equal(r.counts.jeeMainRegisteredModels,additionalVisuals.length+advancedVisuals.length);
 assert.equal(r.counts.advancedRegisteredModels,models.length);
 assert.equal(r.counts.schoolLessons,lessons.length);
 assert.equal(r.counts.schoolPathways,pathways.length);
 assert.equal(r.school.grades.reduce((n,g)=>n+g.lessons,0),lessons.length);
 assert.equal(r.school.grades.reduce((n,g)=>n+g.lessonsWithModel,0),r.counts.schoolLessonsWithModel);
 for(const key of ['duplicateJeeMainModelIds','duplicateAdvancedModelIds','duplicateSchoolLessonIds','missingJeeMainLessonOrChapter','missingAdvancedChapter','missingSchoolPathway'])assert.deepEqual(r.issues[key],[],key);
 assert.equal(r.publicationAuthorized,false);assert.equal(r.deployAuthorized,false);assert.equal(r.liveVerified,false);
 assert.equal(r.unifiedCandidate,null);assert.equal(r.school.entry.inUnifiedCandidate,null);
 assert.ok(r.jeeMain.every(m=>m.linkedRoutes.length>0&&m.linkedRoutes.every(p=>p.inUnifiedCandidate===null)));
});
test('ILP manifest validates exact head, counts and six programme entries',()=>{
 const m=makeManifest(),r=inspectUnifiedManifest(m,head);
 assert.equal(r.routeCount,m.routes);assert.equal(r.verifiedLive,false);
 assert.throws(()=>inspectUnifiedManifest({...m,sourceHead:'c'.repeat(40)},head),/Stale/);
 assert.throws(()=>inspectUnifiedManifest({...m,deployAuthorized:true},head));
 assert.throws(()=>inspectUnifiedManifest({...m,routes:m.routes+1},head),/Route count/);
 assert.throws(()=>inspectUnifiedManifest({...m,held:1},head),/Indexability/);
 assert.throws(()=>inspectUnifiedManifest({...m,files:[...m.files,m.files[0]]},head),/Duplicate/);
 assert.throws(()=>inspectUnifiedManifest({...m,programmes:m.programmes.slice(1)},head));
 assert.throws(()=>inspectUnifiedManifest({...m,files:[...m.files,{path:'../index.html',sha256:'b'.repeat(64)}]},head),/Invalid manifest/);
});
test('ILP absent candidate routes are explicitly reported, not inferred from source',()=>{
 const r=buildInventory({sourceHead:head,manifest:makeManifest()});
 assert.equal(r.school.entry.inUnifiedCandidate,true);
 assert.ok(r.issues.missingCandidateRoutes.length>0);
 assert.ok(r.jeeMain.some(m=>m.linkedRoutes.some(p=>p.inUnifiedCandidate===false)));
});

import {auditPublicArtifact,auditBrowserEvidence,auditAcademicInventory,dimensions} from '../scripts/ilp-release-acceptance.mjs';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
test('11B exact-head artifact audit rejects leaks, stale hashes, extra files and authorization',()=>{const dir=mkdtempSync(join(tmpdir(),'ilp-acceptance-'));try{const html='<html>Public Academy</html>',sha256=createHash('sha256').update(html).digest('hex');writeFileSync(join(dir,'index.html'),html);const m={mode:'UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT',sourceHead:head,deployAuthorized:false,currentCycleVerified:false,independentFacultyApproved:false,productionBaselineVerified:false,files:[{path:'index.html',sha256}]};assert.equal(auditPublicArtifact(m,dir,head).hashesVerified,true);assert.throws(()=>auditPublicArtifact({...m,sourceHead:'c'.repeat(40)},dir,head),/Stale/);assert.throws(()=>auditPublicArtifact({...m,deployAuthorized:true},dir,head));writeFileSync(join(dir,'extra.txt'),'extra');assert.throws(()=>auditPublicArtifact(m,dir,head),/Unmanifested/);rmSync(join(dir,'extra.txt'));const leak='Start suggested revision';writeFileSync(join(dir,'index.html'),leak);assert.throws(()=>auditPublicArtifact(m,dir,head),/hash mismatch/);assert.throws(()=>auditPublicArtifact({...m,files:[{path:'index.html',sha256:createHash('sha256').update(leak).digest('hex')}]},dir,head),/Preview marker leaked/);}finally{rmSync(dir,{recursive:true,force:true});}});
test('11B browser evidence requires every engine and viewport journey, exact head and no CSP or runtime errors',()=>{const rows=['chromium','webkit'].flatMap(engine=>[1440,390].map(width=>({engine,width,height:width===1440?900:844,status:'passed',errors:[],violations:[],unexpected:[],viewportChecks:width===1440?dimensions.flatMap(([width,height])=>Array.from({length:76},(_,i)=>({width,height,lab:'lab-'+i,sceneHeight:120}))):[]})));const r={sourceHead:head,mode:'ISOLATED_PREVIEW_NOT_PUBLIC_ARTIFACT',deployAuthorized:false,liveVerified:false,rows};assert.equal(auditBrowserEvidence(r,head,true).viewportChecks,1216);assert.throws(()=>auditBrowserEvidence({...r,rows:rows.slice(1)},head,true));const bad=structuredClone(r);bad.rows[0].viewportChecks.pop();assert.throws(()=>auditBrowserEvidence(bad,head,true));bad.rows[0]=structuredClone(rows[0]);bad.rows[0].violations.push('connect-src');assert.throws(()=>auditBrowserEvidence(bad,head,true));assert.throws(()=>auditBrowserEvidence({...r,sourceHead:'b'.repeat(40)},head,true),/Stale/);});
test('11B academic inventory remains draft with no publication authority',()=>{const r=auditAcademicInventory();assert.equal(r.distinctModules,76);assert.equal(r.slots,825);assert.equal(r.associations,275);assert.equal(r.facultyApproved,0);assert.equal(r.sourceClaimsIndependentlyReverified,false);assert.equal(r.localHandoffStageable,15);});

import {isPrivateIlpModule,ilpPublicBundleGuard} from '../scripts/ilp-public-bundle-guard.mjs';
test('11D public bundle guard rejects isolated ILP modules and permits existing Academy modules',()=>{for(const id of ['/repo/packages/interactive-learning/assessment/session.ts','C:\\repo\\apps\\ilp-preview\\main.tsx','/repo/packages/interactive-learning/ui/ExamStudio.tsx?raw'])assert.equal(isPrivateIlpModule(id),true);assert.equal(isPrivateIlpModule('/repo/packages/academy/assessment/engine.ts'),false);const plugin=ilpPublicBundleGuard(),ctx={error(msg){throw Error(msg)},getModuleIds(){return ['/repo/apps/ilp-preview/main.tsx']}};assert.throws(()=>plugin.transform.call(ctx,'','/repo/packages/interactive-learning/assessment/bank.ts'),/Isolated ILP module/);assert.throws(()=>plugin.generateBundle.call(ctx,{},{}),/public graph/);assert.throws(()=>plugin.generateBundle.call({...ctx,getModuleIds(){return []}}, {}, {bad:{type:'chunk',modules:{'/repo/apps/ilp-preview/main.tsx':{}}}}),/public output/);});
