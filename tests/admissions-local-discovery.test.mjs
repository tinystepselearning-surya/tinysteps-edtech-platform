import test from 'node:test';
import assert from 'node:assert/strict';
import {pages,heldLocations,campusContacts} from '../scripts/admissions-public-content.mjs';
import {intentFor} from '../scripts/admissions-search-readiness.mjs';
const campus=pages.filter(p=>p.campus);
const active=campus.filter(p=>!heldLocations.includes(p.campus.slug));
const programs=['jee','neet','tg-eapcet'];
test('eligible campus intents target four distinct neighbourhoods without asserting course availability',()=>{
 assert.deepEqual(active.map(p=>p.campus.slug).sort(),['gudimalkapur','kukatpally','mehdipatnam','nizampet']);
 const intents=active.map(intentFor);
 assert.equal(new Set(intents.map(i=>i.title)).size,4);
 for(const p of active){
  const i=intentFor(p);
  assert.match(i.title,/Junior College in .+ \| Hyderabad Admissions/);
  assert.match(i.query,/^intermediate junior college .+ Hyderabad$/);
  assert.ok(i.answer.includes(campusContacts[p.campus.slug].address));
  assert.match(i.answer,/confirm current intermediate streams/);
  for(const slug of programs)assert.ok(i.links.some(([path])=>path==='/sri-rama/programmes/'+slug+'/'));
 }
});
test('all programme intents link to four eligible campuses without promoting held locations',()=>{
 for(const p of pages.filter(p=>p.programme)){
  const i=intentFor(p);
  for(const c of active)assert.ok(i.links.some(([path])=>path===c.path));
  for(const c of campus.filter(c=>heldLocations.includes(c.campus.slug)))assert.ok(!i.links.some(([path])=>path===c.path));
 }
 assert.match(intentFor(pages.find(p=>p.programme?.slug==='jee')).title,/IIT-JEE/);
 assert.match(intentFor(pages.find(p=>p.programme?.slug==='tg-eapcet')).title,/EAMCET \(TG EAPCET\)/);
});
test('five disputed campus profiles retain location-confirmation language and no new programme links',()=>{
 const held=campus.filter(p=>heldLocations.includes(p.campus.slug));
 assert.equal(held.length,5);
 for(const p of held){
  const i=intentFor(p);
  assert.match(i.answer,/Confirm the correct campus and entrance with central admissions/);
  assert.ok(!i.links.some(([path])=>path.startsWith('/sri-rama/programmes/')));
 }
});
