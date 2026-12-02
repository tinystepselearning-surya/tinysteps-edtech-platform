import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {platforms,eligiblePage,createAnalytics,denied,granted,searchSource,analyticsCookieSettings,analyticsCookieNames} from '../packages/analytics/ga01-policy.mjs';
import {candidatePages,insertCandidate,buildCandidate} from '../scripts/ga01-analytics-candidate.mjs';
test('verified destinations stay independent',()=>{assert.equal(platforms.academy.measurement,'G-9PG73LDPK7');assert.equal(platforms.admissions.measurement,'G-1R562HNRC8');assert.equal(platforms.academy.container,'GTM-PRB259LF');assert.equal(platforms.admissions.container,'GTM-MVP46SKZ');});
test('only exact marketing paths on HTTPS production origins',()=>{
 for(const url of ['https://academy.tinystepslearning.com/','https://academy.tinystepslearning.com/jee/','https://academy.tinystepslearning.com/online-coaching/?email=x','https://academy.tinystepslearning.com/online-coaching/#x','http://academy.tinystepslearning.com/online-coaching/','https://academy.tinystepslearning.com.evil.test/online-coaching/','https://admissions.tinystepslearning.com/online-coaching/'])assert.equal(eligiblePage('academy',url),null,url);
 assert.equal(eligiblePage('academy','https://academy.tinystepslearning.com/online-coaching/'),'https://academy.tinystepslearning.com/online-coaching/');
 for(const path of ['/surya/','/sri-raama/apply/','/api/public-enquiry','/404.html'])assert.equal(eligiblePage('admissions',platforms.admissions.origin+path),null);
});
test('consent defaults, no pre-consent request, correct container and duplicate prevention',()=>{
 for(const [platform,path] of [['academy','/online-coaching/'],['admissions','/']]){
 const events=[],loads=[],p=platforms[platform];const a=createAnalytics({platform,href:p.origin+path,referrer:'https://www.google.com/search?q=private',push:x=>events.push(x),load:x=>loads.push(x)});
 assert.deepEqual(events,[]);assert.deepEqual(loads,[]);assert.equal(a.accept(false),false);assert.equal(a.accept(true),true);assert.equal(a.accept(true),false);
 assert.deepEqual(events[0],['consent','default',denied]);assert.deepEqual(events[1],['consent','update',granted]);assert.deepEqual(loads,['https://www.googletagmanager.com/gtm.js?id='+p.container]);
 assert.equal(events.filter(x=>x.event==='ts_page_view').length,1);assert.equal(events[3].ts_page_referrer,'https://www.google.com/');assert.doesNotMatch(JSON.stringify(events),/private|email|phone/);
 assert.equal(a.decline(),true);assert.deepEqual(events.at(-1),['consent','update',denied]);assert.equal(a.accept(true),false);
 }
});
test('decline and unsupported routes never load or emit',()=>{const fail=()=>assert.fail('unexpected analytics');const a=createAnalytics({platform:'admissions',href:platforms.admissions.origin+'/',push:fail,load:fail});assert.equal(a.decline(),false);assert.equal(a.accept(true),false);const b=createAnalytics({platform:'academy',href:platforms.academy.origin+'/jee/',push:fail,load:fail});assert.equal(b.eligible,false);assert.equal(b.accept(true),false);assert.equal(searchSource('https://evil.test/person@example.com'),'');});
test('overlay preserves original HTML and excludes unsanctioned pages',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ga01-'));try{
 const source=join(dir,'source'),out=join(dir,'out');mkdirSync(source);const html='<html><head><title>Title</title></head><body><h1>Welcome</h1></body></html>';writeFileSync(join(source,'index.html'),html);writeFileSync(join(source,'sitemap.xml'),'<urlset><url><loc>https://admissions.tinystepslearning.com/</loc></url><url><loc>https://admissions.tinystepslearning.com/surya/</loc></url></urlset>');
 assert.deepEqual(candidatePages('admissions',readFileSync(join(source,'sitemap.xml'),'utf8')),['/']);
 const result=buildCandidate('admissions',source,out);assert.equal(result.deployAuthorized,false);assert.equal(result.routes.length,1);assert.equal(readFileSync(join(source,'index.html'),'utf8'),html);assert.equal(readFileSync(join(out,'index.html'),'utf8').replace('<script type="module" src="/ga01-candidate/ga01-browser.mjs"></script>',''),html);
 assert.throws(()=>insertCandidate(html.replace('<head>','<head><meta name="robots" content="noindex">')));assert.throws(()=>buildCandidate('admissions',source,out));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('overlay cannot bypass the contact hold, even for disabled popover fields',()=>{
 const html='<html><body><section popover><input name="adultName" disabled></section></body></html>';
 assert.throws(()=>insertCandidate(html),/Contact surface held/);
 const dir=mkdtempSync(join(tmpdir(),'ga01-held-'));try{
  const source=join(dir,'source'),out=join(dir,'out');mkdirSync(join(source,'online-coaching'),{recursive:true});
  writeFileSync(join(source,'online-coaching/index.html'),html);
  writeFileSync(join(source,'sitemap.xml'),'<urlset><url><loc>https://academy.tinystepslearning.com/online-coaching/</loc></url></urlset>');
  const report=buildCandidate('academy',source,out);assert.deepEqual(report.heldContactPages,['/online-coaching/']);assert.deepEqual(report.routes,[]);assert.equal(report.deployAuthorized,false);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('each GA property owns a separate cookie namespace; no shared default cookie deletion',()=>{
 assert.deepEqual(analyticsCookieSettings('admissions'),{cookie_domain:'none',cookie_prefix:'ts_admissions'});
 assert.deepEqual(analyticsCookieSettings('academy'),{cookie_domain:'none',cookie_prefix:'ts_academy'});
 assert.deepEqual(analyticsCookieNames('admissions'),['ts_admissions_ga','ts_admissions_ga_1R562HNRC8']);
 assert.deepEqual(analyticsCookieNames('academy'),['ts_academy_ga','ts_academy_ga_9PG73LDPK7']);
 assert.throws(()=>analyticsCookieSettings('english'));
});
