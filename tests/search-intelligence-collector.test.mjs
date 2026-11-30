import test from 'node:test';
import assert from 'node:assert/strict';
import {hosts,endpoint,dateWindow,buildRequest,parseAggregate,collectSnapshot,dailyWindows,collectDailyReport} from '../scripts/collect-search-intelligence.mjs';
const window={from:'2026-11-01',to:'2026-11-25'},now=new Date('2026-11-30T10:00:00Z');
const token='fictional-test-token';
const row={clicks:3,impressions:12,position:2.5,ctr:.25};
test('request is read-only search analytics, exact host, final page aggregation and no query dimensions',()=>{
 assert.match(endpoint,/^https:\/\/www\.googleapis\.com\/webmasters\/v3\/sites\/sc-domain%3Atinystepslearning\.com\/searchAnalytics\/query$/);
 for(const host of hosts){const req=buildRequest(host,window);assert.equal(req.type,'web');assert.equal(req.dataState,'final');assert.equal(req.aggregationType,'byPage');assert.deepEqual(req.dimensions,[]);const f=req.dimensionFilterGroups[0].filters[0];assert.equal(f.dimension,'page');const re=new RegExp(f.expression);assert.ok(re.test('https://'+host+'/'));assert.ok(!re.test('https://'+host+'.evil.invalid/'));assert.ok(!re.test('http://'+host+'/'));}
 assert.throws(()=>buildRequest('evil.invalid',window));
});
test('date gate rejects invalid, recent, reversed and excessive windows',()=>{
 assert.deepEqual(dateWindow(window.from,window.to,now),window);
 for(const [f,t] of [['2026-11-31','2026-11-25'],['2026-11-01','2026-11-29'],['2026-11-25','2026-11-01'],['2026-01-01','2026-11-25']])assert.throws(()=>dateWindow(f,t,now));
});
test('strict aggregate validation preserves absence rather than zero',()=>{
 assert.equal(parseAggregate(hosts[0],{responseAggregationType:'byPage'}),null);
 assert.deepEqual(parseAggregate(hosts[0],{responseAggregationType:'byPage',rows:[row]}),{host:hosts[0],clicks:3,impressions:12,position:2.5});
 for(const data of [{responseAggregationType:'byProperty',rows:[row]},{responseAggregationType:'byPage',rows:[row,row]},{responseAggregationType:'byPage',rows:[{...row,keys:['query']}]},{responseAggregationType:'byPage',rows:[{...row,clicks:13}]},{responseAggregationType:'byPage',rows:[{...row,position:null}]}])assert.throws(()=>parseAggregate(hosts[0],data));
});
test('two host requests create compatible snapshot without exposing response or token',async()=>{
 const requests=[];
 const s=await collectSnapshot({...window,now,token,fetchImpl:async(url,options)=>{requests.push({url,options});return {ok:true,json:async()=>({responseAggregationType:'byPage',rows:requests.length===1?[row]:[]})};}});
 assert.equal(requests.length,2);assert.equal(s.rows.length,1);assert.equal(s.rows[0].host,hosts[0]);assert.ok(!JSON.stringify(s).includes(token));assert.ok(!JSON.stringify(s).includes('ctr'));assert.equal(requests[0].options.redirect,'error');
});
test('partial failures fail closed and error bodies are not read',async()=>{
 let calls=0;
 await assert.rejects(collectSnapshot({...window,now,token,fetchImpl:async()=>{calls++;return calls===1?{ok:true,json:async()=>({responseAggregationType:'byPage',rows:[row]})}:{ok:false,status:403,json:async()=>{throw Error('private response');}};}}),/HTTP 403/);
 await assert.rejects(collectSnapshot({...window,now,token,fetchImpl:async()=>{throw Error('sensitive');}}),/request unavailable/);
});

test('daily report has two complete adjacent 28-day windows, four requests and no partial result',async()=>{
 const windows=dailyWindows(now);assert.deepEqual(windows,{current:{from:'2026-10-30',to:'2026-11-26'},previous:{from:'2026-10-02',to:'2026-10-29'}});
 const bodies=[];const report=await collectDailyReport({now,token,fetchImpl:async(url,opt)=>{bodies.push(JSON.parse(opt.body));return {ok:true,json:async()=>({responseAggregationType:'byPage',rows:[row]})};}});
 assert.equal(report.version,2);assert.equal(bodies.length,4);assert.equal(report.current.from,windows.current.from);assert.equal(report.previous.to,windows.previous.to);
 assert.ok(!JSON.stringify(report).includes(token));
 let n=0;await assert.rejects(collectDailyReport({now,token,fetchImpl:async()=>++n===4?{ok:false,status:429}:{ok:true,json:async()=>({responseAggregationType:'byPage',rows:[row]})}}),/HTTP 429/);
});
