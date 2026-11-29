// Test the exact proposed record shapes with the real Firestore emulator, never live.
import {assertEmulatorEnvironment,projectId} from './staff-service.mjs';
import {buildOwnerRecords,checkPlan,collections,markerId} from '../production/owner-bootstrap-plan.mjs';
const fail=(x,m)=>{if(!x)throw Error(m);};
export async function installCandidate({auth,db,token,trustedUid,displayName}){
 assertEmulatorEnvironment();fail(auth.app.options.projectId===projectId&&db.projectId===projectId,'Demo SDK only');
 const t=await auth.verifyIdToken(token,true);
 fail(t.uid===trustedUid&&t.aud===projectId&&t.email_verified===true,'Trusted verified identity required');
 const u=await auth.getUser(t.uid);fail(!u.disabled&&u.emailVerified===true,'Verified enabled owner required');
 const records=buildOwnerRecords({uid:t.uid,displayName,at:new Date()});checkPlan(records);
 const marker=db.collection(collections.CFG).doc(markerId);
 return db.runTransaction(async tx=>{
  const found=await tx.get(marker);
  if(found.exists){
   const x=found.data();fail(x.configurationKey===markerId&&x.revision===1&&x.scopeType==='platform'&&x.tenantId===null,'Marker conflict');
   const v=x.value,refs=[['TEN','tenantId'],['ORG','organisationId'],['PER','personId'],['AUT','authIdentityId'],['MEM','organisationMembershipId'],['TMB','tenantMembershipId'],['AUD','auditEventId'],['ownerGrant','grantId']];
   const rows=[{family:'CFG',path:marker.path,data:x}];
   for(const [family,key] of refs){fail(typeof v?.[key]==='string'&&/^[0-9a-f-]{36}$/.test(v[key]),'Marker linkage invalid');const ref=db.collection(collections[family]).doc(v[key]),snap=await tx.get(ref);fail(snap.exists,'Missing linked record');rows.push({family,path:ref.path,data:snap.data()});}
   checkPlan(rows);
   const get=f=>rows.find(r=>r.family===f).data;
   fail(get('AUT').provider==='firebase'&&get('AUT').providerSubject===t.uid&&get('AUT').status==='active'&&get('PER').status==='active'&&get('ORG').status==='active'&&get('TEN').status==='active'&&get('MEM').status==='active'&&get('TMB').status==='active','Owner identity conflict');
   return {state:'already-established',writeCount:0,productionAuthorized:false};
  }
  // First installation only; every proposed collection must be empty.
  for(const name of Object.values(collections)){const rows=await tx.get(db.collection(name).limit(1));fail(rows.empty,'Existing records require reconciliation');}
  for(const r of records)tx.create(db.doc(r.path),r.data);
  return {state:'candidate-established',writeCount:9,productionAuthorized:false};
 });
}
