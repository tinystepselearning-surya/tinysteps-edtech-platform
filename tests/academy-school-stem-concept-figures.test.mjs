import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonsFor} from '../packages/academy/content/school-stem.ts';
import {chapters,links} from '../packages/academy/content/school-stem-curriculum.ts';
import {visualExamples} from '../packages/academy/content/school-stem-visual-examples.ts';
import {conceptFigures,conceptFigureFor} from '../packages/academy/content/school-stem-concept-figures.ts';
import {academicItems} from '../packages/academy/content/school-stem-bank-quality.ts';
import {stemReleaseReadiness} from '../packages/academy/content/school-stem-release-readiness.ts';
test('72 concept figures and twelve graphical examples cover all 49 registered chapter topics',()=>{
 const all=[...lessonsFor(6),...lessonsFor(7)];
 assert.equal(conceptFigures.length,72);
 assert.equal(new Set(conceptFigures.map(f=>f.lessonId)).size,72);
 const illustrated=new Set([...visualExamples,...conceptFigures].map(f=>f.lessonId));
 assert.equal(illustrated.size,84);
 for(const f of conceptFigures){
  assert.ok(all.some(l=>l.id===f.lessonId),f.lessonId);
  assert.ok(f.title.trim()&&f.description.trim()&&f.takeaway.trim());
  assert.equal(f.reasoning.length,3);
  assert.ok(f.reasoning.every(s=>s.trim()));
  assert.equal(conceptFigureFor(f.lessonId),f);
 }
 for(const chapter of chapters)assert.ok(links.some(l=>l.chapterId===chapter.id&&l.kind==='selected-concept'&&illustrated.has(l.lessonId)),chapter.id);
 assert.equal(conceptFigures.filter(f=>lessonsFor(6).some(l=>l.id===f.lessonId)).length,31);
 assert.equal(conceptFigures.filter(f=>lessonsFor(7).some(l=>l.id===f.lessonId)).length,41);
 assert.equal(conceptFigureFor('unknown'),undefined);
});
test('figure primitives are finite, bounded and accessible; no arbitrary rendered markup',()=>{
 for(const f of conceptFigures){
  assert.ok(f.height>=180&&f.height<=200);
  assert.ok(f.marks.length>=5);
  for(const m of f.marks){
   if(m.kind==='rect'){assert.ok(m.w>0&&m.h>0&&m.x>=0&&m.y>=0&&m.x+m.w<=360&&m.y+m.h<=f.height,f.lessonId);}
   else if(m.kind==='circle'){assert.ok(m.r>0&&m.x-m.r>=0&&m.y-m.r>=0&&m.x+m.r<=360&&m.y+m.r<=f.height,f.lessonId);}
   else if(m.kind==='line'){for(const [x,y] of [[m.x1,m.y1],[m.x2,m.y2]])assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=360&&y>=0&&y<=f.height,f.lessonId);}
   else if(m.kind==='text'){assert.ok(m.value.trim()&&m.x>=0&&m.x<=360&&m.y>=0&&m.y<=f.height,f.lessonId);}
   else {assert.ok(m.kind==='path'&&/^M/.test(m.d)&&!/(NaN|Infinity|undefined)/.test(m.d),f.lessonId);}
  }
 }
});
test('visual expansion preserves all assessment and review-only release contracts',()=>{
 assert.equal(lessonsFor(6).length,70);
 assert.equal(lessonsFor(7).length,80);
 assert.equal(academicItems().length,986);
 assert.equal(stemReleaseReadiness().eligible,false);
 assert.equal(stemReleaseReadiness().publicRoute,false);
});

test('all twenty revision-depth lessons now have dedicated concept figures',()=>{
 const all=[...lessonsFor(6),...lessonsFor(7)].filter(l=>l.id.startsWith('stem-revise-'));
 assert.equal(all.length,20);
 for(const l of all)assert.ok(conceptFigureFor(l.id),l.id);
});
test('fraction proof preserves equal whole and shaded area; bisector construction uses equal radii',()=>{
 const proof=conceptFigureFor('stem-deeper-fraction-equivalence-proof');
 const strips=[33,101].map(y=>proof.marks.filter(m=>m.kind==='rect'&&m.y===y));
 assert.deepEqual(strips.map(a=>a.reduce((n,m)=>n+m.w,0)),[300,300]);
 assert.deepEqual(strips.map(a=>a.filter(m=>m.fill!=='#ffffff').reduce((n,m)=>n+m.w,0)),[200,200]);
 const construction=conceptFigureFor('stem-revise-perpendicular-bisector');
 const circles=construction.marks.filter(m=>m.kind==='circle'&&m.r===75);
 const points=construction.marks.filter(m=>m.kind==='circle'&&m.r===4);
 assert.equal(circles.length,2);assert.equal(points.length,2);
 for(const p of points)for(const c of circles)assert.ok(Math.abs(Math.hypot(p.x-c.x,p.y-c.y)-c.r)<1e-9);
});
test('triangle angle proof uses a true parallel through the apex with exact interior angles',()=>{
 const f=conceptFigureFor('stem-deeper-triangle-angle-argument');
 const triangle=f.marks.find(m=>m.kind==='path'&&m.fill);
 const coords=triangle.d.match(/-?\d+(?:\.\d+)?/g).map(Number);
 const [ax,ay,bx,by,cx,cy]=coords;
 assert.ok(cx>ax&&cx<bx&&cy>0&&cy<ay&&ay===by);
 const horizontal=f.marks.filter(m=>m.kind==='line'&&m.y1===m.y2);
 assert.ok(horizontal.some(m=>m.y1===cy));
 assert.ok(horizontal.some(m=>m.y1===ay));
 const degrees=180/Math.PI;
 assert.ok(Math.abs(Math.atan2(ay-cy,cx-ax)*degrees-48)<1e-8);
 assert.ok(Math.abs(Math.atan2(by-cy,bx-cx)*degrees-72)<1e-8);
});
