import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {publicRoutes,publicMetadata} from '../packages/academy/site/public-routes.ts';
import {reviewRouteFile} from '../packages/academy/site/review-routes.ts';
const evidence=resolve('release-evidence'),dist=resolve('apps/academy-public/dist');
const read=name=>JSON.parse(readFileSync(resolve(evidence,name),'utf8'));
const inventory=read('academy-academic-inventory.json'),seo=read('academy-public-seo-audit.json'),hosting=read('academy-public-hosting.json'),build=read('academy-public-build.json'),regression=read('academy-seo-regression.json'),plan=read('academy-publication-plan.json');
const s=inventory.summary,assessment=inventory.assessmentReadiness,papers=assessment.paperReadiness.papers.filter(p=>p.complete);
assert.equal(s.questions,628);assert.equal(s.lessons,180);assert.equal(s.concepts,205);assert.equal(s.units,54);assert.equal(s.conceptsWithLessons,205);assert.equal(s.conceptsWithQuestions,205);assert.equal(s.conceptsBelowThree,0);
for(const k of ['lessonsMissingBlocks','shortSolutionScreen','exactStemGroups','exactSolutionGroups','duplicateChoiceQuestions'])assert.equal(s[k],0,k);
assert.equal(s.models,23);assert.equal(s.guidedExperiments,16);assert.equal(assessment.chapterBlueprints.length,54);assert.ok(assessment.chapterBlueprints.every(p=>p.complete&&p.questionIds.length===6));
assert.equal(papers.length,4);const allIds=papers.flatMap(p=>p.questionIds);assert.equal(allIds.length,300);assert.equal(new Set(allIds).size,300);for(const p of papers){assert.equal(p.questionIds.length,75);assert.deepEqual(p.coverage.map(c=>[c.subject,c.coveredUnits,c.mappedUnits]),[['mathematics',14,14],['physics',20,20],['chemistry',20,20]]);assert.ok(p.cells.every(c=>c.selected===c.requested));}
assert.equal(inventory.publicationReady,false);assert.equal(inventory.currentCycleVerified,false);assert.equal(inventory.facultyApproved,false);
assert.equal(regression.pass,true);assert.equal(regression.publicReleaseAuthorized,false);assert.equal(plan.approvedCount,0);assert.equal(plan.deployAuthorized,false);
const expected=publicRoutes.map(r=>({path:r.path,indexable:publicMetadata(r.id).indexable}));
assert.equal(expected.length,184);assert.equal(expected.filter(r=>r.indexable).length,177);
assert.equal(seo.summary.total,expected.length);assert.equal(seo.summary.indexable,177);assert.equal(seo.summary.withAcademicAnswer,170);assert.equal(seo.summary.withAcademicEvidence,167);assert.equal(seo.summary.withJsonLd,177);assert.equal(seo.summary.errors,0);assert.deepEqual(seo.errors,[]);assert.equal(seo.summary.reachable,184);assert.ok(seo.searchArchitecture.maxClickDepth<=3);for(const k of ['titles','descriptions','mainText'])assert.deepEqual(seo.duplicates[k],[]);
assert.equal(seo.searchArchitecture.searchCrawlerExplicitlyAllowed,true);assert.equal(seo.searchArchitecture.liveIndexingVerified,false);
assert.equal(hosting.mode,'EMULATOR_ONLY');assert.equal(hosting.internalRouteChecks,'passed');assert.equal(hosting.browserJourney,'passed');
assert.deepEqual(hosting.routes.map(({path,indexable,status})=>({path,indexable,status})),expected.map(r=>({...r,status:200})));
assert.equal(hosting.routePerformance.length,7);assert.equal(new Set(hosting.routePerformance.map(r=>r.id)).size,7);for(const p of hosting.routePerformance){assert.ok(p.jsGzipBytes>0&&p.cssGzipBytes>0);if(['home','jee'].includes(p.id))assert.ok(p.jsGzipBytes<=150000);}
assert.equal(hosting.fieldCoreWebVitalsVerified,false);assert.equal(build.mode,'PUBLIC_CANDIDATE_NO_DEPLOYMENT');assert.equal(build.currentCycleVerified,false);assert.equal(build.routeCount,184);assert.equal(build.indexableCount,177);
const names=new Set(build.files.map(f=>f.path));assert.equal(names.size,build.files.length);
for(const r of publicRoutes)assert.ok(names.has(reviewRouteFile(r.path)),r.path);
for(const f of build.files){const path=resolve(dist,f.path);assert.ok(relative(dist,path)===f.path&&!f.path.startsWith('../'));assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),f.sha256,f.path);}
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const report={mode:'TECHNICAL_ACCEPTANCE_NOT_RELEASE_AUTHORIZATION',head,inventorySha256:inventory.inventorySha256,technicalEvidencePassed:true,academic:{questions:s.questions,lessons:s.lessons,conceptsAtMinimum:s.concepts-s.conceptsBelowThree,balancedChapters:assessment.chapterBlueprints.length,constructedPapers:papers.length,uniquePaperQuestions:allIds.length},search:{publicRoutes:expected.length,indexable:177,errors:seo.summary.errors,advisories:seo.summary.advisories,maxClickDepth:seo.searchArchitecture.maxClickDepth},performance:hosting.routePerformance.map(({id,path,jsGzipBytes,cssGzipBytes})=>({id,path,jsGzipBytes,cssGzipBytes})),verifiedBuildFiles:build.files.length,remaining:['Owner acceptance of exact release and latest visual evidence','Firebase authenticated target/domain and rollback verification','Current-cycle atomic syllabus reconciliation','Independent academic validation or explicit applicable owner waiver','Field performance and live search indexing'],publicationReady:false,deployAuthorized:false};
writeFileSync(resolve(evidence,'academy-release-acceptance.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
