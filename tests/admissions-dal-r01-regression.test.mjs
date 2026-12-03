import test from 'node:test';
import assert from 'node:assert/strict';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {createEditorialRecord,transition,releaseCandidate} from '../scripts/admissions-dal05-workflow.mjs';
import {approveTranslation,checkedTranslation,sampleTranslation} from '../scripts/admissions-dal10-regional.mjs';
import {approveLeadershipProfile,approveLeadershipMedia,checkedLeadershipMedia} from '../scripts/admissions-dal09-leadership.mjs';
import {createEditorialTracker} from '../scripts/admissions-dal08-measurement.mjs';
const asOf='2026-12-02',author={id:'fixture-author',name:'Synthetic',designation:'Test',bio:'Fixture',slug:'fixture',approved:true,approvedAt:asOf};
const go=(r,action,role,extra={})=>transition(r,{action,...extra},{id:role==='founder'?'fixture-author':'fixture-'+role,role},{expectedVersion:r.version,asOf});
const submit=r=>go(go(go(r,'submit','platform-admin',{note:'Checked',confirmEvidence:true}),'approve','founder',{confirmAttribution:true}),'prepare-release','platform-admin');
const ready=()=>submit(go(createEditorialRecord(drafts[0],evidenceByArticle[drafts[0].slug]),'assign-author','platform-admin',{author}));
test('a reopened and reapproved unchanged article requires a fresh translation approval',()=>{
 const r=ready(),tr=approveTranslation(r,sampleTranslation,{asOf,admin:{id:'tr-admin',role:'platform-admin'},founder:{id:author.id,role:'founder'},confirmMeaning:true,confirmAttribution:true});
 const reopened=go(r,'reopen','platform-admin',{note:'Review again'}),next=submit(reopened);
 assert.notEqual(next.release.digest,r.release.digest);
 assert.throws(()=>checkedTranslation(next,tr,asOf),/Source revision changed/);
});
test('candidate metadata is regenerated; corrupt dates, roles and evidence questions are rejected',()=>{
 const r=ready(),bad=structuredClone(r);bad.release.metadata={wrong:true};assert.equal(releaseCandidate(bad,asOf).metadata.title,r.article.title);
 const chronology=structuredClone(r);chronology.review.date='2026-12-03';assert.throws(()=>releaseCandidate(chronology,asOf),/chronology/);
 const roles=structuredClone(r);roles.release.actorId=roles.approval.actorId;assert.throws(()=>releaseCandidate(roles,asOf),/identities/);
 const open=go(r,'reopen','platform-admin',{note:'Edit evidence'});assert.throws(()=>go(open,'edit','platform-admin',{evidence:{...r.evidence,questions:[{q:'Only a question'}]}}),/Invalid article questions/);
});
test('media approval is bound to the exact profile approval, not just a matching author',()=>{
 const actor={id:author.id,role:'founder'},profile={authorId:author.id,name:author.name,designation:author.designation,slug:author.slug,bio:author.bio,areas:['Study'],references:[{url:'https://sriraama.in/about-us/',checkedOn:asOf}],socialProfiles:[]};
 const p=approveLeadershipProfile(profile,author,actor,{asOf,confirmIdentity:true});
 const media={slug:'fixture',kind:'interview',authorId:author.id,title:'Fixture',summary:'Fixture',recordedOn:asOf,transcript:[{speaker:'Fixture',text:'Fixture'}],recording:null,references:[{url:'https://ies.ed.gov/ncee/wwc/PracticeGuide/1',checkedOn:asOf}],rightsConfirmed:true,participantConsentConfirmed:true};
 const m=approveLeadershipMedia(media,p,author,actor,{asOf,confirmTranscript:true});
 const revised=approveLeadershipProfile({...profile,areas:['Different area']},author,actor,{asOf,confirmIdentity:true});
 assert.throws(()=>checkedLeadershipMedia(m,revised,author,asOf),/no longer matches/);
});
test('measurement catalogue cannot be expanded by later caller mutation; consent withdrawal clears accrued dwell',()=>{
 const path='/sri-raama/insights/jee/fixture/',catalogue=[{path,sourceIds:['ies']}],events=[];
 const t=createEditorialTracker({catalogue,path,environment:'production',releaseAuthorized:true,sink:(name,params)=>events.push({name,params})});
 catalogue[0].sourceIds.push('unapproved');t.setConsent(true);assert.equal(t.reference('unapproved'),false);
 for(let i=0;i<=20;i++)t.sample({now:i*1000,visible:true,focused:true,depth:10});
 t.setConsent(false);t.setConsent(true);
 for(let i=0;i<=15;i++)t.sample({now:30000+i*1000,visible:true,focused:true,depth:10});
 assert.equal(events.filter(x=>x.name==='dal_active_read').length,0);
});
