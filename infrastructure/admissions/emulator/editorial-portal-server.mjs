// DAL-R02E: authenticated local workspace. Never deploy this emulator server.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {createEmulatorFounderQueueService,reviewProject,EditorialAuthenticationRequired,EditorialVersionConflict} from './editorial-founder-service.mjs';
const base='/surya/blogs/';
export const origin='http://127.0.0.1:4183';
const assets={[base]:['editorial-portal.html','text/html'],[base+'portal.js']:['editorial-portal.js','text/javascript'],[base+'portal.css']:['editorial-portal.css','text/css']};
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",'Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
function local(){if(process.env.GCLOUD_PROJECT!==reviewProject||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080'||process.env.GOOGLE_APPLICATION_CREDENTIALS||['GOOGLE_CLOUD_PROJECT','GCP_PROJECT'].some(k=>process.env[k]&&process.env[k]!==reviewProject))throw Error('Isolated editorial emulator required');}
// Only known, non-sensitive validation messages are exposed after a scoped operation fails.
const validationMessages=Object.freeze({
 'Incomplete article':'Complete the title, summary and article sections before approval.',
 'Editorial record too large':'The saved article exceeds the safe content size. Shorten or split the content before saving.',
 'Editorial transaction write capacity exceeded':'This change exceeds the safe transaction budget. No partial update was saved.',
 'Editorial transaction read capacity exceeded':'This review exceeds the safe transaction budget. No partial review is available.',
 'Publication review exceeds safe payload capacity; partitioned release validation required':'The publication inventory is too large for one consistent review. Partitioned review is required before release.',
 'Publication review exceeds safe single-transaction capacity; partitioned release validation required':'The publication inventory exceeds the article count limit. Partitioned review is required before release.',
 'Unresolved research evidence':'Add valid research references, a direct answer, practical application and limitations.',
 'Invalid article questions':'Complete each question and answer or remove the unfinished entry.',
 'Foundational comparison has changed':'The saved article or foundational source has changed. Compare again before applying corrections.',
 'Select valid foundational corrections':'Select one or more current differences before applying corrections.',
 'Foundational article requires ten questions':'This foundational article requires exactly ten completed questions before review or approval. You can save incomplete drafts.',
 'Duplicate or empty editorial question':'Use distinct, meaningful questions and answers; remove duplicated questions before review.',
 'Foundational questions require distinct answers and question marks':'Each foundational question needs its own answer and a question mark.' ,
 'Invalid Academy resource selections':'Choose up to eight distinct Academy resources and complete their learning explanations before approval.',
 'Unresolved Academy resource selection':'A selected Academy resource is no longer in the current catalogue. Remove it or select its current version, then save and review again.',
 'Exam facts missing, stale, unverified or wrong examination year':'Select current official evidence for the stated examination year.',
 'Invalid draft evidence scope':'Select a valid year and registered official evidence, or choose evergreen.',
 'Evergreen scope cannot carry exam facts':'Remove examination-year facts from evergreen articles.'
});
const send=(res,code,data)=>{res.writeHead(code,{...headers,'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
async function body(req){if(req.headers['content-type']!=='application/json'||req.headers['content-encoding'])throw Error('Invalid input');let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>650000)throw Error('Body too large');chunks.push(chunk);}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}
export function createEditorialPortalServer(service){
 local();let inflight=0,attempts=0,windowStart=Date.now();
 const ops={
  session:(t,x)=>{if(!exact(x,[]))throw Error('Invalid input');return service.session(t);},
  'admin-list':(t,x)=>{if(!exact(x,['status','limit','after']))throw Error('Invalid input');return service.adminList(t,x);},
  'admin-create':(t,x)=>service.adminCreate(t,x),
  'admin-import':(t,x)=>service.importFoundationalDrafts(t,x),
  'publication-review':(t,x)=>{if(!exact(x,[]))throw Error('Invalid input');return service.publicationReview(t);},
  'readership-rehearsal':(t,x)=>{if(!exact(x,[]))throw Error('Invalid input');return service.readershipRehearsal(t);},
  'admin-detail':(t,x)=>{if(!exact(x,['articleId']))throw Error('Invalid input');return service.adminDetail(t,x.articleId);},
  'admin-source-comparison':(t,x)=>{if(!exact(x,['articleId','expectedVersion']))throw Error('Invalid input');return service.adminSourceComparison(t,x);},
  'admin-history':(t,x)=>{if(!exact(x,['articleId','limit','before']))throw Error('Invalid input');return service.adminHistory(t,x);},
  'admin-command':(t,x)=>service.adminCommand(t,x),
  'founder-list':(t,x)=>{if(!exact(x,['limit','after']))throw Error('Invalid input');return service.list(t,x);},
  'founder-detail':(t,x)=>{if(!exact(x,['articleId']))throw Error('Invalid input');return service.detail(t,x.articleId);},
  'founder-decide':(t,x)=>service.decide(t,x)
 };
 const server=createServer(async(req,res)=>{
  try{
   local();
   if(req.headers.host!=='127.0.0.1:4183'||req.socket.remoteAddress!=='127.0.0.1')return send(res,403,{error:'Request denied'});
   if(req.method==='GET'&&Object.hasOwn(assets,req.url)){const [file,type]=assets[req.url];res.writeHead(200,{...headers,'Content-Type':type+'; charset=utf-8'});res.end(await readFile(new URL(file,import.meta.url)));return;}
   const op=req.url?.startsWith(base+'api/')?req.url.slice((base+'api/').length):'';
   if(req.method!=='POST'||!(op==='login'||Object.hasOwn(ops,op)))return send(res,404,{error:'Not found'});
   if(req.headers.origin!==origin)return send(res,403,{error:'Request denied'});
   if(inflight>=8)return send(res,429,{error:'Try again later'});inflight++;
   try{
    const x=await body(req);
    if(op==='login'){
     if(Date.now()-windowStart>=60000){attempts=0;windowStart=Date.now();}
     if(++attempts>12)return send(res,429,{error:'Try again later'});
     if(!exact(x,['email','password'])||typeof x.email!=='string'||!/^sample-[a-z0-9-]{1,80}@example\.invalid$/.test(x.email)||typeof x.password!=='string'||x.password.length<12||x.password.length>128)throw Error('Denied');
     const r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...x,returnSecureToken:true}),signal:AbortSignal.timeout(10000)});
     if(!r.ok)throw Error('Denied');const {idToken}=await r.json(),session=await service.session(idToken);return send(res,200,{token:idToken,session});
    }
    const match=/^Bearer ([^\s]{1,8192})$/.exec(req.headers.authorization??'');if(!match)throw Error('Denied');
    return send(res,200,await ops[op](match[1],x));
   }catch(e){
    if(op!=='login'&&e instanceof EditorialAuthenticationRequired)return send(res,401,{code:'REAUTH_REQUIRED',error:'Sign in again to continue.'});
    if(op!=='login'&&e instanceof EditorialVersionConflict)return send(res,409,{code:'VERSION_CONFLICT',error:'The saved blog changed. Review the latest revision before retrying; your unsaved edits have not been submitted.'});
    if(op!=='login'&&Object.hasOwn(validationMessages,e?.message))return send(res,422,{code:'VALIDATION',error:validationMessages[e.message]});
    return send(res,403,{error:'Operation unavailable. Check access, required fields or refresh the saved blog before retrying.'});
   }
   finally{inflight--;}
  }catch{if(!res.headersSent)send(res,400,{error:'Request unavailable'});else res.end();}
 });
 server.requestTimeout=15000;server.headersTimeout=10000;return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 local();const app=initializeApp({projectId:reviewProject},'dal-portal-'+randomUUID());
 const db=getFirestore(app),auth=getAuth(app),server=createEditorialPortalServer(createEmulatorFounderQueueService({db,auth}));
 server.listen(4183,'127.0.0.1',()=>console.log('Editorial emulator only: '+origin+base));
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(async()=>{await db.terminate();await deleteApp(app);process.exit(0);}));
}
