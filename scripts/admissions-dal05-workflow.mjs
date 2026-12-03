// DAL05: deterministic local editorial workflow. Trusted actor injection is a future server responsibility.
// Never import this rehearsal state into production or treat demo actors as authenticated users.
import {createHash} from 'node:crypto';
import {publicationMetadata,sources} from './admissions-dal02-evidence.mjs';
import {validateFactReferences,facts} from './admissions-dal04-authorities.mjs';
import {evidenceRegistryDigest} from './admissions-dal-l2-academic-governance.mjs';
import {validateEditorialResources} from './admissions-dal-r10d-editorial-resources.mjs';
import {validateEditorialQuestionStandard} from './admissions-dal-l1-question-standard.mjs';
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
 validateEditorialQuestionStandard(a.slug,e.questions);
 validateEditorialResources(e.resources);
 requireThat(r.examScope&&['evergreen','year-specific'].includes(r.examScope.mode),'Explicit evidence scope required');
 if(r.examScope.mode==='year-specific')validateFactReferences(r.examScope.factIds,r.examScope.year,asOf);
 else requireThat(r.examScope.year===null&&Array.isArray(r.examScope.factIds)&&r.examScope.factIds.length===0,'Evergreen scope cannot carry exam facts');
}
// Draft saving permits incomplete text, but not malformed fields or unknown source keys.
// All submit, approval and release transitions still call the strict content validator.
function validateDraftContent(r){
 const a=r.article,e=r.evidence,str=(v,n)=>typeof v==='string'&&v.length<=n;
 requireThat(slug(a.slug)&&categories.includes(a.topic)&&str(a.title,180)&&str(a.summary,500)&&Array.isArray(a.sections)&&a.sections.length<=30&&a.sections.every(s=>Array.isArray(s)&&s.length===2&&s.every(v=>str(v,8000))),'Invalid draft article');
 requireThat(e&&str(e.answer,8000)&&str(e.application,8000)&&str(e.limitations,8000)&&Array.isArray(e.sourceIds)&&e.sourceIds.length<=30&&new Set(e.sourceIds).size===e.sourceIds.length&&e.sourceIds.every(id=>Object.hasOwn(sources,id)),'Unresolved research evidence');
 requireThat(Array.isArray(e.questions)&&e.questions.length<=30&&e.questions.every(q=>q&&Object.keys(q).length===2&&str(q.q,500)&&str(q.a,8000)),'Invalid article questions');
 validateEditorialResources(e.resources,{draft:true});
 const scope=r.examScope;
 requireThat(scope&&Object.keys(scope).length===3&&Array.isArray(scope.factIds)&&scope.factIds.length<=20&&new Set(scope.factIds).size===scope.factIds.length&&scope.factIds.every(v=>str(v,100)&&Object.hasOwn(facts,v)), 'Invalid draft evidence scope');
 requireThat((scope.mode==='evergreen'&&scope.year===null&&scope.factIds.length===0)||(scope.mode==='year-specific'&&Number.isInteger(scope.year)&&scope.year>=2000&&scope.year<=2100),'Invalid draft evidence scope');
}
function authorValid(r,asOf){
 const a=r.author;
 return a&&a.approved===true&&text(a.id)&&text(a.name)&&text(a.designation)&&text(a.bio)&&slug(a.slug)&&validDate(a.approvedAt)&&a.approvedAt<=asOf;
}
export function createEditorialRecord(article,evidence,{examScope={mode:'evergreen',year:null,factIds:[]}}={}){
 requireThat(article&&article.status==='draft'&&article.authorId===null&&article.approvedAt===null,'Only unattributed drafts may enter the rehearsal');
 return clone({article,evidence,examScope,author:null,status:'draft',version:1,revision:1,review:null,consent:null,approval:null,release:null,audit:[]});
}
export function createAdminDraft({title,slug:id,topic},actor,{asOf}={}){
 role(actor,'platform-admin');requireThat(validDate(asOf)&&text(title)&&title.length<=180&&slug(id)&&id.length<=100&&categories.includes(topic),'Invalid draft details');
 const r=createEditorialRecord({slug:id,topic,title:title.trim(),summary:'',sections:[],status:'draft',authorId:null,approvedAt:null},{answer:'',application:'',limitations:'',sourceIds:[],questions:[]});
 r.audit.push({version:1,revision:1,action:'create',from:null,to:'draft',actorId:actor.id,role:actor.role,date:asOf,note:null,digest:digest(r)});return r;
}
function requireCurrentEvidenceReview(r,asOf){requireThat(r.review?.registryDigest===evidenceRegistryDigest(r,asOf),'Evidence registry changed; submit a fresh article review');}
function validConsent(r){
 const c=r.consent;
 return c&&c.mode==='founder-authenticated-delegation'&&c.founderId===r.author?.id&&c.adminId===r.review?.actorId&&c.adminId!==c.founderId&&c.revision===r.revision&&c.digest===digest(r)&&validDate(c.date)&&r.review.date<=c.date&&Number.isSafeInteger(c.version)&&c.version===r.review.version+1;
}
function validApproval(r){
 const a=r.approval;return a&&a.digest===digest(r)&&a.founderId===r.author?.id&&((a.mode==='founder-direct'&&a.actorId===a.founderId)||(a.mode==='admin-on-behalf'&&text(a.actorId)&&a.actorId!==a.founderId&&a.founderConsentConfirmed===true&&validConsent(r)&&a.actorId===r.consent.adminId&&a.consentVersion===r.consent.version));
}
export function transition(record,command,actor,{expectedVersion,asOf}={}){
 requireThat(validDate(asOf),'Invalid workflow date');
 requireThat(record.version===expectedVersion,'Version conflict');
 requireThat(!record.audit.length||record.audit.at(-1).date<=asOf,'Workflow date moved backwards');
 const r=clone(record),action=command?.action;
 const from=r.status;
 if(action==='edit'||action==='save-draft'){
  role(actor,'platform-admin');requireThat(['draft','changes-requested','reviewed','approved','release-ready'].includes(r.status),'Deleted articles cannot be edited');
  const patch=command.patch||{};
  requireThat(Object.keys(patch).every(k=>['title','summary','sections'].includes(k)),'Unsupported article edit');
  Object.assign(r.article,clone(patch));
  if(command.evidence!==undefined){
   const next=clone(command.evidence);
   // Older clients may omit resources; only an explicit [] removes saved selections.
   if(next&& !Object.hasOwn(next,'resources')&&Object.hasOwn(r.evidence,'resources'))next.resources=clone(r.evidence.resources);
   r.evidence=next;
  }
  if(command.examScope!==undefined)r.examScope=clone(command.examScope);
  if(action==='save-draft')validateDraftContent(r);else validateContent(r,asOf);
  r.revision++;r.review=null;r.consent=null;r.approval=null;r.release=null;r.status='draft';
 }else if(action==='assign-author'){
  role(actor,'platform-admin');requireThat(['draft','changes-requested'].includes(r.status),'Author assignment requires draft');
  r.author=clone(command.author);requireThat(authorValid(r,asOf),'Author approval required');r.revision++;r.review=null;r.consent=null;r.approval=null;r.release=null;r.status='draft';
 }else if(action==='submit'){
  role(actor,'platform-admin');requireThat(r.status==='draft','Only draft may be submitted');
  validateContent(r,asOf);requireThat(authorValid(r,asOf),'Author approval required');
  requireThat(actor.id!==r.author.id,'Author cannot review own work');
  requireThat(text(command.note)&&command.note.length<=1000&&command.confirmEvidence===true,'Explicit admin evidence review required');
  r.review={actorId:actor.id,date:asOf,digest:digest(r),registryDigest:evidenceRegistryDigest(r,asOf),note:command.note,version:r.version+1};r.consent=null;r.status='reviewed';
 }else if(action==='authorize-delegation'){
  role(actor,'founder');requireThat(r.status==='reviewed'&&r.review?.digest===digest(r)&&actor.id===r.author?.id&&actor.id!==r.review.actorId&&command.confirmAttribution===true&&!r.consent&&Number.isSafeInteger(r.review.version)&&r.review.version===r.version,'Assigned founder authorization of reviewed revision required');
  requireThat(authorValid(r,asOf),'Author approval required');validateContent(r,asOf);
  requireCurrentEvidenceReview(r,asOf);
  r.consent={mode:'founder-authenticated-delegation',founderId:actor.id,adminId:r.review.actorId,revision:r.revision,digest:digest(r),date:asOf,version:r.version+1};
 }else if(action==='approve'){
  role(actor,'founder');requireThat(r.status==='reviewed'&&r.review?.digest===digest(r)&&actor.id===r.author?.id&&actor.id!==r.review.actorId&&command.confirmAttribution===true,'Assigned founder approval of reviewed revision required');
  requireThat(authorValid(r,asOf),'Author approval required');validateContent(r,asOf);requireCurrentEvidenceReview(r,asOf);r.approval={actorId:actor.id,founderId:r.author.id,mode:'founder-direct',date:asOf,digest:digest(r),version:r.version+1};r.status='approved';
 }else if(action==='approve-on-behalf'){
  role(actor,'platform-admin');requireThat(['draft','reviewed'].includes(r.status)&&authorValid(r,asOf)&&actor.id!==r.author.id&&command.confirmFounderConsent===true&&command.confirmEvidence===true,'Explicit founder consent and admin review required');
  requireThat(command.note===undefined||typeof command.note==='string'&&command.note.length<=1000,'Invalid approval note');validateContent(r,asOf);
  requireThat(r.status==='reviewed'&&r.review?.digest===digest(r)&&validConsent(r)&&r.consent.adminId===actor.id&&r.consent.version===r.version,'Explicit founder consent for this reviewed revision and reviewing administrator required');
  requireCurrentEvidenceReview(r,asOf);
  r.approval={actorId:actor.id,founderId:r.author.id,mode:'admin-on-behalf',founderConsentConfirmed:true,consentVersion:r.consent.version,date:asOf,digest:digest(r),version:r.version+1};r.status='approved';
 }else if(action==='founder-request-changes'){
  role(actor,'founder');requireThat(r.status==='reviewed'&&r.review?.digest===digest(r)&&actor.id===r.author?.id&&actor.id!==r.review.actorId&&text(command.note)&&command.note.length<=1000,'Assigned founder feedback required');
  r.review=null;r.consent=null;r.approval=null;r.release=null;r.status='changes-requested';
 }else if(action==='prepare-release'){
  role(actor,'platform-admin');requireThat(r.status==='approved'&&validApproval(r)&&r.review?.digest===digest(r)&&actor.id!==r.author.id,'Founder-approved revision required for release');
  validateContent(r,asOf);requireThat(authorValid(r,asOf),'Author approval required');
  requireCurrentEvidenceReview(r,asOf);
  const article={...r.article,status:'published',authorId:r.author.id,reviewerId:r.review.actorId,approvedAt:r.approval.date,publishedAt:asOf,modifiedAt:asOf};
  const metadata=publicationMetadata(article,r.author,r.evidence,asOf);
  r.release={mode:'LOCAL_CANDIDATE_ONLY',preparedAt:asOf,digest:digest(r),actorId:actor.id,metadata};r.status='release-ready';
 }else if(action==='delete'){
  role(actor,'platform-admin');requireThat(r.status!=='deleted'&&command.confirmDelete===true,'Confirm deletion');
  r.status='deleted';r.review=null;r.consent=null;r.approval=null;r.release=null;r.revision++;
 }else if(action==='reopen'){
  role(actor,'platform-admin');requireThat(['reviewed','approved','release-ready'].includes(r.status)&&text(command.note),'Reopen note required');
  r.status='draft';r.review=null;r.consent=null;r.approval=null;r.release=null;r.revision++;
 }else throw Error('Unknown action');
 r.version++;r.audit.push({version:r.version,revision:r.revision,action,from,to:r.status,actorId:actor.id,role:actor.role,date:asOf,note:text(command.note)?command.note:null,digest:digest(r),...(action==='submit'?{registryDigest:r.review.registryDigest}:{}),...(action==='authorize-delegation'?{consent:clone(r.consent)}:{}),...(action==='approve'||action==='approve-on-behalf'?{approvalMode:r.approval.mode,founderId:r.approval.founderId,...(action==='approve-on-behalf'?{consentVersion:r.consent.version}:{})}: {})});
 return r;
}
export function releaseCandidate(record,asOf){
 requireThat(validDate(asOf)&&record.status==='release-ready'&&record.release?.digest===digest(record)&&record.review?.digest===digest(record)&&validApproval(record)&&record.release.preparedAt<=asOf,'No valid release candidate');
 requireThat(record.release.mode==='LOCAL_CANDIDATE_ONLY'&&validDate(record.review.date)&&validDate(record.approval.date)&&validDate(record.release.preparedAt)&&record.review.date<=record.approval.date&&record.approval.date<=record.release.preparedAt&&record.author.approvedAt<=record.review.date&&text(record.review.actorId)&&text(record.approval.actorId)&&text(record.release.actorId)&&record.release.actorId!==record.author.id&&record.review.actorId!==record.author.id,'Invalid editorial decision chronology or identities');
 validateContent(record,asOf);requireThat(authorValid(record,asOf),'Author approval required');requireCurrentEvidenceReview(record,asOf);
 const article={...record.article,status:'published',authorId:record.author.id,reviewerId:record.review.actorId,approvedAt:record.approval.date,publishedAt:record.release.preparedAt,modifiedAt:record.release.preparedAt};
 return {...clone(record.release),metadata:publicationMetadata(article,record.author,record.evidence,asOf)};
}
