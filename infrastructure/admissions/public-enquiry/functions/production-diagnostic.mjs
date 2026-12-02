// Private IAM-authenticated diagnostic only. No customer payload or CRM record.
import {randomUUID} from 'node:crypto';
import {validWebAppId} from './app-check-boundary.mjs';
import {rateCollection} from './firestore-store.mjs';

export function createDiagnosticStore(db,{now=Date.now,id=randomUUID}={}){
 return async()=>{
  const key=id(),time=now();
  if(typeof key!=='string'||!(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/).test(key)||!Number.isSafeInteger(time)||time<0)throw Error('Diagnostic configuration invalid');
  // Counter identifiers are hex HMACs; this prefix cannot collide with them.
  const ref=db.collection(rateCollection).doc('diagnostic-'+key);
  const expiresAt=new Date(time+3600000);
  await db.runTransaction(async tx=>{
   const snap=await tx.get(ref);
   if(snap.exists)throw Error('Diagnostic collision');
   tx.create(ref,{kind:'synthetic-iam-diagnostic',count:0,expiresAt});
  });
  await db.runTransaction(async tx=>{
   const snap=await tx.get(ref),data=snap.data();
   if(!snap.exists||data.kind!=='synthetic-iam-diagnostic'||data.count!==0)throw Error('Diagnostic read failed');
   tx.update(ref,{count:1});
  });
  await db.runTransaction(async tx=>{
   const snap=await tx.get(ref);
   if(!snap.exists||snap.data().count!==1||snap.data().kind!=='synthetic-iam-diagnostic')throw Error('Diagnostic update failed');
  });
  return {created:true,read:true,updated:true,ttlHours:1};
 };
}

// Authentication is enforced by the private Cloud Run invoker policy, not a client-supplied header.
// Never attach a Hosting rewrite or grant allUsers / allAuthenticatedUsers to this function.
export function createProductionDiagnosticHandler({enabled=false,appCheck,allowedAppId,probe}={}){
 return async(req,res)=>{
  res.set('Cache-Control','no-store');res.set('X-Robots-Tag','noindex, nofollow');res.set('X-Content-Type-Options','nosniff');
  const reply=(status,error)=>res.status(status).json({error});
  if(req.method!=='POST')return reply(405,'METHOD_DENIED');
  if(enabled!==true||!validWebAppId(allowedAppId)||typeof appCheck?.verifyToken!=='function'||typeof probe!=='function')return reply(503,'DIAGNOSTIC_DISABLED');
  if(!/^application\/json(?:\s*;|$)/i.test(req.get('Content-Type')??''))return reply(415,'CONTENT_TYPE_DENIED');
  if(!Buffer.isBuffer(req.rawBody)||req.rawBody.length>128)return reply(413,'REQUEST_TOO_LARGE');
  let data;try{data=JSON.parse(req.rawBody.toString('utf8'));}catch{return reply(400,'INVALID_DIAGNOSTIC');}
  if(!data||Object.getPrototypeOf(data)!==Object.prototype||Object.keys(data).length!==1||data.version!==1)return reply(400,'INVALID_DIAGNOSTIC');
  const token=req.get('X-Firebase-AppCheck');
  if(typeof token!=='string'||!token||token.length>4096)return reply(403,'VERIFICATION_REQUIRED');
  let claims;try{claims=await appCheck.verifyToken(token,{consume:true});}catch{return reply(403,'VERIFICATION_REQUIRED');}
  if(!claims||claims.appId!==allowedAppId||claims.alreadyConsumed!==false)return reply(403,'VERIFICATION_REQUIRED');
  try{const result=await probe();return res.status(200).json({state:'verified',appCheckConsumed:true,firestore:result});}
  catch{return reply(503,'DIAGNOSTIC_TRANSACTION_FAILED');}
 };
}
