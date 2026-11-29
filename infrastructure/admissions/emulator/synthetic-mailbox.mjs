// Local review only. Shared lab key is NOT a real mailbox authentication mechanism.
import {createHash,timingSafeEqual} from 'node:crypto';
import {assertEmulatorEnvironment} from './staff-service.mjs';
const digest=x=>createHash('sha256').update(x).digest();
const emailOk=x=>typeof x==='string'&&/^sample-[a-z0-9-]{1,48}@example\.invalid$/.test(x);
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Reflect.ownKeys(x).length===keys.length&&keys.every(k=>Object.getOwnPropertyDescriptor(x,k)?.enumerable&&'value' in Object.getOwnPropertyDescriptor(x,k));
const need=(ok)=>{if(!ok)throw Error('Synthetic mailbox unavailable');};
export function createSyntheticMailbox(key){
 assertEmulatorEnvironment();
 need(typeof key==='string'&&key.length>=20&&key.length<=128);
 const keyDigest=digest(key),entries=new Map();
 function prune(){for(const [email,m] of entries)if(m.expiresAt<=Date.now())entries.delete(email);}
 async function deliverInvitation(message){
  assertEmulatorEnvironment();prune();
  need(exact(message,['email','personId','secret','expiresAt'])&&emailOk(message.email)&&/^person-[a-z0-9-]{1,80}$/.test(message.personId)&&/^[a-f0-9]{64}$/.test(message.secret)&&Number.isSafeInteger(message.expiresAt)&&message.expiresAt>Date.now());
  need(entries.has(message.email)||entries.size<25);
  entries.set(message.email,{...message});
 }
 async function accept(input,redeem){
  assertEmulatorEnvironment();prune();
  need(exact(input,['email','mailboxKey','password'])&&emailOk(input.email)&&typeof input.mailboxKey==='string'&&input.mailboxKey.length<=128&&timingSafeEqual(digest(input.mailboxKey),keyDigest)&&typeof input.password==='string'&&input.password.length>=12&&input.password.length<=128&&typeof redeem==='function');
  const m=entries.get(input.email);need(m);
  const result=await redeem({personId:m.personId,secret:m.secret,password:input.password});
  need(result?.state==='completed'&&result.productionAuthorized===false);
  // Do not delete a replacement delivered while an acceptance was in flight.
  if(entries.get(input.email)===m)entries.delete(input.email);
  return {state:'completed',loginStatus:'disabled',productionAuthorized:false};
 }
 return Object.freeze({deliverInvitation,accept});
}
