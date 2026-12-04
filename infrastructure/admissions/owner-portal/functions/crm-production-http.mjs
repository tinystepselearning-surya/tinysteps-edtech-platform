// Production CRM HTTPS/session candidate. Firebase-native session cookies; no local session store.
// Exported handler is not mounted or deployed by this source change.
import {createHmac,timingSafeEqual} from 'node:crypto';
import {origin,project} from './owner-session.mjs';
const root='/surya/api/crm-production/';
const cookieName='__session',maxAge=1800,maxCookie=3800,maxBody=8192;
const jwt=x=>typeof x==='string'&&x.length<=8192&&/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){2}$/.test(x);
const exact=(o,k)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const cookieValue=(v,age=maxAge)=>cookieName+'='+v+'; Path=/surya/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age;
// Absolute reauthentication boundary; renewing never extends the original password sign-in.
export const crmRenewalWindowSeconds=14*24*60*60;
function remainingAge(claims,t){
 if(claims?.aud!==project||!Number.isSafeInteger(claims.auth_time)||!Number.isSafeInteger(t)||claims.auth_time*1000>t+5000)throw Error('Invalid authentication time');
 const seconds=Math.min(maxAge,Math.floor((claims.auth_time*1000+crmRenewalWindowSeconds*1000-t)/1000));
 if(seconds<300)throw Error('Password reauthentication required');return seconds;
}
const clearCookie=cookieName+'=; Path=/surya/; HttpOnly; Secure; SameSite=Strict; Max-Age=0';
function readCookie(value){
 if(typeof value!=='string'||value.length>8192)return null;
 const matches=value.split(';').map(x=>x.trim()).filter(x=>x.startsWith(cookieName+'='));
 const v=matches[0]?.slice(cookieName.length+1);
 return matches.length===1&&jwt(v)&&v.length<=maxCookie?v:null;
}
const csrfFor=(secret,cookie)=>createHmac('sha256',secret).update('admissions-crm-csrf-v1:'+cookie).digest('hex');
function validCsrf(value,expected){
 return typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)&&timingSafeEqual(Buffer.from(value,'hex'),Buffer.from(expected,'hex'));
}
export const productionCrmRoutes=Object.freeze(['login','resume','session','inspect-online-source','deliver-online-source','list-online-leads','qualify-online-lead','open-online-case','get-online-case','get-online-lead','update-online-lead-workflow','list-online-inbox','list-online-lead-history','get-online-lead-contact','list-online-follow-ups','list-physical-leads','get-physical-lead','update-physical-lead-workflow','list-physical-lead-history','list-physical-follow-ups','get-physical-lead-contact','qualify-physical-lead','create-physical-lead','inspect-physical-source','list-physical-inbox','deliver-physical-source','summarize-physical-leads','summarize-online-leads','logout'].map(x=>root+x));
export function createProductionCrmHandler({enabled=false,auth,idTokenService,sessionService,physicalSessionService,csrfSecret,now=Date.now,renewalEnabled=false}={}){
 const configured=enabled===true&&auth&&typeof auth.verifyIdToken==='function'&&typeof auth.createSessionCookie==='function'&&typeof auth.verifySessionCookie==='function'&&typeof auth.revokeRefreshTokens==='function'&&idTokenService&&sessionService&&typeof csrfSecret==='string'&&csrfSecret.length>=32;
 return async(req,res)=>{
  res.set({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive','Referrer-Policy':'no-referrer','Vary':'Origin'});
  const reply=(status,error)=>res.status(status).json({error});
  const mutationFailure=(e,code)=>e?.code==='CRM_COMMAND_REJECTED'?reply(409,'COMMAND_REJECTED'):reply(503,code);
  if(!productionCrmRoutes.includes(req.path)||req.originalUrl?.includes('?'))return reply(404,'NOT_FOUND');
  if(req.get('Origin')!==origin)return reply(403,'ACCESS_DENIED');
  if(req.method!=='POST')return reply(405,'METHOD_DENIED');
  if(!configured)return reply(503,'CRM_UNAVAILABLE');
  if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.get('Content-Type')??'')||req.get('Content-Encoding'))return reply(415,'INVALID_REQUEST');
  if(!Buffer.isBuffer(req.rawBody)||req.rawBody.length>maxBody)return reply(413,'INVALID_REQUEST');
  let input;try{input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(req.rawBody));}catch{return reply(400,'INVALID_REQUEST');}
  const op=req.path.slice(root.length);
  if(op==='resume'&&renewalEnabled!==true)return reply(503,'SESSION_RENEWAL_UNAVAILABLE');
  if(op==='login'||op==='resume'){
   if(!exact(input,['idToken'])||!jwt(input.idToken))return reply(400,'INVALID_REQUEST');
   try{
    const claims=await auth.verifyIdToken(input.idToken,true),t=now();
    if(claims?.aud!==project||!Number.isSafeInteger(claims.auth_time)||!Number.isSafeInteger(t)||claims.auth_time*1000>t+5000||(op==='login'&&t-claims.auth_time*1000>300000))throw Error('Fresh sign-in required');
    const age=renewalEnabled===true?remainingAge(claims,t):maxAge;
    if(op==='resume'){
     if(typeof claims.uid!=='string'||!claims.uid||claims.email_verified!==true||claims.firebase?.sign_in_provider!=='password')throw Error('Invalid renewal identity');
     // An existing cookie may not be silently switched to a different identity.
     const rawCookie=req.get('Cookie'),existing=readCookie(rawCookie);
     if(typeof rawCookie==='string'&&rawCookie.split(';').some(v=>v.trim().startsWith(cookieName+'='))){
      if(!existing)throw Error('Invalid existing session');
      const active=await auth.verifySessionCookie(existing,true);
      if(active?.aud!==project||active.uid!==claims.uid||active.auth_time!==claims.auth_time)throw Error('Session identity changed');
     }
    }
    const context=await idTokenService.context(input.idToken,{});
    const session=await auth.createSessionCookie(input.idToken,{expiresIn:age*1000});
    if(!jwt(session)||session.length>maxCookie)throw Error('Session unavailable');
    res.set('Set-Cookie',cookieValue(session,age));
    return res.status(200).json({context,csrf:csrfFor(csrfSecret,session),...(renewalEnabled===true?{renewalEnabled:true,sessionExpiresAt:t+age*1000}:{})});
   }catch{return reply(403,'ACCESS_DENIED');}
  }
  const session=readCookie(req.get('Cookie'));
  if(!session)return reply(401,'SIGN_IN_REQUIRED');
  const csrf=csrfFor(csrfSecret,session);
  if(op==='session'){
   if(!exact(input,[]))return reply(400,'INVALID_REQUEST');
   try{
    const context=await sessionService.context(session,{});
    if(renewalEnabled!==true)return res.status(200).json({context,csrf});
    const claims=await auth.verifySessionCookie(session,true),t=now();
    const expiry=Math.min(claims.exp*1000,claims.auth_time*1000+crmRenewalWindowSeconds*1000);
    if(claims.aud!==project||!Number.isSafeInteger(claims.exp)||!Number.isSafeInteger(claims.auth_time)||!Number.isSafeInteger(expiry)||expiry<=t)throw Error('Session expired');
    return res.status(200).json({context,csrf,renewalEnabled:true,sessionExpiresAt:expiry});
   }
   catch{res.set('Set-Cookie',clearCookie);return reply(401,'SIGN_IN_REQUIRED');}
  }
  if(!validCsrf(req.get('X-CRM-CSRF'),csrf))return reply(403,'ACCESS_DENIED');
  if(op==='logout'){
   if(!exact(input,[]))return reply(400,'INVALID_REQUEST');
   res.set('Set-Cookie',clearCookie);
   try{
    // Firebase-native distributed revocation. Explicitly signs out all sessions
    // for this Admissions identity, including any copied session cookie.
    const claims=await auth.verifySessionCookie(session,true);
    if(claims?.aud!==project||typeof claims.uid!=='string'||!claims.uid)throw Error('Session unavailable');
    await auth.revokeRefreshTokens(claims.uid);
    return res.status(200).json({signedOut:true,allAdmissionsSessionsRevoked:true});
   }catch{return reply(503,'REVOCATION_UNCONFIRMED');}
  }
  const physicalRoutes={'list-physical-leads':['listLeads',false],'get-physical-lead':['getLead',false],'update-physical-lead-workflow':['updateWorkflow',true],'list-physical-lead-history':['listLeadHistory',false],'list-physical-follow-ups':['listFollowUps',false],'get-physical-lead-contact':['getLeadContact',false],'qualify-physical-lead':['qualify',true],'create-physical-lead':['createPhysicalLead',true],'inspect-physical-source':['inspect',false],'list-physical-inbox':['listInbox',false],'deliver-physical-source':['deliver',true],'summarize-physical-leads':['summarizeLeads',false]};
  if(Object.hasOwn(physicalRoutes,op)){
   if(!physicalSessionService)return reply(503,'PHYSICAL_SCOPE_UNAVAILABLE');
   const [method,mutation]=physicalRoutes[op];
   try{return res.status(200).json(await physicalSessionService[method](session,input));}
   catch(e){return mutation?mutationFailure(e,'PHYSICAL_OUTCOME_UNCONFIRMED'):reply(403,'PHYSICAL_RECORD_UNAVAILABLE');}
  }
  if(op==='summarize-online-leads'){
   try{return res.status(200).json(await sessionService.summarizeLeads(session,input));}catch{return reply(403,'SUMMARY_UNAVAILABLE');}
  }
  if(op==='list-online-leads'){
   try{return res.status(200).json(await sessionService.listLeads(session,input));}
   catch{return reply(403,'LEAD_DIRECTORY_UNAVAILABLE');}
  }
  if(op==='inspect-online-source'){
   try{return res.status(200).json(await sessionService.inspect(session,input));}
   catch{return reply(403,'SOURCE_UNAVAILABLE');}
  }
  if(op==='open-online-case'){
   try{return res.status(200).json(await sessionService.openCase(session,input));}
   catch{return reply(503,'CASE_OUTCOME_UNCONFIRMED');}
  }
  if(op==='get-online-case'){
   try{return res.status(200).json(await sessionService.getCase(session,input));}
   catch{return reply(403,'CASE_UNAVAILABLE');}
  }
  if(op==='list-online-follow-ups'){
   try{return res.status(200).json(await sessionService.listFollowUps(session,input));}
   catch{return reply(403,'FOLLOW_UP_QUEUE_UNAVAILABLE');}
  }
  if(op==='list-online-inbox'){
   try{return res.status(200).json(await sessionService.listInbox(session,input));}
   catch{return reply(403,'INBOX_UNAVAILABLE');}
  }
  if(op==='list-online-lead-history'){
   try{return res.status(200).json(await sessionService.listLeadHistory(session,input));}
   catch{return reply(403,'HISTORY_UNAVAILABLE');}
  }
  if(op==='get-online-lead-contact'){
   try{return res.status(200).json(await sessionService.getLeadContact(session,input));}
   catch{return reply(403,'CONTACT_UNAVAILABLE');}
  }
  if(op==='get-online-lead'){
   try{return res.status(200).json(await sessionService.getLead(session,input));}
   catch{return reply(403,'LEAD_UNAVAILABLE');}
  }
  if(op==='update-online-lead-workflow'){
   try{return res.status(200).json(await sessionService.updateWorkflow(session,input));}
   catch(e){return mutationFailure(e,'WORKFLOW_OUTCOME_UNCONFIRMED');}
  }
  if(op==='qualify-online-lead'){
   try{return res.status(200).json(await sessionService.qualify(session,input));}
   catch(e){return mutationFailure(e,'QUALIFICATION_OUTCOME_UNCONFIRMED');}
  }
  if(op==='deliver-online-source'){
   // A network/transaction error may be ambiguous: never claim that no write
   // occurred. The atomic source reservation makes exact retry safe.
   try{return res.status(200).json(await sessionService.deliver(session,input));}
   catch{return reply(503,'DELIVERY_OUTCOME_UNCONFIRMED');}
  }
  return reply(404,'NOT_FOUND');
 };
}
