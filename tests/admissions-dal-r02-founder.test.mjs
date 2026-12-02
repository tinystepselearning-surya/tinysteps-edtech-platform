import test from 'node:test';
import assert from 'node:assert/strict';
import {createFounderQueueService,collections,founderGrantKey,reviewProject,EditorialAuthenticationRequired} from '../infrastructure/admissions/emulator/editorial-founder-service.mjs';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {createEditorialRecord,transition} from '../scripts/admissions-dal05-workflow.mjs';
const now=new Date('2026-12-02T12:00:00.000Z'),date='2026-12-02',start='2026-12-01T00:00:00.000Z';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const tenantId=id(1),organisationId=id(2),personId=id(3),authIdentityId=id(4),organisationMembershipId=id(5),tenantMembershipId=id(6),articleId=id(7),otherId=id(8),uid='synthetic-founder';
const scope={tenantId,organisationId},g={...scope,personId,authIdentityId,organisationMembershipId,tenantMembershipId,role:'founder',status:'active',revision:1,effectiveStartAt:start,effectiveEndAt:null};
function reviewed(authorId=personId){
 let r=createEditorialRecord(drafts[0],evidenceByArticle[drafts[0].slug]);const go=(action,role,extra={})=>r=transition(r,{action,...extra},{id:'fixture-'+role,role},{expectedVersion:r.version,asOf:date});
 go('assign-author','platform-admin',{author:{id:authorId,name:'Synthetic author',designation:'Fixture',bio:'Fixture',slug:'fixture',approved:true,approvedAt:date}});go('submit','platform-admin',{note:'Checked',confirmEvidence:true});return r;
}
function setup(){
 const state=new Map(),grantPath=collections.grants+'/'+founderGrantKey(uid),p=collections.articles+'/'+articleId;
 const add=(path,value)=>state.set(path,value);
 add(grantPath,structuredClone(g));add('tenants/'+tenantId,{tenantId,status:'active'});add('organisations/'+organisationId,{...scope,status:'active'});add('people/'+personId,{personId,kind:'adult',status:'active'});
 add('authIdentities/'+authIdentityId,{authIdentityId,personId,provider:'firebase',providerSubject:uid,status:'active'});
 add('organisationMemberships/'+organisationMembershipId,{organisationMembershipId,personId,organisationId,role:'member',status:'active',effectiveStartAt:start,effectiveEndAt:null});
 add('tenantMemberships/'+tenantMembershipId,{tenantMembershipId,personId,tenantId,status:'active',effectiveStartAt:start,effectiveEndAt:null});
 add(p,{articleId,...scope,assignedFounderId:personId,status:'reviewed',record:reviewed()});
 add(collections.profiles+'/'+personId,{...scope,personId,status:'active',organisationMembershipId,tenantMembershipId,author:structuredClone(state.get(p).record.author)});
 add(collections.articles+'/'+otherId,{articleId:otherId,tenantId,organisationId:id(9),assignedFounderId:id(10),status:'reviewed',record:reviewed(id(10))});
 const token={uid,aud:reviewProject,email_verified:true,firebase:{sign_in_provider:'password'},auth_time:Math.floor(now.getTime()/1000)};
 const service=createFounderQueueService({projectId:reviewProject,clock:()=>now,verifyToken:async(t,revoked)=>{assert.equal(revoked,true);if(t!=='valid')throw Error('invalid');return token;},transaction:async(work,{readOnly})=>{
  const next=new Map([...state].map(([k,v])=>[k,structuredClone(v)]));
  const r=await work({read:async k=>next.get(k),queue:async({limit,...filter})=>[...next.entries()].filter(([k,v])=>k.startsWith(collections.articles+'/')&&Object.entries(filter).every(([f,val])=>v[f]===val)).map(([,v])=>v).slice(0,limit),create:async(k,v)=>{assert.ok(!readOnly&&!next.has(k));next.set(k,v);},replace:async(k,v)=>{assert.ok(!readOnly);next.set(k,v);}});
  if(!readOnly){state.clear();for(const [k,v] of next)state.set(k,v);}return r;
 }});
 return {state,service,p,grantPath,token};
}
test('founder sees only assigned reviewed article; cannot view or decide another institution or impersonate role',async()=>{
 const {service,state,grantPath}=setup(),q=await service.list('valid');
 assert.equal(q.role,'founder');assert.equal(q.items.length,1);assert.equal(q.items[0].articleId,articleId);
 assert.equal((await service.detail('valid',articleId)).review.note,'Checked');
 await assert.rejects(service.detail('valid',otherId));await assert.rejects(service.decide('valid',{articleId:otherId,expectedVersion:4,decision:'approve',confirmAttribution:true}));
 await assert.rejects(service.decide('valid',{articleId,expectedVersion:4,decision:'approve',confirmAttribution:true,role:'owner'}));
 state.get(grantPath).status='revoked';await assert.rejects(service.list('valid'));await assert.rejects(service.detail('valid',articleId));
});
test('approval is exact revision, removes pending queue item and atomically appends audit',async()=>{
 const {service,state,p}=setup(),version=state.get(p).record.version;
 await assert.rejects(service.decide('valid',{articleId,expectedVersion:version-1,decision:'approve',confirmAttribution:true}));
 await assert.rejects(service.decide('valid',{articleId,expectedVersion:version,decision:'approve',confirmAttribution:false}));
 const r=await service.decide('valid',{articleId,expectedVersion:version,decision:'approve',confirmAttribution:true});
 assert.equal(r.status,'approved');assert.equal(state.get(p).record.approval.actorId,personId);
 assert.equal((await service.list('valid')).items.length,0);
 const audit=[...state.entries()].filter(([k])=>k.startsWith(collections.audit+'/'));assert.equal(audit.length,1);assert.equal(audit[0][1].actorPersonId,personId);
 await assert.rejects(service.decide('valid',{articleId,expectedVersion:version,decision:'approve',confirmAttribution:true}));assert.equal(state.get(p).record.status,'approved');
});
test('return with feedback clears review and does not publish; inactive membership, expired token and wrong project rejected',async()=>{
 const {service,state,p,token}=setup(),version=state.get(p).record.version;
 await assert.rejects(service.decide('valid',{articleId,expectedVersion:version,decision:'return',note:' '}));
 const r=await service.decide('valid',{articleId,expectedVersion:version,decision:'return',note:'Clarify examples'});
 assert.equal(r.status,'changes-requested');assert.equal(state.get(p).record.review,null);assert.equal(state.get(p).record.release,null);assert.equal(state.get(p).record.audit.at(-1).note,'Clarify examples');
 state.get('organisationMemberships/'+organisationMembershipId).status='inactive';await assert.rejects(service.list('valid'));
 const fresh=setup();fresh.token.auth_time-=901;await assert.rejects(fresh.service.list('valid'));await assert.rejects(service.list('bad'));
 assert.throws(()=>createFounderQueueService({projectId:'tiny-steps-admissions',verifyToken:()=>{},transaction:()=>{}}));
});
test('platform admin cannot substitute for founder; different founder cannot approve',()=>{
 const r=reviewed(),c={action:'approve',confirmAttribution:true};
 for(const actor of [{id:personId,role:'platform-admin'},{id:id(20),role:'founder'}])assert.throws(()=>transition(r,c,actor,{expectedVersion:r.version,asOf:date}));
});

test('direct approval requires current founder profile and exact attributed revision',async()=>{
 const {service,state,p}=setup(),path=collections.profiles+'/'+personId,v=state.get(p).record.version;
 const command={articleId,expectedVersion:v,decision:'approve',confirmAttribution:true};
 const original=structuredClone(state.get(path));
 state.get(path).status='revoked';await assert.rejects(service.decide('valid',command));
 state.set(path,structuredClone(original));state.get(path).author.bio='Changed biography';await assert.rejects(service.decide('valid',command));
 state.set(path,structuredClone(original));state.get('organisationMemberships/'+organisationMembershipId).effectiveStartAt='2026-12-02T23:59:59.000Z';await assert.rejects(service.decide('valid',command));
 state.get('organisationMemberships/'+organisationMembershipId).effectiveStartAt=start;
 assert.equal(state.get(p).record.version,v);
 assert.equal((await service.decide('valid',command)).status,'approved');
});

test('session binding is stable across recent reauthentication but changes when grant revision changes',async()=>{
 const {service,state,grantPath,token}=setup();
 const original=await service.session('valid');
 assert.match(original.sessionKey,/^[a-f0-9]{64}$/);assert.equal(original.expiresAt,(token.auth_time+901)*1000);
 assert.ok(original.examFacts.some(x=>x.id==='jee-advanced-2027-exam-date'&&x.usable));
 token.auth_time-=30;const recent=await service.session('valid');assert.equal(recent.sessionKey,original.sessionKey);assert.notEqual(recent.expiresAt,original.expiresAt);
 state.get(grantPath).revision++;assert.notEqual((await service.session('valid')).sessionKey,original.sessionKey);
 token.auth_time-=901;await assert.rejects(service.session('valid'),EditorialAuthenticationRequired);
});
