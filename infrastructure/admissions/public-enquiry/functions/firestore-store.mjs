// Transactional Firestore adapter; Admin SDK server only, never direct client writes.
import {EnquiryError} from './contract.mjs';
import {isEnquiryCurrent} from './lifecycle.mjs';
export const collection='publicEnquiries';
export const rateCollection='publicEnquiryRateLimits';
export function createFirestoreEnquiryStore(db){
 if(!db||typeof db.runTransaction!=='function'||typeof db.collection!=='function')throw new TypeError('Firestore adapter required');
 return {async accept({id,fingerprint,record,rateKeys,rateExpiry,acceptedAtMs}){
  return db.runTransaction(async tx=>{
   const ref=db.collection(collection).doc(id),existing=await tx.get(ref);
   if(existing.exists){
    const old=existing.data();
    if(!isEnquiryCurrent(old,acceptedAtMs))throw new EnquiryError(410,'REQUEST_EXPIRED');
    if(old.fingerprint!==fingerprint)throw new EnquiryError(409,'REQUEST_CONFLICT');
    return {receipt:old.receipt};
   }
   const refs=rateKeys.map(r=>db.collection(rateCollection).doc(r.id));
   const rows=await Promise.all(refs.map(r=>tx.get(r)));
   const counts=rows.map(s=>s.exists?s.data().count:0);
   if(counts.some((n,i)=>!Number.isSafeInteger(n)||n<0||n>=rateKeys[i].limit))throw new EnquiryError(429,'TRY_LATER');
   tx.create(ref,{...record,fingerprint});
   for(let i=0;i<refs.length;i++)tx.set(refs[i],{count:counts[i]+1,expiresAt:rateExpiry});
   return {receipt:record.receipt};
  });
 }};
}
