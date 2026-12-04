// Final public candidate only. Record local evidence, not live performance or WCAG certification.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {chromium} from 'playwright';
import {startPreview} from './serve-admissions-multibrand.mjs';
import {approvedPublicScholarship} from './sri-raama-homepage-public.mjs';
import {campusSearchGroups,campusSearchSummary} from './admissions-campus-search-priorities.mjs';
const root=resolve('release-evidence/admissions-hosting-release');
const manifest=JSON.parse(readFileSync(join(root,'manifest.json'),'utf8'));
const search=JSON.parse(readFileSync(join(root,'search-report.json'),'utf8'));
assert.equal(search.sourceHead,manifest.sourceHead);
assert.equal(manifest.deployAuthorized,false);
assert.equal(manifest.routes.length,34);assert.deepEqual(manifest.campusSearchRelease,campusSearchSummary);
assert.equal(search.linkQuality.reachableFromHomepage,33);
assert.deepEqual(search.linkQuality.missingArtifactTargets,[]);
assert.deepEqual(search.linkQuality.noncanonicalTargets,[]);
assert.deepEqual(search.linkQuality.privateTargets,[]);
assert.deepEqual(search.contentQuality.duplicateTitles,[]);
assert.deepEqual(search.contentQuality.duplicateDescriptions,[]);
assert.deepEqual(search.contentQuality.missingStructuredData,[]);
// Fee guidance is a deliberate public noindex destination, not a missing route.
assert.ok(search.linkQuality.heldTargets.every(x=>x.target==='https://admissions.tinystepslearning.com/sri-raama/fees/'));
const server=await startPreview(0,'hosting-demo'),origin='http://127.0.0.1:'+server.address().port;
const rows=[],shots=join(root,'r06-screenshots');
mkdirSync(shots,{recursive:true});
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [390,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   const page=await context.newPage();
   for(const {path,indexable} of manifest.routes){
    const response=await page.goto(origin+path,{waitUntil:'load'});assert.equal(response.status(),200,path);
    await page.locator('h1').first().waitFor({state:'visible'});
    assert.equal(await page.locator('h1').count(),1,path+' heading');
    // The final homepage intentionally contains the already-approved announcement,
    // unlike the private legacy preview. No registration or additional award terms.
    assert.equal(await page.locator('[href="/__owner-review.css"]').count(),0,path+' private preview stylesheet leaked');
    const merit=page.locator('#merit-scholarships');
    if(path==='/sri-raama/'){
     const bytes=readFileSync(join(root,'site/sri-raama/index.html'),'utf8');
     assert.ok(bytes.includes(approvedPublicScholarship),'Approved scholarship copy changed');
     assert.equal(await merit.count(),1);assert.equal(await merit.locator('.award-card').count(),3);
     assert.deepEqual(await merit.locator('.award-card strong').allTextContents(),['100%','75%','50%']);
     assert.match(await merit.textContent(),/Applications are not yet open/);
     assert.equal(await merit.locator('form,input,textarea,button,a').count(),0);
    }else{assert.equal(await merit.count(),0,path+' unapproved scholarship section');assert.equal(await page.locator('[href*="merit-scholarships"]').count(),0,path+' unapproved scholarship link');}
    const valuesExpected=/^\/sri-raama\/(?:programmes\/(?:[a-z0-9-]+\/)?|campuses\/(?:[a-z0-9-]+\/)?|apply\/|fees\/|special-programmes\/)?$/.test(path);
    if(valuesExpected){const values=page.locator('#whole-student-life');assert.equal(await values.count(),1,path);assert.equal(await values.locator('.sr-value-card').count(),6,path);}
    const campusGroup=campusSearchGroups.find(g=>g.path===path);
    if(campusGroup){
     const section=page.locator('[data-r06-campus="'+campusGroup.slug+'"]');await section.waitFor();
     assert.equal(await section.locator('[data-r06-question]').count(),10);
     for(const row of campusGroup.rows){
      const card=section.locator('[data-r06-question="'+row.id+'"]');
      assert.equal(await card.locator('h3').textContent(),row.question);
      assert.equal(await card.locator('a').getAttribute('href'),row.href);
      assert.ok((await card.textContent()).includes(row.answer));
     }
     assert.equal(await page.locator('#admissions-enquiry').count(),1);
    }else assert.equal(await page.locator('[data-r06-campus]').count(),0);
    const metrics=await page.evaluate(()=>{
     const n=performance.getEntriesByType('navigation')[0],r=performance.getEntriesByType('resource'),fcp=performance.getEntriesByName('first-contentful-paint')[0];
     const ids=new Map();for(const e of document.querySelectorAll('[id]'))ids.set(e.id,(ids.get(e.id)??0)+1);
     const skip=[...document.querySelectorAll('a[href^="#"]')].filter(e=>/skip/i.test(e.textContent??'')).map(e=>({href:e.getAttribute('href'),targetExists:!!document.getElementById(e.hash.slice(1))}));
     const resourceDetails=r=>({path:new URL(r.name).pathname,type:r.initiatorType,encodedBodyBytes:r.encodedBodySize,decodedBodyBytes:r.decodedBodySize,startMs:Math.round(r.startTime),durationMs:Math.round(r.duration),renderBlockingStatus:r.renderBlockingStatus??'unavailable'});
     const imageDetails=[...document.images].filter(i=>i.currentSrc&&i.naturalWidth&&i.getBoundingClientRect().width>0).map(i=>({path:new URL(i.currentSrc).pathname,naturalWidth:i.naturalWidth,naturalHeight:i.naturalHeight,displayWidth:Math.round(i.getBoundingClientRect().width),displayHeight:Math.round(i.getBoundingClientRect().height),loading:i.loading,fetchPriority:i.fetchPriority??'unavailable'}));
     const uncrawlableAnchors=[...document.querySelectorAll('a')].filter(a=>{const h=a.getAttribute('href');if(h===null&&a.hasAttribute('name')&&!a.hasAttribute('role')&&!a.hasAttribute('aria-label'))return false;return h===null||!h.trim()||/^javascript\s*:/i.test(h.trim())}).map(a=>({text:(a.textContent??'').trim().slice(0,120),href:a.getAttribute('href')}));
     return {uncrawlableAnchors,resourceDetails:r.map(resourceDetails),imageDetails,devicePixelRatio:devicePixelRatio,width:innerWidth,documentWidth:document.documentElement.scrollWidth,mainCount:document.querySelectorAll('main').length,language:document.documentElement.lang,duplicateIds:[...ids].filter(([,n])=>n>1).map(([id])=>id),imagesMissingAlt:[...document.images].filter(i=>!i.hasAttribute('alt')).length,skip,resourceCount:r.length,transferBytes:(n?.transferSize??0)+r.reduce((s,x)=>s+x.transferSize,0),loadMs:Math.round(n?.loadEventEnd??0),fcpMs:fcp?Math.round(fcp.startTime):null};
    });
    assert.ok(metrics.documentWidth<=width+2,path+' horizontal overflow at '+width);
    if(indexable)assert.deepEqual(metrics.uncrawlableAnchors,[],path+' rendered uncrawlable anchors');
    rows.push({path,indexable,...metrics,campusSearchQuestions:campusGroup?10:0});
    if(width!==768&&['/','/sri-raama/','/sri-raama/programmes/jee/','/sri-raama/programmes/neet/','/sri-raama/programmes/eapcet/','/sri-raama/campuses/miyapur-ac/','/sri-raama/campuses/miyapur-girls/','/sri-raama/apply/','/sri-raama/junior-colleges-in-hyderabad/'].includes(path)){
     await page.screenshot({path:join(shots,(path==='/'?'admissions':path.slice(1,-1).replaceAll('/','-'))+'-'+width+'.png'),animations:'allow',caret:'initial'});
    }
   }
  }finally{await context.close();}
 }
 assert.equal(rows.length,102);assert.equal(rows.reduce((n,r)=>n+r.campusSearchQuestions,0),210);
 writeFileSync(join(root,'r06-commercial-acceptance.json'),JSON.stringify({mode:'LOCAL_CHROMIUM_DIAGNOSTICS_NO_DEPLOYMENT',sourceHead:manifest.sourceHead,rows,fieldCoreWebVitalsVerified:false,wcagConformanceVerified:false,manualVisualAcceptanceRequired:true,deployAuthorized:false},null,2)+'\n');
 const findings=rows.filter(r=>r.mainCount!==1||!r.language||r.duplicateIds.length||r.imagesMissingAlt||r.skip.some(s=>!s.targetExists)).map(r=>({path:r.path,width:r.width,mainCount:r.mainCount,language:r.language,duplicateIds:r.duplicateIds,imagesMissingAlt:r.imagesMissingAlt,invalidSkipTargets:r.skip.filter(s=>!s.targetExists)}));
 console.log('R08 Admissions structural accessibility '+JSON.stringify({sourceHead:manifest.sourceHead,checked:rows.length,findings,manualReviewRequired:true,wcagConformanceVerified:false}));
 for(const row of rows.filter(r=>r.width!==768&&['/','/sri-raama/'].includes(r.path)))console.log('R10 Admissions resource evidence '+JSON.stringify({path:row.path,width:row.width,devicePixelRatio:row.devicePixelRatio,resources:row.resourceDetails.sort((a,b)=>b.encodedBodyBytes-a.encodedBodyBytes).slice(0,12),renderBlocking:row.resourceDetails.filter(r=>r.renderBlockingStatus==='blocking'),images:row.imageDetails.slice(0,15),uncrawlableAnchors:row.uncrawlableAnchors}));
 console.log('R06: 102 final-artifact route/viewport checks, static accessibility diagnostics and local resource/timing measurements; no live performance claim.');
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
