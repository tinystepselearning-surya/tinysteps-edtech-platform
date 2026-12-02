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
