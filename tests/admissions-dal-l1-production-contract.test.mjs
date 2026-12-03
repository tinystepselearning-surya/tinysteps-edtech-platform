import test from 'node:test';
import assert from 'node:assert/strict';
import {createProductionEditorialContractService,productionEditorialCollections as C,proposedScopePath,productionEditorialRepository} from '../infrastructure/admissions/production/editorial-production-contract.mjs';
import {createEditorialContractDispatcher,editorialOrigin,editorialPrefix} from '../infrastructure/admissions/production/editorial-contract-transport.mjs';
import {founderGrantKey,collections as reviewCollections,createFounderQueueService} from '../infrastructure/admissions/emulator/editorial-founder-service.mjs';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {editorialActivationPath,scopeBindingDigest} from '../infrastructure/admissions/production/editorial-activation-contract.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
const now=new Date('2026-12-03T12:00:00.000Z'),start='2026-12-01T00:00:00.000Z',day=now.toISOString().slice(0,10),project='tiny-steps-admissions';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),tenantId=id(1),organisationId=id(2),platformId=id(3),partnershipId=id(4);
function fixture(){
 let clockNow=new Date(now),retryHook=null,verificationCount=0;
 const state=new Map(),tokens=new Map(),seen=[];const put=(p,x)=>state.set(p,x);
 put('tenants/'+tenantId,{tenantId,status:'active'});put('organisations/'+organisationId,{tenantId,organisationId,status:'active',type:'school'});put('organisations/'+platformId,{tenantId,organisationId:platformId,type:'company',status:'active'});
 put('schoolPartnerships/'+partnershipId,{schoolPartnershipId:partnershipId,tenantId,providerOrganisationId:platformId,customerOrganisationId:organisationId,status:'active',effectiveStartAt:start,effectiveEndAt:null});
 put(proposedScopePath,{schemaVersion:1,status:'active',revision:1,tenantId,institutionOrganisationId:organisationId,platformOrganisationId:platformId,partnershipId,permission:'academic-editorial',effectiveStartAt:start,effectiveEndAt:null});
 put(editorialActivationPath,{schemaVersion:1,status:'active',revision:1,scopeDigest:scopeBindingDigest(state.get(proposedScopePath)),effectiveStartAt:start,effectiveEndAt:'2026-12-04T00:00:00.000Z',publicPublicationEnabled:false});
 function actor(uid,n,role,org=organisationId,grant=true){
  const personId=id(n),authIdentityId=id(n+1),organisationMembershipId=id(n+2),tenantMembershipId=id(n+3),scope={tenantId,organisationId:org};
  const g={...scope,personId,authIdentityId,organisationMembershipId,tenantMembershipId,role,status:'active',revision:1,effectiveStartAt:start,effectiveEndAt:null};
  if(grant)put(C.grants+'/'+founderGrantKey(uid),g);
  put('people/'+personId,{personId,kind:'adult',status:'active'});put('authIdentities/'+authIdentityId,{authIdentityId,personId,provider:'firebase',providerSubject:uid,status:'active'});
  put('organisationMemberships/'+organisationMembershipId,{organisationMembershipId,personId,organisationId:org,role:'member',status:'active',effectiveStartAt:start,effectiveEndAt:null});
  put('tenantMemberships/'+tenantMembershipId,{tenantMembershipId,personId,tenantId,status:'active',effectiveStartAt:start,effectiveEndAt:null});
  if(role==='founder')put(C.profiles+'/'+personId,{...scope,personId,status:'active',organisationMembershipId,tenantMembershipId,author:{id:personId,name:'Synthetic founder',designation:'Fixture',bio:'Fixture only',slug:'synthetic-'+n,approved:true,approvedAt:day}});
  tokens.set(uid,{uid,aud:project,email_verified:true,firebase:{sign_in_provider:'password'},auth_time:Math.floor(now.getTime()/1000)});
  return {uid,personId};
 }
 const admin=actor('fixture-admin',10,'platform-admin'),founder=actor('fixture-founder',20,'founder'),other=actor('fixture-other',30,'founder'),owner=actor('fixture-owner',40,'platform-admin',platformId,false),foreign=actor('fixture-foreign',50,'platform-admin',platformId);
 // Existing owner grant is present but never read by the editorial service.
 put('admissionsAdministrationGrants/'+id(60),{kind:'owner',personId:owner.personId,permission:'staff-administration',status:'active'});
 const query=(next,collection,filter,limit)=>[...next.entries()].filter(([p,v])=>p.startsWith(collection+'/')&&Object.entries(filter).every(([k,val])=>v[k]===val)).map(([,v])=>v).sort((a,b)=>(a.articleId??a.personId??'').localeCompare(b.articleId??b.personId??'')).slice(0,limit);
 const service=createProductionEditorialContractService({clock:()=>clockNow,verifyToken:async(t,revoked)=>{verificationCount++;assert.equal(revoked,true);if(!tokens.has(t))throw Error('invalid');return tokens.get(t);},transaction:async(work,{readOnly})=>{
  const next=new Map([...state].map(([k,v])=>[k,structuredClone(v)]));
  const port={
   read:async p=>{seen.push(p);return next.get(p);},
   queue:async(c,{limit,after,...filter})=>query(next,c,filter,10000).filter(x=>!after||x.articleId>after).slice(0,limit),
   profiles:async(c,t,o,l)=>query(next,c,{tenantId:t,organisationId:o,status:'active'},l),
   history:async(c,{limit,before,...filter})=>query(next,c,filter,10000).filter(x=>before===null||x.version<before).sort((a,b)=>b.version-a.version).slice(0,limit),
   create:async(p,v)=>{assert.ok(!readOnly&&!next.has(p));seen.push(p);next.set(p,v);},
   replace:async(p,v)=>{assert.ok(!readOnly&&next.has(p));seen.push(p);next.set(p,v);}
  };
  if(retryHook){assert.equal(readOnly,true);const hook=retryHook;retryHook=null;await work(port);hook();return await work(port);}
  const out=await work(port);
  if(!readOnly){state.clear();for(const [p,v] of next)state.set(p,v);}return out;
 }});
 return {service,state,tokens,seen,admin,founder,other,owner,foreign,setClock:v=>{clockNow=new Date(v);},retry:fn=>{retryHook=fn;},verificationCount:()=>verificationCount};
}
test('production-shaped contract uses same workflow, explicit scoped grants and proposed collections only',async()=>{
 const f=fixture(),s=f.service,d=drafts[0],e=evidenceByArticle[d.slug];
 const a=await s.session(f.admin.uid);assert.equal(a.role,'platform-admin');assert.ok(a.founders.some(x=>x.id===f.founder.personId));
 await assert.rejects(s.session(f.owner.uid));await assert.rejects(s.session(f.foreign.uid));
 const ac={token:f.admin.uid,sessionKey:a.sessionKey},fc={token:f.founder.uid,sessionKey:(await s.session(f.founder.uid)).sessionKey},oc={token:f.other.uid,sessionKey:(await s.session(f.other.uid)).sessionKey};
 const created=await s.adminCreate(ac,{title:d.title,slug:'contract-fixture',topic:d.topic,founderId:f.founder.personId});
 const command=(row,action,extra={})=>s.adminCommand(ac,{articleId:row.articleId,expectedVersion:row.version,action,...extra});
 const edited=await command(created,'save-draft',{patch:{title:d.title,summary:d.summary,sections:d.sections},evidence:e,examScope:{mode:'evergreen',year:null,factIds:[]}});
 const reviewed=await command(edited,'submit',{confirmEvidence:true});
 await assert.rejects(s.detail(oc,reviewed.articleId));await assert.rejects(s.adminDetail(fc,reviewed.articleId));
 const decision={articleId:reviewed.articleId,expectedVersion:reviewed.version,decision:'approve',confirmAttribution:true};
 await assert.rejects(s.decide(oc,decision));
 const approved=await s.decide(fc,decision);
 await assert.rejects(s.decide(fc,decision));
 const ready=await command(approved,'prepare-release');
 const report=await s.publicationReview(ac);
 assert.equal(report.articleCount,1);assert.equal(report.productionAuthorized,false);assert.equal(report.articles[0].articleId,ready.articleId);
 assert.ok(f.state.has(C.articles+'/'+ready.articleId));assert.ok(f.seen.every(p=>!Object.values(reviewCollections).some(c=>p.startsWith(c+'/'))&&!p.startsWith('admissionsAdministrationGrants/')));
 assert.ok([...f.state.keys()].some(p=>p.startsWith(C.revisions+'/')));
 const [auditPath,audit]=[...f.state].find(([p,v])=>p.startsWith(C.audit+'/')&&v.articleId===ready.articleId&&v.decision==='approve');
 f.state.delete(auditPath);await assert.rejects(s.publicationReview(ac));f.state.set(auditPath,audit);assert.equal((await s.publicationReview(ac)).articleCount,1);
});
test('current scope/partnership required on every transaction; invalid audience, revoked grant and changed scope rejected',async()=>{
 const f=fixture(),s=f.service,token=f.tokens.get(f.admin.uid),marker=f.state.get(proposedScopePath),partner=f.state.get('schoolPartnerships/'+partnershipId);
 const first=await s.session(f.admin.uid);
 marker.revision++;await assert.rejects(s.session(f.admin.uid));f.state.get(editorialActivationPath).scopeDigest=scopeBindingDigest(marker);assert.notEqual((await s.session(f.admin.uid)).sessionKey,first.sessionKey);
 for(const [obj,key,bad] of [[marker,'status','revoked'],[marker,'permission','owner-session'],[marker,'institutionOrganisationId',platformId],[marker,'effectiveEndAt',start],[partner,'status','inactive'],[partner,'providerOrganisationId',organisationId],[partner,'effectiveEndAt',start],[token,'aud','demo-edx-admissions-dal'],[token,'email_verified',false],[f.state.get(C.grants+'/'+founderGrantKey(f.admin.uid)),'status','revoked']]){
  const old=obj[key];obj[key]=bad;await assert.rejects(s.session(f.admin.uid));obj[key]=old;
 }
 f.state.delete(proposedScopePath);await assert.rejects(s.session(f.admin.uid));
 assert.throws(()=>createFounderQueueService({projectId:project,verifyToken:()=>{},transaction:()=>{}}));
});
test('physical port never permits arbitrary writes or grant/profile provisioning',async()=>{
 const paths=[],physical={read:async p=>paths.push(p),queue:async(c)=>paths.push(c),profiles:async()=>[],history:async()=>[],create:async p=>paths.push(p),replace:async p=>paths.push(p)};
 const repo=productionEditorialRepository(physical);
 await repo.read(reviewCollections.grants+'/'+founderGrantKey('fixture'));
 await repo.create(reviewCollections.audit+'/'+id(8),{});
 for(const p of ['people/'+id(8),reviewCollections.grants+'/'+id(8),reviewCollections.profiles+'/'+id(8),C.articles+'/'+id(8),'config/admissions-editorial-scope-v1'])assert.throws(()=>repo.create(p,{}));
 assert.throws(()=>repo.replace(reviewCollections.revisions+'/'+id(8),{}));assert.throws(()=>repo.read('admissionsAdministrationGrants/'+id(8)));
 assert.deepEqual(paths,[C.grants+'/'+founderGrantKey('fixture'),C.audit+'/'+id(8)]);
});
test('HTTP contract is bounded, same-origin, bearer only and excludes publishing, login and synthetic metrics',async()=>{
 const f=fixture(),dispatch=createEditorialContractDispatcher(f.service),req={method:'POST',origin:editorialOrigin,path:editorialPrefix+'session',authorization:'Bearer '+f.admin.uid,contentType:'application/json',rawBody:Buffer.from('{}')};
 const ok=await dispatch(req);assert.equal(ok.status,200);assert.equal(ok.body.role,'platform-admin');assert.equal(ok.headers['Cache-Control'],'no-store');assert.match(ok.headers['X-Robots-Tag'],/noindex/);
 for(const [change,status] of [[{method:'GET'},403],[{origin:'https://evil.example'},403],[{authorization:''},401],[{authorization:'Bearer invalid'},401],[{contentType:'text/plain'},400],[{contentEncoding:'gzip'},400],[{rawBody:Buffer.alloc(650001)},400],[{rawBody:Buffer.from('{"role":"founder"}')},400],[{path:editorialPrefix+'login'},404],[{path:editorialPrefix+'publish'},404],[{path:editorialPrefix+'readership-rehearsal'},404],[{path:editorialPrefix+'session?x=1'},404],[{path:'/surya/api/session'},403],[{authorization:'Bearer '+f.owner.uid},403]])assert.equal((await dispatch({...req,...change})).status,status);
 const invalid=await dispatch({...req,sessionKey:ok.body.sessionKey,path:editorialPrefix+'admin-detail',rawBody:Buffer.from(JSON.stringify({articleId:id(100)}))});assert.deepEqual(invalid.body,{error:'Operation unavailable'});
});

test('activation epoch and session binding reject previous credentials; new authentication succeeds',async()=>{
 const f=fixture(),s=f.service,token=f.admin.uid,a=await s.session(token),c={token,sessionKey:a.sessionKey};
 assert.equal((await s.publicationReview(c)).articleCount,0);await assert.rejects(s.publicationReview(token),/Sign in again/);
 const activation=f.state.get(editorialActivationPath);activation.status='disabled';activation.revision++;await assert.rejects(s.publicationReview(c));
 activation.status='active';activation.revision++;activation.effectiveStartAt='2026-12-03T12:00:01.000Z';f.setClock('2026-12-03T12:00:02.000Z');
 await assert.rejects(s.session(token),/Sign in again/);await assert.rejects(s.publicationReview(c),/Sign in again/);
 f.tokens.get(token).auth_time=Date.parse('2026-12-03T12:00:02.000Z')/1000;
 const fresh=await s.session(token);assert.notEqual(fresh.sessionKey,a.sessionKey);
 await assert.rejects(s.publicationReview(c),/Sign in again/);assert.equal((await s.publicationReview({token,sessionKey:fresh.sessionKey})).articleCount,0);
 const dispatch=createEditorialContractDispatcher(s),req={method:'POST',origin:editorialOrigin,path:editorialPrefix+'publication-review',authorization:'Bearer '+token,contentType:'application/json',rawBody:Buffer.from('{}')};
 assert.equal((await dispatch(req)).status,401);assert.equal((await dispatch({...req,sessionKey:a.sessionKey})).status,401);assert.equal((await dispatch({...req,sessionKey:fresh.sessionKey})).status,200);
});
test('transaction retry rechecks revocation and elapsed authentication age',async()=>{
 const f=fixture(),s=f.service,c={token:f.admin.uid,sessionKey:(await s.session(f.admin.uid)).sessionKey};
 const count=f.verificationCount();f.retry(()=>f.setClock('2026-12-03T12:15:01.000Z'));await assert.rejects(s.publicationReview(c),/Sign in again/);assert.equal(f.verificationCount(),count+2);
 f.setClock(now);f.retry(()=>f.tokens.delete(f.admin.uid));await assert.rejects(s.publicationReview(c),/Sign in again/);
});
test('revoked founder profile blocks workspace, login grant and attribution remain distinct',async()=>{
 const f=fixture(),s=f.service,c={token:f.founder.uid,sessionKey:(await s.session(f.founder.uid)).sessionKey};
 const profile=f.state.get(C.profiles+'/'+f.founder.personId);profile.status='revoked';await assert.rejects(s.session(f.founder.uid));await assert.rejects(s.list(c,{limit:20,after:null}));
 assert.ok(!(await s.session(f.admin.uid)).founders.some(x=>x.id===f.founder.personId));
 profile.status='active';f.state.get(C.grants+'/'+founderGrantKey(f.founder.uid)).status='revoked';await assert.rejects(s.session(f.founder.uid));
 assert.ok((await s.session(f.admin.uid)).founders.some(x=>x.id===f.founder.personId));
});

test('production transport shares actionable validation, conflict and uncertain-outcome error policy without backend leakage',async()=>{
 const f=fixture(),s=f.service,d=drafts[0],e=evidenceByArticle[d.slug],dispatch=createEditorialContractDispatcher(s);
 const a=await s.session(f.admin.uid),credential={token:f.admin.uid,sessionKey:a.sessionKey};
 const row=await s.adminCreate(credential,{title:d.title,slug:'validation-fixture',topic:d.topic,founderId:f.founder.personId});
 const req={method:'POST',origin:editorialOrigin,path:editorialPrefix+'admin-command',authorization:'Bearer '+f.admin.uid,sessionKey:a.sessionKey,contentType:'application/json',rawBody:Buffer.from(JSON.stringify({articleId:row.articleId,expectedVersion:row.version,action:'submit',confirmEvidence:true}))};
 const invalid=await dispatch(req);assert.equal(invalid.status,422);assert.equal(invalid.body.code,'VALIDATION');assert.match(invalid.body.error,/title, summary and article sections/);
 const stale=await dispatch({...req,rawBody:Buffer.from(JSON.stringify({articleId:row.articleId,expectedVersion:1,action:'submit',confirmEvidence:true}))});assert.equal(stale.status,409);
 assert.equal((await s.adminDetail(credential,row.articleId)).version,row.version);
});

test('authenticated Telugu revision storage, founder review, immutable candidate and stale source rejection',async()=>{
 const f=fixture(),s=f.service,d=drafts[0],e=evidenceByArticle[d.slug];
 const ac={token:f.admin.uid,sessionKey:(await s.session(f.admin.uid)).sessionKey},fc={token:f.founder.uid,sessionKey:(await s.session(f.founder.uid)).sessionKey},oc={token:f.other.uid,sessionKey:(await s.session(f.other.uid)).sessionKey};
 const c=await s.adminCreate(ac,{title:d.title,slug:'translation-fixture',topic:d.topic,founderId:f.founder.personId});
 const cmd=(row,action,extra={})=>s.adminCommand(ac,{articleId:row.articleId,expectedVersion:row.version,action,...extra});
 const edited=await cmd(c,'save-draft',{patch:{title:d.title,summary:d.summary,sections:d.sections},evidence:e,examScope:{mode:'evergreen',year:null,factIds:[]}});
 const reviewed=await cmd(edited,'submit',{confirmEvidence:true}),approved=await s.decide(fc,{articleId:c.articleId,expectedVersion:reviewed.version,decision:'approve',confirmAttribution:true}),ready=await cmd(approved,'prepare-release');
 const {sampleTranslation}=await import('../scripts/admissions-dal10-regional.mjs');
 const view=(await s.adminDetail(ac,c.articleId)).translation;
 assert.equal(view.version,0);assert.equal(view.status,'not-started');
 const content={...sampleTranslation,sections:d.sections.map((_,i)=>sampleTranslation.sections[i%sampleTranslation.sections.length]),questions:e.questions.map((_,i)=>sampleTranslation.questions[i%sampleTranslation.questions.length]),resources:[]};
 const tc=(credential,role,v,action,extra={})=>s.translationCommand(credential,{articleId:c.articleId,expectedVersion:ready.version,expectedTranslationVersion:v,action,...extra},role);
 const saved=await tc(ac,'platform-admin',0,'save',{content});assert.equal(saved.translationVersion,1);
 await assert.rejects(tc(ac,'platform-admin',0,'save',{content}));
 const submitted=await tc(ac,'platform-admin',1,'submit',{confirmMeaning:true});
 assert.equal((await s.translationList(fc)).items.length,1);assert.equal((await s.translationList(oc)).items.length,0);
 await assert.rejects(s.translationDetail(oc,c.articleId));await assert.rejects(tc(ac,'founder',2,'approve',{confirmMeaning:true,confirmAttribution:true}));
 const accepted=await tc(fc,'founder',2,'approve',{confirmMeaning:true,confirmAttribution:true});assert.equal(accepted.translationVersion,3);
 const plan=await s.publicationReview(ac);assert.equal(plan.translationCount,1);assert.equal(plan.productionAuthorized,false);assert.ok(plan.routes.includes('/sri-raama/insights/te/'+d.topic+'/translation-fixture/'));
 const revisions=[...f.state].filter(([p,v])=>p.startsWith(C.revisions+'/')&&v.kind==='translation-te-IN');assert.equal(revisions.length,3);
 const [p,v]=revisions.find(([,v])=>v.translationVersion===2);f.state.delete(p);await assert.rejects(s.publicationReview(ac));f.state.set(p,v);
 const changed=await cmd(ready,'save-draft',{patch:{title:'Changed source',summary:d.summary,sections:d.sections},evidence:e,examScope:{mode:'evergreen',year:null,factIds:[]}});
 assert.equal((await s.adminDetail(ac,c.articleId)).translation.status,'stale');assert.equal((await s.publicationReview(ac)).translationCount,0);
 await assert.rejects(tc(fc,'founder',3,'approve',{confirmMeaning:true,confirmAttribution:true}));
});
