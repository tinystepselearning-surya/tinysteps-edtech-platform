import test from 'node:test';
import assert from 'node:assert/strict';
import {pages} from '../scripts/admissions-public-content.mjs';
import {enrichEnquiry,enrichPublicContactNavigation} from '../scripts/admissions-enquiry-handoff.mjs';
const base='<html><head><title>Institution</title></head><body><main><div class="hero-actions"><a href="/sri-rama/campuses/">Explore campuses</a></div></main></body></html>';
test('native conversion navigation preserves actual contact handoff and refuses demo forms',()=>{
 for(const p of [...pages.filter(p=>p.path!=='/'),{path:'/sri-rama/fees/',kind:'fees'}]){
  const before=enrichEnquiry(base,p),after=enrichPublicContactNavigation(before,p);
  assert.match(after,/<div class="hero-actions">[^]*?href="#admissions-enquiry"/);
  assert.equal((after.match(/id="admissions-enquiry"/g)||[]).length,1);
  assert.match(after,/href="tel:/);assert.match(after,/href="mailto:admissions@sriraama\.in/);
  assert.doesNotMatch(after,/<form\b|sr-smart-admission-demo|data-sr-demo-open/);
  assert.throws(()=>enrichPublicContactNavigation(before.replace('</body>','<form></form></body>'),p));
  const existing=enrichEnquiry(base.replace('/sri-rama/campuses/','/sri-rama/apply/'),p);
  assert.equal(enrichPublicContactNavigation(existing,p),existing);
 }
});
