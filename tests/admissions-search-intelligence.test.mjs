import test from 'node:test';
import assert from 'node:assert/strict';
import {validateSearchSnapshot} from '../infrastructure/admissions/owner-portal/web/portal.js';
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
