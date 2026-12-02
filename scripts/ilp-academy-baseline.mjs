// ILP00-B: executable inventory of existing Academy learning assets.
// Read-only with respect to source and Hosting; outputs local evidence, never deploys.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {additionalVisuals} from '../packages/academy/content/science-models.ts';
import {advancedVisuals} from '../packages/academy/content/advanced-visuals.ts';
import {guidedExperiments} from '../packages/academy/content/guided-experiments.ts';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {chapterPages} from '../packages/academy/site/knowledge-pages.ts';
import {conceptPages} from '../packages/academy/site/academic-pages.ts';
import {publicRoutes} from '../packages/academy/site/public-routes.ts';
import {reviewRoutes} from '../packages/academy/site/review-routes.ts';
import {programmeRegistry} from '../packages/academy/site/programme-registry.ts';
import {models as advancedModels} from '../packages/academy/advanced/lab-models.ts';
import {candidateRoutes} from '../packages/academy/advanced/programme-routes.ts';
import {grades,pathways,lessons} from '../packages/academy/content/school-stem.ts';

const sortedUnique=values=>[...new Set(values)].sort();
const duplicates=values=>{const seen=new Set(),repeat=new Set();for(const value of values){if(seen.has(value))repeat.add(value);seen.add(value);}return [...repeat].sort();};
const htmlRoute=path=>path==='index.html'?'/':'/'+path.slice(0,-'index.html'.length);
export function inspectUnifiedManifest(manifest,sourceHead){
 assert.equal(manifest.mode,'UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT','Not a unified student candidate');
 assert.equal(manifest.sourceHead,sourceHead,'Stale or unrelated candidate SHA');
 assert.equal(manifest.deployAuthorized,false);
 assert.ok(Array.isArray(manifest.files));
 assert.ok(manifest.files.every(f=>typeof f.path==='string'&&f.path.length>0&&!f.path.startsWith('/')&&!f.path.includes('\\')&&!f.path.split('/').some(part=>part==='..'||part==='.'||!part)&&/^[a-f0-9]{64}$/.test(f.sha256)),'Invalid manifest file');
 assert.equal(duplicates(manifest.files.map(f=>f.path)).length,0,'Duplicate manifest file');
 const paths=manifest.files.filter(f=>f.path==='index.html'||f.path.endsWith('/index.html')).map(f=>htmlRoute(f.path)).sort();
 assert.equal(paths.length,manifest.routes,'Route count mismatch');
 assert.ok(paths.includes('/'),'Missing home');
 assert.ok(Number.isInteger(manifest.indexable)&&manifest.indexable>=0&&Number.isInteger(manifest.held)&&manifest.held>=0);
 assert.equal(manifest.indexable+manifest.held,paths.length,'Indexability count mismatch');
 assert.ok(Array.isArray(manifest.programmes));
 assert.deepEqual(sortedUnique(manifest.programmes.map(p=>p.id)),sortedUnique(programmeRegistry.map(p=>p.id)));
 assert.equal(duplicates(manifest.programmes.map(p=>p.id)).length,0);
 for(const p of programmeRegistry)assert.ok(manifest.programmes.some(m=>m.id===p.id&&m.path===p.entry)&&paths.includes(p.entry),'Missing programme: '+p.id);
 return {sourceHead,routeCount:paths.length,indexable:manifest.indexable,held:manifest.held,paths,academicReviewStatus:manifest.academicReviewStatus??null,verifiedLive:false,artifactHashVerification:'separate existing search-release gate'};
}
export function buildInventory({sourceHead,manifest=null}){
 assert.match(sourceHead,/^[a-f0-9]{40}$/,'Expected exact Git commit SHA');
 const candidate=manifest?inspectUnifiedManifest(manifest,sourceHead):null;
 const candidatePaths=new Set(candidate?.paths??[]);
 const basePaths=new Set(publicRoutes.map(r=>r.path));
 const dispositions=paths=>paths.map(path=>({path,inBasePublicRegistry:basePaths.has(path),inUnifiedCandidate:candidate?candidatePaths.has(path):null}));
 const draftLessons=new Set(allDrafts.filter(d=>d.body.kind==='lesson').map(d=>d.id));
 const jeeMain=[...additionalVisuals,...advancedVisuals].map(m=>{
  const chapter=chapterPages.find(c=>c.unitId===m.unitId);
  const linked=sortedUnique([...(chapter?[chapter.path]:[]),...conceptPages.filter(c=>c.lessons.some(l=>l.id===m.lessonId)).map(c=>c.path)]);
  return {...m,lessonExists:draftLessons.has(m.lessonId),chapterExists:!!chapter,linkedRoutes:dispositions(linked),guidedExperimentCount:guidedExperiments.filter(g=>g.modelId===m.id).length};
 });
 const advanced=advancedModels.map(m=>{
  const chapter=candidateRoutes.find(r=>r.id===m.chapterId);
  const lab=candidateRoutes.find(r=>r.id==='advanced-lab');
  return {id:m.id,subject:m.subject,chapterId:m.chapterId,lessonId:m.lessonId,practiceIds:m.practiceIds,chapterExists:!!chapter,linkedRoutes:dispositions(sortedUnique([...(chapter?[chapter.path]:[]),...(lab?[lab.path]:[])]))};
 });
 const school=lessons.map(l=>{const p=pathways.find(p=>p.id===l.pathwayId);return {id:l.id,pathwayId:l.pathwayId,grade:p?.grade??null,subject:p?.subject??null,model:l.model??null,questionCount:l.questions.length};});
 const gradeRows=grades.map(grade=>{const rows=school.filter(l=>l.grade===grade);return {grade,pathways:pathways.filter(p=>p.grade===grade).length,lessons:rows.length,lessonsWithModel:rows.filter(l=>l.model).length,questions:rows.reduce((n,l)=>n+l.questionCount,0),modelKeys:sortedUnique(rows.map(l=>l.model).filter(Boolean))};});
 const issues={
  duplicateJeeMainModelIds:duplicates(jeeMain.map(m=>m.id)),
  duplicateAdvancedModelIds:duplicates(advanced.map(m=>m.id)),
  duplicateSchoolLessonIds:duplicates(school.map(l=>l.id)),
  missingJeeMainLessonOrChapter:jeeMain.filter(m=>!m.lessonExists||!m.chapterExists).map(m=>m.id),
  missingAdvancedChapter:advanced.filter(m=>!m.chapterExists).map(m=>m.id),
  missingSchoolPathway:school.filter(l=>l.grade===null).map(l=>l.id),
  missingCandidateRoutes:candidate?sortedUnique([...jeeMain,...advanced].flatMap(m=>m.linkedRoutes.filter(r=>!r.inUnifiedCandidate).map(r=>r.path))):null
 };
 return {mode:'ILP00_SOURCE_REGISTRY_INVENTORY_NO_DEPLOYMENT',sourceHead,publicationAuthorized:false,deployAuthorized:false,liveVerified:false,
  counts:{basePublicRoutes:publicRoutes.length,reviewRoutes:reviewRoutes.length,advancedCandidateRoutes:candidateRoutes.length,jeeMainRegisteredModels:jeeMain.length,advancedRegisteredModels:advanced.length,guidedExperiments:guidedExperiments.length,schoolPathways:pathways.length,schoolLessons:school.length,schoolLessonsWithModel:school.filter(l=>l.model).length,schoolDistinctUsedModelKeys:sortedUnique(school.map(l=>l.model).filter(Boolean)).length},
  jeeMain,advanced,school:{grades:gradeRows,lessons:school,entry:dispositions(['/classes-6-10/'])[0]},issues,unifiedCandidate:candidate,
  limitations:['Counts are separate source registries, not a deduplicated ILP activity total.','Linked routes are registry associations; actual renderer behaviour, content approval and live access need independent evidence.','School lessons use a shared workspace rather than assumed separate URLs.','Optional manifest is SHA-checked and structurally reconciled, not a replacement for the existing final artifact hash/search validation.','No claims about English, academic correctness, performance or deployment.']};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 assert.ok(process.argv.length<=3,'Usage: node scripts/ilp-academy-baseline.mjs [unified-manifest.json]');
 const sourceHead=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const manifest=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):null;
 const report=buildInventory({sourceHead,manifest});
 const dest=resolve('release-evidence/ilp-academy-baseline.json');
 mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({sourceHead,counts:report.counts,schoolGrades:report.school.grades,issues:report.issues,unifiedCandidateRoutes:report.unifiedCandidate?.routeCount??null},null,2));
}
