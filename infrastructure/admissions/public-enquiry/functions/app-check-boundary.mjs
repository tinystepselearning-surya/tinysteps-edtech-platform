// Sensitive intake only: consume each App Check token; preserve request-level idempotency separately.
import {isIP} from 'node:net';
export const validWebAppId=value=>typeof value==='string'&&/^1:\d+:web:[a-f0-9]+$/.test(value);
export function createAppCheckVerifier({appCheck,allowedAppId,resolveRateSubject}={}){
 if(typeof appCheck?.verifyToken!=='function'||!validWebAppId(allowedAppId)||typeof resolveRateSubject!=='function')throw Error('App Check configuration unavailable');
 return async(token,request)=>{
  if(typeof token!=='string'||!token||token.length>4096)return null;
  // resolveRateSubject must be supplied by a separately verified, trusted ingress.
  // Never accept an IP field from the form or manually trust X-Forwarded-For.
  let ip=resolveRateSubject(request);
  if(typeof ip!=='string'||!isIP(ip))return null;
  if(ip.startsWith('::ffff:')&&isIP(ip.slice(7))===4)ip=ip.slice(7);
  const claims=await appCheck.verifyToken(token,{consume:true});
  if(!claims||claims.appId!==allowedAppId||claims.alreadyConsumed!==false)return null;
  return {verified:true,appId:claims.appId,rateSubject:ip};
 };
}
