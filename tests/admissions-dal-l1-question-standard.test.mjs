import test from 'node:test';
import assert from 'node:assert/strict';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {createEditorialRecord,transition,releaseCandidate} from '../scripts/admissions-dal05-workflow.mjs';
import {editorialQuestionStandard} from '../scripts/admissions-dal-l1-question-standard.mjs';
import {createHash} from 'node:crypto';
const asOf='2026-12-03',admin={id:'admin',role:'platform-admin'},founder={id:'founder',role:'founder'},author={id:founder.id,name:'Synthetic',designation:'Test',bio:'Fixture',slug:'fixture',approved:true,approvedAt:asOf},d=drafts[0],e=evidenceByArticle[d.slug];
const go=(r,action,extra={},actor=admin)=>transition(r,{action,...extra},actor,{expectedVersion:r.version,asOf});
const start=(article=d,evidence=e)=>go(createEditorialRecord(article,evidence),'assign-author',{author});
const submit=r=>go(r,'submit',{confirmEvidence:true,note:'Reviewed'});
const proxy=r=>go(go(submit(r),'authorize-delegation',{confirmAttribution:true},founder),'approve-on-behalf',{confirmEvidence:true,confirmFounderConsent:true,note:'Fixture'});
test('foundational standards derive from trusted slug, not client claims; draft saves remain flexible',()=>{
 for(const d of drafts)assert.equal(editorialQuestionStandard(d.slug).required,10);
 assert.equal(editorialQuestionStandard('new-blog').required,null);
 for(const questions of [[],e.questions.slice(0,9),[...e.questions,{q:'Another question?',a:'Another answer.'}]]){
  const r=go(start(),'save-draft',{evidence:{...e,questions}});
  assert.equal(r.status,'draft');assert.throws(()=>submit(r),/requires ten questions/);assert.throws(()=>proxy(r),/requires ten questions/);
 }
 const duplicate=structuredClone(e.questions);duplicate[1].q='  '+duplicate[0].q.toUpperCase().replace('?',' ?')+'  ';
 assert.throws(()=>submit(go(start(),'save-draft',{evidence:{...e,questions:duplicate}})),/Duplicate/);
 duplicate[1]=structuredClone(e.questions[1]);duplicate[1].a=duplicate[0].a.toUpperCase();
 assert.throws(()=>proxy(go(start(),'save-draft',{evidence:{...e,questions:duplicate}})),/distinct answers/);
 const r=submit(start());assert.equal(go(r,'approve',{confirmAttribution:true},founder).status,'approved');
 assert.equal(proxy(start({...d,slug:'custom-blog'},{...e,questions:[]})).status,'approved');
});
test('legacy approval digest cannot grandfather missing foundational questions into new release',()=>{
 const digest=r=>createHash('sha256').update(JSON.stringify([r.revision,r.article,r.evidence,r.examScope,r.author])).digest('hex');
 const r=go(go(submit(start()),'approve',{confirmAttribution:true},founder),'prepare-release');
 r.evidence.questions=[];const old=digest(r);r.review.digest=old;r.approval.digest=old;r.release.digest=old;
 assert.throws(()=>releaseCandidate(r,asOf),/requires ten questions/);
 r.status='approved';assert.throws(()=>go(r,'prepare-release'),/requires ten questions/);
 r.status='reviewed';assert.throws(()=>go(r,'approve',{confirmAttribution:true},founder),/requires ten questions/);
});
