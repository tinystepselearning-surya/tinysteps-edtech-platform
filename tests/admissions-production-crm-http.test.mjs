import test from 'node:test';
import assert from 'node:assert/strict';
import {createProductionCrmHandler,productionCrmRoutes} from '../infrastructure/admissions/owner-portal/functions/crm-production-http.mjs';
import {createCrmRuntime} from '../infrastructure/admissions/owner-portal/functions/crm-production-runtime.mjs';
import {origin,project} from '../infrastructure/admissions/owner-portal/functions/owner-session.mjs';
const prefix='/surya/api/crm-production/',idToken='aaa.bbb.ccc',sessionCookie='ddd.eee.fff',now=Date.UTC(2026,11,3);
function fixture(physicalSessionService=null){
 let revoked=false,issued=0,deliveries=0,uncertain=false,authTime=now/1000;
 const auth={
  async verifyIdToken(token,check){assert.equal(token,idToken);assert.equal(check,true);return {aud:project,auth_time:authTime};},
  async createSessionCookie(token,opts){assert.equal(token,idToken);assert.deepEqual(opts,{expiresIn:1800000});issued++;return sessionCookie;},
  async verifySessionCookie(token,check){assert.equal(token,sessionCookie);assert.equal(check,true);if(revoked)throw Error('Revoked');return {aud:project,uid:'owner'};},
  async revokeRefreshTokens(uid){assert.equal(uid,'owner');revoked=true;}
 };
 const context={bindingRevision:1,scope:{channel:'online'},programmes:['neet-ug']};
 const idTokenService={async context(t,v){assert.equal(t,idToken);assert.deepEqual(v,{});return context;}};
 const sessionService={
  async context(t,v){await auth.verifySessionCookie(t,true);assert.deepEqual(v,{});return context;},
  async openCase(t,v){await auth.verifySessionCookie(t,true);return {status:'opened',leadId:v.leadId};},
  async getCase(t,v){await auth.verifySessionCookie(t,true);return {status:'opened',admissionCaseId:v.admissionCaseId};},
  async listFollowUps(t){await auth.verifySessionCookie(t,true);return {records:[],pageOnly:true};},
  async listInbox(t){await auth.verifySessionCookie(t,true);return {records:[],pageOnly:true};},
  async listLeadHistory(t){await auth.verifySessionCookie(t,true);return {records:[],pageOnly:true};},
  async getLeadContact(t){await auth.verifySessionCookie(t,true);return {callbackRequested:true};},
  async getLead(t,v){await auth.verifySessionCookie(t,true);return {leadId:v.leadId,workflow:{bucket:'new',revision:0}};},
  async updateWorkflow(t,v){await auth.verifySessionCookie(t,true);if(v.bucket==='reject'){const e=Error('Rejected');e.code='CRM_COMMAND_REJECTED';throw e;}if(uncertain)throw Error('Uncertain');return {leadId:v.leadId,bucket:v.bucket,revision:1};},
  async qualify(t,v){await auth.verifySessionCookie(t,true);if(uncertain)throw Error('Uncertain');return {leadId:v.leadId,status:'qualified',revision:2};},
  async listLeads(t,v){await auth.verifySessionCookie(t,true);return {records:[],status:v.status,pageOnly:true};},
  async inspect(t,v){await auth.verifySessionCookie(t,true);return {sourceRequestId:v.sourceRequestId,deliveryState:'pending'};},
  async deliver(t,v){await auth.verifySessionCookie(t,true);deliveries++;if(uncertain)throw Error('Uncertain');return {leadId:'fictional-lead',replayed:false};}
 };
 const handler=createProductionCrmHandler({enabled:true,auth,idTokenService,sessionService,physicalSessionService,csrfSecret:'s'.repeat(32),now:()=>now});
 return {handler,auth,context,state:()=>({revoked,issued,deliveries}),stale:()=>{authTime-=301;},uncertain:()=>{uncertain=true;}};
}
async function call(handler,op,input={},opts={}){
 const headers={'origin':origin,'content-type':'application/json',...opts.headers};
 const path=prefix+op;
 const req={method:opts.method??'POST',path,originalUrl:opts.query?path+'?x=1':path,rawBody:opts.rawBody??Buffer.from(JSON.stringify(input)),get:k=>headers[k.toLowerCase()]};
 const out={headers:{}};
 const res={set(k,v){if(typeof k==='object')Object.assign(out.headers,k);else out.headers[k]=v;return this;},status(n){out.status=n;return this;},json(v){out.body=v;return this;}};
 await handler(req,res);return out;
}
test('production session uses fresh verified Firebase identity, secure forwarded cookie and CSRF',async()=>{
 const f=fixture(),r=await call(f.handler,'login',{idToken});
 assert.equal(r.status,200);assert.deepEqual(r.body.context,f.context);
 assert.match(r.body.csrf,/^[a-f0-9]{64}$/);assert.equal(Object.hasOwn(r.body,'token'),false);
 assert.equal(r.headers['Set-Cookie'],'__session='+sessionCookie+'; Path=/surya/; HttpOnly; Secure; SameSite=Strict; Max-Age=1800');
 assert.equal(r.headers['Cache-Control'],'private, no-store');
 const headers={cookie:'__session='+sessionCookie,'x-crm-csrf':r.body.csrf};
 const status=await call(f.handler,'session',{}, {headers});assert.equal(status.status,200);assert.deepEqual(status.body,r.body);
 const list=await call(f.handler,'list-online-leads',{status:'received'},{headers});assert.equal(list.status,200);assert.equal(list.body.pageOnly,true);
 const inspected=await call(f.handler,'inspect-online-source',{sourceRequestId:'fictional'},{headers});assert.equal(inspected.status,200);
 const delivered=await call(f.handler,'deliver-online-source',{sourceRequestId:'fictional'},{headers});assert.equal(delivered.status,200);
 const qualified=await call(f.handler,'qualify-online-lead',{leadId:'fictional'},{headers});assert.equal(qualified.status,200);assert.equal(qualified.body.status,'qualified');
 const opened=await call(f.handler,'open-online-case',{leadId:'fictional'},{headers});assert.equal(opened.status,200);assert.equal(opened.body.status,'opened');
 const detail=await call(f.handler,'get-online-case',{admissionCaseId:'fictional'},{headers});assert.equal(detail.status,200);
 const detailLead=await call(f.handler,'get-online-lead',{leadId:'fictional'},{headers});assert.equal(detailLead.status,200);assert.equal(detailLead.body.workflow.bucket,'new');
 const moved=await call(f.handler,'update-online-lead-workflow',{leadId:'fictional',bucket:'contacted'},{headers});assert.equal(moved.status,200);assert.equal(moved.body.bucket,'contacted');
 assert.equal((await call(f.handler,'assign-online-case',{admissionCaseId:'fictional'},{headers})).status,404);
 for(const op of ['list-online-inbox','list-online-lead-history','get-online-lead-contact','list-online-follow-ups']){assert.equal((await call(f.handler,op,{},{headers})).status,200);assert.equal((await call(f.handler,op,{},{headers:{cookie:'__session='+sessionCookie}})).status,403);}
 const logout=await call(f.handler,'logout',{}, {headers});assert.equal(logout.status,200);assert.equal(logout.body.allAdmissionsSessionsRevoked,true);assert.match(logout.headers['Set-Cookie'],/Max-Age=0$/);
 assert.equal((await call(f.handler,'session',{}, {headers})).status,401);assert.equal(f.state().revoked,true);
});
test('production handler denies cross-origin, malformed, stale and unprotected requests without mutation',async()=>{
 const f=fixture();
 assert.equal(productionCrmRoutes.length,29);
 assert.equal((await call(f.handler,'resume',{idToken})).status,503);
 assert.equal((await call(f.handler,'login',{idToken},{headers:{origin:'https://other.invalid'}})).status,403);
 assert.equal((await call(f.handler,'login',{idToken},{method:'GET'})).status,405);
 assert.equal((await call(f.handler,'login',{idToken},{query:true})).status,404);
 assert.equal((await call(f.handler,'publish',{})).status,404);
 assert.equal((await call(f.handler,'login',{idToken},{headers:{'content-encoding':'gzip'}})).status,415);
 assert.equal((await call(f.handler,'login',{idToken},{rawBody:Buffer.alloc(8193)})).status,413);
 assert.equal((await call(f.handler,'login',{idToken},{rawBody:Buffer.from('{')})).status,400);
 assert.equal((await call(f.handler,'login',{idToken,extra:true})).status,400);
 assert.equal((await call(f.handler,'deliver-online-source',{})).status,401);
 const login=await call(f.handler,'login',{idToken}),cookie='__session='+sessionCookie;
 assert.equal((await call(f.handler,'deliver-online-source',{},{headers:{cookie}})).status,403);
 assert.equal((await call(f.handler,'deliver-online-source',{},{headers:{cookie:cookie+'; '+cookie,'x-crm-csrf':login.body.csrf}})).status,401);
 f.stale();assert.equal((await call(f.handler,'login',{idToken})).status,403);
 assert.equal(f.state().deliveries,0);assert.equal(f.state().issued,1);
});
test('unconfirmed write outcome is not represented as a definitive failure',async()=>{
 const f=fixture(),login=await call(f.handler,'login',{idToken});f.uncertain();
 const result=await call(f.handler,'deliver-online-source',{},{headers:{cookie:'__session='+sessionCookie,'x-crm-csrf':login.body.csrf}});
 assert.equal(result.status,503);assert.deepEqual(result.body,{error:'DELIVERY_OUTCOME_UNCONFIRMED'});
 const q=await call(f.handler,'qualify-online-lead',{},{headers:{cookie:'__session='+sessionCookie,'x-crm-csrf':login.body.csrf}});assert.equal(q.status,503);assert.deepEqual(q.body,{error:'QUALIFICATION_OUTCOME_UNCONFIRMED'});
 assert.equal((await call(f.handler,'qualify-online-lead',{},{headers:{cookie:'__session='+sessionCookie}})).status,403);
 const workflow=await call(f.handler,'update-online-lead-workflow',{},{headers:{cookie:'__session='+sessionCookie,'x-crm-csrf':login.body.csrf}});assert.equal(workflow.status,503);assert.equal(workflow.body.error,'WORKFLOW_OUTCOME_UNCONFIRMED');
});
test('runtime is unavailable without exact production environment and approvals',async()=>{
 const env={GCLOUD_PROJECT:project,ADMISSIONS_CRM_ENABLED:'true',ADMISSIONS_CRM_RUNTIME_VERIFIED:'true',ADMISSIONS_CRM_BINDING_VERIFIED:'true',ADMISSIONS_CRM_PRIVACY_APPROVED:'true',ADMISSIONS_CRM_RETENTION_VERIFIED:'true',ADMISSIONS_CRM_APPROVED_REGISTRY_COMMIT:'a'.repeat(40)};
 let created=0;
 const args={auth:{app:{options:{projectId:project}}},db:{projectId:project},createIntake:()=>{created++;return {};},rateSecret:'x'.repeat(32)};
 for(const patch of [{ADMISSIONS_CRM_ENABLED:'false'},{ADMISSIONS_CRM_RUNTIME_VERIFIED:'false'},{ADMISSIONS_CRM_BINDING_VERIFIED:'false'},{ADMISSIONS_CRM_PRIVACY_APPROVED:'false'},{ADMISSIONS_CRM_RETENTION_VERIFIED:'false'},{ADMISSIONS_CRM_APPROVED_REGISTRY_COMMIT:'invalid'},{GCLOUD_PROJECT:'demo-tiny-steps-admissions'},{FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080'},{FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9099'}]){
  const handler=createCrmRuntime({...args,env:{...env,...patch}});
  assert.equal((await call(handler,'login',{idToken})).status,503);
 }
 assert.equal(created,0);
});

test('physical routes require a session, CSRF and separately configured physical service',async()=>{
 let writes=0;const f=fixture({async createPhysicalLead(t,v){assert.equal(t,sessionCookie);assert.equal(v.callbackRequested,true);writes++;return {leadId:'fictional-physical'};}});
 const l=await call(f.handler,'login',{idToken}),headers={cookie:'__session='+sessionCookie,'x-crm-csrf':l.body.csrf};
 assert.equal((await call(f.handler,'create-physical-lead',{callbackRequested:true})).status,401);
 assert.equal((await call(f.handler,'create-physical-lead',{callbackRequested:true},{headers:{cookie:headers.cookie}})).status,403);
 assert.equal((await call(f.handler,'create-physical-lead',{callbackRequested:true},{headers})).status,200);assert.equal(writes,1);
 const off=fixture(),login=await call(off.handler,'login',{idToken});
 assert.equal((await call(off.handler,'create-physical-lead',{callbackRequested:true},{headers:{cookie:headers.cookie,'x-crm-csrf':login.body.csrf}})).status,503);
});

test('explicit pre-write rejection is distinct from uncertain outcome',async()=>{
 const f=fixture(),login=await call(f.handler,'login',{idToken}),headers={cookie:'__session='+sessionCookie,'x-crm-csrf':login.body.csrf};
 const rejected=await call(f.handler,'update-online-lead-workflow',{bucket:'reject'},{headers});assert.equal(rejected.status,409);assert.deepEqual(rejected.body,{error:'COMMAND_REJECTED'});
 f.uncertain();const uncertain=await call(f.handler,'update-online-lead-workflow',{bucket:'contacted'},{headers});assert.equal(uncertain.status,503);
});


test('opt-in renewal is time-bounded, owner scoped, revocation checked and CSRF rotated',async()=>{
 const t=now,day=86400000,original=t-2*day,renewed='new.cookie.jwt';
 let authTime=original/1000,revoked=false,verifiedOwner=true,uid='owner',issued=0;
 const auth={
  async verifyIdToken(token,check){assert.equal(token,idToken);assert.equal(check,true);if(revoked)throw Error('Revoked');return {aud:project,uid,auth_time:authTime,email_verified:true,firebase:{sign_in_provider:'password'}};},
  async verifySessionCookie(token,check){assert.equal(check,true);if(revoked)throw Error('Revoked');return {aud:project,uid:'owner',auth_time:authTime,exp:Math.floor(t/1000)+1800};},
  async createSessionCookie(token,opts){assert.equal(token,idToken);assert.ok(opts.expiresIn>=300000&&opts.expiresIn<=1800000);issued++;return renewed;},
  async revokeRefreshTokens(){revoked=true;}
 };
 const context={scope:{channel:'online',organisationId:'fictional'},bindingRevision:1};
 const service={async context(){if(!verifiedOwner)throw Error('Owner denied');return context;}};
 const handler=createProductionCrmHandler({enabled:true,renewalEnabled:true,auth,idTokenService:service,sessionService:service,csrfSecret:'s'.repeat(32),now:()=>t});
 assert.equal((await call(handler,'login',{idToken})).status,403);
 const first=await call(handler,'resume',{idToken});assert.equal(first.status,200);assert.equal(first.body.renewalEnabled,true);assert.equal(first.body.sessionExpiresAt,t+1800000);assert.match(first.headers['Set-Cookie'],/HttpOnly; Secure; SameSite=Strict; Max-Age=1800$/);
 const current=await call(handler,'session',{}, {headers:{cookie:'__session='+renewed}});assert.equal(current.status,200);assert.deepEqual(current.body,first.body);
 uid='other-owner';assert.equal((await call(handler,'resume',{idToken},{headers:{cookie:'__session='+renewed}})).status,403);uid='owner';
 assert.equal((await call(handler,'resume',{idToken},{headers:{origin:'https://evil.invalid'}})).status,403);
 verifiedOwner=false;assert.equal((await call(handler,'resume',{idToken})).status,403);verifiedOwner=true;
 authTime=(t-14*day)/1000;assert.equal((await call(handler,'resume',{idToken})).status,403);authTime=original/1000;
 revoked=true;assert.equal((await call(handler,'resume',{idToken})).status,403);
 assert.equal(issued,1);
});
