// Dedicated canonical review portal. Never export to a cloud function.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {createHash,timingSafeEqual} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {openStaffEmulator,assertEmulatorEnvironment} from './staff-service.mjs';
import {createCanonicalStaffService} from './canonical-staff-service.mjs';
const origin='http://127.0.0.1:4178';
const assets={'/surya/crm/':['crm-portal.html','text/html'],'/surya/crm.js':['crm-portal.js','text/javascript'],'/surya/crm.css':['crm-portal.css','text/css'],'/surya/academic/':['academic-portal.html','text/html'],'/surya/academic.js':['academic-portal.js','text/javascript'],'/surya/academic.css':['academic-portal.css','text/css'],'/surya/institutions/':['institution-portal.html','text/html'],'/surya/institution.js':['institution-portal.js','text/javascript'],'/surya/institution.css':['institution-portal.css','text/css'],'/surya/':['canonical-portal.html','text/html'],'/surya/portal.css':['portal.css','text/css'],'/surya/canonical.css':['canonical-portal.css','text/css'],'/surya/canonical.js':['canonical-portal.js','text/javascript']};
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",'Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
const send=(res,status,obj)=>{res.writeHead(status,{...headers,'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj));};
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const emailOk=x=>typeof x==='string'&&/^sample-[a-z0-9-]{1,80}@example\.invalid$/.test(x);
const hash=x=>createHash('sha256').update(x).digest();
export function createCanonicalReviewMailbox(key){
 assertEmulatorEnvironment();
 if(typeof key!=='string'||key.length<20||key.length>128)throw Error('Separate fictional lab key required');
 const digest=hash(key),messages=new Map();
 const prune=()=>{for(const [e,m] of messages)if(m.expiresAt<=Date.now())messages.delete(e);};
 return Object.freeze({
  async deliverInvitation(m){assertEmulatorEnvironment();prune();if(!emailOk(m.email)||(!messages.has(m.email)&&messages.size>=25))throw Error('Mailbox unavailable');messages.set(m.email,{...m});},
  async accept(input,prove){assertEmulatorEnvironment();prune();if(!exact(input,['email','mailboxKey'])||!emailOk(input.email)||typeof input.mailboxKey!=='string'||input.mailboxKey.length>128||!timingSafeEqual(hash(input.mailboxKey),digest))throw Error('Mailbox unavailable');const m=messages.get(input.email);if(!m)throw Error('Mailbox unavailable');const r=await prove({personId:m.personId,secret:m.secret});if(messages.get(input.email)===m)messages.delete(input.email);return {state:r.state,productionAuthorized:false};}
 });
}
const operations=Object.freeze({'crm-campus-preferences':'crmCampusPreferences',"crm-context":"crmWorkspaceContext","crm-board":"crmBoardPage","crm-list":"crmOverview","crm-detail":"crmRecordDetail","crm-intake":"receiveChannelReviewInquiry","crm-duplicates":"findReviewDuplicateCandidates","crm-profile":"prospectReviewProfile","crm-qualify":"reviewLeadQualification","crm-reopen":"reopenReviewLead","crm-case":"openReviewAdmissionCase","crm-pipeline":"pipelineOverview","crm-assign":"assignReviewCase","crm-schedule":"scheduleReviewTask","crm-reschedule":"rescheduleReviewTask","crm-complete":"completeReviewTask","crm-transition":"transitionReviewCase","crm-guidance":"guidanceOverview","crm-recommend":"recordReviewRecommendation","crm-visit":"requestReviewVisit","crm-resolve-visit":"resolveReviewVisit","crm-readiness":"markReviewApplicationReadiness","crm-application-detail":"applicationDraftOverview","crm-application-create":"createReviewApplicationDraft","crm-application-revise":"reviseReviewApplication","crm-application-history":"applicationHistoryOverview",'academic-context':'academicWorkspaceContext','academic-list':'academicCatalogueOverview','academic-create':'createAcademicDraft','academic-review':'reviewAcademicDraft','planning-list':'planningOverview','planning-create':'createPlanningDraft','planning-review':'reviewPlanningDraft','planning-campuses':'planningCampusReferences','commercial-list':'commercialOverview','commercial-create':'createCommercialDraft','commercial-review':'reviewCommercialDraft','institution-context':'institutionWorkspaceContext','institution-list':'onboardingOverview','institution-onboard':'onboardReviewInstitution','institution-lifecycle':'reviewInstitutionLifecycle','campus-list':'institutionOverview','campus-create':'createReviewCampus','campus-lifecycle':'campusLifecycle','partnership-list':'partnershipOverview','partnership-propose':'proposePartnership',list:'workspaceList',profile:'workspaceProfile',audit:'workspaceAudit',reserve:'reserveStaff',recover:'recoverStaff',cancel:'cancelUnclaimedProvisioning',rename:'rename',issue:'issueCanonicalInvitation',review:'reviewLifecycle',activate:'startActivation','recover-enable':'recoverActivation',revoke:'revokeCanonicalAccess','recover-revoke':'recoverRevocation',reconcile:'reconcileStaff',retain:'retainStaff',responsibility:'responsibilityPreview'});
async function readBody(req){if(req.headers['content-type']!=='application/json'||req.headers['content-encoding'])throw Error('Invalid request');let n=0;const chunks=[];for await(const chunk of req){n+=chunk.length;if(n>4096)throw Error('Too large');chunks.push(chunk);}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}
export function createCanonicalPortalServer(service,{mailbox=null}={}){
 assertEmulatorEnvironment();let inflight=0,window=Date.now(),login=0,accept=0;
 const server=createServer(async(req,res)=>{
  try{
   assertEmulatorEnvironment();
   if(req.headers.host!=='127.0.0.1:4178'||req.socket.remoteAddress!=='127.0.0.1')return send(res,403,{error:'Request denied'});
   if(req.method==='GET'&&Object.hasOwn(assets,req.url)){const [file,type]=assets[req.url];const bytes=await readFile(new URL(file,import.meta.url));res.writeHead(200,{...headers,'Content-Type':type+'; charset=utf-8'});return res.end(bytes);}
   const path=req.url?.startsWith('/surya/api/')?req.url.slice('/surya/api/'.length):'';
   if(req.method!=='POST'||!(['login','accept'].includes(path)||Object.hasOwn(operations,path)))return send(res,404,{error:'Not found'});
   if(req.headers.origin!==origin)return send(res,403,{error:'Request denied'});
   if(inflight>=8)return send(res,429,{error:'Try again later'});
   inflight++;
   try{
    const input=await readBody(req);
    if(Date.now()-window>=60000){window=Date.now();login=accept=0;}
    if(path==='login'){
     if(++login>12)return send(res,429,{error:'Try again later'});
     if(!exact(input,['email','password'])||!emailOk(input.email)||typeof input.password!=='string'||input.password.length<12||input.password.length>128)throw Error('Denied');
     const r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...input,returnSecureToken:true}),signal:AbortSignal.timeout(10000)});
     if(!r.ok)throw Error('Denied');
     const {idToken}=await r.json();await service.workspaceSession(idToken);return send(res,200,{token:idToken,productionAuthorized:false});
    }
    if(path==='accept'){if(++accept>12)return send(res,429,{error:'Try again later'});if(!mailbox)throw Error('Denied');return send(res,200,await mailbox.accept(input,x=>service.proveCanonicalInvitation(x)));}
    const m=/^Bearer ([^\s]{1,8192})$/.exec(req.headers.authorization??'');if(!m)throw Error('Denied');
    return send(res,200,await service[operations[path]](m[1],input));
   }catch{return send(res,403,{error:'Operation unavailable. Refresh the current state before choosing a recovery action.'});}
   finally{inflight--;}
  }catch{if(!res.headersSent)send(res,400,{error:'Request unavailable'});else res.end();}
 });
 server.requestTimeout=15000;server.headersTimeout=10000;return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const env=openStaffEmulator();
 const mailbox=process.env.ADMISSIONS_DEMO_MAILBOX_KEY?createCanonicalReviewMailbox(process.env.ADMISSIONS_DEMO_MAILBOX_KEY):null;
 // Explicit opt-in is for isolated synthetic provider review only, never real verification.
 const svc=createCanonicalStaffService({...env,deliverInvitation:mailbox?.deliverInvitation??null,enableActivationReview:process.env.ADMISSIONS_DEMO_ACTIVATION==='1'});
 const server=createCanonicalPortalServer(svc,{mailbox});
 server.listen(4178,'127.0.0.1',()=>console.log('Canonical emulator-only workspace: '+origin+'/surya/'));
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(async()=>{await env.close();process.exit(0);}));
}
