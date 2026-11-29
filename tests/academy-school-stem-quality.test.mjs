import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons,lessonsFor} from '../packages/academy/content/school-stem.ts';
import {chapters,links,prerequisites} from '../packages/academy/content/school-stem-curriculum.ts';
import {qualityLessons,qualityLinks,qualityPrerequisites,factorArray,magneticPoles,waterBudget,litmusReference,moonPhase,triangleSum,thermalEquilibrium} from '../packages/academy/content/school-stem-quality-depth.ts';
import {numericAudit,qualityInventory,curriculumReviewNotes} from '../packages/academy/content/school-stem-quality-review.ts';
import {isPublicRoute} from '../packages/academy/site/public-routes.ts';
test('quality-depth increment preserves content identity, source confidence and review-only release',()=>{
 assert.equal(qualityLessons.length,14);assert.equal(qualityLinks.length,14);assert.equal(qualityPrerequisites.length,14);
 assert.equal(qualityPrerequisites.reduce((s,p)=>s+p.requires.length,0),20);
 assert.equal(lessonsFor(6).length,70);assert.equal(lessonsFor(7).length,80);
 const models=lessons.filter(l=>l.model&&l.model!=='breathing-diagram');assert.equal(models.length,20);assert.equal(new Set(models.map(l=>l.model)).size,20);
 for(const l of qualityLessons){assert.ok(links.some(x=>x.lessonId===l.id));assert.ok(prerequisites.some(x=>x.lessonId===l.id));}
 assert.equal(chapters.filter(c=>c.sourceStatus==='official-topic-checked').length,35);
 assert.equal(chapters.filter(c=>c.sourceStatus==='catalogue-provisional').length,14);
 assert.equal(isPublicRoute('foundation'),false);
});
test('numerical reference calculations match all 30 independently checked stored answers',()=>{
 const audit=numericAudit();assert.equal(audit.length,30);assert.equal(new Set(audit.map(q=>q.id)).size,30);
 for(const q of audit)assert.ok(q.match,q.id);
 const rows=[...qualityInventory(6),...qualityInventory(7)];assert.equal(rows.length,49);
 assert.equal(rows.reduce((s,c)=>s+c.lessonCount,0),150);assert.equal(rows.reduce((s,c)=>s+c.bankCount,0),520);
 assert.equal(rows.reduce((s,c)=>s+c.modelCount,0),20);assert.equal(rows.reduce((s,c)=>s+c.numericChecked,0),30);
 assert.ok(rows.every(c=>c.facultyStatus==='pending'));
 assert.equal(curriculumReviewNotes.filter(n=>n.status==='placement-conflict').length,2);
});
test('factor arrays enumerate exact unordered pairs and reject invalid counter counts',()=>{
 assert.deepEqual(factorArray(24).pairs,[[1,24],[2,12],[3,8],[4,6]]);
 assert.deepEqual(factorArray(29).pairs,[[1,29]]);assert.equal(factorArray(36).square,true);
 for(let n=2;n<=48;n++)for(const [a,b] of factorArray(n).pairs){assert.equal(a*b,n);assert.ok(a<=b);}
 assert.throws(()=>factorArray(0));assert.throws(()=>factorArray(49));
});
test('magnet and ideal indicator models cover all valid reference states',()=>{
 for(const a of ['N','S'])for(const b of ['N','S'])assert.equal(magneticPoles(a,b),a===b?'repel':'attract');
 assert.throws(()=>magneticPoles('X','N'));
 assert.deepEqual(litmusReference('acid'),{red:'red',blue:'red'});
 assert.deepEqual(litmusReference('base'),{red:'blue',blue:'blue'});
 assert.deepEqual(litmusReference('neutral'),{red:'red',blue:'blue'});
 assert.throws(()=>litmusReference('unknown'));
});
test('water budget conserves available volume, caps storage and handles unmet demand',()=>{
 assert.deepEqual(waterBudget(70,50,30),{overflow:20,delivered:30,unmet:0,remaining:70});
 assert.deepEqual(waterBudget(5,10,25),{overflow:0,delivered:15,unmet:10,remaining:0});
 for(const s of [0,50,100])for(const i of [0,50,100])for(const d of [0,50,100]){
 const m=waterBudget(s,i,d);assert.equal(s+i,m.overflow+m.delivered+m.remaining);assert.equal(d,m.delivered+m.unmet);assert.ok(m.remaining<=100&&m.remaining>=0);}
 assert.throws(()=>waterBudget(101,0,0));
});
test('phase, triangle and thermal models state their idealised mathematical constraints',()=>{
 assert.deepEqual([0,1,2,3].map(p=>moonPhase(p).visible),[0,.5,1,.5]);assert.throws(()=>moonPhase(4));
 assert.deepEqual(triangleSum(50,60),{a:50,b:60,third:70,valid:true});
 assert.deepEqual(triangleSum(90,90),{a:90,b:90,third:null,valid:false});assert.throws(()=>triangleSum(0,90));
 assert.deepEqual(thermalEquilibrium(20,40),{a:20,b:40,final:30,direction:'second to first'});
 assert.equal(thermalEquilibrium(30,30).direction,'equal');assert.equal(thermalEquilibrium(40,20).final,30);
 assert.throws(()=>thermalEquilibrium(0,20));
});
