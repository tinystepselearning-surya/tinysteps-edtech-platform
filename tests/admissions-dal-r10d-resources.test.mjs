import test from 'node:test';
import assert from 'node:assert/strict';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {createEditorialRecord,transition,releaseCandidate} from '../scripts/admissions-dal05-workflow.mjs';
import {editorialResourceCatalogue,suggestedEditorialResources,validateEditorialResources} from '../scripts/admissions-dal-r10d-editorial-resources.mjs';
import {planEditorialCandidate,hub} from '../scripts/admissions-dal06-release.mjs';
import {compactEditorialWrite,revisionPayload} from '../infrastructure/admissions/emulator/editorial-history.mjs';
const d=drafts[0],e=evidenceByArticle[d.slug],asOf='2026-12-03',admin={id:'admin',role:'platform-admin'},founder={id:'founder',role:'founder'},author={id:'founder',name:'Synthetic Author',designation:'Test',bio:'Fixture',slug:'fixture-founder',approved:true,approvedAt:asOf};
const go=(r,action,extra={},actor=admin)=>transition(r,{action,...extra},actor,{expectedVersion:r.version,asOf});
const start=()=>go(createEditorialRecord(d,e),'assign-author',{author});
const rows=suggestedEditorialResources(d.slug);
const ready=(r)=>go(go(go(r,'submit',{note:'Reviewed resource context',confirmEvidence:true}),'approve',{confirmAttribution:true},founder),'prepare-release');
test('catalogue and resource suggestions are bounded registered snapshots across all existing drafts',()=>{
 const catalogue=editorialResourceCatalogue();assert.equal(new Set(catalogue.map(x=>x.id)).size,catalogue.length);
 for(const draft of drafts){const selected=suggestedEditorialResources(draft.slug);assert.ok(selected.length);assert.deepEqual(validateEditorialResources(selected),selected);}
 assert.throws(()=>validateEditorialResources([{...rows[0],url:'javascript:alert(1)'}]),/Unresolved/);
 assert.throws(()=>validateEditorialResources([{...rows[0],url:'https://academy.tinystepslearning.com/owner-review/'}]),/Unresolved/);
 assert.throws(()=>validateEditorialResources([{...rows[0],label:'Misleading label'}]),/Unresolved/);
 assert.throws(()=>validateEditorialResources([{...rows[0],programme:'neet'}]),/Unresolved/);
 assert.throws(()=>validateEditorialResources([rows[0],rows[0]]),/Invalid/);
 assert.throws(()=>validateEditorialResources([{...rows[0],extra:true}]),/Invalid/);
 assert.throws(()=>validateEditorialResources([{...rows[0],id:'__proto__'}]),/Unresolved/);
 assert.throws(()=>validateEditorialResources(Array(9).fill(rows[0])),/Invalid/);
});
test('draft may save unfinished rationale; strict review and delegated approval require a complete selection',()=>{
 let r=go(start(),'save-draft',{evidence:{...e,resources:[{...rows[0],reason:''}]}});
 assert.equal(r.status,'draft');
 assert.throws(()=>go(r,'submit',{note:'Review',confirmEvidence:true}),/Invalid Academy resource/);
 assert.throws(()=>go(r,'approve-on-behalf',{confirmEvidence:true,confirmFounderConsent:true}),/Invalid Academy resource/);
 assert.throws(()=>go(r,'save-draft',{evidence:{...e,resources:[{...rows[0],url:'https://evil.example/'}]}}),/Unresolved/);
 r=go(r,'edit',{evidence:{...e,resources:rows}});assert.deepEqual(r.evidence.resources,rows);
 const snapshot=compactEditorialWrite(r,r.version-1);
 assert.deepEqual(JSON.parse(snapshot.content)[2].resources,rows);
 assert.deepEqual(revisionPayload(r)[2].resources,rows);
});
test('approval binds exact resource URL, stage, reason and selection; legacy clients preserve saved links',()=>{
 const saved=go(start(),'edit',{evidence:{...e,resources:rows}}),r=ready(saved);
 const plan=planEditorialCandidate([r],{asOf}),page=plan.files.find(f=>f.path===hub.slice(1)+d.topic+'/'+d.slug+'/index.html').html;
 for(const row of rows){assert.ok(page.includes('href="'+row.url.replaceAll('&','&amp;')+'"'));assert.ok(page.includes(row.reason));}
 assert.match(page,/Continue learning with Academy resources/);
 assert.throws(()=>releaseCandidate({...r,evidence:{...r.evidence,resources:[{...rows[0],reason:'Altered after approval'}]}},asOf),/No valid release/);
 assert.throws(()=>releaseCandidate({...r,evidence:{...r.evidence,resources:[]}},asOf),/No valid release/);
 const changed=go(r,'edit',{evidence:{...e,resources:[{...rows[0],stage:'revise',reason:'Revisit independently.'}]}});
 assert.equal(changed.status,'draft');assert.equal(changed.review,null);assert.equal(changed.approval,null);assert.equal(changed.release,null);
 assert.throws(()=>releaseCandidate(changed,asOf),/No valid release/);
 const legacy=go(changed,'save-draft',{evidence:e});assert.deepEqual(legacy.evidence.resources,changed.evidence.resources);
 const removed=go(legacy,'save-draft',{evidence:{...e,resources:[]}});assert.deepEqual(removed.evidence.resources,[]);
 const legacyReady=ready(start());assert.equal(Object.hasOwn(legacyReady.evidence,'resources'),false);
 assert.doesNotMatch(planEditorialCandidate([legacyReady],{asOf}).files.find(f=>f.path.includes(d.slug)).html,/Continue learning with Academy resources/);
});
