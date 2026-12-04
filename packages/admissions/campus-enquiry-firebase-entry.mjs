import {bindCampusFirebaseForm} from './campus-enquiry-firebase-bootstrap.mjs';
export async function loadCampusSdk(){return {...await import('firebase/app'),...await import('firebase/app-check')};}
export function bindConfiguredCampusForm(form,config){return bindCampusFirebaseForm(form,{config,loadSdk:loadCampusSdk});}
