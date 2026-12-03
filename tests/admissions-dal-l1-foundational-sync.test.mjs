import test from 'node:test';
import assert from 'node:assert/strict';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {suggestedEditorialResources} from '../scripts/admissions-dal-r10d-editorial-resources.mjs';
import {createEditorialRecord,transition} from '../scripts/admissions-dal05-workflow.mjs';
import {compareFoundationalSource,selectedFoundationalUpdate} from '../scripts/admissions-dal-l1-foundational-sync.mjs';
const asOf='2026-12-03',admin={id:'admin',role:'platform-admin'},founder={id:'founder',role:'founder'},author={id:founder.id,name:'Synthetic',designation:'Fixture',bio:'Fixture',slug:'fixture',approved:true,approvedAt:asOf};
const start=d=>createEditorialRecord(d,{...evidenceByArticle[d.slug],resources:suggestedEditorialResources(d.slug)});
const go=(r,command,actor=admin)=>transition(r,command,actor,{expectedVersion:r.version,asOf});
test('all twenty foundational sources are compared without changing saved records',()=>{
 for(const d of drafts){const r=start(d),before=structuredClone(r),c=compareFoundationalSource(r);assert.equal(c.available,true);assert.equal(c.changes.length,0);assert.deepEqual(r,before);}
 const r=start(drafts[0]);r.article.topic='parent-guidance';assert.equal(compareFoundationalSource(r).available,false);
 r.article.topic=drafts[0].topic;r.status='deleted';assert.equal(compareFoundationalSource(r).available,false);
});
test('selective individual replacements preserve custom edits, scope, author and other content',()=>{
 const r=start(drafts[0]);r.article.title='Custom title';r.article.sections[0][1]='Custom section';r.evidence.questions[0].a='Custom answer';r.evidence.resources=[];r.examScope={mode:'year-specific',year:2027,factIds:['jee-advanced-2027-exam-date']};
 const before=structuredClone(r),c=compareFoundationalSource(r);assert.ok(c.changes.some(x=>x.id==='sections:0'));assert.ok(c.changes.some(x=>x.id==='questions:0'));assert.ok(c.changes.some(x=>x.id==='evidence:resources'));
 const cmd=selectedFoundationalUpdate(r,{comparisonDigest:c.comparisonDigest,changeIds:['questions:0']});const updated=go(r,cmd);
 assert.equal(updated.evidence.questions[0].a,evidenceByArticle[r.article.slug].questions[0].a);
 assert.equal(updated.article.title,r.article.title);assert.deepEqual(updated.article.sections,r.article.sections);assert.deepEqual(updated.evidence.resources,[]);assert.deepEqual(updated.examScope,r.examScope);assert.deepEqual(r,before);
 assert.match(updated.audit.at(-1).note,/Selected foundational corrections: questions:0/);
 assert.throws(()=>selectedFoundationalUpdate(updated,{comparisonDigest:c.comparisonDigest,changeIds:['article:title']}),/comparison has changed/);
 for(const ids of [[],['article:title','article:title'],['article:slug'],['questions:999']])assert.throws(()=>selectedFoundationalUpdate(r,{comparisonDigest:c.comparisonDigest,changeIds:ids}),/Select valid/);
});
test('changed collection identity requires explicit complete-list replacement; approval always reset',()=>{
 let r=start(drafts[0]);r.article.sections.push(['Custom heading','Custom paragraph']);const c=compareFoundationalSource(r);
 assert.ok(c.changes.some(x=>x.id==='sections:all'));assert.ok(!c.changes.some(x=>x.id==='sections:0'));
 r=go(r,{action:'assign-author',author});r=go(r,{action:'submit',confirmEvidence:true,note:'Fixture'});r=go(r,{action:'approve',confirmAttribution:true},founder);r=go(r,{action:'prepare-release'});
 const diff=compareFoundationalSource(r),cmd=selectedFoundationalUpdate(r,{comparisonDigest:diff.comparisonDigest,changeIds:['sections:all']});
 const next=go(r,cmd);assert.equal(next.status,'draft');assert.equal(next.approval,null);assert.equal(next.release,null);assert.equal(next.revision,r.revision+1);assert.deepEqual(next.author,r.author);
 assert.throws(()=>go(r,cmd,founder),/Role not permitted/);
});
