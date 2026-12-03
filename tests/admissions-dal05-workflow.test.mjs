import test from 'node:test';
import assert from 'node:assert/strict';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {createEditorialRecord,createAdminDraft,transition,releaseCandidate} from '../scripts/admissions-dal05-workflow.mjs';
const date='2026-12-02',draft=drafts[0],evidence=evidenceByArticle[draft.slug];
const actors={'platform-admin':{id:'admin',role:'platform-admin'},founder:{id:'author',role:'founder'}};
const author={id:'author',name:'Synthetic',designation:'Test',bio:'Test fixture',slug:'synthetic',approved:true,approvedAt:date};
const start=(scope)=>createEditorialRecord(draft,evidence,scope);
const go=(r,action,actor,extra={},asOf=date)=>transition(r,{action,...extra},actors[actor],{expectedVersion:r.version,asOf});
const reviewed=r=>go(go(r,'assign-author','platform-admin',{author}),'submit','platform-admin',{note:'Checked sources',confirmEvidence:true});
const approved=r=>go(reviewed(r),'approve','founder',{confirmAttribution:true});
test('full workflow is immutable, versioned, audited and produces local-only metadata',()=>{
 const original=start(),r=go(approved(original),'prepare-release','platform-admin');
 assert.equal(original.status,'draft');assert.equal(r.status,'release-ready');assert.equal(r.audit.length,4);
 assert.equal(r.version,5);assert.equal(releaseCandidate(r,date).mode,'LOCAL_CANDIDATE_ONLY');
 assert.equal(r.release.metadata.schema['@graph'][0].headline,draft.title);
 assert.equal(r.article.status,'draft');assert.equal(r.article.authorId,null);
});
test('reject invalid transitions, unapproved authors, evidence, stale writes and self-review',()=>{
 const r=start();
 assert.throws(()=>go(r,'submit','platform-admin'),/Author approval/);
 assert.throws(()=>go(r,'assign-author','founder',{author}),/Role/);
 assert.throws(()=>go(r,'assign-author','platform-admin',{author:{...author,approved:false}}),/Author approval/);
 assert.throws(()=>go(r,'edit','platform-admin',{evidence:{...evidence,sourceIds:['missing']}}),/Unresolved/);
 assert.throws(()=>go(r,'prepare-release','platform-admin'),/Founder-approved revision/);
 assert.throws(()=>transition(r,{action:'submit'},actors['platform-admin'],{expectedVersion:0,asOf:date}),/Version conflict/);
 const assigned=go(r,'assign-author','platform-admin',{author:{...author,id:'admin'}});
 assert.throws(()=>go(assigned,'submit','platform-admin',{note:'Review',confirmEvidence:true}),/cannot review/);
});
test('request changes and reopen invalidate previous decisions',()=>{
 const r=approved(start()),reopened=go(r,'reopen','platform-admin',{note:'New text'});
 assert.equal(reopened.review,null);assert.equal(reopened.approval,null);assert.equal(reopened.release,null);
 const edited=go(reopened,'edit','platform-admin',{patch:{title:'Revised title'}});
 assert.ok(edited.revision>r.revision);
 assert.throws(()=>go(edited,'prepare-release','platform-admin'),/Founder-approved revision/);
 const submitted=go(edited,'submit','platform-admin',{note:'Checked',confirmEvidence:true}),changes=go(submitted,'founder-request-changes','founder',{note:'Clarify sources'});
 assert.equal(changes.status,'changes-requested');
});
test('changed content and expired official facts cannot be released',()=>{
 const a=approved(start()),tampered=structuredClone(a);tampered.article.title='changed after approval';
 assert.throws(()=>go(tampered,'prepare-release','platform-admin'),/Founder-approved revision/);
 const scoped=start({examScope:{mode:'year-specific',year:2027,factIds:['jee-advanced-2027-exam-date']}});
 const r=go(approved(scoped),'prepare-release','platform-admin');
 assert.throws(()=>releaseCandidate(r,'2026-12-10'),/stale/);
 assert.throws(()=>go(approved(scoped),'prepare-release','platform-admin',{},'2026-12-10'),/stale/);
});

test('only two roles exist and admin cannot impersonate direct founder approval',()=>{
 const r=reviewed(start());
 assert.equal(r.review.actorId,'admin');
 assert.throws(()=>go(r,'approve','platform-admin',{confirmAttribution:true}),/Role/);
 for(const role of ['owner','editor','reviewer','publisher'])assert.throws(()=>transition(r,{action:'reopen',note:'Legacy role'},{id:'legacy',role},{expectedVersion:r.version,asOf:date}),/Role/);
 assert.throws(()=>go(go(start(),'assign-author','platform-admin',{author}),'submit','platform-admin'),/Explicit admin evidence review/);
 const result=go(approved(start()),'prepare-release','platform-admin');assert.equal(result.review.actorId,result.release.actorId);assert.equal(result.approval.actorId,author.id);
});

test('admin can record consent after personal review without impersonating founder, then prepare release',()=>{
 const r=go(start(),'assign-author','platform-admin',{author});
 assert.throws(()=>go(r,'approve-on-behalf','platform-admin',{confirmEvidence:true}),/Explicit founder consent/);
 assert.throws(()=>go(r,'approve-on-behalf','founder',{confirmEvidence:true,confirmFounderConsent:true}),/Role/);
 for(const draft of [reviewed(start())]){
  assert.throws(()=>go(draft,'approve-on-behalf','platform-admin',{confirmEvidence:true,confirmFounderConsent:true}),/Explicit founder consent/);
  const delegated=go(draft,'authorize-delegation','founder',{confirmAttribution:true});
  assert.equal(delegated.consent.adminId,'admin');assert.equal(delegated.consent.version,delegated.version);
  const a=go(delegated,'approve-on-behalf','platform-admin',{confirmEvidence:true,confirmFounderConsent:true,note:'Authenticated delegation'});
  assert.equal(a.status,'approved');assert.equal(a.approval.actorId,'admin');assert.equal(a.approval.founderId,author.id);assert.equal(a.approval.mode,'admin-on-behalf');assert.equal(a.audit.at(-1).approvalMode,'admin-on-behalf');
  const released=go(a,'prepare-release','platform-admin');assert.equal(releaseCandidate(released,date).mode,'LOCAL_CANDIDATE_ONLY');
  const changed=go(a,'edit','platform-admin',{patch:{title:'Changed after approval'}});assert.equal(changed.status,'draft');assert.equal(changed.approval,null);assert.throws(()=>go(changed,'prepare-release','platform-admin'),/Founder-approved revision/);
  const deleted=go(released,'delete','platform-admin',{confirmDelete:true});assert.equal(deleted.status,'deleted');assert.equal(deleted.approval,null);assert.equal(deleted.release,null);assert.throws(()=>releaseCandidate(deleted,date),/No valid release/);assert.throws(()=>go(deleted,'edit','platform-admin'),/Deleted articles/);
 }
});
test('only admin can add or delete; deletion preserves history',()=>{
 const input={title:'New article',slug:'new-article',topic:'jee'};
 const r=createAdminDraft(input,actors['platform-admin'],{asOf:date});assert.equal(r.status,'draft');assert.equal(r.audit[0].action,'create');
 assert.throws(()=>createAdminDraft(input,actors.founder,{asOf:date}),/Role/);
 assert.throws(()=>go(r,'delete','founder',{confirmDelete:true}),/Role/);
 assert.throws(()=>go(r,'delete','platform-admin'),/Confirm deletion/);
 const deleted=go(r,'delete','platform-admin',{confirmDelete:true});assert.equal(deleted.audit.length,2);assert.equal(deleted.article.title,'New article');
});
