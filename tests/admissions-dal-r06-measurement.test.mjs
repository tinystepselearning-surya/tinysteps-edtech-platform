// CI reconciliation: this regression suite must remain part of exact-head DAL release verification; older green checks do not certify later changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createEditorialGtmSink,installEditorialGtm} from '../scripts/admissions-dal-r06-gtm.mjs';
import {editorialEvent} from '../scripts/admissions-dal08-measurement.mjs';
import {readershipReview} from '../scripts/admissions-dal-r06-reporting.mjs';
const path='/sri-raama/insights/jee/test-article/',catalogue=[{path,sourceIds:['ies']}];
test('consent bridge refuses previews, denied consent, modified parameters and unapproved events',()=>{
 const events=[];let consent=false;
 const config={catalogue,path,readConsent:()=>consent,dispatch:e=>events.push(e),releaseAuthorized:true,environment:'production'};
 assert.equal(createEditorialGtmSink({...config,environment:'preview'}),null);
 assert.equal(createEditorialGtmSink({...config,releaseAuthorized:false}),null);
 assert.equal(installEditorialGtm({...config,environment:'preview'})(),undefined);
 const send=createEditorialGtmSink(config),view=editorialEvent(catalogue,path,'view');
 assert.throws(()=>send(view.name,view.params),/denied/);assert.equal(events.length,0);
 consent=true;assert.throws(()=>send(view.name,{...view.params,user_id:'fixture'}),/mismatch/);assert.throws(()=>send(view.name,{...view.params,page_location:view.params.page_location+'?email=test'}),/mismatch/);
 send(view.name,view.params);const depth=editorialEvent(catalogue,path,'depth',75);send(depth.name,depth.params);const ref=editorialEvent(catalogue,path,'reference','ies');send(ref.name,ref.params);
 assert.equal(events.length,3);assert.equal(events[1].dal.depth_percent,75);assert.equal(events[2].dal.depth_percent,null);assert.equal(events[2].dal.source_key,'ies');assert.equal(events[2].dal.page_referrer,'');
 consent=false;assert.throws(()=>send(ref.name,ref.params),/denied/);assert.equal(events.length,3);
});
const asOf='2026-12-02',dates={version:1,from:'2026-11-01',to:'2026-11-30',observedThrough:asOf};
const row={path,state:'OBSERVED',articleViewEvents:100,depth75Events:55,active30Events:60,referenceOpenEvents:150,guidanceClickEvents:null};
const ga4={...dates,kind:'GA4_DAL_EVENT_COUNTS',rows:[row]},searchConsole={...dates,kind:'SEARCH_CONSOLE_PAGE_AGGREGATE',rows:[{path,state:'OBSERVED',impressions:300,clicks:20}]};
test('report preserves event totals, missing values and separate discovery denominators',()=>{
 const r=readershipReview({ga4,searchConsole},catalogue,{asOf});assert.equal(r.rows[0].events.referenceOpenEvents,150);assert.equal(r.rows[0].events.guidanceClickEvents,null);assert.equal(r.rows[0].search.rates.searchCtr,20/300);assert.equal(r.classification,'SUPPLIED_AGGREGATES_NOT_VERIFIED');
 assert.equal(readershipReview({ga4:null,searchConsole},catalogue,{asOf}).rows[0].events,null);
 assert.equal(readershipReview({ga4:{...ga4,rows:[]},searchConsole:null},catalogue,{asOf}).rows[0].events,null);
 for(const bad of [{...row,active30Events:1},{...row,articleViewEvents:3},{...row,userId:'fixture'},{...row,path:path+'?q=x'},{...row,state:'SUPPRESSED'}])assert.throws(()=>readershipReview({ga4:{...ga4,rows:[bad]},searchConsole},catalogue,{asOf}));
 assert.throws(()=>readershipReview({ga4,searchConsole:{...searchConsole,from:'2026-11-02'}},catalogue,{asOf}),/periods must match/);
});
