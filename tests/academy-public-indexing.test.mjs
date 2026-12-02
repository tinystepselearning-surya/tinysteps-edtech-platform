import test from 'node:test';
import assert from 'node:assert/strict';
import {publishStudentPage,verifyIndexablePage} from '../scripts/academy-public-indexing.mjs';
const sample='<html><head><title>Study page</title><meta name="description" content="Original historical learning resource"><meta name="robots" content="noindex,nofollow"><meta name="googlebot" content="noindex"><link rel="canonical" href="https://old.invalid/"></head><body><div id="root"></div><noscript><h1>Old fallback</h1></noscript></body></html>';
test('all-public policy normalizes only public student metadata and adds initial content',()=>{const r=publishStudentPage(sample,'/jee/');assert.equal(r.fallback,true);verifyIndexablePage(r.html,'/jee/');assert.doesNotMatch(r.html,/noindex|old.invalid|Old fallback/);assert.match(r.html,/<h1>Study page<\/h1>/);});
test('review, faculty, BITSAT and owner-review outputs stay excluded',()=>{for(const path of ['/review/','/faculty/','/ap-eapcet/faculty/','/bitsat/','/owner-review/'])assert.throws(()=>publishStudentPage(sample,path));assert.throws(()=>publishStudentPage(sample.replace('</head>','<meta name="academy-owner-preview" content="true"></head>'),'/jee/'));});
test('rendered academic material is not overwritten',()=>{const h=sample.replace('<div id="root"></div>','<div id="root" data-prerendered="true"><h1>Existing lesson</h1><svg><title>Diagram</title></svg></div>').replace(/<noscript>.*<\/noscript>/,'');const r=publishStudentPage(h,'/jee/');assert.equal(r.fallback,false);assert.match(r.html,/Existing lesson/);verifyIndexablePage(r.html,'/jee/');});
test('Advanced details and related routes use exact canonical and original scope',()=>{const path='/jee-advanced/physics/motion/concepts/velocity/';const r=publishStudentPage(sample,path,{title:'Velocity | JEE Advanced',heading:'Velocity',description:'Historical reference; faculty review pending.',links:[{path:'/jee-advanced/physics/motion/',title:'Motion'}]});verifyIndexablePage(r.html,path);assert.match(r.html,/faculty review pending/);assert.match(r.html,/href="\/jee-advanced\/physics\/motion\/"/);});

test('initial fallback keeps crawlable content and a render-blocking same-origin stylesheet',()=>{const r=publishStudentPage(sample,'/jee/');assert.match(r.html,/<head>[\s\S]*<link rel="stylesheet" href="\/academy-navigation.css"><\/head>/);assert.match(r.html,/class="academy-static-hero"/);assert.match(r.html,/<noscript><p>Enable JavaScript/);assert.doesNotMatch(r.html,/Old fallback/);assert.equal((r.html.match(/<h1>/g)||[]).length,1);});

test('missing JSON-LD receives conservative WebPage metadata and existing graph is preserved',()=>{
 const path='/jee-advanced/physics/motion/';
 const r=publishStudentPage(sample,path);
 const json=h=>[...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
 const graphs=json(r.html);assert.equal(graphs.length,1);
 const [p]=graphs[0]['@graph'];assert.equal(p['@type'],'WebPage');assert.equal(p.url,'https://academy.tinystepslearning.com'+path);
 assert.equal(p.description,'Original historical learning resource');assert.equal(p.isPartOf['@id'],'https://academy.tinystepslearning.com/#website');
 const prior={'@context':'https://schema.org','@graph':[{'@type':'WebPage',url:p.url,name:'Existing metadata'}]};
 const withSchema=sample.replace('</head>','<script type="application/ld+json">'+JSON.stringify(prior)+'</script></head>');
 assert.deepEqual(json(publishStudentPage(withSchema,path).html),[prior]);
 assert.throws(()=>verifyIndexablePage(r.html.replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g,''),path));
});
test('TG landing fallback provides both contextual study destinations',()=>{
 const {html}=publishStudentPage(sample,'/tg-eapcet/');
 assert.match(html,/href="\/tg-eapcet\/study-guides\/"/);assert.match(html,/href="\/tg-eapcet\/test-centre\/"/);
});
