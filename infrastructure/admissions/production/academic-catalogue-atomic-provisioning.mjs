// Initial catalogue atomic create candidate. No CLI/HTTP export or automatic execution.
 // Committed release manifest is HOLD. Never reuse the earlier owner-bootstrap exception.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inspectInitialCatalogueWithinTransaction} from './academic-catalogue-read-transaction.mjs';
import {catalogueDraftCandidate} from './academic-catalogue-initial-rehearsal.mjs';
const spec=JSON.parse(readFileSync(new URL('./academic-catalogue-foundation-v1.proposed.json',import.meta.url),'utf8'));
const release=JSON.parse(readFileSync(new URL('./academic-catalogue-provisioning-release.json',import.meta.url),'utf8'));
const partnerId=spec.identity.partner.candidateId;
const auditId='6c340ca7-475e-4b52-bff8-39fd080076c8'; // frozen candidate, not reserved
const partnerPath='organisations/'+partnerId,auditPath='auditLogs/'+auditId;
const action='admissions-academic-catalogue-initial-create';
const need=(ok,code)=>{if(!ok)throw Error('CATALOGUE_ATOMIC_'+code);};
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const canon=x=>Array.isArray(x)?x.map(canon):plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const equal=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
const hash=x=>createHash('sha256').update(JSON.stringify(canon(x))).digest('hex');
const millis=x=>x instanceof Date?x.getTime():typeof x?.toMillis==='function'?x.toMillis():NaN;
function shapes(principal,at){
 const {tenantId,personId}=principal;
 need(uuid(tenantId)&&uuid(personId)&&Number.isSafeInteger(principal.grantRevision)&&principal.grantRevision>=1&&principal.organisationId===spec.identity.academyOrganisationCandidate,'PRINCIPAL');
 need(at instanceof Date&&Number.isFinite(at.getTime()),'TIME');
 const partner={organisationId:partnerId,type:'partner',name:'Sri Raama',status:'active',tenantId,schemaVersion:1,createdAt:at,updatedAt:at,createdBy:personId,updatedBy:personId};
 const audit={auditEventId:auditId,scopeType:'tenant',tenantId,actorPersonId:personId,action,entityReference:partnerId,occurredAt:at};
 return {partner,audit};
}
function matchesReplay(actual,expected,timeFields){
 if(!plain(actual)||Object.keys(actual).length!==Object.keys(expected).length)return false;
 return Object.keys(expected).every(k=>Object.hasOwn(actual,k)&&(timeFields.includes(k)?Number.isFinite(millis(actual[k]))&&millis(actual[k])===millis(expected[k]):actual[k]===expected[k]));
}
// Pure exact create-set plan. Caller must independently verify principal and all
// document/collection observations in the same transaction; never accept browser inputs.
export function buildInitialAtomicPlan({review,principal,partnerPoint,auditPoint,at}){
 const candidate=catalogueDraftCandidate(principal.tenantId);
 const {partner,audit}=shapes(principal,at);
 need(review?.plan?.sha256===candidate.sha256&&review.ownerGrantRevision===principal.grantRevision,'REVIEW_MISMATCH');
 need(Array.isArray(review.bindings)&&review.bindings.length===2&&['online','physical'].every(channel=>review.bindings.some(b=>b.channel===channel&&b.present===false)),'BINDINGS_EXIST');
 const counts=review.plan.counts;
 const digest=hash({version:1,target:spec.target,academicSha256:candidate.sha256,partnerId,auditId,actorPersonId:principal.personId,grantId:principal.grantId,grantRevision:principal.grantRevision,partnerType:'partner',partnerName:'Sri Raama',auditAction:action});
 if(counts.create===41&&counts.unchanged===0&&counts.delete===0&&counts.update===0){
  need(review.partner?.state==='REVIEW_CREATE_PARTNER'&&partnerPoint===null&&auditPoint===null,'PARTNER_OR_AUDIT_EXISTS');
  const proposed=candidate.records.map(x=>({path:x.path,precondition:'document-must-not-exist',draftRecord:x.record}));
  need(equal(review.plan.proposedDraftCreates,proposed),'WRITE_SET');
  return {state:'CREATE_CANDIDATE',sha256:digest,creates:[...candidate.records.map(x=>({path:x.path,data:x.record})),{path:partnerPath,data:partner},{path:auditPath,data:audit}]};
 }
 if(counts.create===0&&counts.unchanged===41&&counts.delete===0&&counts.update===0){
  need(review.partner?.state==='REVIEW_EXISTING_PARTNER'&&partnerPoint!==null&&auditPoint!==null&&Array.isArray(review.plan.proposedDraftCreates)&&review.plan.proposedDraftCreates.length===0,'PARTIAL_OR_CHANGED_INSTALL');
  const createdAt=new Date(millis(partnerPoint.createdAt));
  const expected=shapes(principal,createdAt);
  need(matchesReplay(partnerPoint,expected.partner,['createdAt','updatedAt'])&&matchesReplay(auditPoint,expected.audit,['occurredAt']),'REPLAY_CONFLICT');
  return {state:'EXACT_REPLAY',sha256:digest,creates:[]};
 }
 throw Error('CATALOGUE_ATOMIC_PARTIAL_OR_CHANGED_INSTALL');
}
function requireApprovedRelease(){
 const a=release.approval;
 need(spec.productionAuthorized===true&&spec.registryAdopted===true&&release.version===1&&release.status==='APPROVED_INITIAL_CATALOGUE_ONLY'&&release.productionAuthorized===true&&release.registryAdopted===true&&/^[a-f0-9]{40}$/.test(release.approvedRegistryCommit??'')&&equal(release.target,spec.target)&&a?.partnerStorage===true&&a.stableIdentifiers===true&&a.iamAndExclusiveWriter===true&&a.exactHeadRelease===true&&a.productionWrite===true&&/^[a-f0-9]{64}$/.test(a.atomicPlanSha256??'')&&Number.isSafeInteger(a.ownerGrantRevision)&&a.ownerGrantRevision>=1,'RELEASE_HOLD');
}
async function planWithin({db,auth,token,tx,at},use){
 return inspectInitialCatalogueWithinTransaction({db,auth,token,tx},async({review,principal,partnerPoint,read})=>{
  const auditPoint=await read(auditPath);
  const plan=buildInitialAtomicPlan({review,principal,partnerPoint,auditPoint,at});
  return use(plan,principal);
 });
}
export async function previewInitialCatalogueAtomicTransaction({db,auth,token}){
 const at=new Date();
 return db.runTransaction(tx=>planWithin({db,auth,token,tx,at},plan=>({mode:'ATOMIC_READ_ONLY_PREVIEW',state:plan.state,sha256:plan.sha256,proposedCreateCount:plan.creates.length,paths:plan.creates.map(x=>x.path),productionAuthorized:false,registryAdopted:false})),{readOnly:true});
}
// Server/operator-only candidate. Hard hold at current committed manifests.
// All reads precede writes; Firestore create() enforces nonexistence. Transaction
// retries re-read authority, inventory and approval-pinned digest. No automatic
// mutation recovery by overwrite; a subsequent preview reconciles an uncertain outcome.
export async function applyInitialCatalogueAtomicTransaction({db,auth,token,confirmation}){
 requireApprovedRelease();
 need(confirmation==='CREATE INITIAL CATALOGUE ONLY IN tiny-steps-admissions; NO COMPETING WRITES','CONFIRMATION');
 const at=new Date();
 return db.runTransaction(tx=>planWithin({db,auth,token,tx,at},(plan,principal)=>{
  need(plan.sha256===release.approval.atomicPlanSha256&&principal.grantRevision===release.approval.ownerGrantRevision,'APPROVED_PLAN_CHANGED');
  need(plan.creates.length===0||plan.creates.length===43,'CREATE_COUNT');
  for(const row of plan.creates)tx.create(db.doc(row.path),row.data);
  return {state:plan.state,writeCount:plan.creates.length,sha256:plan.sha256,crmBindingsCreated:false,activation:false};
 }));
}
