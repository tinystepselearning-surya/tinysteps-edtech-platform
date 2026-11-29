import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('P09B application information remains synthetic, nonbinding and revisioned',()=>{
 const m=JSON.parse(readFileSync(new URL('../infrastructure/admissions/production/application-information-review.proposed.json',import.meta.url)));
 assert.equal(m.status,'review-only');assert.equal(m.productionAuthorized,false);assert.equal(m.productionEndpoint,null);assert.equal(m.extensionAllocation,null);
 assert.deepEqual(m.states,['draft-held','information-reviewed','eligibility-held','correction-required','withdrawn-review']);
 assert.notEqual(m.eligibilityAuthority.physical,m.eligibilityAuthority.online);assert.equal(m.eligibilityAuthority.requiresCurrentApplicationGrant,true);
 for(const k of ['actualUpload','realIdentityCapture','eligibilityVerified','actualApplication','actualAdmission','financialWrites','canonicalWrites'])assert.equal(m.policy[k],false);
 for(const k of ['syntheticOnly','refreshResetsInformation','retainedHistory','withdrawalTerminal'])assert.equal(m.policy[k],true);
});
