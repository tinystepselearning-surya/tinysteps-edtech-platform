// W07.9C.3: loopback-only session gateway. Never deploy or use real credentials.
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const origin='http://127.0.0.1:4178',name='ts_review_session';
const hash=x=>createHash('sha256').update(x).digest('hex');
const valid=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x);
export function cookieHandle(value=''){
 if(typeof value!=='string'||value.length>8192)return null;
 const matches=value.split(';').map(x=>x.trim()).filter(x=>x.startsWith(name+'='));
 const h=matches[0]?.slice(name.length+1);
 return matches.length===1&&valid(h)?h:null;
}
const cookie=(h,maxAge)=>name+'='+h+'; Path=/surya/; HttpOnly; SameSite=Strict; Max-Age='+maxAge;
export function createReviewSessions({now=Date.now,idleMs=15*60*1000,absoluteMs=30*60*1000,max=32}={}){
 const rows=new Map();
 function prune(){const t=now();for(const [k,r] of rows)if(t>=r.absolute||t>=r.idle)rows.delete(k);}
 return Object.freeze({
  issue(token,previous=null){assert.equal(typeof token,'string');assert.ok(token.length>0&&token.length<=8192);prune();if(previous&&valid(previous))rows.delete(hash(previous));if(rows.size>=max)throw Error('Session limit');const h=randomBytes(32).toString('base64url'),t=now();rows.set(hash(h),{token,absolute:t+absoluteMs,idle:t+idleMs});return h;},
  lookup(h){prune();if(!valid(h))return null;const r=rows.get(hash(h));if(!r)return null;r.idle=Math.min(r.absolute,now()+idleMs);return r.token;},
  revoke(h){if(valid(h))rows.delete(hash(h));},
  clear(){rows.clear();}
 });
}
const scripts={'/surya/canonical.js':['canonical-portal.js','await list();','canonical'],'/surya/institution.js':['institution-portal.js',"await loadContext();await show('institutions');",'institutional'],'/surya/academic.js':['academic-portal.js',"await context();await show('catalogue');",'academic']};
// The approved admin checkout stays byte-identical. Only three known browser
// scripts are adapted in memory, with exact replacement assertions.
export function adaptWorkspace(source,load,label){
 const one=(re,value)=>{const matches=[...source.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))];assert.equal(matches.length,1,'Admin source drift '+label+' '+re);source=source.replace(re,()=>value);};
 one(/async function api\(path,input\)\{[^\n]+\}/,"async function api(path,input){const r=await fetch('/surya/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),cache:'no-store',credentials:'same-origin'});const v=await r.json();if(!r.ok){if(r.status===401&&path!=='review-session-status'){document.getElementById('workspace').hidden=true;location.reload();}throw Error(v.error??'Operation unavailable');}return v;}");
 const login=source.match(/on\('signin',async\(\)=>\{[^\n]+\}\);/);
 assert.ok(login&&login[0].includes(load)&&login[0].includes('token=')&&login[0].includes("api('login'"));
 const credentials=login[0].match(/api\('login',(\{email:[\s\S]*?password:[\s\S]*?\})\)/)?.[1];assert.ok(credentials);
 one(/on\('signin',async\(\)=>\{[^\n]+\}\);/,"async function openSharedWorkspace(){"+load+"$('login').hidden=true;$('workspace').hidden=false;status('Signed in to "+label+" review.');}\non('signin',async()=>{try{await api('login',"+credentials+");await openSharedWorkspace();}finally{$('password').value='';}});");
 one(/on\('logout',\(\)=>\{[^\n]+\}\);/,"on('logout',async()=>{await api('review-session-logout',{});$('workspace').hidden=true;location.reload();});");
 // Do not place tokens, session handles, or business data in browser storage.
 // Check on navigation and when returning to a visible tab. Avoid resetting
 // draft inputs on a valid session or interrupting an in-flight operation.
 source+="\nvoid task(async()=>{try{await api('review-session-status',{});await openSharedWorkspace();}catch{}});\ndocument.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!busy&&!$('workspace').hidden)void task(async()=>{try{await api('review-session-status',{});}catch{$('workspace').hidden=true;location.reload();}});});\nwindow.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});\n";
 return source;
}
// P08F CRM retains its multiline fail-closed response handling, scope checks,
// frozen recovery requests and form state. Only transport and session UI change.
export function adaptCrmWorkspace(source){
 const one=(a,b)=>{assert.equal(source.split(a).length,2,'CRM source drift '+a.slice(0,80));source=source.replace(a,()=>b);};
 one("...(token?{Authorization:'Bearer '+token}:{})","");
 one("headers:{'Content-Type':'application/json',}","headers:{'Content-Type':'application/json'}");
 one("cache:'no-store'});const v=await r.json();if(!r.ok){","cache:'no-store',credentials:'same-origin'});const v=await r.json();if(!r.ok){\n if(r.status===401&&path!=='review-session-status'){clear();context=null;pending=null;$('workspace').hidden=true;location.reload();}");
 one("on('signin',async()=>{try{const v=await api('login',{email:val('email').toLowerCase(),password:$('password').value});token=v.token;await refreshContext();await show('leads');$('login').hidden=true;$('workspace').hidden=false;status('Signed in to CRM review.');}catch(e){token=null;context=null;throw e;}finally{$('password').value='';}});","async function openSharedCrm(){await refreshContext();await show('leads');$('login').hidden=true;$('workspace').hidden=false;status('Signed in to CRM review.');}\non('signin',async()=>{try{await api('login',{email:val('email').toLowerCase(),password:$('password').value});await openSharedCrm();}catch(e){context=null;throw e;}finally{$('password').value='';}});");
 one("on('logout',()=>{token=null;context=null;pending=null;clear();paintRecovery();$('scope').replaceChildren();$('email').value=$('password').value='';$('workspace').hidden=true;$('login').hidden=false;status('Signed out locally.');});","on('logout',async()=>{await api('review-session-logout',{});context=null;pending=null;clear();$('workspace').hidden=true;location.reload();});");
 one("let token=null,context=null,","let context=null,");
 assert.doesNotMatch(source,/\btoken\b|Authorization:/,'CRM browser bearer transport retained');
 return source+"\nvoid task(async()=>{try{await api('review-session-status',{});await openSharedCrm();}catch{}});\ndocument.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!busy&&!$('workspace').hidden)void task(async()=>{try{await api('review-session-status',{});}catch{clear();context=null;pending=null;$('workspace').hidden=true;location.reload();}});});\nwindow.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});\n";
}
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",'Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
const send=(res,status,data,extra={})=>{res.writeHead(status,{...headers,'Content-Type':'application/json; charset=utf-8',...extra});res.end(JSON.stringify(data));};
async function emptyBody(req){
 if(req.headers['content-type']!=='application/json'||req.headers['content-encoding'])return false;
 const length=req.headers['content-length'];if(length!==undefined&&(!/^\d+$/.test(length)||Number(length)>64))return false;
 let n=0,parts=[];for await(const chunk of req){n+=chunk.length;if(n>64)return false;parts.push(chunk);}
 try{const x=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts)));return x!==null&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===0;}catch{return false;}
}
export function createReviewSessionGateway({canonical,server,service,admin,assertEmulatorEnvironment,sessions=createReviewSessions(),crmReviewOnly=false}){
 assertEmulatorEnvironment();
 const adapted=new Map(Object.entries(scripts).map(([url,[file,load,label]])=>[url,adaptWorkspace(readFileSync(resolve(admin,'infrastructure/admissions/emulator',file),'utf8'),load,label)]));
 if(crmReviewOnly)adapted.set('/surya/crm.js',adaptCrmWorkspace(readFileSync(resolve(admin,'infrastructure/admissions/emulator/crm-portal.js'),'utf8')));
 let statusInFlight=0;
 async function handle(req,res){
  try{
   assertEmulatorEnvironment();
   if(req.headers.host!=='127.0.0.1:4178'||req.socket.remoteAddress!=='127.0.0.1')return send(res,403,{error:'Request denied'});
   const path=req.url;
   if(!crmReviewOnly&&(/^\/surya\/crm(?:\/|\.|$)/.test(path)||path?.startsWith('/surya/api/crm-')))return send(res,404,{error:'Not found'});
   if(req.method==='GET'&&adapted.has(path)){res.writeHead(200,{...headers,'Content-Type':'text/javascript; charset=utf-8'});return res.end(adapted.get(path));}
   if(!path?.startsWith('/surya/api/')||req.method!=='POST')return canonical.call(server,req,res);
   // Existing exact-origin protection retained, including for login and logout.
   // Browser-provided bearer credentials are explicitly disallowed here.
   if(req.headers.origin!==origin||req.headers.authorization!==undefined)return send(res,403,{error:'Request denied'});
   const h=cookieHandle(req.headers.cookie);
   if(path==='/surya/api/login'){
    // Reuse original login, rate limits, fictional identity validation and
    // canonical workspaceSession check. Capture only its small JSON response;
    // never send the provider token to the browser.
    let response=null;
    const capture={headersSent:false,writeHead(status){this.headersSent=true;response={status};return this;},end(body){response.body=body;}};
    await canonical.call(server,req,capture);
    if(response?.status!==200)return send(res,response?.status??403,{error:'Sign-in unavailable'});
    const value=JSON.parse(response.body);assert.equal(value.productionAuthorized,false);
    const fresh=sessions.issue(value.token,h);
    return send(res,200,{authenticated:true,productionAuthorized:false},{'Set-Cookie':cookie(fresh,1800)});
   }
   if(path==='/surya/api/review-session-logout'){
    if(!await emptyBody(req))return send(res,400,{error:'Request denied'});
    sessions.revoke(h);return send(res,200,{authenticated:false,productionAuthorized:false},{'Set-Cookie':cookie('',0)});
   }
   if(path==='/surya/api/review-session-status'){
    // Custom status requests do not enter the canonical server's own limiter.
    // Bound them separately, including body parsing, and recheck the handle
    // after the async authority lookup so a concurrent logout wins.
    if(statusInFlight>=8)return send(res,429,{error:'Try again later'});
    statusInFlight++;
    try{
     if(!await emptyBody(req))return send(res,400,{error:'Request denied'});
     const token=sessions.lookup(h);
     try{if(!token)throw Error('No session');await service.workspaceSession(token);if(sessions.lookup(h)!==token)throw Error('Session ended');return send(res,200,{authenticated:true,productionAuthorized:false});}
     catch{sessions.revoke(h);return send(res,401,{error:'Sign-in required'},{'Set-Cookie':cookie('',0)});}
    }finally{statusInFlight--;}
   }
   // Only the canonical service evaluates independent domain and scope grants.
   // The local cookie grants no CRM authority by itself.
   const token=sessions.lookup(h);
   if(!token)return send(res,401,{error:'Sign-in required'},{'Set-Cookie':cookie('',0)});
   req.headers.authorization='Bearer '+token;
   return canonical.call(server,req,res);
  }catch{if(!res.headersSent)send(res,403,{error:'Operation unavailable'});else res.end();}
 }
 return Object.freeze({handle,close:()=>sessions.clear()});
}
