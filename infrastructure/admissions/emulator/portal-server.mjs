// Dedicated loopback portal; deliberately NOT a Firebase Function or Hosting release.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {openStaffEmulator,createStaffService,assertEmulatorEnvironment} from './staff-service.mjs';
import {createSyntheticMailbox} from './synthetic-mailbox.mjs';
const origin='http://127.0.0.1:4177';
const assets={'/surya/':['portal.html','text/html; charset=utf-8'],'/surya/portal.js':['portal.js','text/javascript; charset=utf-8'],'/surya/portal.css':['portal.css','text/css; charset=utf-8']};
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",'Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
const send=(res,status,obj)=>{res.writeHead(status,{...headers,'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj));};
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
async function body(req){
 if(req.headers['content-type']!=='application/json'||req.headers['content-encoding'])throw Error('Invalid request');
 let total=0;const chunks=[];
 for await(const chunk of req){total+=chunk.length;if(total>4096)throw Error('Request too large');chunks.push(chunk);}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));
}
export function createPortalServer(service,{mailbox=null}={}){
 assertEmulatorEnvironment();
 let loginAttempts=0,windowAt=Date.now(),inflight=0,acceptAttempts=0,acceptWindow=Date.now();
 return createServer(async(req,res)=>{
  try{
   assertEmulatorEnvironment();
   if(req.headers.host!=='127.0.0.1:4177'||req.socket.remoteAddress!=='127.0.0.1'){send(res,403,{error:'Request denied'});return;}
   if(req.method==='GET'&&Object.hasOwn(assets,req.url)){
    const [file,type]=assets[req.url];const contents=await readFile(new URL('./'+file,import.meta.url));res.writeHead(200,{...headers,'Content-Type':type});res.end(contents);return;
   }
   if(req.method!=='POST'||!['/surya/api/login','/surya/api/list','/surya/api/detail','/surya/api/command','/surya/api/delegation-state','/surya/api/delegate','/surya/api/audit','/surya/api/invitation-status','/surya/api/invitation-issue','/surya/api/invitation-revoke','/surya/api/accept'].includes(req.url)){send(res,404,{error:'Not found'});return;}
   if(req.headers.origin!==origin){send(res,403,{error:'Request denied'});return;}
   if(inflight>=8){send(res,429,{error:'Try again'});return;}
   inflight++;
   try{
    const input=await body(req);
    if(req.url.endsWith('/login')){
     if(Date.now()-windowAt>=60000){loginAttempts=0;windowAt=Date.now();}
     if(++loginAttempts>12){send(res,429,{error:'Try again later'});return;}
     if(!exact(input,['email','password'])||typeof input.email!=='string'||!/^sample-[a-z0-9-]{1,80}@example\.invalid$/.test(input.email)||typeof input.password!=='string'||input.password.length<8||input.password.length>128){send(res,403,{error:'Sign-in unavailable'});return;}
     const r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...input,returnSecureToken:true}),signal:AbortSignal.timeout(10000)});
     if(!r.ok){send(res,403,{error:'Sign-in unavailable'});return;}
     const {idToken}=await r.json();
     // A Firebase login by itself is insufficient. Check current server-side admin grant.
     await service.list(idToken,{limit:1,after:null});
     send(res,200,{token:idToken,productionAuthorized:false});return;
    }
    if(req.url.endsWith('/accept')){
     if(!mailbox){send(res,403,{error:'Synthetic recipient acceptance unavailable'});return;}
     if(Date.now()-acceptWindow>=60000){acceptWindow=Date.now();acceptAttempts=0;}
     if(++acceptAttempts>12){send(res,429,{error:'Try again later'});return;}
     const result=await mailbox.accept(input,x=>service.redeemInvitation(x));
     send(res,200,result);return;
    }
    const match=/^Bearer ([^\s]{1,8192})$/.exec(req.headers.authorization??'');
    if(!match){send(res,403,{error:'Sign-in required'});return;}
    const token=match[1];let result;
    if(req.url.endsWith('/list'))result=await service.list(token,input);
    else if(req.url.endsWith('/detail')){if(!exact(input,['personId']))throw Error('Invalid detail');result=await service.detail(token,input.personId);}
    else if(req.url.endsWith('/delegation-state')){if(!exact(input,['personId']))throw Error('Invalid detail');result=await service.delegationState(token,input.personId);}
    else if(req.url.endsWith('/delegate'))result=await service.delegate(token,input);
    else if(req.url.endsWith('/audit'))result=await service.auditHistory(token,input);
    else if(req.url.endsWith('/invitation-status')){if(!exact(input,['personId']))throw Error('Invalid detail');result=await service.invitationStatus(token,input.personId);}
    else if(req.url.endsWith('/invitation-issue'))result=await service.issueInvitation(token,input);
    else if(req.url.endsWith('/invitation-revoke'))result=await service.revokeInvitation(token,input);
    else result=await service.execute(token,input);
    send(res,200,result);
   }catch{send(res,403,{error:'Operation unavailable. Check access or refresh the selected record. Retry an uncertain command with the same request key.'});}
   finally{inflight--;}
  }catch{if(!res.headersSent)send(res,400,{error:'Request unavailable'});else res.end();}
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const env=openStaffEmulator();
 const mailbox=process.env.ADMISSIONS_DEMO_MAILBOX_KEY?createSyntheticMailbox(process.env.ADMISSIONS_DEMO_MAILBOX_KEY):null;
 const server=createPortalServer(createStaffService({...env,deliverInvitation:mailbox?.deliverInvitation??null}),{mailbox});
 server.requestTimeout=15000;server.headersTimeout=10000;
 server.listen(4177,'127.0.0.1',()=>console.log('Emulator-only portal: '+origin+'/surya/'));
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(async()=>{await env.close();process.exit(0);}));
}
