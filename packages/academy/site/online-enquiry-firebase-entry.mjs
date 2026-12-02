// Staged browser bundle only. No eager App Check initialization or live site inclusion.
import {bindFirebaseEnquiryForm as bind} from './online-enquiry-firebase-bootstrap.mjs';
export function bindConfiguredEnquiryForm(form,config){
 return bind(form,{config,loadSdk:async()=>{const [app,check]=await Promise.all([import('firebase/app'),import('firebase/app-check')]);return {...app,...check};}});
}
