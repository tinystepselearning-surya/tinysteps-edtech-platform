// Offline release HOLD evaluator. No credentials, network, deployment or write capability.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const json=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const manifest=json('./staff-release-preparation.json');
const readiness=json('../production-readiness.json');
const bootstrap=json('./owner-bootstrap-binding.proposed.json');
const crosswalk=json('../../../docs/architecture/EDX_ADMISSIONS_A05_G1_OS_RECORD_CROSSWALK.json');
const hosting=json('../../../firebase.admissions-owner-portal.json');
const rules=readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
const session=readFileSync(new URL('../owner-portal/functions/owner-session.mjs',import.meta.url),'utf8');
const entry=readFileSync(new URL('../owner-portal/functions/index.mjs',import.meta.url),'utf8');
const ids=['central-registry','partner-delegation','production-authority','least-privilege-iam','real-invitation','durable-recovery','dependency-security','cost-and-indexes','privacy-retention','release-parity','rollback-recovery','explicit-release-approval'];
export function evaluateStaffRelease(m=manifest){
 assert.equal(m.version,1);assert.equal(m.status,'BLOCKED');assert.equal(m.productionAuthorized,false);
 assert.equal(readiness.status,'BLOCKED');assert.equal(readiness.productionAuthorized,false);
 assert.deepEqual(m.target,{...readiness.target,hosting:'admissions.tinystepslearning.com'});
 assert.equal(m.source.osCommit,crosswalk.source.commit);
 assert.equal(m.source.candidate,'83f23fe0d1ce956c8393d99ccccfaca0c4719f6a');
 assert.equal(m.source.bootstrapException,bootstrap.localBootstrapException.id);
 assert.equal(bootstrap.approval.registryStorageBinding,false);
 assert.equal(m.physicalBindingsApproved,false);assert.equal(m.newRegistryIdsAllocated,false);
 assert.equal(m.productionWriteEndpoint,null);assert.equal(m.automaticPromotion,false);
 assert.deepEqual(m.ownerSession,{capability:'owner-session',staffManagementEnabled:false});
 assert.deepEqual(m.gates.map(g=>g.id),ids);
 assert.ok(m.gates.every(g=>g.status==='held'&&g.evidenceRef===null&&typeof g.owner==='string'&&g.owner.length>0&&typeof g.requiredEvidence==='string'&&g.requiredEvidence.length>0));
 assert.equal(m.domains.length,5);
 assert.ok(m.domains.every(d=>d.records.length>0&&d.gaps.length>0&&d.records.every(code=>crosswalk.records.some(r=>r.code===code))));
 assert.deepEqual(hosting.hosting.rewrites,[{source:'/surya/api/session',function:{functionId:'admissionsOwnerSession',region:'asia-south1'}}]);
 assert.match(rules,/allow read, write: if false;/);
 assert.match(session,/capabilities:\['owner-session'\],staffManagementEnabled:false/);
 assert.match(entry,/\{readOnly:true\}/);
 assert.doesNotMatch(entry,/staff-service|synthetic-mailbox/);
 // Cannot issue a release permit, even if a future caller tries to mark all gates approved.
 return {status:'BLOCKED',productionAuthorized:false,target:m.target,heldGateCount:ids.length,heldGates:m.gates.map(g=>g.id),evidenceScope:'offline-source-only',nextAction:'independent-review-and-separate-production-implementation'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log(JSON.stringify(evaluateStaffRelease(),null,2));}
 catch{console.error('Staff release preparation validation failed; production remains blocked.');process.exitCode=1;}
}
