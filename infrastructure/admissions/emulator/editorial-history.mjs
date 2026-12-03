// DAL-R08: bounded current projection, immutable event log and content-revision snapshots.
import {createHash} from 'node:crypto';
export const recentAuditLimit=20;
export const releasePageSize=8;
export const releaseReviewLimit=500;
export const releaseInventoryByteLimit=4*1024*1024;
export const editorialRecordByteLimit=650000;
export const editorialTransactionLimits=Object.freeze({readDocuments:1800,readBytes:16*1024*1024,writeDocuments:200,writeBytes:6*1024*1024});
// Application estimates, not Firestore wire/index size or quota guarantees. Reserve overhead per document.
export const editorialPayloadBytes=value=>Buffer.byteLength(JSON.stringify(value??null),'utf8')+2048;
export function guardEditorialTransaction(tx,{encode=(path,value)=>value,limits=editorialTransactionLimits}={}){
 const usage={readDocuments:0,readBytes:0,writeDocuments:0,writeBytes:0};
 function reserve(kind,values){
  const docs=kind+'Documents',bytes=kind+'Bytes';
  const nextDocs=usage[docs]+values.length,nextBytes=usage[bytes]+values.reduce((n,v)=>n+editorialPayloadBytes(v),0);
  if(nextDocs>limits[docs]||nextBytes>limits[bytes])throw Error('Editorial transaction '+kind+' capacity exceeded');
  usage[docs]=nextDocs;usage[bytes]=nextBytes;
 }
 return {...tx,read:async path=>{const value=await tx.read(path);reserve('read',[encode(path,value)]);return value;},
  ...Object.fromEntries(['queue','profiles','history'].filter(k=>typeof tx[k]==='function').map(k=>[k,async(...args)=>{
   const rows=await tx[k](...args);if(!Array.isArray(rows))throw Error('Invalid editorial query result');
   reserve('read',k==='queue'?rows.map(x=>encode('reviewDalEditorialArticles/'+x.articleId,x)):rows);return rows;
  }])),
  create:async(path,value)=>{reserve('write',[encode(path,value)]);return tx.create(path,value);},
  replace:async(path,value)=>{reserve('write',[encode(path,value)]);return tx.replace(path,value);},
  capacitySnapshot:()=>({...usage,limits:{...limits},basis:'ESTIMATED_UTF8_JSON_PLUS_DOCUMENT_OVERHEAD'})
 };
}
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export const recordDigest=digest;
export const revisionKey=(articleId,revision)=>createHash('sha256').update(articleId+':'+revision).digest('hex');
export function revisionPayload(record){
 return [record.revision,record.article,record.evidence,record.examScope,record.author];
}
export function compactEditorialWrite(next,previousVersion){
 const events=next.audit.filter(e=>e.version>previousVersion);
 if(!Number.isSafeInteger(previousVersion)||previousVersion<0||events.length!==next.version-previousVersion||!events.every((e,i)=>e.version===previousVersion+i+1))throw Error('Non-contiguous editorial events');
 const current={...next,audit:next.audit.slice(-recentAuditLimit)};
 const json=JSON.stringify(current),content=JSON.stringify(revisionPayload(current));
 if(Buffer.byteLength(json,'utf8')>editorialRecordByteLimit||Buffer.byteLength(content,'utf8')>editorialRecordByteLimit)throw Error('Editorial record too large');
 const snapshotDigest=digest(revisionPayload(current));
 if(events.at(-1)?.digest!==snapshotDigest)throw Error('Editorial revision digest mismatch');
 return {current,events,recordDigest:digest(current),snapshotDigest,content};
}
export async function collectReleaseRows(query,scope,validate){
 const rows=[],ids=new Set();let after=null,inventoryBytes=0;
 for(;;){
  const page=await query({...scope,status:'release-ready',limit:releasePageSize,...(after?{after}:{})});
  if(!Array.isArray(page)||page.length>releasePageSize)throw Error('Invalid publication page');
  for(const x of page){
   if(!validate(x)||ids.has(x.articleId)||(after!==null&&x.articleId<=after))throw Error('Invalid publication inventory');
   inventoryBytes+=editorialPayloadBytes(x);
   if(inventoryBytes>releaseInventoryByteLimit)throw Error('Publication review exceeds safe payload capacity; partitioned release validation required');
   ids.add(x.articleId);rows.push(x);after=x.articleId;
   if(rows.length>releaseReviewLimit)throw Error('Publication review exceeds safe single-transaction capacity; partitioned release validation required');
  }
  if(page.length<releasePageSize)return rows;
 }
}
