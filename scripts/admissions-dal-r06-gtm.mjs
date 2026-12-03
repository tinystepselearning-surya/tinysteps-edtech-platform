// DAL-R06: optional GTM bridge. No tag loader, network, storage or automatic activation.
// The host must provide verified consent and an approved dispatcher; this is not a CMP.
import {attachEditorialMeasurement,editorialEvent,validateCatalogue} from './admissions-dal08-measurement.mjs';
const eventKinds={dal_article_view:['view',null],dal_read_depth:['depth','depth_percent'],dal_active_read:['active-time','active_seconds'],dal_reference_open:['reference','source_key'],dal_guidance_click:['guidance','destination_kind']};
export function createEditorialGtmSink({catalogue,path,readConsent,dispatch,releaseAuthorized=false,environment='preview'}){
 const approved=structuredClone(catalogue);
 if(releaseAuthorized!==true||environment!=='production'||typeof dispatch!=='function'||typeof readConsent!=='function'||!validateCatalogue(approved).has(path))return null;
 return (name,params)=>{
  if(readConsent()!==true||!Object.hasOwn(eventKinds,name))throw Error('Editorial measurement denied');
  const [kind,key]=eventKinds[name],expected=editorialEvent(approved,path,kind,key===null?undefined:params?.[key]);
  if(!params||Object.keys(params).length!==Object.keys(expected.params).length||!Object.keys(expected.params).every(k=>Object.hasOwn(params,k)&&params[k]===expected.params[k]))throw Error('Editorial event mismatch');
  // Explicit nulls clear persistent GTM data-layer values from earlier DAL events.
  // GA4 tag mapping must use only this object, not unrelated URL/referrer/title variables.
  dispatch({event:name,dal:{...expected.params,depth_percent:key==='depth_percent'?params[key]:null,active_seconds:key==='active_seconds'?params[key]:null,source_key:key==='source_key'?params[key]:null,destination_kind:key==='destination_kind'?params[key]:null,page_referrer:''}});
 };
}
export function installEditorialGtm({window:win,document:doc,catalogue,path,readConsent,dispatch,releaseAuthorized=false,environment='preview'}){
 const sink=createEditorialGtmSink({catalogue,path,readConsent,dispatch,releaseAuthorized,environment});
 if(!sink)return ()=>{};
 return attachEditorialMeasurement({window:win,document:doc,catalogue,path,releaseAuthorized,environment,readConsent,sink});
}
