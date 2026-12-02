// DAL05: deterministic local editorial workflow. Trusted actor injection is a future server responsibility.
// Never import this rehearsal state into production or treat demo actors as authenticated users.
import {createHash} from 'node:crypto';
import {publicationMetadata,sources} from './admissions-dal02-evidence.mjs';
import {validateFactReferences} from './admissions-dal04-authorities.mjs';
const clone=structuredClone;
const text=v=>typeof v==='string'&&v.trim().length>0;
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const slug=v=>typeof v==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
const categories=['intermediate','jee','neet','eapcet','career-guidance','parent-guidance'];
const requireThat=(ok,message)=>{if(!ok)throw Error(message);};
const role=(actor,wanted)=>requireThat(actor&&text(actor.id)&&actor.role===wanted,'Role not permitted');
const digest=r=>createHash('sha256').update(JSON.stringify([r.revision,r.article,r.evidence,r.examScope,r.author])).digest('hex');
function validateContent(r,asOf){
 const a=r.article,e=r.evidence;
 requireThat(slug(a.slug)&&categories.includes(a.topic)&&text(a.title)&&a.title.length<=180&&text(a.summary)&&a.summary.length<=500&&Array.isArray(a.sections)&&a.sections.length>0&&a.sections.length<=30&&a.sections.every(s=>Array.isArray(s)&&s.length===2&&s.every(v=>text(v)&&v.length<=8000)),'Incomplete article');
 requireThat(e&&text(e.answer)&&text(e.application)&&text(e.limitations)&&Array.isArray(e.sourceIds)&&e.sourceIds.length&&new Set(e.sourceIds).size===e.sourceIds.length&&e.sourceIds.every(id=>Object.hasOwn(sources,id)&&sources[id].checkedOn<=asOf),'Unresolved research evidence');
 requireThat(Array.isArray(e.questions)&&e.questions.length<=30&&e.questions.every(q=>q&&Object.keys(q).length===2&&text(q.q)&&q.q.length<=500&&text(q.a)&&q.a.length<=8000),'Invalid article questions');
 requireThat(r.examScope&&['evergreen','year-specific'].includes(r.examScope.mode),'Explicit evidence scope required');
 if(r.examScope.mode==='year-specific')validateFactReferences(r.examScope.factIds,r.examScope.year,asOf);
 else requireThat(r.examScope.year===null&&Array.isArray(r.examScope.factIds)&&r.examScope.factIds.length===0,'Evergreen scope cannot carry exam facts');
}
function authorValid(r,asOf){
 const a=r.author;
 return a&&a.approved===true&&text(a.id)&&text(a.name)&&text(a.designation)&&text(a.bio)&&slug(a.slug)&&validDate(a.approvedAt)&&a.approvedAt<=asOf;
}
export function createEditorialRecord(article,evidence,{examScope={mode:'evergreen',year:null,factIds:[]}}={}){
 requireThat(article&&article.status==='draft'&&article.authorId===null&&article.approvedAt===null,'Only unattributed drafts may enter the rehearsal');
 return clone({article,evidence,examScope,author:null,status:'draft',version:1,revision:1,review:null,approval:null,release:null,audit:[]});
}
export function transition(record,command,actor,{expectedVersion,asOf}={}){
 requireThat(validDate(asOf),'Invalid workflow date');
 requireThat(record.version===expectedVersion,'Version conflict');
 requireThat(!record.audit.length||record.audit.at(-1).date<=asOf,'Workflow date moved backwards');
 const r=clone(record),action=command?.action;
 const from=r.status;
 if(action==='edit'){
  role(actor,'editor');requireThat(['draft','changes-requested'].includes(r.status),'Reopen before editing');
  const patch=command.patch||{};
  requireThat(Object.keys(patch).every(k=>['title','summary','sections'].includes(k)),'Unsupported article edit');
  Object.assign(r.article,clone(patch));
  if(command.evidence!==undefined)r.evidence=clone(command.evidence);
  if(command.examScope!==undefined)r.examScope=clone(command.examScope);
  validateContent(r,asOf);r.revision++;r.review=null;r.approval=null;r.release=null;r.status='draft';
 }else if(action==='assign-author'){
  role(actor,'owner');requireThat(['draft','changes-requested'].includes(r.status),'Author assignment requires draft');
  r.author=clone(command.author);requireThat(authorValid(r,asOf),'Author approval required');r.revision++;r.review=null;r.approval=null;r.release=null;r.status='draft';
 }else if(action==='submit'){
  role(actor,'editor');requireThat(r.status==='draft','Only draft may be submitted');validateContent(r,asOf);requireThat(authorValid(r,asOf),'Author approval required');r.status='in-review';
 }else if(action==='request-changes'){
  role(actor,'reviewer');requireThat(r.status==='in-review'&&text(command.note),'Review note required');r.review=null;r.approval=null;r.release=null;r.status='changes-requested';
 }else if(action==='review'){
  role(actor,'reviewer');requireThat(r.status==='in-review'&&text(command.note)&&command.confirmEvidence===true,'Explicit evidence review required');
  requireThat(actor.id!==r.author?.id,'Author cannot review own work');validateContent(r,asOf);r.review={actorId:actor.id,date:asOf,digest:digest(r),note:command.note};r.status='reviewed';
 }else if(action==='approve'){
  role(actor,'founder');requireThat(r.status==='reviewed'&&r.review?.digest===digest(r)&&actor.id===r.author?.id&&actor.id!==r.review.actorId&&command.confirmAttribution===true,'Assigned founder approval of reviewed revision required');
  requireThat(authorValid(r,asOf),'Author approval required');validateContent(r,asOf);r.approval={actorId:actor.id,date:asOf,digest:digest(r)};r.status='approved';
 }else if(action==='founder-request-changes'){
  role(actor,'founder');requireThat(r.status==='reviewed'&&r.review?.digest===digest(r)&&actor.id===r.author?.id&&actor.id!==r.review.actorId&&text(command.note)&&command.note.length<=1000,'Assigned founder feedback required');
  r.review=null;r.approval=null;r.release=null;r.status='changes-requested';
 }else if(action==='prepare-release'){
  role(actor,'publisher');requireThat(r.status==='approved'&&r.approval?.digest===digest(r)&&r.review?.digest===digest(r)&&actor.id!==r.review.actorId&&actor.id!==r.approval.actorId,'Independent release of approved revision required');
  validateContent(r,asOf);requireThat(authorValid(r,asOf),'Author approval required');
  const article={...r.article,status:'published',authorId:r.author.id,reviewerId:r.review.actorId,approvedAt:r.approval.date,publishedAt:asOf,modifiedAt:asOf};
  const metadata=publicationMetadata(article,r.author,r.evidence,asOf);
  r.release={mode:'LOCAL_CANDIDATE_ONLY',preparedAt:asOf,digest:digest(r),actorId:actor.id,metadata};r.status='release-ready';
 }else if(action==='reopen'){
  role(actor,'owner');requireThat(['in-review','reviewed','approved','release-ready'].includes(r.status)&&text(command.note),'Reopen note required');
  r.status='draft';r.review=null;r.approval=null;r.release=null;r.revision++;
 }else throw Error('Unknown action');
 r.version++;r.audit.push({version:r.version,revision:r.revision,action,from,to:r.status,actorId:actor.id,role:actor.role,date:asOf,note:text(command.note)?command.note:null,digest:digest(r)});
 return r;
}
export function releaseCandidate(record,asOf){
 requireThat(validDate(asOf)&&record.status==='release-ready'&&record.release?.digest===digest(record)&&record.review?.digest===digest(record)&&record.approval?.digest===digest(record)&&record.release.preparedAt<=asOf,'No valid release candidate');
 requireThat(record.release.mode==='LOCAL_CANDIDATE_ONLY'&&validDate(record.review.date)&&validDate(record.approval.date)&&validDate(record.release.preparedAt)&&record.review.date<=record.approval.date&&record.approval.date<=record.release.preparedAt&&record.author.approvedAt<=record.review.date&&text(record.review.actorId)&&text(record.approval.actorId)&&text(record.release.actorId)&&new Set([record.review.actorId,record.approval.actorId,record.release.actorId]).size===3&&record.review.actorId!==record.author.id&&record.approval.actorId===record.author.id,'Invalid editorial decision chronology or identities');
 validateContent(record,asOf);requireThat(authorValid(record,asOf),'Author approval required');
 const article={...record.article,status:'published',authorId:record.author.id,reviewerId:record.review.actorId,approvedAt:record.approval.date,publishedAt:record.release.preparedAt,modifiedAt:record.release.preparedAt};
 return {...clone(record.release),metadata:publicationMetadata(article,record.author,record.evidence,asOf)};
}
