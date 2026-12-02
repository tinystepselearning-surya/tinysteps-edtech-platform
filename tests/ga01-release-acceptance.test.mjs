import test from 'node:test';
import assert from 'node:assert/strict';
import {assertExactHead,releaseExternalGates} from '../scripts/ga01-release-acceptance.mjs';
const head='a'.repeat(40);
test('family intake evidence must match exact source',()=>{
 assertExactHead(head,{sourceHead:head});
 assert.throws(()=>assertExactHead(head,{sourceHead:'b'.repeat(40)}),/revision mismatch/);
});
test('family intake release gates remain mandatory',()=>{
 assert.ok(releaseExternalGates('family').includes('LIVE_APPCHECK_INGRESS_RETENTION_AND_TTL_GATES'));
 assert.ok(releaseExternalGates('family').includes('FAMILY_CONSENT_VERIFICATION_AND_NOTICE_APPROVAL'));
 assert.throws(()=>releaseExternalGates('academy'));
});
