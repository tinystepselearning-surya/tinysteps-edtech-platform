// L2-R03B: translation state machine; no new live collections or authority.
import {createHash} from 'node:crypto';
import {validateTranslation,approveTranslation,checkedTranslation} from '../../../scripts/admissions-dal10-regional.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const need=ok=>{if(!ok)throw Error('Translation workflow unavailable');};
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(a=>Object.hasOwn(x,a));
const str=(x,n)=>typeof x==='string'&&x.length<=n;
const integer=x=>Number.isSafeInteger(x)&&x>=1;
export const translationKey=(articleId,v)=>hash(['te-IN',articleId,v]);
export const translationDigest=hash;
export const translationSource=(r)=>({version:r.version,revision:r.revision,digest:r.release?.digest??null,preparedAt:r.release?.preparedAt??null});
export const currentTranslation=(r,t)=>r.status==='release-ready'&&r.examScope.mode==='evergreen'&&JSON.stringify(translationSource(r))===JSON.stringify(t?.source);
export function blankTranslation(r){
 return {title:'',summary:'',answer:'',sections:r.article.sections.map(()=>['','']),application:'',limitations:'',questions:(r.evidence.questions??[]).map(()=>({q:'',a:''})),resources:(r.evidence.resources??[]).map(x=>({id:x.id,label:'',reason:''}))};
}
export function validateTranslationDraft(r,c){
 const empty=blankTranslation(r);
 need(exact(c,Object.keys(empty))&&str(c.title,180)&&str(c.summary,500)&&str(c.answer,8000)&&str(c.application,8000)&&str(c.limitations,8000));
 need(Array.isArray(c.sections)&&c.sections.length===empty.sections.length&&c.sections.every(x=>Array.isArray(x)&&x.length===2&&x.every(v=>str(v,8000))));
 need(Array.isArray(c.questions)&&c.questions.length===empty.questions.length&&c.questions.every(x=>exact(x,['q','a'])&&str(x.q,8000)&&str(x.a,8000)));
 need(Array.isArray(c.resources)&&c.resources.length===empty.resources.length&&c.resources.every((x,i)=>exact(x,['id','label','reason'])&&x.id===empty.resources[i].id&&str(x.label,180)&&str(x.reason,600)));
 if(Buffer.byteLength(JSON.stringify(c),'utf8')>250000)throw Error('Translation content too large');
}
export function transitionTranslation(r,previous,input,actor,now){
 const asOf=now.slice(0,10),action=input.action;
 need(r.status==='release-ready'&&r.examScope.mode==='evergreen'&&actor&&integer(actor.grantRevision));
 const version=(previous?.version??0)+1;need(integer(version));
 const active=!!previous&&currentTranslation(r,previous);
 const base={version,source:translationSource(r),founderId:r.author.id,actorId:actor.id,role:actor.role,grantRevision:actor.grantRevision,occurredAt:now,previousDigest:previous?hash(previous):null,action};
 if(action==='save'){
  need(actor.role==='platform-admin'&&actor.id!==r.author.id&&(!active||previous.status!=='submitted'));
  validateTranslationDraft(r,input.content);
  return {...base,status:'draft',content:structuredClone(input.content),review:null,candidate:null,note:null};
 }
 need(active&&previous.founderId===r.author.id&&previous.occurredAt<=now);
 const c=previous.content;validateTranslationDraft(r,c);
 if(action==='submit'){
  need(actor.role==='platform-admin'&&actor.id!==r.author.id&&previous.status==='draft'&&input.confirmMeaning===true);
  validateTranslation(r,c,asOf);
  return {...base,status:'submitted',content:c,review:{reviewerId:actor.id,reviewVersion:version,reviewedAt:now,contentDigest:hash(c)},candidate:null,note:null};
 }
 need(actor.role==='founder'&&actor.id===r.author.id&&previous.status==='submitted'&&previous.review?.reviewerId!==actor.id&&previous.review?.contentDigest===hash(c));
 if(action==='return'){
  need(str(input.note,1000)&&input.note.trim().length>0);
  return {...base,status:'returned',content:c,review:null,candidate:null,note:input.note.trim()};
 }
 need(action==='approve'&&input.confirmAttribution===true&&input.confirmMeaning===true);
 const candidate=approveTranslation(r,c,{asOf,admin:{id:previous.review.reviewerId,role:'platform-admin'},founder:{id:actor.id,role:'founder'},confirmMeaning:true,confirmAttribution:true});
 return {...base,status:'approved',content:c,review:previous.review,candidate,note:null};
}
export function verifyApprovedTranslation(r,t,prior,asOf){
 need(currentTranslation(r,t)&&t.status==='approved'&&t.action==='approve'&&t.role==='founder'&&t.actorId===r.author.id&&t.founderId===r.author.id&&integer(t.grantRevision));
 need(prior?.status==='submitted'&&prior.action==='submit'&&prior.role==='platform-admin'&&prior.actorId===t.review?.reviewerId&&prior.actorId!==t.actorId&&prior.version===t.version-1&&prior.version===t.review.reviewVersion&&currentTranslation(r,prior)&&prior.founderId===t.founderId&&integer(prior.grantRevision)&&prior.occurredAt<=t.occurredAt&&prior.occurredAt===t.review.reviewedAt&&hash(prior)===t.previousDigest&&hash(prior.content)===hash(t.content)&&t.review.contentDigest===hash(t.content)&&hash(prior.review)===hash(t.review));
 const p=checkedTranslation(r,t.candidate,asOf);
 need(p.reviewerId===prior.actorId&&p.ownerId===t.actorId&&p.approvedAt===t.occurredAt.slice(0,10)&&hash(p.content)===hash(t.content));
 return t.candidate;
}
