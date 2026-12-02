import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../infrastructure/admissions/emulator/crm-portal.js',import.meta.url),'utf8');
const start=source.indexOf('async function collectReportPages('),end=source.indexOf('async function generateOpsReport(',start);
assert.ok(start>=0&&end>start);
const {collectReportPages,buildReviewReport}=new Function(source.slice(start,end)+'return {collectReportPages,buildReviewReport};')();
const task=(taskId,dueAt='2026-12-03T01:00:00.000Z',revision=1)=>({taskId,dueAt,revision,state:'scheduled'});
const cursor=({taskId,dueAt,revision})=>({taskId,dueAt,revision});
test('task cursor binds exact ordering and revision; malformed/duplicate/stale pages fail closed',async()=>{
 const a=task('a'),b=task('b');
 const result=await collectReportPages(async after=>after===null?{records:[a],nextCursor:cursor(a)}:{records:[b],nextCursor:null},'taskId');
 assert.deepEqual(result,{records:[a,b],pages:2,exhausted:true,coverageVerified:false});
 for(const c of [{...cursor(a),revision:2},{...cursor(a),dueAt:b.dueAt.replace('01:','02:')},a.taskId,{...cursor(a),extra:true}])await assert.rejects(()=>collectReportPages(async()=>({records:[a],nextCursor:c}),'taskId'),/cursor unavailable/);
 await assert.rejects(()=>collectReportPages(async()=>({records:[a],nextCursor:cursor(a)}),'taskId'),/changed during paging/);
 await assert.rejects(()=>collectReportPages(async after=>{if(after)throw Error('Stale cursor');return {records:[a],nextCursor:cursor(a)};},'taskId'),/Stale cursor/);
});
test('page cap and traversal ending never assert complete coverage',async()=>{
 let n=0;const capped=await collectReportPages(async()=>{const records=Array.from({length:10},(_,i)=>({leadId:'lead-'+(n*10+i)}));n++;return {records,nextCursor:records.at(-1).leadId};},'leadId');
 assert.equal(n,3);assert.equal(capped.records.length,30);assert.equal(capped.exhausted,false);assert.equal(capped.coverageVerified,false);
 const skipped=await collectReportPages(async after=>after===null?{records:[{leadId:'a'},{leadId:'b'}],nextCursor:'b'}:{records:[{leadId:'d'}],nextCursor:null},'leadId');
 assert.equal(skipped.exhausted,true);assert.equal(skipped.coverageVerified,false);assert.deepEqual(skipped.records.map(x=>x.leadId),['a','b','d']);
 const empty=await collectReportPages(async()=>({records:[],nextCursor:null}),'leadId');assert.equal(empty.exhausted,true);assert.equal(empty.coverageVerified,false);
});
test('report measures loaded records and uses India-local task day',()=>{
 const now=Date.parse('2026-12-03T18:00:00Z');
 const r=buildReviewReport({leads:{records:[{interestTrack:'neet',state:'received',inquiryCount:2,firstInquiryAt:'2026-12-01T00:00:00Z',lastInquiryAt:'2026-12-02T00:00:00Z'}]},cases:{records:[{stage:'assigned',openTaskCount:2,counsellorId:'owner'},{stage:'closed-review',openTaskCount:0,counsellorId:'owner'}]},tasks:{records:[task('a','2026-12-03T17:59:00Z'),task('b','2026-12-03T18:29:00Z'),task('c','2026-12-03T18:30:00Z')]}},now);
 assert.equal(r.byInterest.neet,1);assert.equal(r.recordedEnquiries,2);assert.equal(r.repeat,1);assert.equal(r.waitingOver24h,1);assert.deepEqual(r.owners,[{id:'owner',cases:1,tasks:2}]);assert.deepEqual([r.overdue,r.dueToday,r.upcoming],[1,1,1]);
});
