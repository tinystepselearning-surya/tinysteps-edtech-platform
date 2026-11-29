import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReview} from '../scripts/build-admissions-r01-review.mjs';
test('R01 only packages fictional read-only review assets, never APIs or live release files',()=>{
 const m=buildReview();assert.equal(m.mode,'PREVIEW_ONLY');assert.equal(m.productionAuthorized,false);
 assert.deepEqual(m.files.map(x=>x.path),['404.html','index.html','review.css','review.js','robots.txt','workspace.css']);
 assert.ok(m.files.every(x=>/^[a-f0-9]{64}$/.test(x.sha256)));
});
