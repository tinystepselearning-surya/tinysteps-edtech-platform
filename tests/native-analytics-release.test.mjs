import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeSnippet,insertTag,extendCsp,extendHosting,eligibleRoutes} from '../scripts/prepare-native-analytics-release.mjs';
const base="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; object-src 'none'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'";
const page='<!doctype html><html><head><title>Test</title></head><body>Public information</body></html>';
test('native container is correct, single, and no app consent state or grants',()=>{
 for(const [p,id] of [['academy','GTM-PRB259LF'],['admissions','GTM-MVP46SKZ']]){
  const tag=nativeSnippet(p);assert.ok(tag.includes(id));assert.doesNotMatch(tag,/consent|localStorage|sessionStorage|ga-disable|send_page_view|analytics_storage/);
  const html=insertTag(page,p);assert.ok(html.includes('<head><script>'+tag));assert.throws(()=>insertTag(html,p),/Existing tag/);
 }
 assert.throws(()=>insertTag(page.replace('</head>','<script src="https://www.googletagmanager.com/gtag/js?id=G-9PG73LDPK7"></script></head>'),'academy'));
});
test('CSP permits narrow Google endpoints and hash while preserving security directives',()=>{
 const c=extendCsp(base,'academy');assert.match(c,/script-src 'self' https:\/\/www\.googletagmanager\.com 'sha256-/);assert.match(c,/connect-src https:\/\/www\.googletagmanager\.com https:\/\/\*\.google-analytics\.com/);
 assert.match(c,/form-action 'none'/);assert.match(c,/frame-ancestors 'none'/);assert.match(c,/object-src 'none'/);assert.doesNotMatch(c,/unsafe-inline|unsafe-eval|doubleclick/);
 assert.throws(()=>extendCsp(base+'; script-src-elem https:','academy'));
});
test('only exact public page headers are appended; all existing rules remain intact',()=>{
 const original={hosting:{site:'tiny-steps-admissions',headers:[{source:'/',headers:[{key:'Content-Security-Policy',value:base}]},{source:'/sri-raama/**',headers:[{key:'Content-Security-Policy',value:base}]},{source:'/surya/**',headers:[{key:'Content-Security-Policy',value:base}]}],rewrites:[{source:'/surya/api/session',function:'admissionsOwner'}]}};
 const updated=extendHosting(original,'admissions',['/','/sri-raama/campuses/']);
 assert.deepEqual(updated.hosting.headers.slice(0,3),original.hosting.headers);assert.deepEqual(updated.hosting.rewrites,original.hosting.rewrites);
 assert.deepEqual(updated.hosting.headers.slice(3).map(x=>x.source),['/','/index.html','/sri-raama/campuses/','/sri-raama/campuses','/sri-raama/campuses/index.html']);
 assert.throws(()=>extendHosting(original,'admissions',['/surya/']));assert.throws(()=>extendHosting(original,'admissions',['/sri-raama/apply/']));
});
test('public routes exclude student and contact surfaces',()=>{
 const a='https://academy.tinystepslearning.com',b='https://admissions.tinystepslearning.com';
 assert.deepEqual(eligibleRoutes('academy',['/','/jee/','/learning-lab/','/jee/practice/','/classes-6-10/'].map(x=>a+x)),['/','/jee/']);
 assert.deepEqual(eligibleRoutes('admissions',['/','/sri-raama/','/sri-raama/campuses/','/sri-raama/apply/','/surya/'].map(x=>b+x)),['/','/sri-raama/','/sri-raama/campuses/']);
});

test('existing analytics is rejected rather than duplicated, including custom events and external loaders',()=>{
 for(const script of ["<script>window.dataLayer=window.dataLayer||[];window.dataLayer.push({event:'TS Analytics Ready'});</script>","<script src=\"https://www.googletagmanager.com/gtm.js?id=GTM-MVP46SKZ\"></script>","<script>gtag('event','TS page view')</script>"]){
  assert.throws(()=>insertTag(page.replace('</head>',script+'</head>'),'admissions'),/Existing tag/);
 }
});
test('joint admin, enquiry and video API rules are not widened or reordered',()=>{
 const sources=['/surya/api/session','/api/public-enquiry','/surya/api/crm-production/**','/surya/api/videos','/surya/api/videos/session','/surya/api/videos/session/operate','/videos/sri-raama','/videos/sri-raama/**'];
 const original={hosting:{site:'tiny-steps-admissions',trailingSlash:true,headers:[{source:'/',headers:[{key:'Content-Security-Policy',value:base}]},{source:'/sri-raama/**',headers:[{key:'Content-Security-Policy',value:base}]},{source:'/surya/**',headers:[{key:'Content-Security-Policy',value:base},{key:'X-Robots-Tag',value:'noindex'}]}],rewrites:sources.map(source=>({source,function:{functionId:'fixture',region:'asia-south1'}})),redirects:[{source:'/sri-rama/',destination:'/sri-raama/',type:301}]}};
 const before=structuredClone(original);const updated=extendHosting(original,'admissions',['/','/sri-raama/']);
 assert.deepEqual(original,before);assert.deepEqual(updated.hosting.rewrites,before.hosting.rewrites);assert.deepEqual(updated.hosting.redirects,before.hosting.redirects);assert.deepEqual(updated.hosting.headers.slice(0,3),before.hosting.headers);
 for(const path of ['/surya/crm/','/surya/api/videos/session/','/sri-raama/apply/','/api/public-enquiry/','/videos/sri-raama/'])assert.throws(()=>extendHosting(original,'admissions',[path]));
});
