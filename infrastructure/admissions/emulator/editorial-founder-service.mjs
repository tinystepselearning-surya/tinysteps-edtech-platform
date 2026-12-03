// DAL-R02A: institution-scoped founder approval service, held for emulator/integration review.
// Do not export a live HTTPS function or provision real grants from this module.
import {createHash,randomUUID} from 'node:crypto';
import {createAdminDraft,transition} from '../../../scripts/admissions-dal05-workflow.mjs';
import {sources,evidenceByArticle} from '../../../scripts/admissions-dal02-evidence.mjs';
import {drafts} from '../../../scripts/admissions-dal01-preview.mjs';
import {planEditorialCandidate} from '../../../scripts/admissions-dal06-release.mjs';
import {readershipReview} from '../../../scripts/admissions-dal-r06-reporting.mjs';
import {editorialFactCatalogue} from '../../../scripts/admissions-dal04-authorities.mjs';
import {editorialResourceCatalogue,suggestedEditorialResources,validateEditorialResources} from '../../../scripts/admissions-dal-r10d-editorial-resources.mjs';
import {editorialQuestionStandard} from '../../../scripts/admissions-dal-l1-question-standard.mjs';
import {compareFoundationalSource,selectedFoundationalUpdate} from '../../../scripts/admissions-dal-l1-foundational-sync.mjs';
import {compactEditorialWrite,recordDigest,revisionKey,revisionPayload,collectReleaseRows,guardEditorialTransaction,editorialRecordByteLimit} from './editorial-history.mjs';
import {translationKey,translationDigest,translationSource,currentTranslation,blankTranslation,transitionTranslation,verifyApprovedTranslation} from './editorial-translation.mjs';
import {articleLanguagePaths} from '../../../scripts/admissions-dal10-regional.mjs';
import {academicReviewPacket,evidenceRenewalInventory} from '../../../scripts/admissions-dal-l2-academic-governance.mjs';
export const reviewProject='demo-edx-admissions-dal';
export const collections=Object.freeze({grants:'reviewDalEditorialGrants',articles:'reviewDalEditorialArticles',audit:'reviewDalEditorialAudit',profiles:'reviewDalFounderProfiles',slugs:'reviewDalEditorialSlugs',revisions:'reviewDalEditorialRevisions'});
const hash=x=>createHash('sha256').update(x).digest('hex');
export const founderGrantKey=uid=>hash(uid);
export class EditorialAuthenticationRequired extends Error{
 constructor(){super('Sign in again to continue');this.name='EditorialAuthenticationRequired';}
}
export class EditorialVersionConflict extends Error{
 constructor(){super('The saved blog has changed');this.name='EditorialVersionConflict';}
}
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const same=(x,y)=>x?.tenantId===y.tenantId&&x?.organisationId===y.organisationId;
const need=ok=>{if(!ok)throw Error('Founder workspace unavailable');};
const instant=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const version=x=>Number.isSafeInteger(x)&&x>=1;
const current=(x,now)=>instant(x)&&x<=now;
const recordView=x=>({articleId:x.articleId,version:x.record.version,revision:x.record.revision,title:x.record.article.title,summary:x.record.article.summary,topic:x.record.article.topic,questionStandard:editorialQuestionStandard(x.record.article.slug),status:x.record.status,sections:structuredClone(x.record.article.sections),evidence:structuredClone(x.record.evidence),examScope:structuredClone(x.record.examScope),review:x.record.review?{date:x.record.review.date,note:x.record.review.note}:null,consent:x.record.consent?{date:x.record.consent.date,version:x.record.consent.version,revision:x.record.consent.revision}:null});
// Repository adapter: transaction(read/write callback), read(path), queue(scope, founderId, limit),
// replace(path, record), create(path, record). The trusted server injects verified identity and time.
export function createFounderQueueService(options){
 need(options?.projectId===reviewProject);
 return createScopedEditorialService({...options,authorizeScope:null});
}
// Dependency-injected contract only. No SDK initialization, production endpoint, or activation.
// The production contract wrapper supplies the fixed audience, scoped repository and delegation validator.
export function createEditorialProductionContractCore({verifyToken,transaction,clock,authorizeScope}){
 need(typeof authorizeScope==='function');
 return createScopedEditorialService({verifyToken,transaction,clock,projectId:'tiny-steps-admissions',authorizeScope});
}
// Production-shaped collections and delegation may be rehearsed using genuine demo tokens.
export function createEditorialContractRehearsalCore({verifyToken,transaction,clock,authorizeScope}){
 assertLocal();need(typeof authorizeScope==='function');
 return createScopedEditorialService({verifyToken,transaction,clock,projectId:reviewProject,authorizeScope});
}
function createScopedEditorialService({verifyToken,transaction,clock=()=>new Date(),projectId,authorizeScope}){
 need(typeof verifyToken==='function'&&typeof transaction==='function');
 async function run(credential,work,readOnly,role='founder'){
  const protectedRequest=!!authorizeScope&&role!==null;
  if(protectedRequest&&(!exact(credential,['token','sessionKey'])||typeof credential.sessionKey!=='string'||!/^[a-f0-9]{64}$/.test(credential.sessionKey)))throw new EditorialAuthenticationRequired();
  const token=protectedRequest?credential.token:credential;
  need(typeof token==='string'&&token.length>0&&token.length<=8192);
  const verify=async()=>{try{return await verifyToken(token,true);}catch{throw new EditorialAuthenticationRequired();}};
  let t=await verify(),attempt=0;
  return transaction(async raw=>{
   if(attempt++>0)t=await verify();
  const clockValue=clock();need(clockValue instanceof Date&&Number.isFinite(clockValue.getTime()));
  const now=clockValue.toISOString(),asOf=now.slice(0,10);
  need(t?.aud===projectId&&t.email_verified===true&&t.firebase?.sign_in_provider==='password'&&typeof t.uid==='string'&&t.uid.length>0&&t.uid.length<=128&&Number.isSafeInteger(t.auth_time)&&t.auth_time<=Math.floor(clockValue.getTime()/1000));
  if(Math.floor(clockValue.getTime()/1000)-t.auth_time>900)throw new EditorialAuthenticationRequired();
   // Budgets are new for every transaction attempt; no cross-request read or authorization cache.
   const tx=guardEditorialTransaction(raw,{encode:(path,value)=>value===undefined||value===null?value:encodeArticle(path,value)});
   const g=await tx.read(collections.grants+'/'+founderGrantKey(t.uid));
   need(g&&['platform-admin','founder'].includes(g.role)&&(role===null||g.role===role)&&g.status==='active'&&version(g.revision)&&['tenantId','organisationId','personId','authIdentityId','organisationMembershipId','tenantMembershipId'].every(k=>uuid(g[k]))&&current(g.effectiveStartAt,now)&&g.effectiveEndAt===null);
   const [tenant,org,p,i,m,tm]=await Promise.all([tx.read('tenants/'+g.tenantId),tx.read('organisations/'+g.organisationId),tx.read('people/'+g.personId),tx.read('authIdentities/'+g.authIdentityId),tx.read('organisationMemberships/'+g.organisationMembershipId),tx.read('tenantMemberships/'+g.tenantMembershipId)]);
   need(tenant?.tenantId===g.tenantId&&tenant.status==='active'&&org?.organisationId===g.organisationId&&org.tenantId===g.tenantId&&org.status==='active');
   need(p?.personId===g.personId&&p.kind==='adult'&&p.status==='active'&&i?.authIdentityId===g.authIdentityId&&i.personId===g.personId&&i.provider==='firebase'&&i.providerSubject===t.uid&&i.status==='active');
   need(m?.organisationMembershipId===g.organisationMembershipId&&m.personId===g.personId&&m.organisationId===g.organisationId&&m.role==='member'&&m.status==='active'&&m.effectiveEndAt===null&&current(m.effectiveStartAt,now));
   need(tm?.tenantMembershipId===g.tenantMembershipId&&tm.personId===g.personId&&tm.tenantId===g.tenantId&&tm.status==='active'&&tm.effectiveEndAt===null&&current(tm.effectiveStartAt,now));
   if(g.role==='founder')await authorFor(tx,g,g.personId,now,asOf);
   const scopeBinding=authorizeScope?await authorizeScope(tx,g,now):null;
   if(scopeBinding&&t.auth_time<scopeBinding.minimumAuthTime)throw new EditorialAuthenticationRequired();
   const sessionKey=hash(JSON.stringify([projectId,t.uid,g.personId,g.tenantId,g.organisationId,g.authIdentityId,g.organisationMembershipId,g.tenantMembershipId,g.role,g.revision,...(authorizeScope?[scopeBinding.revisions]:[])]));
   if(protectedRequest&&credential.sessionKey!==sessionKey)throw new EditorialAuthenticationRequired();
   return work(tx,g,now,asOf,{sessionKey,expiresAt:Math.min((t.auth_time+901)*1000,scopeBinding?.expiresAt??Infinity)});
  },{readOnly});
 }
 function scoped(x,g){return x&&uuid(x.articleId)&&same(x,g)&&x.status===x.record?.status&&uuid(x.assignedFounderId)&&x.record.author?.id===x.assignedFounderId;}
 function assigned(x,g){return scoped(x,g)&&x.assignedFounderId===g.personId&&x.status==='reviewed';}
 const statuses=['draft','reviewed','changes-requested','approved','release-ready','deleted'];
 async function authorFor(tx,g,founderId,now,asOf){
  need(uuid(founderId)&&((g.role==='founder'&&founderId===g.personId)||(g.role==='platform-admin'&&founderId!==g.personId)));
  const profile=await tx.read(collections.profiles+'/'+founderId);
  const person=await tx.read('people/'+founderId);
  need(profile&&same(profile,g)&&profile.personId===founderId&&profile.status==='active'&&person?.personId===founderId&&person.kind==='adult'&&person.status==='active');
  need(uuid(profile.organisationMembershipId)&&uuid(profile.tenantMembershipId));
  const [m,tm]=await Promise.all([tx.read('organisationMemberships/'+profile.organisationMembershipId),tx.read('tenantMemberships/'+profile.tenantMembershipId)]);
  need(m?.organisationMembershipId===profile.organisationMembershipId&&m.personId===founderId&&m.organisationId===g.organisationId&&m.status==='active'&&m.effectiveEndAt===null&&m.role==='member'&&current(m.effectiveStartAt,now));
  need(tm?.tenantMembershipId===profile.tenantMembershipId&&tm.personId===founderId&&tm.tenantId===g.tenantId&&tm.status==='active'&&tm.effectiveEndAt===null&&current(tm.effectiveStartAt,now));
  const a=profile.author;
  need(exact(a,['id','name','designation','bio','slug','approved','approvedAt'])&&a.id===founderId&&a.approved===true&&typeof a.approvedAt==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(a.approvedAt)&&instant(a.approvedAt+'T00:00:00.000Z')&&a.approvedAt<=asOf&&typeof a.name==='string'&&a.name.trim()&&a.name.length<=180&&typeof a.designation==='string'&&a.designation.trim()&&a.designation.length<=180&&typeof a.bio==='string'&&a.bio.trim()&&a.bio.length<=8000&&typeof a.slug==='string'&&a.slug.length<=100&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug));
  return structuredClone(a);
 }
 function boundedEdit(input){
  const evidenceKeys=['answer','application','limitations','sourceIds','questions'];
  need(exact(input.patch,['title','summary','sections'])&&(exact(input.evidence,evidenceKeys)||exact(input.evidence,[...evidenceKeys,'resources'])));
  validateEditorialResources(input.evidence.resources,{draft:true});
  const str=(x,n)=>typeof x==='string'&&x.length<=n;
  need(str(input.patch.title,180)&&str(input.patch.summary,500)&&Array.isArray(input.patch.sections)&&input.patch.sections.length<=30&&input.patch.sections.every(s=>Array.isArray(s)&&s.length===2&&s.every(x=>str(x,8000))));
  const e=input.evidence;need(str(e.answer,8000)&&str(e.application,8000)&&str(e.limitations,8000)&&Array.isArray(e.sourceIds)&&e.sourceIds.length<=30&&e.sourceIds.every(x=>str(x,40))&&Array.isArray(e.questions)&&e.questions.length<=30&&e.questions.every(q=>exact(q,['q','a'])&&str(q.q,500)&&str(q.a,8000)));
  need(exact(input.examScope,['mode','year','factIds'])&&Array.isArray(input.examScope.factIds)&&input.examScope.factIds.length<=20&&input.examScope.factIds.every(x=>str(x,100)));
 }
 // Immutable decision documents, not administrator assertions or the current projection alone.
 async function verifyDecisionEvents(tx,g,x,{approval=false,release=false}={}){
  const r=x.record,review=r.review,c=r.consent,a=r.approval,digest=r.review?.digest;
  need(review&&version(review.version)&&typeof digest==='string'&&digest===hash(JSON.stringify(revisionPayload(r)))&&review.actorId!==x.assignedFounderId);
  const checks=[{v:review.version,action:'submit',actor:review.actorId,role:'platform-admin',date:review.date,from:'draft',to:'reviewed',note:review.note,registryDigest:review.registryDigest}];
  if(c){
   need(c.mode==='founder-authenticated-delegation'&&c.founderId===x.assignedFounderId&&c.adminId===review.actorId&&c.revision===r.revision&&c.digest===digest&&c.version===review.version+1&&c.date>=review.date);
   checks.push({v:c.version,action:'authorize-delegation',actor:c.founderId,role:'founder',date:c.date,from:'reviewed',to:'reviewed',consent:c});
  }
  if(approval){
   need(a&&a.version===checks.at(-1).v+1&&a.digest===digest&&a.founderId===x.assignedFounderId&&a.date>=checks.at(-1).date);
   const delegated=a.mode==='admin-on-behalf';
   need(delegated?c&&a.actorId===c.adminId&&a.consentVersion===c.version&&a.founderConsentConfirmed===true:a.mode==='founder-direct'&&a.actorId===x.assignedFounderId);
   checks.push({v:a.version,action:delegated?'approve-on-behalf':'approve',actor:a.actorId,role:delegated?'platform-admin':'founder',date:a.date,from:'reviewed',to:'approved',mode:a.mode,consentVersion:delegated?c.version:null});
  }
  if(release){
   need(approval&&r.release?.digest===digest&&r.release.preparedAt>=a.date&&r.release.actorId!==x.assignedFounderId);
   checks.push({v:a.version+1,action:'prepare-release',actor:r.release.actorId,role:'platform-admin',date:r.release.preparedAt,from:'approved',to:'release-ready'});
  }
  need(checks.at(-1).v===r.version);
  const docs=await Promise.all(checks.map(e=>tx.read(collections.audit+'/'+hash(x.articleId+':'+e.v))));
  for(let i=0;i<checks.length;i++){
   const e=checks[i],stored=docs[i];
   need(stored?.articleId===x.articleId&&same(stored,g)&&stored.version===e.v&&stored.snapshotVersion===e.v&&stored.articleRevision===r.revision&&stored.snapshotRevision===r.revision&&stored.revisionDigest===digest&&stored.snapshotDigest===digest&&stored.decision===e.action&&stored.actorPersonId===e.actor&&stored.role===e.role&&stored.from===e.from&&stored.to===e.to&&stored.founderId===x.assignedFounderId&&version(stored.grantRevision)&&instant(stored.occurredAt)&&stored.occurredAt.slice(0,10)===e.date&&(i===0||docs[i-1].occurredAt<=stored.occurredAt));
   if(e.note!==undefined)need(stored.note===e.note);
   if(e.action==='submit')need(typeof e.registryDigest==='string'&&/^[a-f0-9]{64}$/.test(e.registryDigest)&&stored.registryDigest===e.registryDigest);
   if(e.consent)need(stored.consent&&Object.keys(stored.consent).length===Object.keys(e.consent).length&&Object.keys(e.consent).every(k=>stored.consent[k]===e.consent[k]));
   if(e.mode)need(stored.approvalMode===e.mode&&stored.consentVersion===e.consentVersion);
  }
  need(docs.at(-1).stateDigest===recordDigest(r));
 }
 async function readTranslation(tx,g,x,v=x.translationVersion??0){
  if(v===0)return null;
  need(version(v));
  const row=await tx.read(collections.revisions+'/'+translationKey(x.articleId,v));
  need(row&&same(row,g)&&row.articleId===x.articleId&&row.kind==='translation-te-IN'&&row.translationVersion===v&&typeof row.contentJson==='string'&&Buffer.byteLength(row.contentJson,'utf8')<=650000);
  const t=JSON.parse(row.contentJson);
  need(t.version===v&&translationDigest(t)===row.contentDigest&&row.createdAt===t.occurredAt);
  if(v===x.translationVersion)need(row.contentDigest===x.translationDigest);
  return t;
 }
 async function translationView(tx,g,x){
  const t=await readTranslation(tx,g,x),active=!!t&&currentTranslation(x.record,t);
  return {available:x.status==='release-ready'&&x.record.examScope.mode==='evergreen',version:t?.version??0,status:t?(active?t.status:'stale'):'not-started',content:active?t.content:blankTranslation(x.record),note:active?t.note:null,source:translationSource(x.record)};
 }
 async function persist(tx,g,x,next,now,{creating=false}={}){
  const previous=creating?0:x.record.version;
  const {current,events,recordDigest:stateDigest,snapshotDigest,content}=compactEditorialWrite(next,previous);
  const revisionPath=collections.revisions+'/'+revisionKey(x.articleId,current.revision);
  if(creating||current.revision!==x.record.revision){
   await tx.create(revisionPath,{articleId:x.articleId,tenantId:g.tenantId,organisationId:g.organisationId,revision:current.revision,contentDigest:snapshotDigest,contentJson:content,createdAt:now});
  }
  for(const ev of events){
   await tx.create(collections.audit+'/'+hash(x.articleId+':'+ev.version),{articleId:x.articleId,tenantId:g.tenantId,organisationId:g.organisationId,actorPersonId:g.personId,grantRevision:g.revision,role:g.role,decision:ev.action,registryDigest:ev.registryDigest??null,from:ev.from,to:ev.to,consent:ev.consent??null,consentVersion:ev.consentVersion??null,occurredAt:now,articleRevision:ev.revision,version:ev.version,revisionDigest:ev.digest,note:ev.note??null,approvalMode:ev.approvalMode??null,founderId:x.assignedFounderId,snapshotRevision:current.revision,snapshotDigest,stateDigest,snapshotVersion:current.version});
  }
  const updated={...x,status:current.status,record:current,updatedAt:now};
  if(creating)await tx.create(collections.articles+'/'+x.articleId,updated);else await tx.replace(collections.articles+'/'+x.articleId,updated);
  return {articleId:x.articleId,status:next.status,version:next.version,revision:next.revision,productionAuthorized:false};
 }
 return {
  async session(token){
   return run(token,async(tx,g,now,asOf,identity)=>{
    const result={role:g.role,...identity,productionAuthorized:false,references:Object.entries(sources).map(([id,s])=>({id,title:s.title,url:s.url})),examFacts:editorialFactCatalogue(asOf),academyResources:editorialResourceCatalogue()};
    if(g.role==='platform-admin'){
     const profiles=await tx.profiles(g.tenantId,g.organisationId,26);need(Array.isArray(profiles)&&profiles.length<=26);
     const founders=[];
     for(const profile of profiles.slice(0,25)){need(same(profile,g)&&uuid(profile.personId));try{const a=await authorFor(tx,g,profile.personId,now,asOf);founders.push({id:a.id,name:a.name});}catch{}}
     return {...result,founders,founderListLimited:profiles.length>25};
    }
    return result;
   },true,null);
  },
  // Explicit import of the existing public-source drafts, never of approved records.
  async importFoundationalDrafts(token,input){
   need(exact(input,['founderId','confirmImport'])&&uuid(input.founderId)&&input.confirmImport===true);
   const ids=drafts.map(()=>randomUUID());
   return run(token,async(tx,g,now,asOf)=>{
    const author=await authorFor(tx,g,input.founderId,now,asOf),actor={id:g.personId,role:g.role};
    need(drafts.length===20&&new Set(drafts.map(d=>d.topic+'/'+d.slug)).size===drafts.length);
    const entries=await Promise.all(drafts.map(async(d,i)=>({d,i,path:collections.slugs+'/'+hash(d.topic+'/'+d.slug),existing:await tx.read(collections.slugs+'/'+hash(d.topic+'/'+d.slug))})));
    let imported=0,skipped=0;
    for(const {d,i,path,existing} of entries){
     if(existing){skipped++;continue;}
     let r=createAdminDraft({title:d.title,slug:d.slug,topic:d.topic},actor,{asOf});
     r=transition(r,{action:'assign-author',author},actor,{expectedVersion:r.version,asOf});
     r=transition(r,{action:'edit',patch:{title:d.title,summary:d.summary,sections:d.sections},evidence:{...evidenceByArticle[d.slug],resources:suggestedEditorialResources(d.slug)}},actor,{expectedVersion:r.version,asOf});
     const articleId=ids[i];
     await tx.create(path,{articleId,tenantId:g.tenantId,organisationId:g.organisationId,topic:d.topic,slug:d.slug,createdAt:now});
     await persist(tx,g,{articleId,tenantId:g.tenantId,organisationId:g.organisationId,assignedFounderId:input.founderId,createdAt:now},r,now,{creating:true});
     imported++;
    }
    return {imported,skipped,total:drafts.length,productionAuthorized:false};
   },false,'platform-admin');
  },
  async publicationReview(token){
   return run(token,async(tx,g,now,asOf)=>{
    // All pages are read from the same transaction; never report a partial release inventory.
    const rows=await collectReleaseRows(q=>tx.queue(q),{tenantId:g.tenantId,organisationId:g.organisationId},x=>scoped(x,g)&&x.status==='release-ready');
    const authors=new Map(),translations=[];
    for(const x of rows){
     if(!authors.has(x.assignedFounderId))authors.set(x.assignedFounderId,await authorFor(tx,g,x.assignedFounderId,now,asOf));
     const a=authors.get(x.assignedFounderId);
     need(Object.keys(a).every(k=>a[k]===x.record.author[k]));
     await verifyDecisionEvents(tx,g,x,{approval:true,release:true});
     const ev=x.record.audit.at(-1);
     const revision=await tx.read(collections.revisions+'/'+revisionKey(x.articleId,x.record.revision));
     need(ev?.action==='prepare-release'&&ev.digest===x.record.release.digest);
     need(revision?.articleId===x.articleId&&same(revision,g)&&revision.revision===x.record.revision&&revision.contentDigest===ev.digest&&revision.contentJson===JSON.stringify(revisionPayload(x.record)));
     const t=await readTranslation(tx,g,x);
     if(t?.status==='approved'&&currentTranslation(x.record,t)){
      const prior=await readTranslation(tx,g,x,t.version-1);
      translations.push({path:articleLanguagePaths(x.record.article.topic,x.record.article.slug).en,candidate:verifyApprovedTranslation(x.record,t,prior,asOf)});
     }
    }
    const plan=planEditorialCandidate(rows.map(x=>x.record),{asOf,translations});
    const byPath=new Map(translations.map(x=>[x.path,x.candidate]));
    const academicReviews=rows.map(x=>{const p=academicReviewPacket(x.record,{asOf,translation:byPath.get(articleLanguagePaths(x.record.article.topic,x.record.article.slug).en)});return {articleId:x.articleId,packetDigest:p.packetDigest,languages:p.languages,reviewStatus:p.reviewStatus};});
    // Only inventory returned; never send private audit snapshots, indexable HTML or deployment package.
    return {mode:'REVIEW_ONLY',productionAuthorized:false,articleCount:rows.length,translationCount:translations.length,routeCount:plan.routes.length,academicAcceptance:{status:'INDEPENDENT_FACULTY_REVIEW_REQUIRED',reviews:academicReviews,reviewerRegistryVerified:false,productionAuthorized:false},evidenceRenewal:evidenceRenewalInventory(asOf),capacity:{...tx.capacitySnapshot(),distinctValidatedAuthors:authors.size},resourceAcceptance:{status:plan.resourceAcceptance.status,selectedLinks:plan.resourceAcceptance.selectedLinks,actualLiveReachabilityVerified:false,productionAuthorized:false},articles:rows.map(x=>({articleId:x.articleId,title:x.record.article.title,revision:x.record.revision,approvalMode:x.record.approval.mode,canonical:'https://admissions.tinystepslearning.com/sri-raama/insights/'+x.record.article.topic+'/'+x.record.article.slug+'/'})),routes:plan.routes.map(x=>x.path)};
   },true,'platform-admin');
  },
  async readershipRehearsal(token){
   const inventory=await this.publicationReview(token);
   const catalogue=inventory.articles.map(a=>({path:new URL(a.canonical).pathname,sourceIds:[]}));
   const day=clock().toISOString().slice(0,10),from=day.slice(0,8)+'01';
   const ga4={version:1,kind:'GA4_DAL_EVENT_COUNTS',from,to:day,observedThrough:day,rows:catalogue.map(c=>({path:c.path,state:'OBSERVED',articleViewEvents:120,depth75Events:45,active30Events:65,referenceOpenEvents:150,guidanceClickEvents:null}))};
   const searchConsole={version:1,kind:'SEARCH_CONSOLE_PAGE_AGGREGATE',from,to:day,observedThrough:day,rows:catalogue.map(c=>({path:c.path,state:'OBSERVED',impressions:400,clicks:20}))};
   return {...readershipReview({ga4,searchConsole},catalogue,{asOf:day}),classification:'SYNTHETIC_REHEARSAL_ONLY',productionAuthorized:false,articles:inventory.articles.map(a=>({path:new URL(a.canonical).pathname,title:a.title}))};
  },
  async adminCreate(token,input){
   need(exact(input,['title','slug','topic','founderId'])&&uuid(input.founderId)&&typeof input.slug==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)&&input.slug.length<=100);
   const articleId=randomUUID();
   return run(token,async(tx,g,now,asOf)=>{
    const author=await authorFor(tx,g,input.founderId,now,asOf),actor={id:g.personId,role:g.role};
    const initial=createAdminDraft({title:input.title,slug:input.slug,topic:input.topic},actor,{asOf});
    const next=transition(initial,{action:'assign-author',author},actor,{expectedVersion:initial.version,asOf});
    const slugPath=collections.slugs+'/'+hash(input.topic+'/'+input.slug);
    need(!(await tx.read(slugPath)));
    await tx.create(slugPath,{articleId,tenantId:g.tenantId,organisationId:g.organisationId,topic:input.topic,slug:input.slug,createdAt:now});
    return persist(tx,g,{articleId,tenantId:g.tenantId,organisationId:g.organisationId,assignedFounderId:input.founderId,createdAt:now},next,now,{creating:true});
   },false,'platform-admin');
  },
  async adminList(token,{status='draft',limit=20,after=null}={}){
   need(statuses.includes(status)&&Number.isSafeInteger(limit)&&limit>=1&&limit<=25&&(after===null||uuid(after)));
   return run(token,async(tx,g)=>{
    const rows=await tx.queue({tenantId:g.tenantId,organisationId:g.organisationId,status,limit:limit+1,...(after?{after}:{})});
    need(Array.isArray(rows)&&rows.length<=limit+1&&rows.every(x=>scoped(x,g)&&x.status===status)&&new Set(rows.map(x=>x.articleId)).size===rows.length);
    const items=rows.slice(0,limit).map(x=>({articleId:x.articleId,title:x.record.article.title,topic:x.record.article.topic,status:x.status,revision:x.record.revision,version:x.record.version,approvalMode:x.record.approval?.mode??null}));
    return {role:'platform-admin',items,hasMore:rows.length>limit,nextCursor:rows.length>limit?items.at(-1).articleId:null,productionAuthorized:false};
   },true,'platform-admin');
  },
  async adminDetail(token,articleId){
   need(uuid(articleId));
   return run(token,async(tx,g)=>{const x=await tx.read(collections.articles+'/'+articleId);need(scoped(x,g)&&x.articleId===articleId);return {...recordView(x),author:structuredClone(x.record.author),approval:structuredClone(x.record.approval),audit:structuredClone(x.record.audit),translation:await translationView(tx,g,x)};},true,'platform-admin');
  },
  async adminSourceComparison(token,{articleId,expectedVersion}){
   need(uuid(articleId)&&version(expectedVersion));
   return run(token,async(tx,g)=>{
    const x=await tx.read(collections.articles+'/'+articleId);
    need(scoped(x,g)&&x.articleId===articleId&&x.status!=='deleted');
    if(x.record.version!==expectedVersion)throw new EditorialVersionConflict();
    return compareFoundationalSource(x.record);
   },true,'platform-admin');
  },
  async adminHistory(token,{articleId,limit=20,before=null}={}){
   need(uuid(articleId)&&Number.isSafeInteger(limit)&&limit>=1&&limit<=25&&(before===null||version(before)));
   return run(token,async(tx,g)=>{
    const x=await tx.read(collections.articles+'/'+articleId);need(scoped(x,g)&&x.articleId===articleId);
    const rows=await tx.history({tenantId:g.tenantId,organisationId:g.organisationId,articleId,limit:limit+1,before});
    need(Array.isArray(rows)&&rows.length<=limit+1&&rows.every((e,i)=>same(e,g)&&e.articleId===articleId&&version(e.version)&&e.version<=x.record.version&&(before===null||e.version<before)&&(i===0||rows[i-1].version>e.version)));
    const items=rows.slice(0,limit).map(e=>({version:e.version,revision:e.articleRevision,action:e.decision,role:e.role,date:e.occurredAt.slice(0,10),note:e.note,approvalMode:e.approvalMode}));
    return {items,nextBefore:rows.length>limit?items.at(-1).version:null,productionAuthorized:false};
   },true,'platform-admin');
  },
  async adminCommand(token,input){
   const fields={edit:['patch','evidence','examScope'],'save-draft':['patch','evidence','examScope'],'adopt-source-corrections':['comparisonDigest','changeIds','confirmReplacement'],'assign-author':['founderId'],submit:['confirmEvidence'],'approve-on-behalf':['confirmFounderConsent','confirmEvidence','note'],delete:['confirmDelete'],'prepare-release':[]};
   const action=input?.action;
   need(Object.hasOwn(fields,action)&&exact(input,['articleId','expectedVersion','action',...fields[action]])&&uuid(input.articleId)&&version(input.expectedVersion));
   if(action==='edit'||action==='save-draft')boundedEdit(input);
   if(action==='adopt-source-corrections')need(input.confirmReplacement===true&&typeof input.comparisonDigest==='string'&&/^[a-f0-9]{64}$/.test(input.comparisonDigest)&&Array.isArray(input.changeIds)&&input.changeIds.length>=1&&input.changeIds.length<=70&&input.changeIds.every(id=>typeof id==='string'&&id.length<=60));
   if(action==='assign-author')need(uuid(input.founderId));
   if(action==='submit')need(input.confirmEvidence===true);
   if(action==='approve-on-behalf')need(input.confirmFounderConsent===true&&input.confirmEvidence===true&&typeof input.note==='string'&&input.note.length<=1000);
   if(action==='delete')need(input.confirmDelete===true);
   return run(token,async(tx,g,now,asOf)=>{
    const x=await tx.read(collections.articles+'/'+input.articleId);
    need(scoped(x,g)&&x.articleId===input.articleId&&x.status!=='deleted');
    if(x.record.version!==input.expectedVersion)throw new EditorialVersionConflict();
    if(['submit','approve-on-behalf','prepare-release'].includes(action)){
     const author=await authorFor(tx,g,x.assignedFounderId,now,asOf);
     need(Object.keys(author).every(k=>author[k]===x.record.author[k]));
    }
    if(action==='approve-on-behalf'&&x.status==='reviewed'&&x.record.consent)await verifyDecisionEvents(tx,g,x);
    if(action==='prepare-release'&&x.status==='approved')await verifyDecisionEvents(tx,g,x,{approval:true});
    let command={action};
    if(action==='adopt-source-corrections'){
     command=selectedFoundationalUpdate(x.record,input);
     boundedEdit(command);
    }else if(action==='assign-author'){
     need(['draft','changes-requested'].includes(x.status)&&input.founderId!==x.assignedFounderId);
     command.author=await authorFor(tx,g,input.founderId,now,asOf);
    }else for(const key of fields[action])command[key]=structuredClone(input[key]);
    if(action==='submit')command.note='Admin reviewed content and evidence';
    const next=transition(x.record,command,{id:g.personId,role:g.role},{expectedVersion:input.expectedVersion,asOf});
    return persist(tx,g,action==='assign-author'?{...x,assignedFounderId:input.founderId}:x,next,now);
   },false,'platform-admin');
  },
  async translationList(token,{limit=20,after=null}={}){
   need(Number.isSafeInteger(limit)&&limit>=1&&limit<=25&&(after===null||uuid(after)));
   return run(token,async(tx,g)=>{
    const rows=await tx.queue({tenantId:g.tenantId,organisationId:g.organisationId,assignedFounderId:g.personId,status:'release-ready',limit:limit+1,...(after?{after}:{})});
    need(Array.isArray(rows)&&rows.length<=limit+1&&rows.every(x=>scoped(x,g)&&x.assignedFounderId===g.personId&&x.status==='release-ready'));
    const items=[];
    for(const x of rows.slice(0,limit)){
     const t=await readTranslation(tx,g,x);
     if(t?.status==='submitted'&&currentTranslation(x.record,t))items.push({articleId:x.articleId,title:x.record.article.title,topic:x.record.article.topic,revision:x.record.revision,version:x.record.version,translationVersion:t.version});
    }
    return {items,nextCursor:rows.length>limit?rows[limit-1].articleId:null,productionAuthorized:false};
   },true);
  },
  async translationDetail(token,articleId){
   need(uuid(articleId));
   return run(token,async(tx,g)=>{
    const x=await tx.read(collections.articles+'/'+articleId);need(scoped(x,g)&&x.articleId===articleId&&x.assignedFounderId===g.personId&&x.status==='release-ready');
    const t=await translationView(tx,g,x);need(t.available&&t.status==='submitted');
    return {...recordView(x),translation:t};
   },true);
  },
  async translationCommand(token,input,role){
   const action=input?.action,admin=role==='platform-admin';
   const fields=admin?{save:['content'],submit:['confirmMeaning']}:{approve:['confirmMeaning','confirmAttribution'],return:['note']};
   need(['platform-admin','founder'].includes(role)&&Object.hasOwn(fields,action)&&exact(input,['articleId','expectedVersion','expectedTranslationVersion','action',...fields[action]])&&uuid(input.articleId)&&version(input.expectedVersion)&&Number.isSafeInteger(input.expectedTranslationVersion)&&input.expectedTranslationVersion>=0);
   return run(token,async(tx,g,now,asOf)=>{
    const x=await tx.read(collections.articles+'/'+input.articleId);
    need(scoped(x,g)&&x.articleId===input.articleId&&x.status==='release-ready'&&(admin||x.assignedFounderId===g.personId));
    if(x.record.version!==input.expectedVersion||(x.translationVersion??0)!==input.expectedTranslationVersion)throw new EditorialVersionConflict();
    const a=await authorFor(tx,g,x.assignedFounderId,now,asOf);need(Object.keys(a).every(k=>a[k]===x.record.author[k]));
    await verifyDecisionEvents(tx,g,x,{approval:true,release:true});
    const prev=await readTranslation(tx,g,x);
    const next=transitionTranslation(x.record,prev,input,{id:g.personId,role:g.role,grantRevision:g.revision},now);
    const digest=translationDigest(next),contentJson=JSON.stringify(next);
    if(Buffer.byteLength(contentJson,'utf8')>650000)throw Error('Translation content too large');
    await tx.create(collections.revisions+'/'+translationKey(x.articleId,next.version),{articleId:x.articleId,tenantId:g.tenantId,organisationId:g.organisationId,kind:'translation-te-IN',translationVersion:next.version,contentDigest:digest,contentJson,createdAt:now});
    await tx.replace(collections.articles+'/'+x.articleId,{...x,translationVersion:next.version,translationDigest:digest});
    return {articleId:x.articleId,version:x.record.version,translationVersion:next.version,status:next.status,productionAuthorized:false};
   },false,role);
  },
  async list(token,{limit=20,after=null}={}){
   need(Number.isSafeInteger(limit)&&limit>=1&&limit<=25&&(after===null||uuid(after)));
   return run(token,async(tx,g)=>{
    const rows=await tx.queue({tenantId:g.tenantId,organisationId:g.organisationId,assignedFounderId:g.personId,status:'reviewed',limit:limit+1,...(after?{after}:{})});
    need(Array.isArray(rows)&&rows.length<=limit+1&&rows.every(x=>assigned(x,g))&&new Set(rows.map(x=>x.articleId)).size===rows.length);
    return {role:'founder',capabilities:['review-assigned-blogs','approve-assigned-blogs','authorize-delegation','return-assigned-blogs'],items:rows.slice(0,limit).map(x=>({articleId:x.articleId,title:x.record.article.title,topic:x.record.article.topic,revision:x.record.revision,version:x.record.version,reviewedOn:x.record.review.date})),hasMore:rows.length>limit,nextCursor:rows.length>limit?rows[limit-1].articleId:null,productionAuthorized:false};
   },true);
  },
  async detail(token,articleId){
   need(uuid(articleId));
   return run(token,async(tx,g)=>{const x=await tx.read(collections.articles+'/'+articleId);need(assigned(x,g)&&x.articleId===articleId);return recordView(x);},true);
  },
  async decide(token,input){
   const action=input?.decision==='approve'?'approve':input?.decision==='return'?'founder-request-changes':input?.decision==='delegate'?'authorize-delegation':null;
   const keys=['articleId','expectedVersion','decision',...(['approve','authorize-delegation'].includes(action)?['confirmAttribution']:['note'])];
   need(action&&exact(input,keys)&&uuid(input.articleId)&&version(input.expectedVersion)&&(['approve','authorize-delegation'].includes(action)?input.confirmAttribution===true:typeof input.note==='string'&&input.note.trim().length>0&&input.note.length<=1000));
   return run(token,async(tx,g,now,asOf)=>{
    const path=collections.articles+'/'+input.articleId,x=await tx.read(path);
    need(assigned(x,g)&&x.articleId===input.articleId);
    if(x.record.version!==input.expectedVersion)throw new EditorialVersionConflict();
    if(['approve','authorize-delegation'].includes(action)){
     const author=await authorFor(tx,g,g.personId,now,asOf);
     need(Object.keys(author).every(k=>author[k]===x.record.author[k]));
    }
    const command=['approve','authorize-delegation'].includes(action)?{action,confirmAttribution:true}:{action,note:input.note.trim()};
    const next=transition(x.record,command,{id:g.personId,role:'founder'},{expectedVersion:input.expectedVersion,asOf});
    return persist(tx,g,x,next,now);
   },false);
  }
 };
}
// Actual Firestore adapter for isolated emulator only. No credentials, live grants, deployable handler or rewrite.
// Compound equality query needs an approved index/registry before any eventual production integration.
function assertLocal(){need(process.env.FIRESTORE_EMULATOR_HOST==='127.0.0.1:8080'&&process.env.FIREBASE_AUTH_EMULATOR_HOST==='127.0.0.1:9099'&&!process.env.GOOGLE_APPLICATION_CREDENTIALS);for(const k of ['GCLOUD_PROJECT','GOOGLE_CLOUD_PROJECT','GCP_PROJECT'])need(!process.env[k]||process.env[k]===reviewProject);}
function encodeArticle(path,value){if(!path.startsWith(collections.articles+'/'))return value;const {record,...rest}=value;return {...rest,recordJson:JSON.stringify(record)};}
function decodeArticle(path,value){if(!value||!path.startsWith(collections.articles+'/'))return value;const {recordJson,...rest}=value;need(typeof recordJson==='string'&&Buffer.byteLength(recordJson,'utf8')<=editorialRecordByteLimit&&!Object.hasOwn(rest,'record'));return {...rest,record:JSON.parse(recordJson)};}
export function createEmulatorFounderQueueService({db,auth,clock}){
 assertLocal();need(db?.projectId===reviewProject&&auth?.app?.options?.projectId===reviewProject);
 return createFounderQueueService({projectId:reviewProject,clock,verifyToken:(t,revoked)=>{assertLocal();return auth.verifyIdToken(t,revoked);},transaction:(work,{readOnly})=>db.runTransaction(async tx=>work({
  read:async path=>decodeArticle(path,(await tx.get(db.doc(path))).data()),
  profiles:async(tenantId,organisationId,limit)=>{const q=db.collection(collections.profiles).where('tenantId','==',tenantId).where('organisationId','==',organisationId).where('status','==','active').limit(limit);const snap=await tx.get(q);return snap.docs.map(d=>{const p=d.data();need(p.personId===d.id);return p;});},
  queue:async({tenantId,organisationId,assignedFounderId,status,limit,after})=>{
   let query=db.collection(collections.articles).where('tenantId','==',tenantId).where('organisationId','==',organisationId).where('status','==',status);if(assignedFounderId)query=query.where('assignedFounderId','==',assignedFounderId);query=query.orderBy('articleId');if(after)query=query.startAfter(after);query=query.limit(limit);
   const snapshot=await tx.get(query);return snapshot.docs.map(d=>{const x=decodeArticle(collections.articles+'/'+d.id,d.data());need(d.id===x.articleId);return x;});
  },
  history:async({tenantId,organisationId,articleId,limit,before})=>{
   let q=db.collection(collections.audit).where('tenantId','==',tenantId).where('organisationId','==',organisationId).where('articleId','==',articleId).orderBy('version','desc');
   if(before!==null)q=q.startAfter(before);
   return (await tx.get(q.limit(limit))).docs.map(d=>d.data());
  },
  create:async(path,value)=>{tx.create(db.doc(path),encodeArticle(path,value));},
  replace:async(path,value)=>{tx.set(db.doc(path),encodeArticle(path,value));}
 }),readOnly?{readOnly:true}:undefined)});
}
