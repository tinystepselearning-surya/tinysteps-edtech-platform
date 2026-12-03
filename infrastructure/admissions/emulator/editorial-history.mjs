// DAL-R08: bounded current projection, immutable event log and content-revision snapshots.
import {createHash} from 'node:crypto';
export const recentAuditLimit=20;
export const releasePageSize=25;
export const releaseReviewLimit=500;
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
 if(Buffer.byteLength(json,'utf8')>650000||Buffer.byteLength(content,'utf8')>650000)throw Error('Editorial record too large');
 const snapshotDigest=digest(revisionPayload(current));
 if(events.at(-1)?.digest!==snapshotDigest)throw Error('Editorial revision digest mismatch');
 return {current,events,recordDigest:digest(current),snapshotDigest,content};
}
export async function collectReleaseRows(query,scope,validate){
 const rows=[],ids=new Set();let after=null;
 for(;;){
  const page=await query({...scope,status:'release-ready',limit:releasePageSize,...(after?{after}:{})});
  if(!Array.isArray(page)||page.length>releasePageSize)throw Error('Invalid publication page');
  for(const x of page){
   if(!validate(x)||ids.has(x.articleId)||(after!==null&&x.articleId<=after))throw Error('Invalid publication inventory');
   ids.add(x.articleId);rows.push(x);after=x.articleId;
   if(rows.length>releaseReviewLimit)throw Error('Publication review exceeds safe single-transaction capacity; partitioned release validation required');
  }
  if(page.length<releasePageSize)return rows;
 }
}
