// Dedicated Admissions App Check bootstrap; no authentication, analytics or Firestore browser client.
import {createLimitedUseEnquiryTokenProvider,createOnlineEnquiryTransport,bindOnlineEnquiryForm} from './online-enquiry-form.mjs';
export const firebaseAppName='tinysteps-academy-enquiry';
export const enquiryEndpoint='https://admissions.tinystepslearning.com/api/public-enquiry';
const origin='https://academy.tinystepslearning.com';
const appId=x=>typeof x==='string'&&/^1:\d+:web:[a-f0-9]+$/.test(x);
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Reflect.ownKeys(x).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return d?.enumerable&&'value'in d;});
export function validateEnquiryWebConfig(config){
 if(!exact(config,['projectId','appId','apiKey','recaptchaSiteKey'])||config.projectId!=='tiny-steps-admissions'||!appId(config.appId)||typeof config.apiKey!=='string'||!/^AIza[A-Za-z0-9_-]{35}$/.test(config.apiKey)||typeof config.recaptchaSiteKey!=='string'||!(/^[A-Za-z0-9_-]{30,160}$/).test(config.recaptchaSiteKey))throw Error('Approved Admissions web app configuration required');
 return Object.freeze({...config});
}
// The SDK is loaded on first explicit submission, not at page render, hover or navigation.
// Real provider registration, consent notice, endpoint and deployment remain separate gates.
export function createFirebaseLimitedUseTokenProvider({config,loadSdk,currentOrigin=globalThis.location?.origin}={}){
 if(currentOrigin!==origin||typeof loadSdk!=='function')throw Error('Unapproved enquiry origin or SDK');
 const c=validateEnquiryWebConfig(config);
 let pending;
 async function provider(){
  if(!pending){
   pending=(async()=>{
    if(globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN!==undefined&&globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN!==false)throw Error('Debug verification disabled');
    const {initializeApp,getApps,initializeAppCheck,ReCaptchaEnterpriseProvider,getLimitedUseToken}=await loadSdk();
    if([initializeApp,getApps,initializeAppCheck,ReCaptchaEnterpriseProvider,getLimitedUseToken].some(f=>typeof f!=='function'))throw Error('App Check SDK unavailable');
    const options={projectId:c.projectId,appId:c.appId,apiKey:c.apiKey};
    const existing=getApps().find(app=>app.name===firebaseAppName);
    if(existing&&Object.keys(options).some(k=>existing.options[k]!==options[k]))throw Error('Conflicting Admissions app');
    const app=existing??initializeApp(options,firebaseAppName);
    app.automaticDataCollectionEnabled=false;
    const check=initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(c.recaptchaSiteKey),isTokenAutoRefreshEnabled:false});
    return createLimitedUseEnquiryTokenProvider({appCheck:check,allowedAppId:c.appId,getLimitedUseToken});
   })();
   pending.catch(()=>{pending=undefined;});
  }
  return pending;
 }
 return async()=>{const token=await provider();return token();};
}
export function createFirebaseEnquiryTransport({fetcher=globalThis.fetch,...options}={}){
 if(typeof fetcher!=='function')throw Error('Enquiry transport unavailable');
 return createOnlineEnquiryTransport({endpoint:enquiryEndpoint,getAppCheckToken:createFirebaseLimitedUseTokenProvider(options),fetcher});
}
export function bindFirebaseEnquiryForm(form,options){
 return bindOnlineEnquiryForm(form,{submit:createFirebaseEnquiryTransport(options)});
}
