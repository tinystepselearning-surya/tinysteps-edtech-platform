import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleTranslation,regionalRoot,approveTranslation,checkedTranslation,sharingLinks,articleLanguagePaths} from '../scripts/admissions-dal10-regional.mjs';
import {drafts,regionalSample,renderPreview} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {createEditorialRecord,transition} from '../scripts/admissions-dal05-workflow.mjs';
import {planEditorialCandidate} from '../scripts/admissions-dal06-release.mjs';
import {editorialEvent} from '../scripts/admissions-dal08-measurement.mjs';
const asOf='2026-12-02',d=drafts[0],author={id:'test-author',name:'Synthetic Author',designation:'Test',bio:'Synthetic fixture',slug:'test-author',approved:true,approvedAt:asOf};
const reviewer={id:'translation-reviewer',role:'reviewer'},owner={id:'translation-owner',role:'owner'};
const opts={asOf,reviewer,owner,confirmMeaning:true,confirmAttribution:true};
function record(scope){let r=createEditorialRecord(d,evidenceByArticle[d.slug],scope);const go=(action,role,extra={})=>r=transition(r,{action,...extra},{id:role==='founder'?author.id:'fixture-'+role,role},{expectedVersion:r.version,asOf});go('assign-author','owner',{author});go('submit','editor');go('review','reviewer',{note:'Fixture',confirmEvidence:true});go('approve','founder',{confirmAttribution:true});go('prepare-release','publisher');return r;}
test('Telugu preview is labelled and links to English without publication metadata',()=>{
 const html=renderPreview(regionalSample),home=renderPreview(regionalRoot);
 assert.match(html,/lang="te-IN"/);assert.match(html,/noindex,nofollow,noarchive/);assert.match(html,/అనువాద ముసాయిదా/);assert.doesNotMatch(html,/hreflang=|rel="canonical"/);
 assert.ok(home.includes(regionalSample));
});
test('translation requires complete fields, independent approval and bound revision',()=>{
 const r=record();
 assert.throws(()=>approveTranslation(r,sampleTranslation,{...opts,confirmMeaning:false}),/Independent/);
 assert.throws(()=>approveTranslation(r,{...sampleTranslation,sections:[]},opts),/every article section/);
 assert.throws(()=>approveTranslation(r,{...sampleTranslation,title:'English only'},opts),/Telugu fields/);
 const c=approveTranslation(r,sampleTranslation,opts);assert.deepEqual(checkedTranslation(r,c,asOf).content,sampleTranslation);
 const changed=structuredClone(c);changed.payload.content.title+=' కొత్త';assert.throws(()=>checkedTranslation(r,changed,asOf),/Invalid translation approval/);
 const scoped=record({examScope:{mode:'year-specific',year:2027,factIds:['jee-advanced-2027-exam-date']}});assert.throws(()=>approveTranslation(scoped,sampleTranslation,opts),/Year-specific/);
});
test('only approved translations generate reciprocal alternates, language canonicals, and separate measurement',()=>{
 const r=record(),paths=articleLanguagePaths(d.topic,d.slug),c=approveTranslation(r,sampleTranslation,opts);
 const single=planEditorialCandidate([r],{asOf});assert.ok(single.files.every(f=>!f.html.includes('hreflang=')));
 const plan=planEditorialCandidate([r],{asOf,translations:[{path:paths.en,candidate:c}]});
 assert.equal(plan.routes.length,5);assert.equal(plan.measurementCatalogue.length,2);
 for(const path of [paths.en,paths.te]){
  const html=plan.files.find(f=>f.path===path.slice(1)+'index.html').html;
  assert.ok(html.includes('rel="canonical" href="https://admissions.tinystepslearning.com'+path+'"'));
  for(const [lang,target] of [['en-IN',paths.en],['te-IN',paths.te],['x-default',paths.en]])assert.ok(html.includes('hreflang="'+lang+'" href="https://admissions.tinystepslearning.com'+target+'"'));
 }
 const te=plan.files.find(f=>f.path===paths.te.slice(1)+'index.html').html;assert.match(te,/lang="te-IN"/);assert.match(te,/translationOfWork/);
 assert.equal(editorialEvent(plan.measurementCatalogue,paths.te,'view').params.content_language,'te-IN');
 assert.throws(()=>planEditorialCandidate([r],{asOf,translations:[{path:paths.en,candidate:c},{path:paths.en,candidate:c}]}),/duplicate translation/);
 const links=sharingLinks(paths.te,sampleTranslation.title);assert.match(links.linkedin,/linkedin.com/);assert.match(links.whatsapp,/wa.me/);assert.throws(()=>sharingLinks('/other/','Title'));
});
