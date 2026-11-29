// Offline review receipt prototype; no production publisher, credentials or grants.
import assert from 'node:assert/strict';
import {createHash,createPublicKey,verify} from 'node:crypto';
const roles=['configuration-reviewer','release-reviewer'];
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const commit=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export function createReviewProposal(snapshot,{publicCommit,adminCommit,evidenceHash,revision,previousReceiptHash}){
 const {contentHash,...body}=snapshot;
 assert.ok(hex(contentHash)&&digest(body)===contentHash,'Snapshot digest mismatch');
 assert.equal(body.mode,'EDITORIAL_SOURCE_ONLY');assert.equal(body.productionAuthorized,false);assert.equal(body.publicationEnabled,false);
 assert.equal(body.institution.canonicalOrganisationId,null);assert.equal(body.institution.legalIdentityVerified,false);
 assert.equal(body.campuses.length,9);assert.ok(body.campuses.every(c=>c.canonicalCampusId===null&&c.identityVerified===false));
 assert.equal(body.programmes.length,7);assert.ok(body.programmes.every(p=>p.programmeId===null&&p.courseId===null&&p.availability==='UNKNOWN'));
 assert.equal(body.combinations.length,63);assert.ok(body.combinations.every(c=>c.offeringId===null&&c.availability==='UNKNOWN'&&c.publication==='BLOCKED'));
 assert.equal(body.fees.approved,false);assert.equal(body.fees.amountMinor,null);assert.equal(body.intake.confirmedCapacity,null);assert.equal(body.intake.availableSeats,null);assert.equal(body.intake.admissionsOpen,false);
 assert.equal(body.online.pricesApproved,false);assert.equal(body.online.canonicalOrganisationId,null);assert.equal(body.online.physicalCampusAllowed,false);
 assert.ok(commit(publicCommit)&&commit(adminCommit)&&hex(evidenceHash));assert.ok(Number.isSafeInteger(revision)&&revision>=1);assert.ok(revision===1?previousReceiptHash===null:hex(previousReceiptHash));
 const proposal={version:1,environment:'OFFLINE_REVIEW_ONLY',scope:'partner-sri-rama',publicCommit,adminCommit,evidenceHash,snapshotHash:contentHash,revision,previousReceiptHash,productionAuthorized:false};
 return Object.freeze(proposal);
}
export function approvalPayload(proposal,role,principal,expiresAt){
 assert.ok(roles.includes(role));assert.ok(typeof principal==='string'&&/^[a-z0-9-]{1,80}$/.test(principal));assert.ok(Number.isSafeInteger(expiresAt));
 return {version:1,purpose:'CONFIGURATION_REVIEW_ONLY',proposalHash:digest(proposal),role,principal,expiresAt};
}
// Trust bindings and current receipt must be supplied by the trusted test harness,
// never a request body. No durable CAS or production key issuer is implemented.
export function verifyReviewApprovals(proposal,approvals,{trust,currentRevision,currentReceiptHash,now}){
 assert.ok(exact(proposal,['version','environment','scope','publicCommit','adminCommit','evidenceHash','snapshotHash','revision','previousReceiptHash','productionAuthorized']));
 assert.equal(proposal.version,1);assert.equal(proposal.environment,'OFFLINE_REVIEW_ONLY');assert.equal(proposal.scope,'partner-sri-rama');assert.equal(proposal.productionAuthorized,false);
 assert.ok(commit(proposal.publicCommit)&&commit(proposal.adminCommit)&&hex(proposal.evidenceHash)&&hex(proposal.snapshotHash));
 assert.ok(Number.isSafeInteger(currentRevision)&&currentRevision>=0&&Number.isSafeInteger(now));assert.equal(proposal.revision,currentRevision+1);assert.equal(proposal.previousReceiptHash,currentReceiptHash);assert.ok(currentRevision===0?currentReceiptHash===null:hex(currentReceiptHash));
 assert.equal(approvals.length,2);const principals=new Set(),keys=new Set(),seen=new Set();
 for(const a of approvals){
  assert.ok(exact(a,['payload','signature']));const p=a.payload;
  assert.deepEqual(p,approvalPayload(proposal,p.role,p.principal,p.expiresAt));assert.ok(p.expiresAt>now&&p.expiresAt<=now+3600000,'Approval expired or too far ahead');
  assert.ok(!seen.has(p.role)&&!principals.has(p.principal));seen.add(p.role);principals.add(p.principal);
  const matches=trust.filter(t=>t.role===p.role&&t.principal===p.principal&&t.active===true&&t.scope===proposal.scope);assert.equal(matches.length,1,'No current independent review binding');
  const key=createPublicKey(matches[0].publicKey);assert.equal(key.asymmetricKeyType,'ed25519');const fp=createHash('sha256').update(key.export({type:'spki',format:'der'})).digest('hex');assert.ok(!keys.has(fp));keys.add(fp);
  assert.ok(typeof a.signature==='string'&&/^[A-Za-z0-9_-]{86}$/.test(a.signature));assert.ok(verify(null,Buffer.from(JSON.stringify(p)),key,Buffer.from(a.signature,'base64url')),'Invalid signature');
 }
 assert.ok(roles.every(r=>seen.has(r)));
 const receipt={version:1,mode:'OFFLINE_REVIEW_RECEIPT_ONLY',proposalHash:digest(proposal),revision:proposal.revision,previousReceiptHash:proposal.previousReceiptHash,approvalHashes:approvals.map(digest).sort(),publicationEnabled:false,productionAuthorized:false};
 return Object.freeze({...receipt,receiptHash:digest(receipt)});
}
export function publish(){throw Error('Production publication authority not allocated');}
