import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCampusRegistration,createCampusTokenProvider} from '../packages/admissions/campus-enquiry-firebase-bootstrap.mjs';
import {renderCampusEnquiryCandidate} from '../packages/admissions/campus-enquiry-form.mjs';
const config={projectId:'tiny-steps-admissions',appId:'1:528333125571:web:123abc',apiKey:'AIza'+'a'.repeat(35),recaptchaSiteKey:'b'.repeat(40)};
test('campus registration rejects Academy and foreign apps, wrong origins and extra fields',()=>{
 assert.deepEqual(validateCampusRegistration(config),config);
 for(const patch of [{appId:'1:528333125571:web:67e757ca3889b49683ef76'},{appId:'1:9:web:123abc'},{projectId:'other'},{extra:true}]){
  assert.throws(()=>validateCampusRegistration({...config,...patch}));
 }
 assert.throws(()=>createCampusTokenProvider({config,currentOrigin:'https://academy.tinystepslearning.com',loadSdk:async()=>({})}));
});
test('campus token provider is lazy and obtains distinct limited-use tokens',async()=>{
 let loads=0,checks=0,tokens=0,app;
 const get=createCampusTokenProvider({config,currentOrigin:'https://admissions.tinystepslearning.com',loadSdk:async()=>{
  loads++;
  return {initializeApp(options,name){app={options,name};return app;},getApps:()=>[],initializeAppCheck(a,opts){checks++;assert.equal(a.automaticDataCollectionEnabled,false);assert.equal(opts.isTokenAutoRefreshEnabled,false);return {app:a};},ReCaptchaEnterpriseProvider:class{constructor(key){assert.equal(key,config.recaptchaSiteKey);}},async getLimitedUseToken(check){assert.equal(check.app.options.appId,config.appId);return {token:'synthetic-'+(++tokens)};}};
 }});
 assert.equal(loads,0);assert.deepEqual(await Promise.all([get(),get()]),['synthetic-1','synthetic-2']);assert.equal(loads,1);assert.equal(checks,1);
});
test('campus form release copy keeps controls disabled until verified adapter binds',()=>{
 const html=renderCampusEnquiryCandidate({releaseCopy:true});
 assert.match(html,/<fieldset disabled>/);assert.match(html,/<button type="submit" disabled>/);
 assert.match(html,/method="post" action="\/api\/campus-enquiry"/);assert.doesNotMatch(html,/Use fictional details/);
 assert.match(renderCampusEnquiryCandidate(),/Review only/);
});
