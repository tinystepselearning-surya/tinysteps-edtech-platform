import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonProseReviews} from '../packages/academy/content/school-stem-prose-audit.ts';
import {lessons} from '../packages/academy/content/school-stem.ts';
import {chapters} from '../packages/academy/content/school-stem-curriculum.ts';
import {supplementaryChapterEvidence,reconciliationStatus,placementCautions} from '../packages/academy/content/school-stem-curriculum-evidence.ts';
import {trianglePlot,shadowPlot,circuitWirePath,modelReviews} from '../packages/academy/content/school-stem-visual-review.ts';
import {inspectLessonLibrary,targetedLessonNotes} from '../packages/academy/content/school-stem-lesson-quality.ts';
import {stemReleaseReadiness} from '../packages/academy/content/school-stem-release-readiness.ts';
test('all 14 provisional chapter identities have supplementary evidence without promoting primary print status',()=>{
 const unresolved=chapters.filter(c=>c.sourceStatus==='catalogue-provisional');
 assert.equal(unresolved.length,14);
 assert.deepEqual(new Set(supplementaryChapterEvidence.map(c=>c.chapterId)),new Set(unresolved.map(c=>c.id)));
 assert.equal(reconciliationStatus(6).corroborated,3);assert.equal(reconciliationStatus(7).corroborated,11);
 assert.equal(supplementaryChapterEvidence.filter(c=>c.tier==='ncert-provider-metadata').length,1);
 assert.equal(supplementaryChapterEvidence.filter(c=>c.tier==='government-school-plan').length,13);
 for(const c of supplementaryChapterEvidence)assert.equal(c.printSections,'pending');
 for(const c of placementCautions)for(const id of c.lessonIds)assert.ok(lessons.some(l=>l.id===id));
});
test('triangle drawing fits all 32,041 supported pairs without changing geometric angles',()=>{
 function angle(a,b,c){const u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]];const dot=u[0]*v[0]+u[1]*v[1];return Math.acos(Math.max(-1,Math.min(1,dot/(Math.hypot(...u)*Math.hypot(...v)))))*180/Math.PI;}
 let valid=0;
 for(let a=1;a<=179;a++)for(let b=1;b<=179;b++){
  const p=trianglePlot(a,b);if(a+b>=180){assert.equal(p,null);continue;}
  valid++;assert.ok(p);const [A,B,C]=p.vertices;
  for(const [x,y] of p.vertices){assert.ok(Number.isFinite(x)&&Number.isFinite(y));assert.ok(x>=29.99&&x<=290.01&&y>=25.99&&y<=154.01);}
  assert.ok(Math.abs(angle(B,A,C)-a)<1e-7);assert.ok(Math.abs(angle(A,B,C)-b)<1e-7);assert.ok(Math.abs(angle(A,C,B)-(180-a-b))<1e-7);
 }
 assert.equal(valid,15931);
});
test('all shadow distances preserve identical geometric scale and ray alignment',()=>{
 for(let d=10;d<=30;d++){const p=shadowPlot(d);assert.equal(p.objectHalf,7);assert.equal(p.screenX,300);assert.ok(Math.abs(p.objectHalf/(p.objectX-p.sourceX)-p.shadowHalf/(p.screenX-p.sourceX))<1e-12);}
 assert.equal(circuitWirePath(true),'M278 110 V150 H42 V104');
 assert.equal(circuitWirePath(false),'M278 110 V150 H130 M90 150 H42 V104');
});
test('every visual resource has distinct model assumptions and a source-level check',()=>{
 const actual=lessons.filter(l=>l.model).map(l=>l.model);
 assert.equal(actual.length,21);assert.equal(modelReviews.length,21);
 assert.deepEqual(new Set(actual),new Set(modelReviews.map(m=>m.model)));
 for(const m of modelReviews)assert.ok(m.principle&&m.limits&&m.visualCheck);
});
test('all lesson instructional fields, chapter links and prerequisite relationships undergo structural inspection',()=>{
 const a=inspectLessonLibrary();assert.equal(a.total,150);assert.deepEqual(a.issues,[]);assert.equal(a.visuals,21);
 assert.equal(a.targetedNotes,14);assert.equal(a.proseReviewed,150);
 assert.equal(lessonProseReviews.length,150);assert.deepEqual(new Set(lessonProseReviews.map(x=>x.lessonId)),new Set(lessons.map(x=>x.id)));
 for(const x of lessonProseReviews)assert.ok(x.note.trim()&&x.faculty==='pending');assert.equal(a.manualAcceptance,'pending');
 for(const n of targetedLessonNotes)assert.ok(lessons.some(l=>l.id===n.lessonId),n.lessonId);
 const release=stemReleaseReadiness();assert.equal(release.eligible,false);assert.equal(release.publicRoute,false);
 assert.equal(release.gates.find(g=>g.id==='curriculum').status,'blocked');
 for(const id of ['lesson-quality','visual-acceptance','faculty','accessibility','permissions','release'])assert.equal(release.gates.find(g=>g.id===id).status,'pending');
});
