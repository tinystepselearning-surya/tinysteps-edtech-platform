import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import registry from '../packages/academy/neet/registry.json' with {type:'json'};
import scope from '../packages/academy/neet/pcm-unit-scope.json' with {type:'json'};
import {biologyDraft} from '../packages/academy/neet/biology-inventory.mjs';
import {depthInventory,depthQuestions,depthFeedback,validateDepth} from '../packages/academy/neet/depth-review.mjs';
import {reviewCatalogue,reviewPage,renderReviewHtml,publicationPlan,plannedSitemap} from '../packages/academy/neet/review-pages.mjs';
import {createSharedReview} from '../packages/academy/neet/shared-review.mjs';
import {auditSharedCandidates} from '../packages/academy/neet/shared-candidate-audit.mjs';
import {fullMockReadiness,capacity} from '../packages/academy/neet/test-engine.mjs';
test('all forty shared unit topic screens match the existing concept registry without approval',()=>{
 const units=registry.units.filter(u=>u.reuse);
 assert.equal(scope.units.length,40);assert.equal(new Set(scope.units.map(u=>u.unitId)).size,40);
 for(const u of units){const s=scope.units.find(x=>x.unitId===u.id);assert.deepEqual(s.referenceConceptIds,u.reuse.conceptIds);assert.ok(s.scope&&s.reviewQueue);assert.equal(s.eligibleForPublication,false)}
 assert.equal(scope.currentCycleVerified,false);assert.equal(scope.publicationReady,false);
});
test('thirty-two supplemental questions have distinct IDs and one per chapter with option rationales',()=>{
 const depth=depthInventory();assert.equal(depth.length,32);assert.equal(new Set(depth.map(q=>q.chapterId)).size,32);assert.equal(biologyDraft.questions.length,215);assert.equal(capacity({mode:'biology'}).questions,215);
 for(const c of registry.chapters){const [q]=depthQuestions(c.id);assert.ok(q);assert.equal(depthQuestions(c.id).length,1);assert.equal(q.choices.length,4);assert.ok(q.choices.every(s=>typeof s==='string'));const full=depth.find(x=>x.id===q.id);const i=full.choices.findIndex(x=>x.correct);assert.equal(depthFeedback(q.id,i).correct,true);assert.equal(depthFeedback(q.id,(i+1)%4).correct,false);assert.ok(depthFeedback(q.id,i).choices.every(o=>o.rationale));assert.ok(!q.publicationReady)}
 assert.throws(()=>depthFeedback('missing',0));assert.throws(()=>validateDepth([{schemaVersion:1,referenceCycle:2026,questions:[{...depth[0],publicationReady:true}]}]));
});
test('actual shared draft inventory has structurally screened candidates but no approval',()=>{
 const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
 const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
 assert.ok(files.length>=23);
 const records=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
 const audit=auditSharedCandidates(records),review=createSharedReview(records);
 assert.deepEqual(review.summary().counts,audit.counts);assert.ok(audit.counts.physics.mappedSingleChoice>0&&audit.counts.chemistry.mappedSingleChoice>0);
 console.log('NEET shared structural audit:',JSON.stringify(audit.counts));
 for(const subject of ['physics','chemistry']){assert.equal(review.units(subject).length,20);for(const unit of review.units(subject)){assert.equal(unit.candidates,review.questions(unit.unitId).length);for(const q of review.questions(unit.unitId)){assert.equal(q.eligibleForPublication,false);assert.ok(q.choices.every(c=>!Object.hasOwn(c,'rationale')));const f=review.feedback(q.id,q.choices[0].id);assert.ok(f.solution&&f.choices.every(c=>c.rationale));assert.equal(f.publicationReady,false)}}}
 assert.deepEqual(review.summary().approved,{physics:0,chemistry:0});assert.equal(fullMockReadiness().enabled,false);
});
test('offline catalogue contains 498 distinct linked pages with noindex and no publishing authority',()=>{
 const pages=reviewCatalogue();assert.equal(pages.length,498);const paths=new Set(pages.map(p=>p.path));assert.equal(paths.size,pages.length);assert.equal(new Set(pages.map(p=>p.id)).size,pages.length);assert.equal(new Set(pages.map(p=>p.title)).size,pages.length);
 for(const p of pages){assert.ok(p.path.startsWith('/neet-ug'));assert.ok(p.title&&p.description&&p.sections.length);assert.equal(p.robots,'noindex,nofollow');assert.equal(p.publicationReady,false);assert.ok(p.links.every(l=>paths.has(l.path)));assert.ok(p.sections.every(s=>typeof s.text==='string'&&s.text.length));const html=renderReviewHtml(p.path);assert.match(html,/<meta name="robots" content="noindex,nofollow">/);assert.ok(!html.includes('rel="canonical"'));assert.match(html,/<h1>/)}
 assert.equal(reviewPage('/invalid'),null);assert.throws(()=>renderReviewHtml('/invalid'));assert.equal(plannedSitemap(),null);assert.deepEqual(publicationPlan().urls,[]);assert.equal(publicationPlan().deployAuthorized,false);
});
