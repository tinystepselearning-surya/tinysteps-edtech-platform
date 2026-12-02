// DAL-R02A: institution-scoped founder approval service, held for emulator/integration review.
// Do not export a live HTTPS function or provision real grants from this module.
import {createHash} from 'node:crypto';
import {transition} from '../../../scripts/admissions-dal05-workflow.mjs';
export const reviewProject='demo-edx-admissions-dal';
export const collections=Object.freeze({grants:'reviewDalEditorialGrants',articles:'reviewDalEditorialArticles',audit:'reviewDalEditorialAudit'});
const hash=x=>createHash('sha256').update(x).digest('hex');
export const founderGrantKey=uid=>hash(uid);
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const same=(x,y)=>x?.tenantId===y.tenantId&&x?.organisationId===y.organisationId;
const need=ok=>{if(!ok)throw Error('Founder workspace unavailable');};
const instant=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const version=x=>Number.isSafeInteger(x)&&x>=1;
const current=(x,now)=>instant(x)&&x<=now;
const recordView=x=>({articleId:x.articleId,version:x.record.version,revision:x.record.revision,title:x.record.article.title,summary:x.record.article.summary,topic:x.record.article.topic,status:x.record.status,sections:structuredClone(x.record.article.sections),evidence:structuredClone(x.record.evidence),examScope:structuredClone(x.record.examScope),review:{date:x.record.review.date,note:x.record.review.note}});
// Repository adapter: transaction(read/write callback), read(path), queue(scope, founderId, limit),
// replace(path, record), create(path, record). The trusted server injects verified identity and time.
export function createFounderQueueService({verifyToken,transaction,clock=()=>new Date(),projectId}){
 need(projectId===reviewProject&&typeof verifyToken==='function'&&typeof transaction==='function');
 async function run(token,work,readOnly){
  need(typeof token==='string'&&token.length>0&&token.length<=8192);
  const t=await verifyToken(token,true);
  const clockValue=clock();need(clockValue instanceof Date&&Number.isFinite(clockValue.getTime()));
  const now=clockValue.toISOString(),asOf=now.slice(0,10);
  need(t?.aud===projectId&&t.email_verified===true&&t.firebase?.sign_in_provider==='password'&&typeof t.uid==='string'&&t.uid.length>0&&t.uid.length<=128&&Number.isSafeInteger(t.auth_time)&&t.auth_time<=Math.floor(clockValue.getTime()/1000)&&Math.floor(clockValue.getTime()/1000)-t.auth_time<=900);
  return transaction(async tx=>{
   const g=await tx.read(collections.grants+'/'+founderGrantKey(t.uid));
   need(g?.role==='founder'&&g.status==='active'&&version(g.revision)&&['tenantId','organisationId','personId','authIdentityId','organisationMembershipId','tenantMembershipId'].every(k=>uuid(g[k]))&&current(g.effectiveStartAt,now)&&g.effectiveEndAt===null);
   const [tenant,org,p,i,m,tm]=await Promise.all([tx.read('tenants/'+g.tenantId),tx.read('organisations/'+g.organisationId),tx.read('people/'+g.personId),tx.read('authIdentities/'+g.authIdentityId),tx.read('organisationMemberships/'+g.organisationMembershipId),tx.read('tenantMemberships/'+g.tenantMembershipId)]);
   need(tenant?.tenantId===g.tenantId&&tenant.status==='active'&&org?.organisationId===g.organisationId&&org.tenantId===g.tenantId&&org.status==='active');
   need(p?.personId===g.personId&&p.kind==='adult'&&p.status==='active'&&i?.authIdentityId===g.authIdentityId&&i.personId===g.personId&&i.provider==='firebase'&&i.providerSubject===t.uid&&i.status==='active');
   need(m?.organisationMembershipId===g.organisationMembershipId&&m.personId===g.personId&&m.organisationId===g.organisationId&&m.role==='member'&&m.status==='active'&&m.effectiveEndAt===null&&current(m.effectiveStartAt,now));
   need(tm?.tenantMembershipId===g.tenantMembershipId&&tm.personId===g.personId&&tm.tenantId===g.tenantId&&tm.status==='active'&&tm.effectiveEndAt===null&&current(tm.effectiveStartAt,now));
   return work(tx,g,now,asOf);
  },{readOnly});
 }
 function assigned(x,g){return x&&uuid(x.articleId)&&same(x,g)&&x.assignedFounderId===g.personId&&x.status==='reviewed'&&x.record?.status==='reviewed'&&x.record.author?.id===g.personId;}
 return {
  async list(token,{limit=20}={}){
   need(Number.isSafeInteger(limit)&&limit>=1&&limit<=25);
   return run(token,async(tx,g)=>{
    const rows=await tx.queue({tenantId:g.tenantId,organisationId:g.organisationId,assignedFounderId:g.personId,status:'reviewed',limit:limit+1});
    need(Array.isArray(rows)&&rows.length<=limit+1&&rows.every(x=>assigned(x,g))&&new Set(rows.map(x=>x.articleId)).size===rows.length);
    return {role:'founder',capabilities:['review-assigned-blogs','approve-assigned-blogs','return-assigned-blogs'],items:rows.slice(0,limit).map(x=>({articleId:x.articleId,title:x.record.article.title,topic:x.record.article.topic,revision:x.record.revision,version:x.record.version,reviewedOn:x.record.review.date})),hasMore:rows.length>limit,productionAuthorized:false};
   },true);
  },
  async detail(token,articleId){
   need(uuid(articleId));
   return run(token,async(tx,g)=>{const x=await tx.read(collections.articles+'/'+articleId);need(assigned(x,g)&&x.articleId===articleId);return recordView(x);},true);
  },
  async decide(token,input){
   const action=input?.decision==='approve'?'approve':input?.decision==='return'?'founder-request-changes':null;
   const keys=['articleId','expectedVersion','decision',...(action==='approve'?['confirmAttribution']:['note'])];
   need(action&&exact(input,keys)&&uuid(input.articleId)&&version(input.expectedVersion)&&(action==='approve'?input.confirmAttribution===true:typeof input.note==='string'&&input.note.trim().length>0&&input.note.length<=1000));
   return run(token,async(tx,g,now,asOf)=>{
    const path=collections.articles+'/'+input.articleId,x=await tx.read(path);
    need(assigned(x,g)&&x.articleId===input.articleId&&x.record.version===input.expectedVersion);
    const command=action==='approve'?{action,confirmAttribution:true}:{action,note:input.note.trim()};
    const next=transition(x.record,command,{id:g.personId,role:'founder'},{expectedVersion:input.expectedVersion,asOf});
    const auditId=hash(x.articleId+':'+next.version),auditPath=collections.audit+'/'+auditId;
    // Append-only audit event and article update in the same transaction; stale requests fail closed.
    const audit={articleId:x.articleId,tenantId:g.tenantId,organisationId:g.organisationId,actorPersonId:g.personId,grantRevision:g.revision,role:'founder',decision:input.decision,occurredAt:now,articleRevision:next.revision,version:next.version,revisionDigest:next.audit.at(-1).digest,note:action==='approve'?null:input.note.trim()};
    await tx.create(auditPath,audit);
    await tx.replace(path,{...x,status:next.status,record:next,updatedAt:now});
    return {articleId:x.articleId,status:next.status,revision:next.revision,version:next.version,productionAuthorized:false};
   },false);
  }
 };
}
// Actual Firestore adapter for isolated emulator only. No credentials, live grants, deployable handler or rewrite.
// Compound equality query needs an approved index/registry before any eventual production integration.
export function createEmulatorFounderQueueService({db,auth,clock}){
 need(process.env.FIRESTORE_EMULATOR_HOST&&process.env.FIREBASE_AUTH_EMULATOR_HOST&&db?.projectId===reviewProject&&auth?.app?.options?.projectId===reviewProject);
 return createFounderQueueService({projectId:reviewProject,clock,verifyToken:(t,revoked)=>auth.verifyIdToken(t,revoked),transaction:(work,{readOnly})=>db.runTransaction(async tx=>work({
  read:async path=>(await tx.get(db.doc(path))).data(),
  queue:async({tenantId,organisationId,assignedFounderId,status,limit})=>{
   const query=db.collection(collections.articles).where('tenantId','==',tenantId).where('organisationId','==',organisationId).where('assignedFounderId','==',assignedFounderId).where('status','==',status).limit(limit);
   const snapshot=await tx.get(query);return snapshot.docs.map(d=>{const x=d.data();need(d.id===x.articleId);return x;});
  },
  create:async(path,value)=>{tx.create(db.doc(path),value);},
  replace:async(path,value)=>{tx.set(db.doc(path),value);}
 }),readOnly?{readOnly:true}:undefined)});
}
