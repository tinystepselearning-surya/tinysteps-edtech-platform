import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {demoPages,enrichSmartDemo,demoClientScript,demoScriptIntegrity} from '../scripts/build-admissions-smart-demo.mjs';
import {pages,pathways} from '../scripts/admissions-public-content.mjs';
const fixture='<html><head><meta name="robots" content="noindex,nofollow"></head><body><main><div class="hero-actions"><a href="/sri-rama/apply/">Admission guidance</a></div><div class="sr-enquiry-actions"><a href="tel:+910000000000">Call</a></div></main></body></html>';
test('every institutional route receives exactly one isolated demo with catalogue defaults',()=>{
 assert.equal(demoPages.length,pages.filter(p=>p.path!=='/').length+1);
 for(const page of demoPages){
  const html=enrichSmartDemo(fixture,page);
  assert.equal((html.match(/id="sr-smart-admission-demo"/g)||[]).length,1,page.path);
  assert.match(html,/<form method="dialog"/);
  assert.match(html,/<div class="sr-demo-name-row"><label[^>]*>Parent name[\s\S]*?id="sr-demo-student"[\s\S]*?<\/label><\/div><label[^>]*>Parent mobile number/);
  assert.match(html,/autocomplete="name"/);
  assert.deepEqual([...html.matchAll(/name="demo-programme"[^>]*><span>([^<]+)<\/span>/g)].map(m=>m[1]),["JEE Main &amp; Advanced","NEET UG","EAPCET (TG &amp; AP)","MPC","BiPC","MEC","CEC","Help Me Choose"]);
  assert.match(html,/autocomplete="tel-national"/);
  assert.match(html,/Submit Admission Inquiry/);
  assert.match(html,/aria-label="WhatsApp — demo only"/);
  assert.match(html,/Nothing is saved or sent/);
  assert.match(html,/sr-admissions-demo" content="synthetic-only"/);
  assert.equal((html.match(/name="demo-programme"/g)||[]).length,pathways.length+1);
  assert.equal((html.match(/<option value=/g)||[]).length,pages.filter(p=>p.campus).length+1);
  assert.ok(html.includes('value="'+(page.programme?.slug??'jee')+'" checked'),page.path);
  if(page.campus)assert.ok(html.includes('value="'+page.campus.slug+'" selected'),page.path);
  assert.doesNotMatch(html,/https:\/\/wa\.me\/|<form[^>]+action=/);
 }
});
test('only approved institutional preview pages can be enriched',()=>{
 assert.throws(()=>enrichSmartDemo(fixture,{path:'/'}));
 assert.throws(()=>enrichSmartDemo(fixture.replace('noindex,nofollow','index,follow'),demoPages[0]));
 assert.throws(()=>enrichSmartDemo(enrichSmartDemo(fixture,demoPages[0]),demoPages[0]));
});
test('demo browser code parses and has no network or persistent storage mechanism',()=>{
 assert.doesNotThrow(()=>new vm.Script(demoClientScript));
 assert.doesNotMatch(demoClientScript,/\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|firebase)\b/);
 assert.match(demoClientScript,/event\.preventDefault/);
 assert.match(demoClientScript,/form\.reset/);
});

test('public composition requires explicit hosting-demo mode and preserves robots and canonical markup',()=>{
 const input=fixture.replace('noindex,nofollow','index,follow').replace('</head>','<link rel="canonical" href="https://admissions.tinystepslearning.com/sri-rama/"></head>');
 assert.throws(()=>enrichSmartDemo(input,demoPages[0]));
 assert.throws(()=>enrichSmartDemo(input,demoPages[0],{mode:'unknown'}));
 const html=enrichSmartDemo(input,demoPages[0],{mode:'hosting-demo'});
 assert.match(html,/content="index,follow"/);
 assert.match(html,/<link rel="canonical" href="https:\/\/admissions\.tinystepslearning\.com\/sri-rama\/">/);
 assert.ok(html.includes('integrity="'+demoScriptIntegrity+'"'));
 assert.match(html,/<form method="dialog" id="sr-demo-form">/);
 assert.doesNotMatch(html,/<form[^>]*\baction=|https:\/\/wa\.me\//i);
 const held=enrichSmartDemo(fixture,demoPages[0],{mode:'hosting-demo'});
 assert.match(held,/content="noindex,nofollow"/);
});
