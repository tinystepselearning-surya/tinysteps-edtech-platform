import test from 'node:test';
import assert from 'node:assert/strict';
import {editorialErrorResponse} from '../infrastructure/admissions/emulator/editorial-errors.mjs';
import {EditorialAuthenticationRequired,EditorialVersionConflict} from '../infrastructure/admissions/emulator/editorial-founder-service.mjs';
test('shared editorial responses expose fixed safe messages only',()=>{
 assert.equal(editorialErrorResponse(new EditorialAuthenticationRequired()).status,401);
 assert.equal(editorialErrorResponse(new EditorialVersionConflict()).status,409);
 for(const message of ['Incomplete article','Foundational article requires ten questions','Explicit founder consent for this reviewed revision and reviewing administrator required','Editorial transaction read capacity exceeded']){
  const r=editorialErrorResponse(Error(message));assert.equal(r.status,422);assert.equal(r.body.code,'VALIDATION');
 }
 for(const code of [4,8,10,14,'UNAVAILABLE']){
  const r=editorialErrorResponse(Object.assign(Error('private token and customer record'),{code}));assert.equal(r.status,503);assert.equal(r.body.code,'REQUEST_UNCONFIRMED');assert.doesNotMatch(r.body.error,/private|customer|token/);assert.match(r.body.error,/before retrying/);
 }
 for(const e of [Error('private database details'),{message:'__proto__'},null,undefined]){
  assert.deepEqual(editorialErrorResponse(e),{status:403,body:{error:'Operation unavailable'}});
 }
});
