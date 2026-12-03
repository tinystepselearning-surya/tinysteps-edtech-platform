import assert from 'node:assert/strict';
import {verifyStickyHeader} from './public-sticky-header-smoke.mjs';
import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {pages,heldLocations} from './admissions-public-content.mjs';
import {campusMaps} from './admissions-campus-map-evidence.mjs';
import {guidanceFor} from './admissions-parent-search-guidance.mjs';
import {resultPanels} from './admissions-result-panels.mjs';
import {ipeResults,corporateOffice} from './admissions-brochure-content.mjs';
import {contactContext,contactEmail} from './admissions-enquiry-handoff.mjs';
import {startPreview} from './serve-admissions-multibrand.mjs';
import {chromium} from 'playwright';
const out=new URL('../release-evidence/admissions-multibrand/site/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('../release-evidence/admissions-multibrand/preview-manifest.json',import.meta.url),'utf8'));
assert.equal(manifest.mode,'LOCAL_PREVIEW_ONLY');assert.equal(manifest.originalEligible,23);assert.equal(manifest.held.length,2);
const search=JSON.parse(readFileSync(new URL('../release-evidence/admissions-multibrand/search-candidate.json',import.meta.url),'utf8'));
assert.equal(search.routes.length,26);assert.equal(search.enquiry.routes.length,25);assert.equal(search.enquiry.mode,'CONTACT_HANDOFF_ONLY');assert.equal(search.enquiry.whatsapp.enabled,false);assert.equal(search.enquiry.crm.enabled,false);assert.equal(search.campusMapEvidence.length,6);assert.equal(new Set(search.campusMapEvidence.map(x=>x.sourceLink)).size,5);assert.equal(search.campusMapEvidence.filter(x=>x.held).length,2);assert.equal(search.priorEligible,23);assert.equal(search.combinations.length,42);assert.ok(search.combinations.every(x=>x.publication==='BLOCKED'));
const previewPages=[...pages,{path:'/sri-rama/fees/',kind:'fees'}];
const audit=JSON.parse(readFileSync(new URL('../seo-audit.json',out),'utf8'));
assert.equal(audit.mode,'PREVIEW_ONLY');assert.equal(audit.routes.length,26);assert.equal(audit.reachableFromRoot,26);assert.equal(audit.priorEligible,23);assert.equal(audit.held,3);
assert.ok(audit.routes.every(r=>r.inboundRoutes>0&&r.previewIndexable===false));
assert.equal(audit.contentUniqueness.routeCount,previewPages.length);
assert.deepEqual(audit.contentUniqueness.blocking,[]);
assert.deepEqual(audit.contentUniqueness.routes.map(r=>r.path).sort(),previewPages.map(p=>p.path).sort());
assert.equal(audit.contentUniqueness.editorialQuestions,audit.contentUniqueness.editorialAnswers);
assert.equal(audit.contentUniqueness.editorialQuestions,previewPages.filter(p=>p.path!=='/').reduce((sum,p)=>sum+1+guidanceFor(p).length,0));
assert.ok(search.combinations.every(c=>c.coverage==='OWNER_CONFIRMED'));

const sitemap=readFileSync(new URL('../production-sitemap-candidate.xml',out),'utf8');
assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]),audit.routes.filter(r=>!r.hold).map(r=>r.canonicalCandidate));
assert.ok(audit.routes.filter(r=>r.hold).every(r=>r.schemaNodes===0&&r.canonicalCandidate===null));
const campusRoutes=pages.filter(p=>p.campus),programmeRoutes=pages.filter(p=>p.programme);
for(const c of campusRoutes)for(const p of programmeRoutes){
 const ctx=contactContext(c.path,{programme:p.programme.slug}),other=contactContext(p.path,{campus:c.campus.slug});
 assert.equal(ctx.campusId,other.campusId);assert.equal(ctx.programmeSlug,other.programmeSlug);assert.equal(ctx.funnel,'campus');assert.equal(ctx.courseKind,null);
 assert.equal(ctx.phoneScope,heldLocations.includes(c.campus.slug)?'central-admissions':'published-campus-contact');
 const email=new URL(contactEmail(ctx));assert.equal(email.pathname,'admissions@sriraama.in');assert.match(email.searchParams.get('body'),/Please confirm current availability/);
}
assert.throws(()=>contactContext('/'));
assert.throws(()=>contactContext(campusRoutes[0].path,{campus:'unknown'}));
assert.throws(()=>contactContext(programmeRoutes[0].path,{programme:programmeRoutes[1].programme.slug}));
assert.throws(()=>contactContext('/sri-rama/apply/',{intent:'campus-visit'}));
assert.throws(()=>contactContext('/sri-rama/apply/',{funnel:'online'}));
assert.throws(()=>contactContext('/sri-rama/apply/',{studentName:'sample'}));
const newPortraits=search.leadershipPortraits==='OWNER_WEBP_PAIR';
assert.ok(newPortraits||search.leadershipPortraits==='ORIGINAL_FALLBACK_AWAITING_UPLOAD');
for(const name of ['founder-vijay-vardhan.webp','academic-director-hari-prasad.webp'])assert.equal(existsSync(new URL('assets/'+name,out)),newPortraits);
assert.equal(existsSync(new URL('assets/founder-vijay-vardhan.jpeg',out)),!newPortraits);
assert.equal(pages.length,25);assert.equal(pages.filter(p=>p.campus).length,6);assert.equal(pages.filter(p=>p.programme).length,7);
assert.ok(!existsSync(new URL('sitemap.xml',out)));assert.match(readFileSync(new URL('robots.txt',out),'utf8'),/Disallow: \//);
// Synthetic fragment verifies the local boundary without committing private programme copy.
assert.throws(()=>startPreview(0,'hosting-demo','<section id="merit-scholarships">Test</section>'),/Invalid offline/);
assert.throws(()=>startPreview(0,'multibrand','<section id="merit-scholarships"><form></form></section>'),/Invalid offline/);
const ownerServer=await startPreview(0,'multibrand','<section id="merit-scholarships">Synthetic local review</section>');
try{
 const ownerOrigin='http://127.0.0.1:'+ownerServer.address().port;
 for(const route of previewPages.filter(p=>p.campus||p.programme||['institution','leadership','campus-life','programmes','directory','guidance','fees','special-programmes'].includes(p.kind)).map(p=>p.path)){
  const res=await fetch(ownerOrigin+route);assert.equal(res.status,200,route);assert.equal(res.headers.get('cache-control'),'no-store');
  const html=await res.text();assert.equal((html.match(/id="merit-scholarships"/g)||[]).length,1,route);assert.match(html,/href="\/__owner-review.css"/);
  const disk=readFileSync(new URL(route.slice(1)+'index.html',out),'utf8');assert.doesNotMatch(disk,/id="merit-scholarships"/);
 }
 assert.equal((await fetch(ownerOrigin+'/__owner-review.css')).status,200);
 assert.doesNotMatch(await (await fetch(ownerOrigin+'/')).text(),/id="merit-scholarships"/);
}finally{await new Promise(ok=>ownerServer.close(ok));}
const server=await startPreview(0),origin='http://127.0.0.1:'+server.address().port;
let browser;const labRows=[];
try{
 for(const p of previewPages){const response=await fetch(origin+p.path);assert.equal(response.status,200,p.path);assert.equal(response.headers.get('x-robots-tag'),'noindex, nofollow');const h=await response.text();assert.equal((h.match(/<h1(?:\s|>)/g)||[]).length,1);assert.match(h,/noindex,nofollow/);if(p.path!=='/'){if(p.kind!=='institution')assert.match(h,/sr-inner-page/);else assert.doesNotMatch(h,/sr-inner-page/);assert.match(h,/sr-primary-brand/);assert.match(h,/Back to Tiny Steps/);assert.ok(!h.includes('ts-home'));if(heldLocations.includes(p.campus?.slug)||p.kind==='fees')assert.doesNotMatch(h,/rel="canonical"|type="application\/ld\+json"/);}else{assert.match(h,/Big ambitions/);assert.match(h,/href="\/sri-rama\/"/);assert.doesNotMatch(h,/CHOOSE YOUR PATHWAY/);}}
 for(const p of previewPages.filter(x=>x.path!=='/')){const h=await (await fetch(origin+p.path)).text();assert.equal((h.match(/id="search-answer"/g)||[]).length,1);assert.equal((h.match(/id="admissions-enquiry"/g)||[]).length,1);assert.doesNotMatch(h,/<(?:form|input|textarea)\b|https:\/\/wa\.me\//i);}
 // LS30: compare the final served quick-guide content with source and audit evidence.
 const escaped=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
 for(const p of previewPages.filter(x=>x.path!=='/')){
  const h=await (await fetch(origin+p.path)).text();
  const guide=h.match(/<section id="search-answer"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(guide,p.path+' missing served quick guide');
  const expected=guidanceFor(p),row=audit.routes.find(r=>r.path===p.path);
  assert.deepEqual(row.additionalQuestions,expected.map(q=>q.question),p.path+' audit/source mismatch');
  assert.equal((guide.match(/<h3>/g)||[]).length,expected.length,p.path+' served question count');
  for(const q of expected){
   assert.ok(guide.includes('<h3>'+escaped(q.question)+'</h3>'),p.path+' missing question');
   assert.ok(guide.includes('<p>'+escaped(q.answer)+'</p>'),p.path+' missing answer');
   assert.ok(guide.includes('href="'+escaped(q.href)+'"'),p.path+' missing contextual link');
  }
 }
 for(const p of pages.filter(x=>x.campus)){
  const h=await (await fetch(origin+p.path)).text(),m=campusMaps[p.campus.slug];
  assert.match(h,/id="visit-campus"/);assert.match(h,/sr-campus-panel/);assert.doesNotMatch(h,/data-photo-slot="campus-/);
  assert.ok(h.includes(m.publicMapLink.replaceAll('&','&amp;')),p.path+' missing map action');
  if(m.held)assert.doesNotMatch(h,/rel="canonical"|type="application\/ld\+json"/);
  else assert.ok(h.includes('"hasMap":"'+m.sourceLink+'"'));
 }
 for(const p of pages.filter(x=>x.programme)){
  const h=await (await fetch(origin+p.path)).text();
  assert.ok(h.includes('data-art="'+p.programme.slug+'"'),p.path+' artwork');
  assert.equal((h.match(/class="sr-subject-card"/g)||[]).length,3);
  assert.match(h,/class="sr-study-roadmap"/);
 }
 const editorialPages=pages.filter(p=>['achievements','methodology','digital-learning','campus-life','brochures','special-programmes','guidance'].includes(p.kind));
 assert.equal(editorialPages.length,7);
 for(const p of editorialPages){const h=await (await fetch(origin+p.path)).text();assert.ok(h.includes('data-editorial="'+p.kind+'"'));assert.match(h,/sr-editorial-page/);}
 const feeHtml=await (await fetch(origin+'/sri-rama/fees/')).text();assert.match(feeHtml,/Fees depend on your selected course, campus, course format and individual support requirements/);assert.doesNotMatch(feeHtml,/verified current fee schedule is not available|not been approved for this site/);assert.doesNotMatch(feeHtml,/₹\s*\d/);
assert.equal((await fetch(origin+'/not-a-route/')).status,404);
for(const slug of ['gokul-ac','gokul-semi-ac','gokul-non-ac'])assert.equal((await fetch(origin+'/sri-rama/campuses/'+slug+'/')).status,404);
for(const p of previewPages){const h=await (await fetch(origin+p.path)).text();assert.doesNotMatch(h,/gokul/i,'Retired campus reference at '+p.path);}
 browser=await chromium.launch({headless:true});
 for(const width of [390,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[],external=[];await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():(external.push(r.request().url()),r.abort()));
  const tab=await context.newPage();tab.on('pageerror',e=>errors.push(e.message));tab.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await tab.goto(origin+'/');assert.match(await tab.locator('h1').innerText(),/Big ambitions/);assert.ok(await tab.locator('.ts-scene img').evaluate(el=>el.complete&&el.naturalWidth>0));assert.equal(await tab.locator('.ts-brand .ts-mark').textContent(),'◈');assert.match(await tab.locator('.ts-brand').innerText(),/Tiny Steps Learning/);assert.equal(await tab.locator('.ts-brand img').count(),0);assert.equal(await tab.locator('.ts-orbit').evaluate(el=>getComputedStyle(el).animationName),'none');assert.equal(await tab.locator('.ts-mark-core').evaluate(el=>getComputedStyle(el).animationName),'none');assert.equal(await tab.locator('.ts-mark-orbit').isVisible(),false);
  // Direct programme shortcuts must be present in SSR and retain usable native anchor destinations.
  const shortcut=tab.getByRole('navigation',{name:'Explore programmes directly'});
  const expectedShortcuts=[["IIT-JEE Advanced","https://academy.tinystepslearning.com/jee-advanced/"],["JEE Main","https://academy.tinystepslearning.com/jee/"],["NEET","https://academy.tinystepslearning.com/neet/"],["TG EAPCET","https://academy.tinystepslearning.com/tg-eapcet/"],["AP EAPCET","https://academy.tinystepslearning.com/ap-eapcet/"],["STEM","https://academy.tinystepslearning.com/classes-6-10/"],["English Communication","https://tinystepslearning.com/speaking"]];
  assert.deepEqual(await shortcut.locator('a').evaluateAll(els=>els.map(a=>[a.textContent,a.getAttribute('href')])),expectedShortcuts);
  const rawHome=await(await fetch(origin+'/')).text();
  for(const [label,href] of expectedShortcuts){assert.ok(rawHome.includes('href="'+href+'">'+label+'</a>'),'Missing SSR shortcut '+label);}
  const shortcutGeometry=await shortcut.evaluate(el=>{const links=[...el.querySelectorAll('a')].map(a=>a.getBoundingClientRect());const cta=document.querySelector('.ts-actions').getBoundingClientRect();return {allBelow:links.every(r=>r.top>=cta.bottom),within:links.every(r=>r.left>=0&&r.right<=innerWidth+1&&r.height>=44),oneRow:Math.max(...links.map(r=>r.top))-Math.min(...links.map(r=>r.top))<1};});
  assert.ok(shortcutGeometry.allBelow&&shortcutGeometry.within,'Shortcut geometry '+width);
  if(width===1440)assert.ok(shortcutGeometry.oneRow,'Desktop shortcuts must remain in one row');
  await shortcut.locator('a').first().focus();assert.ok(await shortcut.locator('a').first().evaluate(a=>a===document.activeElement));
  await tab.getByRole('link',{name:'Explore Sri Raama',exact:false}).click();await tab.waitForURL(origin+'/sri-rama/');assert.equal(await tab.locator('.sr-primary-brand').count(),1);assert.equal(await tab.locator('.sr-primary-brand').innerText(),'');assert.match(await tab.locator('main').innerText(),/Powered by Tiny Steps Academy/i);
  const heroTitle=tab.locator('h1.w77-institution-title');
  assert.equal(await heroTitle.locator('.w77-title-main').innerText(),'Sri Raama');
  assert.equal(await heroTitle.locator('.w77-title-sub').innerText(),'Educational Institutions');
  assert.ok(await heroTitle.evaluate(el=>{const a=el.querySelector('.w77-title-main'),b=el.querySelector('.w77-title-sub');return b.getBoundingClientRect().top>=a.getBoundingClientRect().bottom&&parseFloat(getComputedStyle(b).fontSize)<parseFloat(getComputedStyle(a).fontSize)&&b.scrollWidth<=b.clientWidth+1;}),'Two-line institutional heading '+width);
  for(const p of previewPages){await tab.goto(origin+p.path);if(['/','/sri-rama/','/sri-rama/programmes/jee/','/sri-rama/campuses/nizampet/'].includes(p.path))await verifyStickyHeader(tab,p.path==='/'?'header.ts-header':'header.top','Admissions '+p.path+' '+width);labRows.push(await tab.evaluate(({path,width})=>{const n=performance.getEntriesByType('navigation')[0],resources=performance.getEntriesByType('resource'),fcp=performance.getEntriesByName('first-contentful-paint')[0];return {path,width,loadMs:Math.round(n.loadEventEnd||performance.now()),domContentLoadedMs:Math.round(n.domContentLoadedEventEnd),fcpMs:fcp?Math.round(fcp.startTime):null,resourceCount:resources.length,transferBytes:n.transferSize+resources.reduce((sum,r)=>sum+r.transferSize,0)};},{path:p.path,width}));assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.path+' overflow at '+width+' '+JSON.stringify(await tab.evaluate(()=>Array.from(document.querySelectorAll('body *')).filter(el=>el.getBoundingClientRect().right>innerWidth+1&&getComputedStyle(el).position!=='absolute').slice(0,10).map(el=>({tag:el.tagName,cls:el.className,right:Math.round(el.getBoundingClientRect().right)})))));if(p.path!=='/'){assert.equal(await tab.locator('.institution-logo').evaluate(el=>el.complete&&el.naturalWidth>0),true);assert.equal(await tab.locator('.sr-primary-brand').innerText(),'');assert.doesNotMatch(await tab.locator('header.top').innerText(),/In partnership with Tiny Steps/i);}}
  for(const p of [...campusRoutes,...programmeRoutes,{path:'/sri-rama/apply/',kind:'guidance'},{path:'/sri-rama/fees/',kind:'fees'}]){
   await tab.goto(origin+p.path);
   const enquiry=tab.locator('#admissions-enquiry'),ctx=contactContext(p.path);
   assert.equal(await enquiry.count(),1);
   assert.equal(await enquiry.locator('.sr-enquiry-primary').getAttribute('href'),'tel:'+ctx.phone);
   assert.equal(await enquiry.locator('.sr-enquiry-secondary').getAttribute('href'),contactEmail(ctx));
   assert.match(await enquiry.innerText(),/nothing is submitted/);
   const choices=enquiry.locator('.sr-enquiry-choice');await choices.first().locator('summary').click();
   assert.ok(await choices.first().locator('.sr-choice-link').first().isVisible());
   assert.equal(await choices.first().locator('.sr-choice-link').count(),p.campus?8:p.programme?7:7);
   if(p.campus||p.programme)assert.match(await choices.first().locator('.sr-choice-link').first().getAttribute('href'),/^mailto:admissions@sriraama\.in\?/);
   const expectedOnline=p.kind==='guidance'?['']:p.programme?.slug==='jee'?['jee/','jee-advanced/']:p.programme?.slug==='neet'?['neet/']:p.programme?.slug==='tg-eapcet'?['tg-eapcet/','ap-eapcet/']:[];
   assert.deepEqual(await enquiry.locator('.sr-enquiry-online a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),expectedOnline.map(s=>'https://academy.tinystepslearning.com/'+s),p.path+' online referral intent');
  }
  for(const p of pages.filter(x=>x.campus||x.programme)){
   await tab.goto(origin+p.path);
   assert.equal(await tab.locator('.sr-profile-panel').count(),1);
   assert.ok(await tab.locator('.sr-profile-art').isVisible());
   if(p.campus){
    const m=campusMaps[p.campus.slug];
    assert.equal(await tab.locator('.sr-profile-map').getAttribute('href'),m.publicMapLink);
    assert.equal(await tab.locator('.sr-profile-call').count(),1);
    assert.equal(await tab.locator('.photo-placeholder').count(),0);
    const loc=await tab.locator('#visit-campus').boundingBox(),first=await tab.locator('#section-1').boundingBox();
    assert.ok(loc&&first&&loc.y<first.y,'Campus directions should precede details');
   }else{
    assert.equal(await tab.locator('.sr-subject-card').count(),3);
    assert.equal(await tab.locator('.sr-study-roadmap li').count(),3);
    const q=tab.locator('.sr-question-list details').first();await q.locator('summary').click();assert.ok(await q.locator('p').isVisible());
   }
  }
  for(const p of editorialPages){
   await tab.goto(origin+p.path);assert.equal(await tab.locator('.sr-editorial-panel').count(),1);if(p.kind==='achievements')assert.ok(await tab.locator('.sr-results-hero').isVisible());else assert.ok(await tab.locator('.sr-editorial-art').isVisible());
   for(const href of await tab.locator('.sr-editorial-panel a[href^="#"]').evaluateAll(links=>links.map(a=>a.getAttribute('href'))))assert.equal(await tab.locator(href).count(),1,p.path+' missing '+href);
   if(p.kind==='achievements'){
    assert.deepEqual(await tab.locator('#section-1 .sr-result-metrics strong').allTextContents(),['43','42','34','13']);
    assert.match(await tab.locator('#section-1').innerText(),/43 individual exam score records published/);
    assert.doesNotMatch(await tab.locator('#section-1').innerText(),/showcased entries/i);
    assert.equal(await tab.locator('#section-1 .sr-result-metrics article').evaluateAll(es=>new Set(es.map(e=>getComputedStyle(e).backgroundColor)).size),4);
    assert.equal(await tab.locator('#section-2 .sr-score-fill').count(),6);
    assert.deepEqual(await tab.locator('#section-2 .sr-score-fill').evaluateAll(es=>es.map(e=>e.getAttribute('width'))),ipeResults.find(r=>r.edition===2025).rows.map(([,score,max])=>(100*score/max).toFixed(3)));
    assert.ok(await tab.locator('.sr-result-metrics article,.sr-score-fill').evaluateAll(es=>es.every(e=>getComputedStyle(e).animationName==='none')));
    assert.deepEqual(await tab.locator('#section-2 .sr-result-metrics strong').allTextContents(),ipeResults.find(r=>r.edition===2025).rows.map(([,score,max])=>score+'/'+max));
    assert.equal(await tab.locator('main table').count(),2);
    assert.equal(await tab.locator('main a[href$=".pdf"]').count(),2);
    assert.equal(await tab.locator('#section-4 .sr-compare-card').count(),4);
    assert.deepEqual(await tab.locator('#section-4 .sr-compare-card h4').allTextContents(),['Junior MPC','Junior BiPC','Senior MPC','Senior BiPC']);
    assert.match(await tab.locator('#section-4').innerText(),/not a year-on-year comparison/);
    for(const card of await tab.locator('#section-4 .sr-compare-card').all()){assert.equal(await card.locator('dt').count(),2);assert.deepEqual(await card.locator('dt').allTextContents(),['Highest shown','Percentage marks']);assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+1));}
    assert.equal(await tab.locator('#section-5 details').count(),1);
    assert.equal(await tab.locator('#section-5 details').getAttribute('open'),null);
    await tab.locator('#section-5 summary').click();assert.ok(await tab.locator('#section-5 a').first().isVisible());
    assert.match(await tab.locator('#section-3').innerText(),/IIT Kharagpur/);
    assert.match(await tab.locator('#section-3').innerText(),/Gandhi Medical College/);
    const engineering=await tab.locator('.sr-result-destinations article').nth(1).locator('li').allTextContents();
    assert.equal(engineering.filter(x=>x==='JNTU Hyderabad').length,1);
    assert.ok(!engineering.includes('JNTU')&&!engineering.includes('JNTU Sultanpur'));
    assert.doesNotMatch(await tab.locator('main').innerText(),/993\/1000|468\/470|All India Rank 55/);
   }
   if(p.kind==='methodology')assert.equal(await tab.locator('.sr-editorial-journey li').count(),5);
   if(p.kind==='digital-learning')assert.equal(await tab.locator('.sr-digital-library article').count(),7);
   if(p.kind==='campus-life'){assert.equal(await tab.locator('.sr-campus-tile').count(),0);assert.equal(await tab.locator('#section-3 .sr-residential-grid article').count(),3);}
   if(p.kind==='brochures')assert.equal(await tab.locator('.sr-brochure-edition').count(),2);
   if(p.kind==='special-programmes')assert.equal(await tab.locator('.sr-integrated-grid article').count(),4);
   if(p.kind==='guidance')assert.equal(await tab.locator('.sr-editorial-journey li').count(),5);
  }
  for(const path of ['/sri-rama/programmes/','/sri-rama/campuses/','/sri-rama/about-us/','/sri-rama/fees/']){
   await tab.goto(origin+path);
   assert.equal(await tab.locator('.sr-inner-panel').count(),1);
   assert.equal(await tab.locator('.hero .hero-visual').count(),0);
   for(const href of await tab.locator('.sr-inner-panel a[href^="#"]').evaluateAll(links=>links.map(a=>a.getAttribute('href')))){
    assert.equal(await tab.locator(href).count(),1,path+' missing section '+href);
   }
   if(path.endsWith('/programmes/')){assert.equal(await tab.locator('.sr-inner-programmes-grid .sr-pathway').count(),3);assert.equal(await tab.locator('.sr-inner-programmes-grid .sr-stream-links a').count(),4);assert.equal(await tab.locator('#section-2 article').count(),0);assert.equal(await tab.locator('#section-2 a[href="/sri-rama/special-programmes/"]').count(),1);}
  }
  for(const path of ['/sri-rama/campuses/']){
   await tab.goto(origin+path);assert.equal(await tab.locator('.sr-campus-tile').count(),6);
   assert.equal(await tab.locator('.sr-campus-tile .sr-map-action').count(),6);
   assert.equal(await tab.locator('.sr-campus-directory .photo-placeholder').count(),0);
   assert.equal(await tab.locator('.sr-campus-tile .sr-map-action').filter({hasText:'Search published address'}).count(),2);
  }
  for(const path of ['/sri-rama/about-us/']){
   await tab.goto(origin+path);
   const founder=tab.locator('[data-leader="founder"]'),director=tab.locator('[data-leader="academic-director"]');
   assert.equal(await founder.count(),1);assert.equal(await director.count(),1);
   assert.equal(await founder.locator('h3').innerText(),'V. Vijay Vardhan');
   assert.equal(await director.locator('h3').innerText(),'K. Hari Prasad');
   assert.equal(await tab.locator('.w77-leader-profile figcaption').count(),0);
   assert.equal(await founder.locator('.portrait-photo').evaluate(el=>getComputedStyle(el).animationName),'none');
   const f=await founder.boundingBox(),d=await director.boundingBox();assert.ok(f&&d&&d.y>=f.y+f.height,'Leader profiles must stack at '+width);
   assert.match(await founder.innerText(),/A vision that puts students first/);
   assert.match(await director.innerText(),/academic mission is to cultivate/i);
   if(newPortraits){
    for(const [profile,name] of [[founder,'founder-vijay-vardhan.webp'],[director,'academic-director-hari-prasad.webp']]){
     const image=profile.locator('img');assert.equal(await image.getAttribute('src'),'/assets/'+name);
     const response=await fetch(origin+'/assets/'+name);
     assert.equal(response.status,200,name);assert.match(response.headers.get('content-type'),/image\/webp/);
     await image.scrollIntoViewIfNeeded();
     // Lazy decode can run before Chromium starts loading the image. Wait for the
     // actual decoded dimensions; still fail on missing or invalid image bytes.
     await image.evaluate(img=>{img.loading='eager';});
     await tab.waitForFunction(src=>{const img=document.querySelector('img[src="'+src+'"]');return img?.complete&&img.naturalWidth>0&&img.naturalHeight>0;},'/assets/'+name,{timeout:10000});
     assert.ok(await image.evaluate(async img=>{await img.decode();return img.naturalWidth>0&&img.naturalHeight>0;}),name);
    }
    assert.equal(await tab.locator('img[src="/assets/founder-vijay-vardhan.jpeg"], [data-photo-slot="academic-director-hari-prasad"].photo-placeholder').count(),0);
   }
  }
  await tab.goto(origin+'/sri-rama/fees/');const faq=tab.locator('.w77-faq details').first();await faq.locator('summary').click();assert.ok(await faq.locator('p').isVisible());
  await tab.goto(origin+'/sri-rama/');await tab.locator('.ts-return').click();await tab.waitForURL(origin+'/');assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await context.close();
 }
 const motionContext=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference',serviceWorkers:'block'});
 const motionTab=await motionContext.newPage();
 await motionTab.goto(origin+'/');
 const core=motionTab.locator('.ts-mark-core'),orbit=motionTab.locator('.ts-mark-orbit'),spark=motionTab.locator('.ts-mark-sparkle');
 assert.equal(await core.evaluate(el=>getComputedStyle(el).animationName),'ts-mark-glow');
 assert.equal(await orbit.evaluate(el=>getComputedStyle(el).animationDuration),'7s');
 assert.equal(await spark.evaluate(el=>getComputedStyle(el).animationName),'ts-mark-twinkle');
 assert.equal(await motionTab.locator('.ts-brand > span:last-child').evaluate(el=>getComputedStyle(el).animationName),'none');
 const preference=motionTab.getByRole('button',{name:'Reduce motion',exact:true});
 await preference.click();
 assert.equal(await preference.getAttribute('aria-pressed'),'true');
 assert.equal(await core.evaluate(el=>getComputedStyle(el).animationName),'none');
 assert.equal(await orbit.isVisible(),false);
 await preference.click();
 assert.equal(await core.evaluate(el=>getComputedStyle(el).animationName),'ts-mark-glow');
 await motionTab.goto(origin+'/sri-rama/');
 assert.equal(await motionTab.locator('.ts-mark-orbit').count(),0);
 assert.equal(await motionTab.locator('.institution-logo').evaluate(el=>getComputedStyle(el).animationName),'none');
 const travellers=motionTab.locator('.sr-orbit-traveller');assert.equal(await travellers.count(),3);
 assert.deepEqual(await travellers.evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).animationName)),['sr-jee-orbit','sr-neet-orbit','sr-eapcet-orbit']);
 const firstOrbit=travellers.first();
 const before=await firstOrbit.evaluate(n=>getComputedStyle(n).transform);
 await motionTab.waitForFunction(before=>getComputedStyle(document.querySelector('.sr-orbit-traveller')).transform!==before,before);
 assert.equal(await motionTab.locator('.sr-orbit-motion').count(),0);
 const links=motionTab.locator('.sr-hero-paths a'),tracks=motionTab.locator('.sr-orbit-track'),particles=motionTab.locator('.sr-orbit-particle'),sparks=motionTab.locator('.sr-orbit-spark');
 assert.equal(await particles.count(),3);assert.equal(await sparks.count(),2);
 assert.equal(await motionTab.locator('.sr-hero-orbits .sr-orbit-axis').count(),0);
 assert.equal(await motionTab.locator('.sr-hero-orbits svg > path').count(),0);
 const nucleus=motionTab.locator('.sr-orbit-core');assert.equal(await nucleus.count(),1);assert.equal(await nucleus.getAttribute('r'),'13');assert.equal(await motionTab.locator('.sr-orbit-halo').getAttribute('r'),'39');assert.equal(await nucleus.evaluate(n=>getComputedStyle(n).fill),'rgb(255, 255, 255)');
 assert.deepEqual(await particles.evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).fill)),Array(3).fill('rgb(255, 255, 255)'));
 assert.ok(await particles.evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).filter.includes('drop-shadow'))));
 assert.deepEqual(await tracks.evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).color)),Array(3).fill('rgb(255, 255, 255)'));
 for(let i=0;i<3;i++){await links.nth(i).hover();await motionTab.waitForFunction(i=>getComputedStyle(document.querySelectorAll('.sr-orbit-line')[i]).strokeOpacity==='1',i);assert.equal(await links.nth(i).getAttribute('href'),['/sri-rama/programmes/jee/','/sri-rama/programmes/neet/','/sri-rama/programmes/tg-eapcet/'][i]);}
 await motionTab.mouse.move(0,0);await links.first().focus();await motionTab.keyboard.press('Tab');
 assert.equal(await links.nth(1).evaluate(el=>el.matches(':focus-visible')),true);
 await motionTab.waitForFunction(()=>getComputedStyle(document.querySelector('.sr-orbit-neet .sr-orbit-line')).strokeOpacity==='1');
 // Deterministically seek all local CSS animations at the two scheduled
 // meeting times and check actual rendered particle/spark geometry.
 const meetings=await motionTab.locator('.sr-hero-orbits svg').evaluate(async svg=>{
  const nodes=[...svg.querySelectorAll('.sr-orbit-traveller,.sr-orbit-round,.sr-orbit-spark')];
  const animations=nodes.flatMap(n=>n.getAnimations());for(const a of animations)a.pause();await Promise.all(animations.map(a=>a.ready));
  const seek=async time=>{for(const a of animations)a.currentTime=time;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));};
  const point=(node,x=0,y=0)=>new DOMPoint(x,y).matrixTransform(node.getScreenCTM());
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const p1=svg.querySelector('.sr-orbit-jee .sr-orbit-particle'),p2=svg.querySelector('.sr-orbit-neet .sr-orbit-particle'),right=svg.querySelector('.sr-orbit-spark-right'),left=svg.querySelector('.sr-orbit-spark-left');
  const result=[];for(const [time,spark,other] of [[4000,right,left],[10000,left,right]]){await seek(time);result.push({time,particleDistance:distance(point(p1),point(p2)),sparkDistance:distance(point(p1),point(spark)),opacity:Number(getComputedStyle(spark).opacity),otherOpacity:Number(getComputedStyle(other).opacity)});}
  await seek(6000);const quiet=[right,left].every(n=>Number(getComputedStyle(n).opacity)===0);for(const a of animations)a.play();
  return {result,quiet};
 });
 for(const x of meetings.result){assert.ok(x.particleDistance<1&&x.sparkDistance<1,'Orbit meeting geometry '+JSON.stringify(x));assert.ok(x.opacity>.85&&x.otherOpacity===0,'Spark timing '+JSON.stringify(x));}
 assert.equal(meetings.quiet,true);
 await motionTab.emulateMedia({reducedMotion:'reduce'});
 assert.deepEqual(await travellers.evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).animationName)),['none','none','none']);
 assert.ok(await sparks.evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).animationName==='none'&&Number(getComputedStyle(n).opacity)===0)));
 assert.deepEqual(await links.allTextContents(),['JEE','NEET','EAPCET (TG & AP)']);
 assert.equal(await motionTab.locator('.sr-hero-stats strong').innerText(),'6');
 assert.equal(await motionTab.locator('.sr-hero-campus-link span').innerText(),'Campuses across Hyderabad');
 assert.equal(await motionTab.locator('.sr-hero-campus-link').getAttribute('href'),'/sri-rama/campuses/');
 for(const path of ['/sri-rama/programmes/']){
  await motionTab.goto(origin+path);const card=motionTab.locator('.sr-pathway-tg-eapcet');
  assert.equal(await card.count(),1);assert.equal(await card.locator('strong').innerText(),'EAPCET (TG & AP)');
  assert.equal(await card.locator('.sr-pathway-label').innerText(),'TELANGANA & ANDHRA PRADESH');
  assert.match(await card.innerText(),/ask our admissions team about AP EAPCET options/);
  assert.equal(await card.getAttribute('href'),'/sri-rama/programmes/tg-eapcet/');
 }
 await motionTab.goto(origin+'/sri-rama/');assert.equal(await motionTab.locator('.sr-campus-tile,.w77-leader-profile,.sr-pathway').count(),0);assert.equal(await motionTab.locator('#leadership a[href="/sri-rama/about-us/"]').count(),1);assert.equal(await motionTab.locator('#campuses a[href="/sri-rama/campuses/"]').count(),1);assert.match(await motionTab.locator('#academic-pathways').innerText(),/EAPCET \(TG & AP\)/);

 // Whole-student positioning and the verified institutional video links.
 for(const [route,leadership,videos] of [['/sri-rama/',true,true],['/sri-rama/about-us/',true,true],['/sri-rama/campus-life/',false,false]]){
  await motionTab.goto(origin+route);
  const values=motionTab.locator('#whole-student-life');
  assert.equal(await values.count(),1,route);
  assert.equal(await values.locator('.sr-feature').count(),6,route);
  assert.match(await values.innerText(),/Yoga, meditation/);
  assert.match(await values.innerText(),/Sports days, sports meets/);
  assert.match(await values.innerText(),/respect for different beliefs/);
  assert.match(await values.innerText(),/day scholar/);
  assert.match(await values.innerText(),/Digitally equipped classrooms/);
  assert.match(await values.innerText(),/into live lessons/);
  assert.doesNotMatch(await values.innerText(),/Keep exploring after class/);
  assert.match(await values.innerText(),/vary by campus/);
  assert.equal(await motionTab.locator('#curriculum-leadership').count(),leadership?1:0,route);
  if(leadership)assert.match(await motionTab.locator('#curriculum-leadership').innerText(),/K\. Hari Prasad.*IIT Mumbai/s);
  const media=motionTab.locator('#voices-of-sri-raama');
  assert.equal(await media.count(),videos?1:0,route);
  if(videos){
   assert.deepEqual(await media.locator('a[href^="https://www.youtube.com/"]').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['https://www.youtube.com/watch?v=4UbnfQrZCCo','https://www.youtube.com/watch?v=kdQp5HEaKQI']);
   assert.equal(await media.locator('iframe').count(),0);
  }
 }

 await motionTab.goto(origin+'/sri-rama/');
 assert.equal(await motionTab.locator('#institution-at-a-glance li').count(),5);
 assert.equal(await motionTab.locator('.sr-audience-card').count(),2);
 assert.equal(await motionTab.locator('#parent-checklist .sr-family-card').count(),4);
 assert.equal(await motionTab.locator('#institution-faq details').count(),5);
 assert.equal(await motionTab.locator('.sr-audience-choices a[href="/sri-rama/fees/"]').count(),1);
 for(const href of await motionTab.locator('.sr-audience-choices a[href^="#"]').evaluateAll(links=>links.map(a=>a.getAttribute('href'))))assert.equal(await motionTab.locator(href).count(),1);
 assert.equal(await motionTab.locator('.sr-undecided a[href="/sri-rama/programmes/"]').count(),1);
 assert.equal(await motionTab.locator('#campuses .sr-finder-locality').count(),5);
 assert.equal(await motionTab.locator('.sr-values-gallery .sr-value-visual').count(),6);
 assert.equal(await motionTab.locator('.sr-value-jumps a').count(),6);
 assert.ok(await motionTab.locator('.sr-values-gallery').evaluate(el=>el.scrollWidth>el.clientWidth));
 assert.deepEqual(await motionTab.locator('.sr-overview-content>section').evaluateAll(els=>els.slice(0,3).map(el=>el.id)),['academic-pathways','achievements','whole-student-life']);
 await motionTab.locator('#campuses .sr-finder-locality').last().locator('summary').click();
 assert.equal(await motionTab.locator('#campuses .sr-finder-locality[open] .sr-finder-campus').count(),2);
 // Verify each commercial journey carries all six values, with no scholarship publication.
 for(const route of previewPages.filter(p=>p.campus||p.programme||['programmes','directory','guidance','fees','special-programmes'].includes(p.kind)).map(p=>p.path)){
  await motionTab.goto(origin+route);
  const block=motionTab.locator('#whole-student-life');assert.equal(await block.count(),1,route);
  assert.equal(await block.locator('.sr-value-card').count(),6,route);
  assert.match(await block.innerText(),/Digitally equipped classrooms/);
  assert.match(await block.innerText(),/respect for different beliefs/);
 }
 // The proposed scholarship programme remains offline; public pages must not advertise it.
 for(const route of previewPages.filter(p=>p.path!=='/').map(p=>p.path)){
  await motionTab.goto(origin+route);
  assert.equal(await motionTab.locator('#merit-scholarships').count(),0,route);
  assert.equal(await motionTab.locator('a[href*="merit-scholarships"]').count(),0,route);
 }
 await motionTab.goto(origin+'/sri-rama/digital-learning/');
 assert.match(await motionTab.locator('main').innerText(),/Our classrooms are well equipped for digital teaching/);
 assert.match(await motionTab.locator('main').innerText(),/into live lessons/);
 // Page-specific decorative programme illustrations: deterministic animation sampling,
 // static reduced-motion fallback, and keyboard-operated pause controls.
 const heroMotionCases=[
  {path:'/sri-rama/programmes/',kind:'pathways',selector:'.sr-pathways-flow-top',name:'sr-programme-flow',property:'strokeDashoffset'},
  {path:'/sri-rama/programmes/neet/',kind:'neet',selector:'.sr-neet-wave',name:'sr-programme-ecg',property:'transform'},
  {path:'/sri-rama/programmes/jee/',kind:'jee',selector:'.sr-jee-cube',name:'sr-programme-cube',property:'d'},
  {path:'/sri-rama/programmes/tg-eapcet/',kind:'tg-eapcet',selector:'.sr-eapcet-arrow',name:'sr-programme-arrow',property:'strokeDashoffset'}
 ];
 for(const c of heroMotionCases){
  await motionTab.emulateMedia({reducedMotion:'no-preference'});
  await motionTab.goto(origin+c.path);
  const art=motionTab.locator('svg[data-motion-art="'+c.kind+'"]'),control=motionTab.locator('#sr-motion-'+c.kind);
  assert.equal(await art.count(),1);assert.ok(await art.isVisible());assert.equal(await art.getAttribute('aria-hidden'),'true');
  assert.equal(await motionTab.locator('h1').count(),1);assert.equal(await motionTab.locator('.hero-actions a').count(),2);
  const node=art.locator(c.selector);
  assert.equal(await node.evaluate(e=>getComputedStyle(e).animationName),c.name);
  const sample=await node.evaluate(async(e,property)=>{
   const a=e.getAnimations()[0];if(!a)return null;a.pause();await a.ready;
   a.currentTime=0;await new Promise(requestAnimationFrame);const first=getComputedStyle(e)[property];
   a.currentTime=Number(a.effect.getTiming().duration)*.26;await new Promise(requestAnimationFrame);const next=getComputedStyle(e)[property];
   a.play();return {first,next};
  },c.property);
  assert.ok(sample&&sample.first!==sample.next,c.kind+' must visibly change');
  await control.locator('summary').focus();await motionTab.keyboard.press('Space');assert.ok(await control.evaluate(e=>e.open));
  assert.equal(await node.evaluate(e=>getComputedStyle(e).animationPlayState),'paused',c.kind+' pause');
  await motionTab.keyboard.press('Space');assert.equal(await control.evaluate(e=>e.open),false);
  assert.equal(await node.evaluate(e=>getComputedStyle(e).animationPlayState),'running');
  await motionTab.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await node.evaluate(e=>getComputedStyle(e).animationName),'none');
  assert.equal(await control.isVisible(),false);
  assert.ok(await art.isVisible());
  if(c.kind==='neet'){
   assert.equal(await art.locator('.sr-neet-heart').count(),1);
   assert.equal(await art.locator('.sr-neet-wave path').count(),3);
   assert.deepEqual(await motionTab.locator('.sr-focus-tags span').allTextContents(),['Biology','Chemistry','Physics']);
  }
 }
 await motionTab.emulateMedia({reducedMotion:'no-preference'});
 for(const width of [360,768,1440]){
  await motionTab.setViewportSize({width,height:900});
  for(const c of heroMotionCases){
   await motionTab.goto(origin+c.path);const art=motionTab.locator('svg[data-motion-art="'+c.kind+'"]');
   const bounds=await art.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return {w:r.width,h:r.height,inside:r.left>=p.left-1&&r.right<=p.right+1&&r.top>=p.top-1&&r.bottom<=p.bottom+1,viewport:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}});
   assert.ok(bounds.w>0&&bounds.h>=90&&bounds.inside&&bounds.scroll<=bounds.viewport+2,c.kind+' at '+width);
  }
 }
 console.log('Programme hero motion: 4 animation, pause and reduced-motion cases plus 12 responsive checks.');
 await motionTab.emulateMedia({reducedMotion:'no-preference'});
 await motionTab.setViewportSize({width:1440,height:900});
 await motionTab.goto(origin+'/sri-rama/achievements/');
 const achievementTile=motionTab.locator('#section-1 .sr-result-metrics article').first(),scoreFill=motionTab.locator('#section-2 .sr-score-fill').first();
 assert.equal(await achievementTile.evaluate(e=>getComputedStyle(e).animationName),'sr-score-arrive');
 assert.equal(await scoreFill.evaluate(e=>getComputedStyle(e).animationName),'sr-score-fill-in');
 assert.equal(await scoreFill.evaluate(e=>getComputedStyle(e).animationIterationCount),'1');
 const restingShadow=await achievementTile.evaluate(e=>getComputedStyle(e).boxShadow);
 await achievementTile.hover();await motionTab.waitForFunction(before=>getComputedStyle(document.querySelector('#section-1 .sr-result-metrics article')).boxShadow!==before,restingShadow);
 await motionTab.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await scoreFill.evaluate(e=>getComputedStyle(e).animationName),'none');
 assert.equal(await achievementTile.evaluate(e=>getComputedStyle(e).animationName),'none');
 await motionContext.close();
 // Compact overview only. Measure real layout with motion disabled, no screenshots.
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1024,768],[1280,720],[1440,900]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});const tab=await ctx.newPage();await tab.goto(origin+'/sri-rama/');
  const layout=await tab.evaluate(()=>{const box=s=>document.querySelector(s).getBoundingClientRect();const hero=box('.sr-hero'),copy=box('.sr-hero .hero-copy'),eyebrow=box('.sr-hero .eyebrow'),panel=box('.sr-hero-graphic'),cta=box('.sr-hero .hero-actions'),stats=box('.sr-hero-stats'),art=box('.sr-hero-orbits');const tracks=[...document.querySelectorAll('.sr-orbit-line')].map(n=>n.getBoundingClientRect());const row=[...document.querySelectorAll('.sr-hero-paths a')].map(n=>n.getBoundingClientRect());return {artShare:art.height/panel.height,trackShare:(Math.max(...tracks.map(r=>r.right))-Math.min(...tracks.map(r=>r.left)))/panel.width,programmeRow:row.length===3&&Math.max(...row.map(r=>r.top))-Math.min(...row.map(r=>r.top))<1&&row.every(r=>r.width>0&&r.height>=44),headingGap:eyebrow.top-hero.top,copyTop:copy.top,panelTop:panel.top,ctaBottom:cta.bottom,panelBottom:panel.bottom,statsBottom:stats.bottom,heroBottom:hero.bottom,scrollWidth:document.documentElement.scrollWidth};});
  assert.ok(layout.headingGap>=0&&layout.headingGap<=42,'Hero starts too far below breadcrumb '+width+' '+JSON.stringify(layout));
  assert.ok(layout.scrollWidth<=width+1,'Compact overview overflow '+width);
  assert.ok(layout.artShare>=.59,'Artwork must occupy at least approximately 60% of tile height '+width+' '+JSON.stringify(layout));
  assert.ok(layout.trackShare>=.60,'Visible orbit must occupy at least 60% of tile width '+width+' '+JSON.stringify(layout));
  assert.ok(layout.programmeRow,'Three programme cells on one row '+width);
  if(width>900){assert.ok(Math.abs(layout.copyTop-layout.panelTop)<=2,'Desktop columns not top-aligned '+width);assert.ok(layout.statsBottom<=height,'Desktop stats below first fold '+width+' '+JSON.stringify(layout));assert.ok(layout.ctaBottom<=height,'Desktop CTA below first fold '+width);}
  else{assert.ok(layout.ctaBottom<=layout.panelTop,'Mobile CTA must precede graphic '+width);assert.ok(layout.panelBottom<=layout.heroBottom,'Graphic clipped '+width);}
  await ctx.close();
 }
 assert.equal(labRows.length,78);
 writeFileSync(new URL('../browser-lab.json',out),JSON.stringify({mode:'LOCAL_CHROMIUM_LAB',limitations:['Loopback timings, unthrottled browser, repeated navigation; not field Core Web Vitals or production network speed','No LCP, INP or CLS acceptance claim'],rows:labRows},null,2)+'\n');
 console.log('Multi-brand candidate: all 26 route responses and 78 viewport checks plus brand motion checks passed.');
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
