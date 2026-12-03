// L1-06C: actual Firebase SDK transaction adapter, exercised ONLY in the isolated DAL emulator.
// No SDK initialization, production credentials, Cloud Function export, or live activation.
import {createProductionEditorialContractRehearsal,productionEditorialCollections as C,proposedScopePath} from './editorial-production-contract.mjs';
import {createEditorialContractDispatcher} from './editorial-contract-transport.mjs';
import {reviewProject} from '../emulator/editorial-founder-service.mjs';
import {editorialRecordByteLimit} from '../emulator/editorial-history.mjs';
import {editorialActivationPath} from './editorial-activation-contract.mjs';
const need=ok=>{if(!ok)throw Error('Editorial runtime unavailable');};
const canonical=new Set(['tenants','organisations','people','authIdentities','organisationMemberships','tenantMemberships','schoolPartnerships']);
const editorial=new Set(Object.values(C)),writable=new Set([C.articles,C.audit,C.slugs,C.revisions]);
function allowed(path,write=false){
 const [col,id,...rest]=typeof path==='string'?path.split('/'):[];
 need(!rest.length&&typeof id==='string'&&/^[a-z0-9-]{1,128}$/i.test(id));
 need(write?writable.has(col):editorial.has(col)||canonical.has(col)||path===proposedScopePath||path===editorialActivationPath);
 return col;
}
function encode(path,value){
 if(allowed(path,true)!==C.articles)return value;
 const {record,...rest}=value;
 need(record&&!Object.hasOwn(rest,'recordJson'));
 const recordJson=JSON.stringify(record);need(Buffer.byteLength(recordJson,'utf8')<=editorialRecordByteLimit);
 return {...rest,recordJson};
}
function decode(path,value){
 if(!value||allowed(path)!==C.articles)return value;
 const {recordJson,...rest}=value;
 need(typeof recordJson==='string'&&Buffer.byteLength(recordJson,'utf8')<=editorialRecordByteLimit&&!Object.hasOwn(rest,'record'));
 return {...rest,record:JSON.parse(recordJson)};
}
function isolated(db,auth){
 need(db?.projectId===reviewProject&&auth?.app?.options?.projectId===reviewProject);
 need(process.env.GCLOUD_PROJECT===reviewProject&&process.env.FIRESTORE_EMULATOR_HOST==='127.0.0.1:8080'&&process.env.FIREBASE_AUTH_EMULATOR_HOST==='127.0.0.1:9099'&&!process.env.GOOGLE_APPLICATION_CREDENTIALS&&!process.env.FIREBASE_TOKEN);
 for(const k of ['GOOGLE_CLOUD_PROJECT','GCP_PROJECT'])need(!process.env[k]||process.env[k]===reviewProject);
}
// SDK-shaped port; caller supplies the already-isolated database and an active transaction.
function physicalPort(db,tx){
 return {
  read:async path=>{allowed(path);return decode(path,(await tx.get(db.doc(path))).data());},
  queue:async(collection,{tenantId,organisationId,status,assignedFounderId,limit,after})=>{
   need(collection===C.articles&&Number.isSafeInteger(limit)&&limit>=1&&limit<=26);
   let q=db.collection(collection).where('tenantId','==',tenantId).where('organisationId','==',organisationId).where('status','==',status);
   if(assignedFounderId)q=q.where('assignedFounderId','==',assignedFounderId);
   q=q.orderBy('articleId');if(after)q=q.startAfter(after);
   const snap=await tx.get(q.limit(limit));return snap.docs.map(d=>{const x=decode(collection+'/'+d.id,d.data());need(x.articleId===d.id);return x;});
  },
  profiles:async(collection,tenantId,organisationId,limit)=>{
   need(collection===C.profiles&&Number.isSafeInteger(limit)&&limit>=1&&limit<=26);
   const snap=await tx.get(db.collection(collection).where('tenantId','==',tenantId).where('organisationId','==',organisationId).where('status','==','active').limit(limit));
   return snap.docs.map(d=>{const p=d.data();need(p.personId===d.id);return p;});
  },
  history:async(collection,{tenantId,organisationId,articleId,limit,before})=>{
   need(collection===C.audit&&Number.isSafeInteger(limit)&&limit>=1&&limit<=26);
   let q=db.collection(collection).where('tenantId','==',tenantId).where('organisationId','==',organisationId).where('articleId','==',articleId).orderBy('version','desc');
   if(before!==null)q=q.startAfter(before);return (await tx.get(q.limit(limit))).docs.map(d=>d.data());
  },
  create:async(path,value)=>{allowed(path,true);tx.create(db.doc(path),encode(path,value));},
  replace:async(path,value)=>{need(allowed(path,true)===C.articles);tx.set(db.doc(path),encode(path,value));}
 };
}
export function createFirebaseEditorialRuntimeRehearsal({db,auth,clock}){
 isolated(db,auth);
 const service=createProductionEditorialContractRehearsal({clock,verifyToken:(token,revoked)=>{isolated(db,auth);need(revoked===true);return auth.verifyIdToken(token,true);},transaction:(work,{readOnly})=>{
  isolated(db,auth);return db.runTransaction(tx=>{isolated(db,auth);return work(physicalPort(db,tx));},readOnly?{readOnly:true}:undefined);
 }});
 return {service,dispatch:createEditorialContractDispatcher(service),mode:'ISOLATED_FIREBASE_REHEARSAL',productionAuthorized:false};
}
