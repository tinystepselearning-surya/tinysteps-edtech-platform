import test from 'node:test';
import assert from 'node:assert/strict';
import {validateSearchSnapshot,validateSearchReport} from '../infrastructure/admissions/owner-portal/web/portal.js';
const row={host:'academy.tinystepslearning.com',clicks:2,impressions:10,position:4};
const fixture={version:1,source:'Google Search Console',searchType:'web',from:'2026-11-01',to:'2026-11-27',rows:[row]};
test('aggregate import preserves missing hosts and derives CTR',()=>{
 const r=validateSearchSnapshot(fixture);assert.equal(r.rows[0].ctr,.2);assert.equal(r.rows[1].impressions,null);
 assert.equal(validateSearchSnapshot({...fixture,rows:[]}).rows[0].clicks,null);
 assert.equal(validateSearchSnapshot({...fixture,rows:[{...row,clicks:0,impressions:0,position:null}]}).rows[0].ctr,null);
});
test('rejects other sites, duplicate grain, invalid dates, private fields and impossible metrics',()=>{
 for(const value of [{...fixture,rows:[row,row]},{...fixture,rows:[{...row,host:'example.com'}]},{...fixture,rows:[{...row,query:'private'}]},{...fixture,rows:[{...row,clicks:11}]},{...fixture,rows:[{...row,position:0}]},{...fixture,from:'2026-11-31'},{...fixture,to:'2026-01-01'},{...fixture,secret:'no'},{...fixture,searchType:'image'}])assert.throws(()=>validateSearchSnapshot(value));
});

test('comparisons use consecutive equal-length periods and do not turn missing observations into zeros',()=>{
 const previous={...fixture,from:'2026-10-05',to:'2026-10-31',rows:[{...row,clicks:1,impressions:20,position:6}]};
 const report={version:2,current:fixture,previous,collectedAt:'2026-11-29T00:00:00.000Z'};
 const result=validateSearchReport(report);const a=result.comparison[0],b=result.comparison[1];
 assert.equal(a.clicks,1);assert.equal(a.impressions,-10);assert.ok(Math.abs(a.ctrPoints-15)<1e-9);assert.equal(a.position,-2);assert.equal(b.clicks,null);assert.equal(b.ctrPoints,null);
 assert.equal(validateSearchReport(fixture).comparison,null);
 for(const r of [{...report,previous:{...previous,to:'2026-10-30'}},{...report,previous:{...previous,from:'2026-10-06'}},{...report,collectedAt:'2026-11-26T00:00:00.000Z'},{...report,unexpected:'private'}])assert.throws(()=>validateSearchReport(r));
 const zero={...previous,rows:[{...row,clicks:0,impressions:0,position:null}]};
 assert.equal(validateSearchReport({...report,previous:zero}).comparison[0].ctrPoints,null);
});

test('explicit validation clock preserves rejection of future reports and future data',()=>{
 const previous={...fixture,from:'2026-10-05',to:'2026-10-31'};
 const report={version:2,current:fixture,previous,collectedAt:'2026-11-29T10:00:00.000Z'};
 assert.throws(()=>validateSearchReport(report,new Date('2026-11-29T09:59:59.000Z')),/collection time/);
 assert.doesNotThrow(()=>validateSearchReport(report,new Date('2026-11-29T10:00:00.000Z')));
 assert.throws(()=>validateSearchSnapshot(fixture,new Date('2026-11-26T00:00:00.000Z')));
});
