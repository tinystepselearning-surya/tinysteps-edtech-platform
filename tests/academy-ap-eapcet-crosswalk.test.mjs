import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
const read=name=>JSON.parse(readFileSync(new URL('../packages/academy/knowledge/'+name,import.meta.url),'utf8'));
const r=read('ap-eapcet-2026-crosswalk.json'), j=read('jee-main-2026-reference.json'), starter=read('ap-eapcet-2026-draft.json');
test('AP historical heading inventory covers the five subjects and correct streams',()=>{
 const expected={mathematics:38,physics:30,chemistry:26,botany:13,zoology:16};
 assert.equal(r.units.length,123);
 assert.equal(new Set(r.units.map(u=>u.id)).size,123);
 for(const [subject,count] of Object.entries(expected)){
  const rows=r.units.filter(u=>u.subject===subject);
  assert.equal(rows.length,count);assert.deepEqual(rows.map(u=>u.ordinal),Array.from({length:count},(_,i)=>i+1));
  assert.equal(new Set(rows.map(u=>u.officialHeading)).size,count);
  for(const u of rows){
   const streams=subject==='mathematics'?['engineering']:['botany','zoology'].includes(subject)?['agriculture-pharmacy']:['engineering','agriculture-pharmacy'];
   assert.deepEqual(Object.keys(u.sourceSections).sort(),streams.sort());
   for(const [stream,pages] of Object.entries(u.sourceSections))assert.ok(pages.length===2&&pages[0]>=1&&pages[0]<=pages[1]&&pages[1]<=r.sources[stream].pageCount);
  }
 }
 assert.equal(r.sources.engineering.pageCount,14);
 assert.equal(r.sources['agriculture-pharmacy'].pageCount,19);
});
test('draft clusters and local JEE concept links are unique and resolve within subject',()=>{
 const clusters=r.units.flatMap(u=>u.conceptClusters);
 assert.equal(clusters.length,329);assert.equal(new Set(clusters.map(x=>x.id)).size,329);
 for(const u of r.units){
  assert.ok(u.conceptClusters.length);
  assert.ok(u.conceptClusters.every(c=>c.id.startsWith(u.id+'-topic-')&&c.title.trim()&&c.review==='draft'));
  assert.equal(new Set(u.jeeConceptCandidates).size,u.jeeConceptCandidates.length);
  for(const id of u.jeeConceptCandidates)assert.ok(j.concepts.some(c=>c.id===id&&c.subject===u.subject),id);
  assert.equal(u.coverage,'requires-clause-and-resource-review');
 }
});
test('external-branch candidates remain evidence pointers rather than imports',()=>{
 for(const source of ['neet','tg']){
  assert.match(r.candidateSources[source].blob,/^[0-9a-f]{40}$/);
  assert.equal(r.candidateSources[source].status,'external-branch-candidate-only');
 }
 for(const u of r.units){
  for(const c of u.neetChapterCandidates){
   assert.ok(['botany','zoology'].includes(u.subject));
   assert.match(c.chapterId,/^neet-bio-/);
   assert.ok(c.conceptIds.length&&c.conceptIds.every(id=>id.startsWith(c.chapterId+'-')));
  }
  for(const id of u.neetPhysicalScienceUnitCandidates)assert.match(id,new RegExp('^neet26-'+u.subject+'-'));
  for(const id of u.tgChapterCandidates)assert.match(id,/^tg-/);
 }
 assert.equal(r.units.flatMap(u=>u.tgChapterCandidates).length,5);
});
test('existing AP draft inventory remains intact and each starter has a valid unit',()=>{
 assert.equal(starter.questions.length,13);
 assert.equal(r.starterLinks.length,starter.chapters.length);
 for(const ch of starter.chapters){
  const links=r.starterLinks.filter(x=>x.starterChapterId===ch.id);assert.equal(links.length,1);
  assert.ok(r.units.some(u=>u.id===links[0].unitId&&u.subject===ch.subject));
 }
});
test('heading completeness cannot imply clause coverage or release readiness',()=>{
 assert.equal(r.headingInventoryComplete,true);
 for(const k of ['clauseCoverageVerified','currentCycleVerified','facultyApproved','publicationReady'])assert.equal(r[k],false);
 assert.equal(starter.syllabusComplete,false);
 assert.equal(r.referenceCycle,2026);assert.equal(r.targetCycle,2027);
 assert.equal(r.units.filter(u=>!u.jeeConceptCandidates.length&&!u.neetChapterCandidates.length&&!u.tgChapterCandidates.length).length,17);
});
