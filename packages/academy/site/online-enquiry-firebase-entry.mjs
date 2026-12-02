// Staged browser bundle only. No eager App Check initialization or live site inclusion.
import {createFirebaseEnquiryTransport,validateEnquiryWebConfig,createFirebaseLimitedUseTokenProvider} from './online-enquiry-firebase-bootstrap.mjs';
import {bindOnlineEnquiryForm} from './online-enquiry-form.mjs';
import {enquiryWebConfig} from './online-enquiry-firebase-config.mjs';
// Only the dedicated, owner-supplied registration is used by this entry point.
const config=validateEnquiryWebConfig(enquiryWebConfig);
export const enquiryRegistration=Object.freeze({projectId:config.projectId,appId:config.appId});
const loadSdk=async()=>{const [app,check]=await Promise.all([import('firebase/app'),import('firebase/app-check')]);return {...app,...check};};
// Reuse the named App Check instance across dialog closes and route changes.
let transport;
export function bindConfiguredEnquiryForm(form){transport??=createFirebaseEnquiryTransport({config,loadSdk});return bindOnlineEnquiryForm(form,{submit:transport});}
// Local owner diagnostic can acquire a token without submitting a customer form.
export function createConfiguredEnquiryTokenProvider(){return createFirebaseLimitedUseTokenProvider({config,loadSdk});}
