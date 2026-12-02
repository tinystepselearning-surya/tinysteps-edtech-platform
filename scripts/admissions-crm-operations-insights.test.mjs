import test from 'node:test';
import assert from 'node:assert/strict';
import {leadPageInsights,boardPageInsights,taskPageInsights,leadDashboardPage,enhanceCrmOperations} from './admissions-crm-operations-insights.mjs';
const now=Date.parse('2027-02-01T12:00:00Z'),date=h=>new Date(now+h*3600000).toISOString();
test('lead page prioritises received records by latest enquiry age, does not conflate repeat inquiries and distinct leads',()=>{
 const rows=[{leadId:'b',state:'received',inquiryCount:3,lastInquiryAt:date(-2)},{leadId:'a',state:'received',inquiryCount:1,lastInquiryAt:date(-30)},{leadId:'c',state:'review-ready',inquiryCount:2,lastInquiryAt:date(-48)},{leadId:'d',state:'review-closed',inquiryCount:1,lastInquiryAt:date(-100)}];
 const before=structuredClone(rows),x=leadPageInsights(rows,now);assert.deepEqual(x.states,{received:2,'review-ready':1,'review-closed':1});assert.equal(x.repeat,2);assert.deepEqual(x.pending.map(v=>[v.record.leadId,v.ageHours]),[['a',30],['b',2]]);assert.deepEqual(rows,before);assert.throws(()=>leadPageInsights(Array(11).fill(rows[0]),now));
});
test('page-local counsellor workload, pending tasks and visits; closed cases excluded',()=>{
 const row=(id,stage,counsellorId,openTaskCount,openVisitPending=false)=>({admissionCaseId:id,stage,counsellorId,openTaskCount,openVisitPending});
 const rows=[row('a','unassigned',null,0),row('b','assigned','x',0),row('c','counselling-review','x',2),row('d','recommendation-review','y',0,true),row('e','closed-review','y',0)];
 const x=boardPageInsights(rows);assert.equal(x.active,4);assert.equal(x.tasks,2);assert.equal(x.visits,1);assert.equal(x.needsTask,1);assert.deepEqual(x.owners,[{counsellorId:'x',activeCases:2,openTasks:2},{counsellorId:'y',activeCases:1,openTasks:0}]);assert.deepEqual(x.next.map(i=>i.record.admissionCaseId),['a','b','d']);assert.throws(()=>boardPageInsights([row('z','unknown',null,0)]));
});
test('task due buckets, 24-hour boundary and stable sorting; completed tasks not overdue',()=>{
 const row=(taskId,state,h)=>({taskId,state,dueAt:date(h)});
 const rows=[row('later','scheduled',25),row('done','completed',-72),row('soon','scheduled',24),row('past','scheduled',-1),row('now','scheduled',0)];
 const x=taskPageInsights(rows,now);assert.deepEqual(x.counts,{overdue:1,next24h:2,later:1,completed:1});assert.deepEqual(x.ordered.map(i=>i.record.taskId),['past','now','soon','later','done']);assert.throws(()=>taskPageInsights([{taskId:'bad',state:'scheduled',dueAt:'bad'}],now));
});
test('adapter refuses unrecognised source rather than replacing unrelated code',()=>{assert.throws(()=>enhanceCrmOperations('function clear(){}'),/source drift/);});

test('CRM R01 separates leads, enquiries and repeat leads; filters only loaded records',()=>{
 const rows=[{leadId:'a',state:'received',interestTrack:'jee',inquiryCount:3},{leadId:'b',state:'review-ready',interestTrack:'neet',inquiryCount:1},{leadId:'c',state:'received',interestTrack:'neet',inquiryCount:2}];
 const snapshot=structuredClone(rows),x=leadDashboardPage(rows);
 assert.deepEqual(x,{leads:3,enquiries:6,repeat:2,states:{received:2,'review-ready':1,'review-closed':0},interests:[['jee',1],['neet',2]],visibleLeadIds:['a','b','c'],visible:3});
 assert.deepEqual(leadDashboardPage(rows,{state:'received',interest:'neet',repeatOnly:true}).visibleLeadIds,['c']);
 assert.equal(leadDashboardPage(rows,{state:'review-closed'}).visible,0);assert.deepEqual(rows,snapshot);
 assert.equal(leadDashboardPage([]).leads,0);
 for(const invalid of [[rows[0],rows[0]],[{...rows[0],inquiryCount:0}],[{...rows[0],interestTrack:'unknown'}]])assert.throws(()=>leadDashboardPage(invalid));
 assert.throws(()=>leadDashboardPage(rows,{interest:'unknown'}));
});
