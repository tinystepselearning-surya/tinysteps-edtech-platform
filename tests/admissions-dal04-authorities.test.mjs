import test from 'node:test';
import assert from 'node:assert/strict';
import {authorities,facts,usableFact,validateFactReferences} from '../scripts/admissions-dal04-authorities.mjs';
import {official,renderPreview,previewCss} from '../scripts/admissions-dal01-preview.mjs';
const id='jee-advanced-2027-exam-date';
test('official directory separates checked sources from pending portals',()=>{
 assert.equal(Object.keys(authorities).length,9);
 assert.equal(Object.values(authorities).filter(a=>a.verification==='official-page-confirmed').length,6);
 for(const a of Object.values(authorities)){assert.match(a.url,/^https:\/\//);if(a.verification==='direct-check-pending')assert.equal(a.checkedOn,null);}
 const html=renderPreview(official,{asOf:'2026-12-02'});
 assert.match(html,/Direct portal check pending/);assert.match(html,/23 May 2027/);
 for(const a of Object.values(authorities))assert.ok(html.includes(a.url));
 assert.match(html,/noindex,nofollow,noarchive/);
});
test('year-specific facts fail closed on stale, premature, malformed or wrong-year requests',()=>{
 assert.equal(usableFact(id,{year:2027,asOf:'2026-12-02'}),facts[id]);
 for(const input of [{year:2026,asOf:'2026-12-02'},{year:2027,asOf:'2026-12-10'},{year:2027,asOf:'2026-12-01'},{year:2027,asOf:'2026-02-30'}])assert.equal(usableFact(id,input),null);
 assert.equal(usableFact('toString',{year:2027,asOf:'2026-12-02'}),null);
 assert.throws(()=>validateFactReferences([],2027,'2026-12-02'));
 assert.throws(()=>validateFactReferences([id,id],2027,'2026-12-02'));
 assert.throws(()=>validateFactReferences([id],2027,'2026-12-10'));
 assert.equal(validateFactReferences([id],2027,'2026-12-02').length,1);
 assert.doesNotMatch(renderPreview(official,{asOf:'2026-12-10'}),/23 May 2027/);
});
test('institutional visual tokens are present',()=>{
 for(const token of ['#142b46','#742e40','#a08043','#245b53','#f7f5ef','#293440'])assert.ok(previewCss.includes(token));
 assert.match(previewCss,/Georgia,"Times New Roman",serif/);
});
