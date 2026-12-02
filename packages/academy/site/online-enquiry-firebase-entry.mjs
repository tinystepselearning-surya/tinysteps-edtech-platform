// Staged browser bundle only. No eager App Check initialization or live site inclusion.
import {bindFirebaseEnquiryForm as bind,validateEnquiryWebConfig,createFirebaseLimitedUseTokenProvider} from './online-enquiry-firebase-bootstrap.mjs';
import {enquiryWebConfig} from './online-enquiry-firebase-config.mjs';
// Only the dedicated, owner-supplied registration is used by this entry point.
const config=validateEnquiryWebConfig(enquiryWebConfig);
export const enquiryRegistration=Object.freeze({projectId:config.projectId,appId:config.appId});
const loadSdk=async()=>{const [app,check]=await Promise.all([import('firebase/app'),import('firebase/app-check')]);return {...app,...check};};
export function bindConfiguredEnquiryForm(form){return bind(form,{config,loadSdk});}
// Local owner diagnostic can acquire a token without submitting a customer form.
export function createConfiguredEnquiryTokenProvider(){return createFirebaseLimitedUseTokenProvider({config,loadSdk});}
