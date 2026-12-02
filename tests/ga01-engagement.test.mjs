import test from 'node:test';
import assert from 'node:assert/strict';
import {platforms,academyProgrammes,admissionsProgrammes,campusKeys,eligiblePage,pageContext,classifyLink,createAnalytics} from '../packages/analytics/ga01-policy.mjs';
import {candidatePages} from '../scripts/ga01-analytics-candidate.mjs';
const a=platforms.academy.origin,s=platforms.admissions.origin,hub=a+'/online-coaching/',home=s+'/sri-raama/';
test('exact programme and campus marketing routes; no new publication',()=>{
 for(const k of academyProgrammes)assert.equal(pageContext('academy',hub+k+'/').ts_content_key,k);
 for(const k of admissionsProgrammes)assert.equal(pageContext('admissions',home+'programmes/'+k+'/').ts_content_key,k);
 for(const k of campusKeys)assert.equal(pageContext('admissions',home+'campuses/'+k+'/').ts_page_kind,'campus');
 for(const href of [hub+'school-stem/',hub+'bitsat-preparation/',hub+'jee-main/?email=x',hub+'jee-main/#private',a+'/jee/',a+'/classes-6-10/'])assert.equal(eligiblePage('academy',href),null);
 for(const href of [home+'apply/',home+'campuses/gokul-ac/',home+'programmes/unknown/',s+'/surya/',s+'/api/public-enquiry'])assert.equal(eligiblePage('admissions',href),null);
 assert.equal(eligiblePage('constructor',hub),null);
 assert.deepEqual(candidatePages('admissions','<loc>'+home+'campuses/miyapur-ac/</loc><loc>'+home+'apply/</loc>'),['/sri-raama/campuses/miyapur-ac/']);
});
test('fixed taxonomy never contains contact or dynamic URL data',()=>{
 const cases=[
 ['academy',hub,hub+'jee-main/','ts_programme_select','jee-main'],
 ['academy',hub,'https://wa.me/919618398383?text=synthetic%40example.test','ts_contact_click','whatsapp'],
 ['academy',hub,home,'ts_pathway_select','offline-admissions'],
 ['admissions',home,home+'campuses/miyapur-girls/#admissions-enquiry','ts_campus_select','miyapur-girls'],
 ['admissions',home,home+'programmes/eapcet/','ts_programme_select','eapcet'],
 ['admissions',home,'#admissions-enquiry','ts_enquiry_cta_click','offline-enquiry'],
 ['admissions',home,home+'apply/#admissions-enquiry','ts_enquiry_cta_click','offline-enquiry'],
 ['admissions',home,'tel:+919581074567','ts_contact_click','phone'],
 ['admissions',home,'mailto:admissions@sriraama.in?body=synthetic%40example.test','ts_contact_click','email'],
 ['admissions',home,home+'achievements/','ts_achievements_select','achievements'],
 ['admissions',home,hub+'neet-ug/','ts_pathway_select','online-coaching']
 ];
 for(const [p,page,href,event,target] of cases)assert.deepEqual(classifyLink(p,page,href),{event,ts_target_key:target});
 for(const href of ['javascript:alert(1)','https://evil.test/sri-raama/programmes/jee/',home+'programmes/jee/?email=x',home+'programmes/jee/#private','mailto:personal@example.test','tel:123','https://wa.me/1234567890?text=x',s+'/surya/'])assert.equal(classifyLink('admissions',home,href),null,href);
});
test('engagement is consent-gated, page-bound, deduplicated and never a conversion',()=>{
 const pushed=[],loaded=[],model=createAnalytics({platform:'admissions',href:home,push:x=>pushed.push(x),load:x=>loaded.push(x)});
 const link=home+'programmes/jee/';
 assert.equal(model.engage(link,home),false);assert.equal(pushed.length,0);
 assert.equal(model.accept(true),true);assert.equal(model.engage(link,home),true);
 assert.equal(model.engage(link,home),false);assert.equal(model.engage(link,home+'?email=private'),false);
 assert.equal(model.engage('mailto:admissions@sriraama.in?body=private',home),true);
 assert.equal(model.engage(home+'apply/',home),true);
 assert.equal(model.decline(),true);assert.equal(model.engage(home+'campuses/nizampet/',home),false);
 const events=pushed.filter(x=>x.event);assert.equal(events.filter(x=>x.event==='ts_programme_select').length,1);
 assert.deepEqual(events.find(x=>x.event==='ts_contact_click'),{event:'ts_contact_click',ts_target_key:'email',ts_page_location:home,ts_page_kind:'discovery',ts_content_key:'sri-raama',ts_funnel:'offline'});
 assert.doesNotMatch(JSON.stringify(events),/generate_lead|private|mailto:|@|\?body=/);
});

test('canonical Academy outbound links are commercial engagement only, not tracking on Academy',()=>{
 for(const path of ['/','/jee/','/jee-advanced/','/neet/','/tg-eapcet/','/ap-eapcet/','/classes-6-10/']){
  assert.deepEqual(classifyLink('admissions',home,a+path),{event:'ts_pathway_select',ts_target_key:'online-coaching'});
  assert.equal(eligiblePage('academy',a+path),null);
 }
 assert.equal(classifyLink('admissions',home,a+'/jee/?name=private'),null);
 assert.equal(classifyLink('admissions',home,a+'/jee/chapter/'),null);
});
