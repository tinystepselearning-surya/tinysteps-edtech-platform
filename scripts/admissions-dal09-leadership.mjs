// DAL09 — source-backed leadership profile and multimedia candidate contract.
// The institutional snapshot is not consent to publish a personal profile or attributed work.
import {createHash} from 'node:crypto';
import {leaders,authoritySources} from './admissions-leadership-content.mjs';
export const founderSnapshot=Object.freeze({name:leaders[0].name,designation:leaders[0].role,source:authoritySources.about,status:'institution-published; owner confirmation pending'});
export const mediaBriefs=Object.freeze([
 {kind:'interview',title:'How should students balance board and entrance preparation?',purpose:'An academic leadership interview about planning, conceptual learning and feedback.',prompts:['How do you distinguish understanding from syllabus completion?','How should a student balance written and objective practice?','What should families look for in progress feedback?']},
 {kind:'video',title:'Understanding the transition from Class 10 to Intermediate',purpose:'A concise educational video on stream decisions and readiness.',prompts:['What questions should students ask before selecting a stream?','Which study habits need to change?','Where should families verify current requirements?']},
 {kind:'seminar',title:'Engineering and medical pathways: an informed decision',purpose:'A recorded seminar with accessible transcript and verified official references.',prompts:['How can students compare academic interests and career options?','Which examination and counselling sources should families consult?','What alternatives should students explore?']}
]);
const clone=structuredClone;
const requireThat=(ok,msg)=>{if(!ok)throw Error(msg);};
const text=(x,max=8000)=>typeof x==='string'&&x.trim().length>0&&x.length<=max;
const slug=x=>typeof x==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x)&&x.length<=100;
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const url=(x,hosts)=>{try{const u=new URL(x);return u.protocol==='https:'&&hosts.includes(u.hostname)&&!u.username&&!u.password&&!u.port&&!u.hash&&u.href===x;}catch{return false;}};
const institutionHosts=['sriraama.in','www.sriraama.in','admissions.tinystepslearning.com'];
const socialHosts=['www.linkedin.com','linkedin.com','www.youtube.com','youtube.com','www.facebook.com','facebook.com','www.instagram.com','instagram.com'];
const mediaHosts=[...institutionHosts,'www.youtube.com','youtube.com','youtu.be'];
function checked(ref,asOf,hosts){
 return exact(ref,['url','checkedOn'])&&url(ref.url,hosts)&&date(ref.checkedOn)&&ref.checkedOn<=asOf;
}
function profileShape(profile,author,asOf){
 requireThat(date(asOf)&&author?.approved===true&&date(author.approvedAt)&&author.approvedAt<=asOf,'Author approval required');
 requireThat(exact(profile,['authorId','name','designation','slug','bio','areas','references','socialProfiles']),'Unexpected profile fields');
 requireThat(profile.authorId===author.id&&profile.name===author.name&&profile.designation===author.designation&&profile.slug===author.slug&&profile.bio===author.bio&&slug(profile.slug)&&text(profile.bio),'Profile does not match approved author');
 requireThat(Array.isArray(profile.areas)&&profile.areas.length<=12&&profile.areas.every(x=>text(x,120))&&new Set(profile.areas).size===profile.areas.length,'Invalid areas of expertise');
 requireThat(Array.isArray(profile.references)&&profile.references.length>0&&profile.references.length<=10&&profile.references.every(r=>checked(r,asOf,institutionHosts)),'Institutional profile source required');
 requireThat(Array.isArray(profile.socialProfiles)&&profile.socialProfiles.length<=8&&profile.socialProfiles.every(r=>checked(r,asOf,socialHosts))&&new Set(profile.socialProfiles.map(r=>r.url)).size===profile.socialProfiles.length,'Invalid social profile reference');
}
function confirmApproval(record,actor,asOf,confirmation){
 requireThat(actor?.role==='founder'&&actor.id===record.authorId&&text(actor.id,160)&&confirmation===true&&date(asOf),'Explicit assigned founder approval required');
 return {mode:'LOCAL_CANDIDATE_ONLY',record:clone(record),approval:{actorId:actor.id,approvedAt:asOf,digest:digest(record)}};
}
function approvalRecord(candidate,asOf){
 requireThat(date(asOf)&&candidate?.mode==='LOCAL_CANDIDATE_ONLY'&&date(candidate.approval?.approvedAt)&&candidate.approval.approvedAt<=asOf&&text(candidate.approval.actorId,160)&&candidate.approval.digest===digest(candidate.record),'Invalid or changed approval record');
 return candidate.approval.approvedAt;
}
export function approveLeadershipProfile(profile,author,actor,{asOf,confirmIdentity=false}={}){
 profileShape(profile,author,asOf);
 return confirmApproval(profile,actor,asOf,confirmIdentity);
}
export function checkedLeadershipProfile(candidate,author,asOf){
 const approvedAt=approvalRecord(candidate,asOf);
 profileShape(candidate.record,author,approvedAt);
 requireThat(candidate.approval.actorId===author.id,'Assigned founder approval required');
 return clone(candidate.record);
}
function mediaShape(media,profile,asOf){
 requireThat(exact(media,['slug','kind','authorId','title','summary','recordedOn','transcript','recording','references','rightsConfirmed','participantConsentConfirmed']),'Unexpected media fields');
 requireThat(profile&&media.authorId===profile.authorId&&slug(media.slug)&&['interview','video','seminar'].includes(media.kind)&&text(media.title,180)&&text(media.summary,500)&&date(media.recordedOn)&&media.recordedOn<=asOf,'Incomplete media record');
 requireThat(media.rightsConfirmed===true&&media.participantConsentConfirmed===true,'Media rights and participant consent required');
 requireThat(Array.isArray(media.transcript)&&media.transcript.length>0&&media.transcript.length<=200&&media.transcript.every(s=>exact(s,['speaker','text'])&&text(s.speaker,120)&&text(s.text,8000)),'Accessible transcript required');
 requireThat(Array.isArray(media.references)&&media.references.length>0&&media.references.length<=20&&media.references.every(r=>checked(r,asOf,[...institutionHosts,'jeemain.nta.nic.in','jeeadv.ac.in','josaa.nic.in','neet.nta.nic.in','mcc.nic.in','ies.ed.gov','doi.org','educationendowmentfoundation.org.uk','www.oecd.org','cets.apsche.ap.gov.in'])),'Reviewed evidence references required');
 requireThat(media.recording===null?media.kind==='interview':checked(media.recording,asOf,mediaHosts),'Verified recording required for video or seminar');
}
export function approveLeadershipMedia(media,profileCandidate,author,actor,{asOf,confirmTranscript=false}={}){
 const profile=checkedLeadershipProfile(profileCandidate,author,asOf);
 mediaShape(media,profile,asOf);
 const candidate=confirmApproval(media,actor,asOf,confirmTranscript);
 candidate.profileDigest=digest(profileCandidate);
 candidate.approval.digest=digest([candidate.record,candidate.profileDigest]);
 return candidate;
}
export function checkedLeadershipMedia(candidate,profileCandidate,author,asOf){
 requireThat(candidate?.profileDigest===digest(profileCandidate)&&candidate?.approval?.digest===digest([candidate.record,candidate.profileDigest]),'Media approval no longer matches profile');
 const approvedAt=approvalRecord({...candidate,approval:{...candidate.approval,digest:digest(candidate.record)}},asOf);
 const profile=checkedLeadershipProfile(profileCandidate,author,approvedAt);
 mediaShape(candidate.record,profile,approvedAt);
 requireThat(candidate.approval.actorId===author.id,'Assigned founder approval required');
 return clone(candidate.record);
}
