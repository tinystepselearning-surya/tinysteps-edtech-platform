import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleTranslation,sampleResourceTranslations,regionalRoot,approveTranslation,checkedTranslation,sharingLinks,articleLanguagePaths,teluguResourceHeading,teluguResourceNotice} from '../scripts/admissions-dal10-regional.mjs';
import {drafts,regionalSample,renderPreview} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {createEditorialRecord,transition} from '../scripts/admissions-dal05-workflow.mjs';
import {planEditorialCandidate} from '../scripts/admissions-dal06-release.mjs';
import {editorialEvent} from '../scripts/admissions-dal08-measurement.mjs';
import {suggestedEditorialResources} from '../scripts/admissions-dal-r10d-editorial-resources.mjs';
const asOf='2026-12-02',d=drafts[0],author={id:'test-author',name:'Synthetic Author',designation:'Test',bio:'Synthetic fixture',slug:'test-author',approved:true,approvedAt:asOf};
const admin={id:'translation-admin',role:'platform-admin'},founder={id:author.id,role:'founder'};
const opts={asOf,admin,founder,confirmMeaning:true,confirmAttribution:true};
function record(scope,resources){let r=createEditorialRecord(d,resources===undefined?evidenceByArticle[d.slug]:{...evidenceByArticle[d.slug],resources},scope);const go=(action,role,extra={})=>r=transition(r,{action,...extra},{id:role==='founder'?author.id:'fixture-'+role,role},{expectedVersion:r.version,asOf});go('assign-author','platform-admin',{author});go('submit','platform-admin',{note:'Fixture',confirmEvidence:true});go('approve','founder',{confirmAttribution:true});go('prepare-release','platform-admin');return r;}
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

test('Telugu preview shows the two current learning suggestions without publication metadata',()=>{
 const html=renderPreview(regionalSample);
 assert.ok(html.includes(teluguResourceHeading));assert.ok(html.includes(teluguResourceNotice));
 for(const row of suggestedEditorialResources(d.slug))assert.ok(html.includes('href="'+row.url.replaceAll('&','&amp;')+'"'));
 for(const row of sampleResourceTranslations)assert.ok(html.includes(row.reason));
 assert.match(html,/noindex,nofollow,noarchive/);assert.doesNotMatch(html,/hreflang=|rel="canonical"/);
});
test('approved Telugu translation must cover precisely the approved ordered resource selection',()=>{
 const resources=suggestedEditorialResources(d.slug),r=record(undefined,resources),content={...sampleTranslation,resources:sampleResourceTranslations};
 assert.throws(()=>approveTranslation(r,sampleTranslation,opts),/Translate every selected/);
 for(const rows of [[],sampleResourceTranslations.slice(0,1)])assert.throws(()=>approveTranslation(r,{...content,resources:rows},opts),/Translate every selected/);
 for(const rows of [[...sampleResourceTranslations].reverse(),[sampleResourceTranslations[0],sampleResourceTranslations[0]],[{...sampleResourceTranslations[0],url:'https://evil.example'},sampleResourceTranslations[1]]])assert.throws(()=>approveTranslation(r,{...content,resources:rows},opts),/identity or order mismatch/);
 assert.throws(()=>approveTranslation(r,{...content,resources:[{...sampleResourceTranslations[0],reason:'English only'},sampleResourceTranslations[1]]},opts),/Complete Telugu resource/);
 assert.throws(()=>approveTranslation(record(),content,opts),/Translate every selected/);
 const c=approveTranslation(r,content,opts),paths=articleLanguagePaths(d.topic,d.slug);
 const plan=planEditorialCandidate([r],{asOf,translations:[{path:paths.en,candidate:c}]});
 const te=plan.files.find(f=>f.path===paths.te.slice(1)+'index.html').html;
 assert.ok(te.includes(teluguResourceHeading));assert.ok(te.includes(teluguResourceNotice));
 for(const [i,row] of resources.entries()){
  assert.ok(te.includes('href="'+row.url.replaceAll('&','&amp;')+'"'));
  assert.ok(te.includes(sampleResourceTranslations[i].label));assert.ok(te.includes(sampleResourceTranslations[i].reason));
 }
 assert.equal(plan.resourceAcceptance.selectedLinks,resources.length);assert.equal(plan.resourceAcceptance.productionAuthorized,false);
 const changed=record(undefined,resources.map((x,i)=>i===0?{...x,reason:'Changed approved English explanation'}:x));
 assert.throws(()=>checkedTranslation(changed,c,asOf),/Source revision changed/);
 const changedStage=record(undefined,resources.map((x,i)=>i===0?{...x,stage:'revise'}:x));
 assert.throws(()=>checkedTranslation(changedStage,c,asOf),/Source revision changed/);
 const tampered=structuredClone(c);tampered.payload.content.resources[0].label+=' మార్చారు';
 assert.throws(()=>checkedTranslation(r,tampered,asOf),/Invalid translation approval/);
});
test('translated resource display inherits a deep-link destination, including escaped query parameters',()=>{
 const row=suggestedEditorialResources('biology-active-recall').find(x=>new URL(x.url).search);
 assert.ok(row);
 const r=record(undefined,[row]),paths=articleLanguagePaths(d.topic,d.slug);
 // Structural fixture only; an actual subject/language reviewer must verify the contextual rationale.
 const content={...sampleTranslation,resources:[{id:row.id,label:'రక్త ప్రసరణ భావన',reason:'రక్త ప్రసరణ నమూనాను పరిశీలించండి.'}]};
 const candidate=approveTranslation(r,content,opts);
 const plan=planEditorialCandidate([r],{asOf,translations:[{path:paths.en,candidate}]});
 const te=plan.files.find(f=>f.path===paths.te.slice(1)+'index.html').html;
 assert.ok(te.includes('href="'+row.url.replaceAll('&','&amp;')+'"'));
 assert.equal(plan.resourceAcceptance.actualLiveReachabilityVerified,false);
});
