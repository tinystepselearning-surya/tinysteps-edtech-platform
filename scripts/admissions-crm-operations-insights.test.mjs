import test from 'node:test';
import assert from 'node:assert/strict';
import {leadPageInsights,boardPageInsights,taskPageInsights,enhanceCrmOperations} from './admissions-crm-operations-insights.mjs';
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
