import test from 'node:test';
import assert from 'node:assert/strict';
import {pages} from '../scripts/admissions-public-content.mjs';
import {intentFor} from '../scripts/admissions-search-readiness.mjs';
import {guidanceFor} from '../scripts/admissions-parent-search-guidance.mjs';
import {discoveryRoutes} from '../scripts/admissions-college-discovery.mjs';

test('regional discovery routes keep their canonical paths and provide distinct academic evidence',()=>{
 const paths=['junior-colleges-in-hyderabad','junior-colleges-in-telangana','integrated-junior-colleges-in-hyderabad'];
 const routes=paths.map(slug=>discoveryRoutes.find(r=>r.path==='/sri-raama/'+slug+'/'));
 assert.ok(routes.every(Boolean));
 for(const route of routes){
  assert.ok(route.sections.length>=7,route.path);
  assert.ok(route.links.includes('/sri-raama/achievements/'),route.path);
  assert.equal(route.indexable,true);
 }
 assert.equal(new Set(routes.map(r=>r.h1)).size,routes.length);
 assert.match(routes[0].h1,/Intermediate college in Hyderabad/i);
 assert.match(routes[1].h1,/Intermediate college in Telangana/i);
 assert.match(routes[0].sections.flat().join(' '),/selected historical results/i);
 assert.match(routes[2].sections.flat().join(' '),/JEE Main and Advanced/);
 assert.match(routes[2].sections.flat().join(' '),/NEET UG/);
});

test('institution and entrance programme metadata express distinct search intent',()=>{
 const home=pages.find(p=>p.kind==='institution');
 assert.ok(home);
 assert.match(intentFor(home).title,/Intermediate Colleges in Hyderabad.*JEE.*NEET/i);
 for(const slug of ['jee','neet','tg-eapcet']){
  const page=pages.find(p=>p.programme?.slug===slug);
  assert.ok(page,slug);
  const intent=intentFor(page);
  assert.match(intent.description,/Hyderabad/);
  assert.ok(intent.description.length<=180,slug);
  assert.notEqual(intent.description,intent.answer);
 }
});

test('expanded admission answers retain distinct questions and internal legacy-preview destinations',()=>{
 const keys=['institution','jee','neet','tg-eapcet','mpc','bipc','mec','cec'];
 const counts={institution:3,jee:7,neet:7,'tg-eapcet':6,mpc:4,bipc:4,mec:4,cec:4};
 const seen=new Set();
 for(const key of keys){
  const page=pages.find(p=>key==='institution'?p.kind==='institution':p.programme?.slug===key);
  assert.ok(page,key);
  const items=guidanceFor(page);
  assert.ok(items.length>=counts[key],key);
  for(const item of items){
   assert.ok(!seen.has(item.question),item.question);
   seen.add(item.question);
   assert.ok(item.answer.trim().length>80,item.question);
   assert.ok(pages.some(p=>p.path===item.href),item.href);
  }
 }
});
