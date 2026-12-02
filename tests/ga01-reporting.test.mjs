import test from 'node:test';
import assert from 'node:assert/strict';
import {reportingPlan,summarizePeriod} from '../packages/analytics/ga01-reporting.mjs';
test('separate destinations and no query-string or user identifiers in planned dimensions',()=>{
 const a=reportingPlan('academy'),s=reportingPlan('admissions');
 assert.equal(a.property,'properties/566063784');assert.equal(s.property,'properties/566145618');
 assert.equal(a.searchConsoleProperty,'sc-domain:academy.tinystepslearning.com');assert.equal(s.searchConsoleProperty,'sc-domain:admissions.tinystepslearning.com');
 assert.equal(a.ga4Disposition,'HELD_NO_ELIGIBLE_ROUTES');assert.equal(a.ga4ReportingEnabled,false);assert.equal(s.ga4ReportingEnabled,false);assert.equal(a.searchConsoleLinkVerified,false);assert.equal(s.dataRead,false);
 assert.deepEqual(a.reports.landing.dimensions,[{name:'landingPage'}]);
 assert.doesNotMatch(JSON.stringify(a.reports),/QueryString|userId|email/i);assert.equal(a.keyEventsEnabled,false);
 assert.deepEqual(a.reports.events.dimensionFilter.filter.inListFilter.values,a.eventNames);assert.throws(()=>reportingPlan('constructor'));
});
test('period deduplicated counts, daily mean and foreground engagement are distinct',()=>{
 const r=summarizePeriod({activeUsers:10,newUsers:7,sessions:20,engagedSessions:12,screenPageViews:35,userEngagementDuration:300},[{date:'20261201',activeUsers:8},{date:'20261202',activeUsers:9}],2);
 assert.equal(r.activeVisitors,10);assert.equal(r.averageDailyActiveVisitors,8.5);assert.equal(r.averageVisitsPerDay,10);
 assert.equal(r.averageEngagementSecondsPerActiveVisitor,30);assert.equal(r.averageEngagementSecondsPerVisit,15);assert.equal(r.engagedVisitRate,0.6);assert.equal(r.conversionRate,null);
});
test('missing, duplicate or noncontiguous days, zero denominators and invalid numbers',()=>{
 const r=summarizePeriod(null);assert.equal(r.activeVisitors,null);assert.equal(r.averageDailyActiveVisitors,null);
 const d=summarizePeriod({activeUsers:0,sessions:0,userEngagementDuration:0,engagedSessions:1},[{date:'20261201',activeUsers:1},{date:'20261201',activeUsers:2}],2);
 assert.equal(d.activeVisitors,0);assert.equal(d.averageEngagementSecondsPerActiveVisitor,null);assert.equal(d.engagedVisitRate,null);assert.equal(d.dailyCoverageComplete,false);
 assert.equal(summarizePeriod({},[{date:'20261201',activeUsers:1},{date:'20261203',activeUsers:1}],2).dailyCoverageComplete,false);
 assert.equal(summarizePeriod({},[{date:'20260230',activeUsers:1}],1).dailyCoverageComplete,false);
});
