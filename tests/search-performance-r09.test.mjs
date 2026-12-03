import test from 'node:test';
import assert from 'node:assert/strict';
import {targets,pageTargets,measurementPlan,campusSlugs} from '../scripts/search-performance-r09-targets.mjs';
import {parseCsv,collectSnapshot,compareSnapshots,descriptorTemplate} from '../scripts/search-performance-r09.mjs';
const query='best junior colleges in hyderabad',url='https://admissions.tinystepslearning.com/sri-raama/junior-colleges-in-hyderabad/';
const qh='Top queries,Clicks,Impressions,CTR,Position\n',ph='Top pages,Clicks,Impressions,CTR,Position\n';
function input(start,end,extractedOn,clicks,impressions,{withJoint=false,omit=false}={}){
 const d=descriptorTemplate();d.period={start,end,extractedOn};
 for(const c of Object.values(d.gsc))c.finalized=true;
 const data={'academy-queries.csv':qh,'academy-pages.csv':ph,'admissions-queries.csv':qh+(omit?'':query+','+clicks+','+impressions+',0%,4.5\n'),'admissions-pages.csv':ph+url+',2,20,10%,6\n','joint.csv':ph+url+',1,8,12.5%,7\n'};
 if(withJoint)d.gsc.admissions.queryPageCsvs=[{query,pageCsv:'joint.csv'}];
 return {d,read:name=>{assert.ok(Object.hasOwn(data,name));return data[name];}};
}
const baseline=()=>input('2026-09-01','2026-09-28','2026-10-03',0,10);
const current=opts=>input('2026-10-01','2026-10-28','2026-11-03',5,20,opts);
test('R09 watches the exact four regional priorities and distinct real campus and Academy destinations',()=>{
 assert.equal(measurementPlan.primaryRegionalQueries,4);
 assert.equal(campusSlugs.length,6);assert.equal(measurementPlan.draftArticlesExcluded,true);
 assert.equal(new Set(targets.map(t=>t.site+'|'+t.query)).size,targets.length);
 assert.equal(new Set(pageTargets.map(t=>t.url)).size,pageTargets.length);
 const regional=targets.filter(t=>t.families.includes('R06-priority-regional'));
 assert.deepEqual(regional.map(t=>t.query).sort(),['best intermediate colleges in hyderabad','best intermediate colleges in telangana','best junior colleges in hyderabad','best junior colleges in telangana']);
 assert.ok(regional.every(t=>t.expectedDestinations.length===1));
 const miyapur=targets.find(t=>t.query==='best junior colleges in miyapur');
 assert.equal(miyapur.expectedDestinations.length,2);
 assert.ok(targets.some(t=>t.query==='junior colleges near me'&&t.expectedDestinations.length===7));
 assert.ok(targets.some(t=>t.query==='best junior college near me'&&t.expectedDestinations.length===7));
 assert.ok(targets.some(t=>t.families.includes('R04-STEM')));
 assert.ok(pageTargets.some(t=>t.url.endsWith('/learning-lab/')));
 assert.ok(!pageTargets.some(t=>/\/insights\/|\/fees\/|gokul/.test(t.url)));
});
test('English GSC CSV supports quoted commas, escaped quotes, BOM, CRLF and empty exports',()=>{
 assert.deepEqual(parseCsv('\uFEFFTop queries,Clicks\r\n"two, ""words""",2\r\n'),[{'Top queries':'two, "words"',Clicks:'2'}]);
 assert.deepEqual(parseCsv(qh),[]);
 assert.throws(()=>parseCsv('a,b\n"bad,1'));
 assert.throws(()=>parseCsv('a,a\n1,2'));
 assert.throws(()=>parseCsv('a,b\n1'));
});
test('Comparison preserves observed zero, omitted rows, property/page separation and exact-query destination evidence',()=>{
 const a=baseline(),b=current({withJoint:true}),x=collectSnapshot(a.d,a.read),y=collectSnapshot(b.d,b.read),report=compareSnapshots(x,y);
 const q=report.gsc.admissions.queries.find(t=>t.query===query);
 assert.deepEqual(q.clicks,{baseline:0,current:5,change:5,percentChange:null});
 assert.equal(q.impressions.percentChange,100);assert.equal(q.ctrPercentagePoints.change,25);
 assert.equal(q.destinations[0].baselineStatus,'NOT_COLLECTED');assert.equal(q.destinations[0].currentStatus,'OBSERVED');assert.equal(q.destinations[0].impressions.current,8);assert.equal(q.destinations[0].clicks.change,null);
 assert.equal(report.gsc.admissions.pages.find(t=>t.url===url).impressions.current,20);
 const missing=current({omit:true}),z=compareSnapshots(x,collectSnapshot(missing.d,missing.read)).gsc.admissions.queries.find(t=>t.query===query);
 assert.equal(z.currentStatus,'NOT_OBSERVED');assert.equal(z.clicks.current,null);assert.equal(z.clicks.change,null);
 assert.equal(report.regionalPriorities.length,4);assert.equal(report.coverage.admissions.queryTargetsObservedInBoth,1);assert.equal(report.coverage.admissions.pageTargetsObservedInBoth,1);
 assert.equal(report.gapDays,2);assert.equal(report.ga4.admissions.status,'NOT_COLLECTED');
});
test('rejects incomplete periods, inconsistent scopes, duplicate rows and invalid metrics',()=>{
 const a=baseline();a.d.period.end='2026-09-27';assert.throws(()=>collectSnapshot(a.d,a.read),/28/);
 const b=baseline();b.d.gsc.admissions.finalized=false;assert.throws(()=>collectSnapshot(b.d,b.read),/finalized/);
 const c=baseline();c.d.gsc.academy.country='all';assert.throws(()=>collectSnapshot(c.d,c.read));
 const d=baseline();assert.throws(()=>collectSnapshot(d.d,name=>name==='admissions-queries.csv'?qh+query+',11,10,0%,2\n':d.read(name)),/Clicks exceed/);
 assert.throws(()=>collectSnapshot(d.d,name=>name==='admissions-queries.csv'?qh+query+',1,10,0%,2\n'+query+',1,10,0%,2\n':d.read(name)),/Duplicate/);
 assert.throws(()=>collectSnapshot(d.d,name=>name==='academy-queries.csv'?'Wrong,Clicks,Impressions,Position\n':d.read(name)),/Missing English/);
 const x=collectSnapshot(d.d,d.read);assert.throws(()=>compareSnapshots(x,x),/overlap/);
});
test('GA4, GBP and verified aggregate admission outcomes are separate, compare only like definitions',()=>{
 const a=baseline(),b=current(),ga={property:'GA4 property A',host:'admissions.tinystepslearning.com',timeZone:'Asia/Kolkata',channelDimension:'Session default channel group',channel:'Organic Search',organicSessions:100,enquiryEvent:{name:'example_event',definition:'Test fixture only',countingMethod:'once per event',verified:true,eventCount:12,sessionsWithEvent:10}};
 a.d.ga4.admissions=structuredClone(ga);b.d.ga4.admissions=structuredClone(ga);b.d.ga4.admissions.organicSessions=200;
 const profile={campus:'kukatpally',profileId:'test-profile',verified:true,websiteClicks:2,callClicks:4,directionRequests:3};
 a.d.gbp=[profile];b.d.gbp=[{...profile,callClicks:5}];
 a.d.admissionsOutcomes={definition:'Fixture qualified admissions contacts, all channels',source:'Fixture CRM aggregate',verified:true,qualifiedEnquiries:5,confirmedAdmissions:2};
 b.d.admissionsOutcomes={...a.d.admissionsOutcomes,qualifiedEnquiries:6,confirmedAdmissions:3};
 let report=compareSnapshots(collectSnapshot(a.d,a.read),collectSnapshot(b.d,b.read));
 assert.equal(report.ga4.admissions.enquiryEvent.sessionRatePercentagePoints.change,-5);assert.equal(report.gbp.find(v=>v.campus==='kukatpally').callClicks.change,1);assert.equal(report.admissionsOutcomes.confirmedAdmissions.change,1);
 b.d.ga4.admissions.enquiryEvent.definition='Changed definition';b.d.gbp[0].profileId='other-profile';
 report=compareSnapshots(collectSnapshot(a.d,a.read),collectSnapshot(b.d,b.read));
 assert.equal(report.ga4.admissions.enquiryEvent.status,'INCOMPARABLE_DEFINITION');assert.equal(report.gbp[0].status,'INCOMPARABLE_PROFILE');
 b.d.ga4.admissions.enquiryEvent.sessionsWithEvent=201;assert.throws(()=>collectSnapshot(b.d,b.read),/Invalid event\/session/);
});

test('R09 rejects cross-property page exports and reuse of exports across scopes',()=>{
 const a=baseline();assert.throws(()=>collectSnapshot(a.d,name=>name==='admissions-pages.csv'?ph+'https://academy.tinystepslearning.com/jee/,2,20,10%,6\n':a.read(name)),/outside declared property/);
 const b=current({withJoint:true});assert.throws(()=>collectSnapshot(b.d,name=>name==='joint.csv'?ph+'https://academy.tinystepslearning.com/jee/,1,8,12.5%,7\n':b.read(name)),/outside declared property/);
 const c=baseline();c.d.gsc.admissions.pageCsv=c.d.gsc.academy.pageCsv;assert.throws(()=>collectSnapshot(c.d,c.read),/CSV reused/);
});
