import test from 'node:test';
import assert from 'node:assert/strict';
import {createEditorialTracker,editorialEvent,attachEditorialMeasurement} from '../scripts/admissions-dal08-measurement.mjs';
import {editorialReport} from '../scripts/admissions-dal08-reporting.mjs';
const path='/sri-raama/insights/jee/test-article/',catalogue=[{path,sourceIds:['ies']}];
const setup=(opts={})=>{const events=[];const t=createEditorialTracker({catalogue,path,releaseAuthorized:true,environment:'production',sink:(name,params)=>events.push({name,params}),...opts});return {t,events};};
test('preview, unapproved routes and denied consent send nothing',()=>{
 for(const opts of [{environment:'preview'},{releaseAuthorized:false},{catalogue:[]}]){
  const {t,events}=setup(opts);t.setConsent(true);t.sample({now:0,visible:true,focused:true,depth:100});t.reference('ies');t.guidance();assert.equal(events.length,0);
 }
 const {t,events}=setup();t.sample({now:0,visible:true,focused:true,depth:100});t.reference('ies');assert.equal(events.length,0);
 assert.throws(()=>editorialEvent(catalogue,path+'?email=x','view'),/Unapproved/);
 assert.throws(()=>editorialEvent(catalogue,path,'reference','unknown'),/Unapproved/);
 assert.throws(()=>editorialEvent(catalogue,path,'view','anything'),/Unexpected/);
 assert.equal(attachEditorialMeasurement({catalogue,path,releaseAuthorized:false})(),undefined);
});
test('visible focused dwell and depth milestones are deduplicated; no hidden or pre-consent time',()=>{
 const {t,events}=setup();t.sample({now:0,visible:true,focused:true,depth:100});
 t.setConsent(true);t.sample({now:100000,visible:true,focused:true,depth:25});
 for(let i=1;i<=30;i++)t.sample({now:100000+i*1000,visible:true,focused:true,depth:80});
 t.sample({now:900000,visible:false,focused:false,depth:100});t.sample({now:910000,visible:true,focused:true,depth:95});
 t.reference('ies');t.reference('ies');t.reference('unknown');t.guidance();t.guidance();
 assert.equal(events.filter(e=>e.name==='dal_article_view').length,1);
 assert.deepEqual(events.filter(e=>e.name==='dal_read_depth').map(e=>e.params.depth_percent),[25,50,75,90]);
 assert.deepEqual(events.filter(e=>e.name==='dal_active_read').map(e=>e.params.active_seconds),[30]);
 assert.equal(events.filter(e=>e.name==='dal_reference_open').length,1);
 assert.equal(events.filter(e=>e.name==='dal_guidance_click').length,1);
 const before=events.length;t.setConsent(false);t.sample({now:911000,visible:true,focused:true,depth:100});t.guidance();assert.equal(events.length,before);
 t.stop();t.setConsent(true);assert.equal(events.length,before);
 for(const event of events){assert.equal(event.params.page_location,'https://admissions.tinystepslearning.com'+path);assert.ok(!Object.hasOwn(event.params,'user_id'));}
});
const gaRow={path,state:'OBSERVED',articleViews:100,active30Views:60,active60Views:30,depth75Views:55,depth90Views:35,referenceViews:10,guidanceViews:5};
const snapshot=(kind,rows)=>({version:1,kind,from:'2026-11-01',to:'2026-11-30',observedThrough:'2026-12-02',rows});
const asOf='2026-12-02';
test('aggregate report separates discovery and reading denominators and never fabricates suppressed metrics',()=>{
 const r=editorialReport(snapshot('GA4_ARTICLE_VIEW_AGGREGATE',[gaRow]),catalogue,{asOf});
 assert.equal(r.rows[0].rates.guidance,.05);assert.equal(r.rows[0].rates.active30,.6);
 const s=editorialReport(snapshot('SEARCH_CONSOLE_PAGE_AGGREGATE',[{path,state:'OBSERVED',impressions:200,clicks:20}]),catalogue,{asOf});
 assert.equal(s.rows[0].rates.searchCtr,.1);
 const empty={...gaRow,state:'UNAVAILABLE'};for(const k of Object.keys(empty))if(!['path','state'].includes(k))empty[k]=null;
 assert.equal(editorialReport(snapshot('GA4_ARTICLE_VIEW_AGGREGATE',[empty]),catalogue,{asOf}).rows[0].rates,null);
 for(const bad of [{...gaRow,guidanceViews:1},{...gaRow,referenceViews:99},{...gaRow,active60Views:70},{...gaRow,email:'x'}])assert.throws(()=>editorialReport(snapshot('GA4_ARTICLE_VIEW_AGGREGATE',[bad]),catalogue,{asOf}));
 assert.throws(()=>editorialReport(snapshot('SEARCH_CONSOLE_PAGE_AGGREGATE',[gaRow]),catalogue,{asOf}));
 assert.throws(()=>editorialReport(snapshot('GA4_ARTICLE_VIEW_AGGREGATE',[gaRow,gaRow]),catalogue,{asOf}));
});
