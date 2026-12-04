// Campus-specific App Check; do not reuse the registered Academy web app.
import {createCampusEnquiryTransport,bindCampusEnquiryCandidate} from './campus-enquiry-form.mjs';
const origin='https://admissions.tinystepslearning.com',projectId='tiny-steps-admissions',academyAppId='1:528333125571:web:67e757ca3889b49683ef76';
const keys=['projectId','appId','apiKey','recaptchaSiteKey'];
export function validateCampusRegistration(config){
 if(!config||Object.getPrototypeOf(config)!==Object.prototype||Object.keys(config).length!==keys.length||!keys.every(k=>Object.hasOwn(config,k)&&typeof Object.getOwnPropertyDescriptor(config,k)?.value==='string')||config.projectId!==projectId||!/^1:528333125571:web:[a-f0-9]+$/.test(config.appId)||config.appId===academyAppId||!/^AIza[A-Za-z0-9_-]{35}$/.test(config.apiKey)||!(/^[A-Za-z0-9_-]{30,160}$/).test(config.recaptchaSiteKey))throw Error('Separate verified campus web registration required');
 return Object.freeze({...config});
}
export function createCampusTokenProvider({config,loadSdk,currentOrigin=globalThis.location?.origin}={}){
 const c=validateCampusRegistration(config);if(currentOrigin!==origin||typeof loadSdk!=='function')throw Error('Unapproved campus origin');
 let pending;
 async function setup(){
  if(!pending){
   pending=(async()=>{
    if(globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN!==undefined&&globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN!==false)throw Error('Debug verification disabled');
    const {initializeApp,getApps,initializeAppCheck,ReCaptchaEnterpriseProvider,getLimitedUseToken}=await loadSdk();
    if([initializeApp,getApps,initializeAppCheck,ReCaptchaEnterpriseProvider,getLimitedUseToken].some(f=>typeof f!=='function'))throw Error('App Check SDK unavailable');
    const name='tinysteps-campus-enquiry',options={projectId:c.projectId,appId:c.appId,apiKey:c.apiKey};
    const existing=getApps().find(a=>a.name===name);
    if(existing&&Object.keys(options).some(k=>existing.options[k]!==options[k]))throw Error('Conflicting campus application');
    const app=existing??initializeApp(options,name);app.automaticDataCollectionEnabled=false;
    const check=initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(c.recaptchaSiteKey),isTokenAutoRefreshEnabled:false});
    if(check?.app?.options?.appId!==c.appId||check.app.options.projectId!==projectId)throw Error('App Check app mismatch');
    return async()=>{const result=await getLimitedUseToken(check);if(typeof result?.token!=='string'||!result.token||result.token.length>4096)throw Error('Verification unavailable');return result.token;};
   })();pending.catch(()=>{pending=undefined;});
  }
  return pending;
 }
 return async()=>{const token=await setup();return token();};
}
export function bindCampusFirebaseForm(form,{fetcher=globalThis.fetch,...options}={}){
 return bindCampusEnquiryCandidate(form,{submit:createCampusEnquiryTransport({getAppCheckToken:createCampusTokenProvider(options),fetcher})});
}
