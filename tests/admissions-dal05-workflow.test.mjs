import test from 'node:test';
import assert from 'node:assert/strict';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {createEditorialRecord,transition,releaseCandidate} from '../scripts/admissions-dal05-workflow.mjs';
const date='2026-12-02',draft=drafts[0],evidence=evidenceByArticle[draft.slug];
const actors={editor:{id:'editor',role:'editor'},reviewer:{id:'reviewer',role:'reviewer'},owner:{id:'owner',role:'owner'},publisher:{id:'publisher',role:'publisher'},founder:{id:'author',role:'founder'}};
const author={id:'author',name:'Synthetic',designation:'Test',bio:'Test fixture',slug:'synthetic',approved:true,approvedAt:date};
const start=(scope)=>createEditorialRecord(draft,evidence,scope);
const go=(r,action,actor,extra={},asOf=date)=>transition(r,{action,...extra},actors[actor],{expectedVersion:r.version,asOf});
const reviewed=r=>go(go(go(r,'assign-author','owner',{author}),'submit','editor'),'review','reviewer',{note:'Checked sources',confirmEvidence:true});
const approved=r=>go(reviewed(r),'approve','founder',{confirmAttribution:true});
test('full workflow is immutable, versioned, audited and produces local-only metadata',()=>{
 const original=start(),r=go(approved(original),'prepare-release','publisher');
 assert.equal(original.status,'draft');assert.equal(r.status,'release-ready');assert.equal(r.audit.length,5);
 assert.equal(r.version,6);assert.equal(releaseCandidate(r,date).mode,'LOCAL_CANDIDATE_ONLY');
 assert.equal(r.release.metadata.schema['@graph'][0].headline,draft.title);
 assert.equal(r.article.status,'draft');assert.equal(r.article.authorId,null);
});
test('reject invalid transitions, unapproved authors, evidence, stale writes and self-review',()=>{
 const r=start();
 assert.throws(()=>go(r,'submit','editor'),/Author approval/);
 assert.throws(()=>go(r,'assign-author','editor',{author}),/Role/);
 assert.throws(()=>go(r,'assign-author','owner',{author:{...author,approved:false}}),/Author approval/);
 assert.throws(()=>go(r,'edit','editor',{evidence:{...evidence,sourceIds:['missing']}}),/Unresolved/);
 assert.throws(()=>go(r,'prepare-release','publisher'),/Independent release/);
 assert.throws(()=>transition(r,{action:'submit'},actors.editor,{expectedVersion:0,asOf:date}),/Version conflict/);
 const submitted=go(go(r,'assign-author','owner',{author:{...author,id:'reviewer'}}),'submit','editor');
 assert.throws(()=>go(submitted,'review','reviewer',{note:'Review',confirmEvidence:true}),/cannot review/);
});
test('request changes and reopen invalidate previous decisions',()=>{
 const r=approved(start()),reopened=go(r,'reopen','owner',{note:'New text'});
 assert.equal(reopened.review,null);assert.equal(reopened.approval,null);assert.equal(reopened.release,null);
 const edited=go(reopened,'edit','editor',{patch:{title:'Revised title'}});
 assert.ok(edited.revision>r.revision);
 assert.throws(()=>go(edited,'prepare-release','publisher'),/Independent release/);
 const submitted=go(edited,'submit','editor'),changes=go(submitted,'request-changes','reviewer',{note:'Clarify sources'});
 assert.equal(changes.status,'changes-requested');
});
test('changed content and expired official facts cannot be released',()=>{
 const a=approved(start()),tampered=structuredClone(a);tampered.article.title='changed after approval';
 assert.throws(()=>go(tampered,'prepare-release','publisher'),/Independent release/);
 const scoped=start({examScope:{mode:'year-specific',year:2027,factIds:['jee-advanced-2027-exam-date']}});
 const r=go(approved(scoped),'prepare-release','publisher');
 assert.throws(()=>releaseCandidate(r,'2026-12-10'),/stale/);
 assert.throws(()=>go(approved(scoped),'prepare-release','publisher',{},'2026-12-10'),/stale/);
});
