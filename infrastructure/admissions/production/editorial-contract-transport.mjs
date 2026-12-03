// L1-06B held production-compatible HTTP contract. Pure dispatcher; not a Cloud Function or listener.
import {EditorialAuthenticationRequired,EditorialVersionConflict} from '../emulator/editorial-founder-service.mjs';
export const editorialOrigin='https://admissions.tinystepslearning.com';
export const editorialPrefix='/surya/blogs/api/';
const headers=Object.freeze({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
const reply=(status,body)=>({status,headers:{...headers},body});
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export function createEditorialContractDispatcher(service){
 // No login proxy, owner-session fallback, publication action, real analytics or credential persistence.
 const ops=Object.freeze({
  session:[[],(t,x)=>service.session(t)],
  'admin-list':[['status','limit','after'],(t,x)=>service.adminList(t,x)],
  'admin-detail':[['articleId'],(t,x)=>service.adminDetail(t,x.articleId)],
  'admin-create':[null,(t,x)=>service.adminCreate(t,x)],
  'admin-import':[null,(t,x)=>service.importFoundationalDrafts(t,x)],
  'admin-source-comparison':[['articleId','expectedVersion'],(t,x)=>service.adminSourceComparison(t,x)],
  'admin-history':[['articleId','limit','before'],(t,x)=>service.adminHistory(t,x)],
  'admin-command':[null,(t,x)=>service.adminCommand(t,x)],
  'publication-review':[[],(t,x)=>service.publicationReview(t)],
  'founder-list':[['limit','after'],(t,x)=>service.list(t,x)],
  'founder-detail':[['articleId'],(t,x)=>service.detail(t,x.articleId)],
  'founder-decide':[null,(t,x)=>service.decide(t,x)]
 });
 return async request=>{
  if(request?.method!=='POST'||request.origin!==editorialOrigin||typeof request.path!=='string'||!request.path.startsWith(editorialPrefix))return reply(403,{error:'Access unavailable'});
  const op=request.path.slice(editorialPrefix.length);
  if(!Object.hasOwn(ops,op))return reply(404,{error:'Operation unavailable'});
  const match=/^Bearer ([A-Za-z0-9_.-]{1,8192})$/.exec(request.authorization??'');
  if(!match)return reply(401,{code:'REAUTH_REQUIRED',error:'Sign in again to continue.'});
  if(request.contentType!=='application/json'||request.contentEncoding||!Buffer.isBuffer(request.rawBody)||request.rawBody.length>650000)return reply(400,{error:'Invalid request'});
  let input;
  try{input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(request.rawBody));}catch{return reply(400,{error:'Invalid request'});}
  const [keys,execute]=ops[op];
  if(!input||Object.getPrototypeOf(input)!==Object.prototype||(keys!==null&&!exact(input,keys)))return reply(400,{error:'Invalid request'});
  if(op!=='session'&&(typeof request.sessionKey!=='string'||!/^[a-f0-9]{64}$/.test(request.sessionKey)))return reply(401,{code:'REAUTH_REQUIRED',error:'Sign in again to continue.'});
  try{return reply(200,await execute(op==='session'?match[1]:{token:match[1],sessionKey:request.sessionKey},input));}
  catch(e){
   if(e instanceof EditorialAuthenticationRequired)return reply(401,{code:'REAUTH_REQUIRED',error:'Sign in again to continue.'});
   if(e instanceof EditorialVersionConflict)return reply(409,{code:'VERSION_CONFLICT',error:'The saved blog changed. Review the latest revision before retrying.'});
   // No raw errors, identifiers, tokens or data from unauthorized operations.
   return reply(403,{error:'Operation unavailable'});
  }
 };
}
