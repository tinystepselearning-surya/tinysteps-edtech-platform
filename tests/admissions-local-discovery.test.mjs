import test from 'node:test';
import assert from 'node:assert/strict';
import {pages,heldLocations,campusContacts,programmeCoverage,pathways} from '../scripts/admissions-public-content.mjs';
import {intentFor} from '../scripts/admissions-search-readiness.mjs';
const campus=pages.filter(p=>p.campus);
const active=campus.filter(p=>!heldLocations.includes(p.campus.slug));
const programs=pathways.map(p=>p.slug);
test('eligible campus intents target four distinct neighbourhoods with owner-confirmed programme coverage',()=>{
 assert.deepEqual(active.map(p=>p.campus.slug).sort(),['gudimalkapur','kukatpally','mehdipatnam','nizampet']);
 const intents=active.map(intentFor);
 assert.equal(new Set(intents.map(i=>i.title)).size,4);
 for(const p of active){
  const i=intentFor(p);
  assert.match(i.title,/Junior College in .+ \| Hyderabad Admissions/);
  assert.match(i.query,/^intermediate junior college .+ Hyderabad$/);
  assert.ok(i.answer.includes(campusContacts[p.campus.slug].address));
  assert.match(i.answer,/This campus offers MPC, BiPC, MEC and CEC/);
  assert.match(i.answer,/Confirm batch schedules, eligibility/);
  for(const slug of programs)assert.ok(i.links.some(([path])=>path==='/sri-rama/programmes/'+slug+'/'));
 }
});
test('all programme intents link to four eligible campuses without promoting held locations',()=>{
 for(const p of pages.filter(p=>p.programme)){
  const i=intentFor(p);
  assert.match(i.answer,/offered at all six active campuses/);
  for(const c of active)assert.ok(i.links.some(([path])=>path===c.path));
  for(const c of campus.filter(c=>heldLocations.includes(c.campus.slug)))assert.ok(!i.links.some(([path])=>path===c.path));
 }
 assert.match(intentFor(pages.find(p=>p.programme?.slug==='jee')).title,/IIT-JEE/);
 assert.match(intentFor(pages.find(p=>p.programme?.slug==='tg-eapcet')).title,/EAMCET \(TG EAPCET\)/);
});
test('two disputed campus profiles retain location-confirmation language and no new programme links',()=>{
 const held=campus.filter(p=>heldLocations.includes(p.campus.slug));
 assert.equal(held.length,2);
 for(const p of held){
  const i=intentFor(p);
  assert.match(i.answer,/Confirm the correct campus and entrance with central admissions/);
  assert.match(i.answer,/All six active Sri Raama campus profiles offer/);
  assert.ok(!i.links.some(([path])=>path.startsWith('/sri-rama/programmes/')));
 }
});

test('owner-confirmed coverage spans 42 relationships without changing location holds',()=>{
 assert.equal(programmeCoverage.source,'OWNER_CONFIRMATION');
 assert.deepEqual([...programmeCoverage.campuses].sort(),campus.map(p=>p.campus.slug).sort());
 assert.deepEqual([...programmeCoverage.programmes].sort(),programs.sort());
 assert.equal(programmeCoverage.campuses.length*programmeCoverage.programmes.length,42);
 assert.equal(heldLocations.length,2);
});
