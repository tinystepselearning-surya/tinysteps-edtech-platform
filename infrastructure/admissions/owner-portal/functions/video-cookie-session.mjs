// Separate cookie-only video admin transport. No credential exchange or shared CRM secret.
import {createHmac,timingSafeEqual} from 'node:crypto';
import {authorizeOwner,origin} from './owner-session.mjs';
import {createVideoService} from './video-library.mjs';
export const videoSessionRoutes=Object.freeze(['/surya/api/videos/session','/surya/api/videos/session/operate']);
const jwt=x=>typeof x==='string'&&x.length<=3800&&/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){2}$/.test(x);
function sessionCookie(value){
 if(typeof value!=='string'||value.length>8192)return null;
 const cookies=value.split(';').map(x=>x.trim()).filter(x=>x.startsWith('__session='));
 const token=cookies[0]?.slice('__session='.length);
 return cookies.length===1&&jwt(token)?token:null;
}
const csrfFor=(secret,cookie)=>createHmac('sha256',secret).update('admissions-video-cookie-csrf-v1:'+cookie).digest('hex');
const validCsrf=(value,expected)=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)&&timingSafeEqual(Buffer.from(value,'hex'),Buffer.from(expected,'hex'));
export function createVideoCookieHandler({enabled=false,auth,db,csrfSecret,now}={}){
 const configured=enabled===true&&typeof auth?.verifySessionCookie==='function'&&typeof db?.runTransaction==='function'&&typeof csrfSecret==='string'&&csrfSecret.length>=32;
 if(!configured)return async(_req,res)=>res.set({'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow, noarchive'}).status(503).json({error:'Video session unavailable'});
 const verify=t=>auth.verifySessionCookie(t,true);
 const authorize=token=>authorizeOwner({token,verify,readTransaction:fn=>db.runTransaction(tx=>fn(path=>tx.get(db.doc(path)).then(s=>s.data())))});
 // This new transport is draft-only until a separate publication approval.
 const service=createVideoService({auth,db,credential:'session-cookie',publicationEnabled:false,...(now?{now}:{})});
 return async(req,res)=>{
  res.set({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive','Referrer-Policy':'no-referrer','Vary':'Origin'});
  const fail=(status,error)=>res.status(status).json({error});
  if(!videoSessionRoutes.includes(req.path)||req.originalUrl?.includes('?'))return fail(404,'Not found');
  if(req.method!=='POST'||req.get('Origin')!==origin||req.get('Authorization'))return fail(403,'Access unavailable');
  if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.get('Content-Type')??'')||req.get('Content-Encoding'))return fail(415,'Invalid request');
  if(!Buffer.isBuffer(req.rawBody)||req.rawBody.length>65536)return fail(413,'Invalid request size');
  const cookie=sessionCookie(req.get('Cookie'));if(!cookie)return fail(401,'Sign in again');
  let input;try{input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(req.rawBody));}catch{return fail(400,'Invalid request');}
  if(!input||Object.getPrototypeOf(input)!==Object.prototype)return fail(400,'Invalid request');
  const csrf=csrfFor(csrfSecret,cookie);
  if(req.path===videoSessionRoutes[0]){
   if(Object.keys(input).length!==0)return fail(400,'Invalid request');
   try{await authorize(cookie);return res.status(200).json({csrf});}catch{return fail(401,'Administrator session unavailable');}
  }
  if(!validCsrf(req.get('X-Video-CSRF'),csrf))return fail(403,'Access unavailable');
  // Revalidate cookie revocation and the current owner grant inside each operation's transaction.
  try{return res.status(200).json(await service(cookie,input));}
  catch(e){return [400,404,409].includes(e?.status)?fail(e.status,e.message):fail(403,'Access unavailable');}
 };
}
