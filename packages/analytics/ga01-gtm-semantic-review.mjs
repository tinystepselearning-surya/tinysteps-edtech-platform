// Strict static acceptance for the owner-reviewed upgraded Google tag export format.
// Not a proof of publication, consent execution, or live destinations.
import {platforms,analyticsCookieSettings} from './ga01-policy.mjs';
import {inspectExport} from './ga01-gtm-export-review.mjs';
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sorted=x=>Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b)));
const keys=(o,expected)=>object(o)&&same(Object.keys(o).sort(),[...expected].sort());
const params=(rows)=>{
 if(!Array.isArray(rows))throw Error('Invalid parameter list');
 const out=Object.create(null);
 for(const row of rows){
  if(!object(row)||typeof row.key!=='string'||Object.hasOwn(out,row.key))throw Error('Invalid or duplicate parameter');
  if(row.type==='LIST'){
   if(!keys(row,['type','key','list'])||!Array.isArray(row.list))throw Error('Invalid list');
   out[row.key]=row.list.map(x=>{if(!keys(x,['type','map'])||x.type!=='MAP')throw Error('Invalid map');return params(x.map);});
  }else{
   if(!keys(row,['type','key','value'])||!['TEMPLATE','BOOLEAN','INTEGER'].includes(row.type)||typeof row.value!=='string')throw Error('Invalid scalar');
   out[row.key]=[row.type,row.value];
  }
 }
 return sorted(out);
};
const t=v=>['TEMPLATE',v],b=v=>['BOOLEAN',String(v)],i=v=>['INTEGER',String(v)];
const table=(values)=>Object.entries(values).map(([k,v])=>sorted({parameter:t(k),parameterValue:t(v)})).sort((a,b)=>a.parameter[1].localeCompare(b.parameter[1]));
const normalize=x=>sorted(Object.fromEntries(Object.entries(x).map(([k,v])=>[k,k.endsWith('SettingsTable')&&Array.isArray(v)?[...v].sort((a,b)=>String(a.parameter?.[1]).localeCompare(String(b.parameter?.[1]))):v])));
const variables={'Page Location':'ts_page_location','Page Referrer':'ts_page_referrer','Page Kind':'ts_page_kind','Content Key':'ts_content_key','Funnel':'ts_funnel','Target Key':'ts_target_key'};
const baseValues={send_page_view:'false',allow_google_signals:'false',allow_ad_personalization_signals:'false',page_location:'{{DLV - Page Location}}',page_referrer:'{{DLV - Page Referrer}}'};
const eventValues={page_location:'{{DLV - Page Location}}',page_referrer:'{{DLV - Page Referrer}}',ts_page_kind:'{{DLV - Page Kind}}',ts_content_key:'{{DLV - Content Key}}',ts_funnel:'{{DLV - Funnel}}'};
const engagementRegex='^ts_(programme_select|campus_select|achievements_select|discovery_select|pathway_select|enquiry_cta_click|contact_click)$';
export function reviewSemantics(platform,doc){
 const inventory=inspectExport(platform,doc),v=doc.containerVersion,p=platforms[platform],flags=new Set(inventory.flags);
 const check=(ok,code)=>{if(!ok)flags.add(code);};
 const attempt=(fn,code)=>{try{check(fn(),code);}catch{flags.add(code);}};
 const idSet=(rows,k)=>Array.isArray(rows)&&rows.every(x=>object(x)&&typeof x[k]==='string'&&/^\d+$/.test(x[k]))&&new Set(rows.map(x=>x[k])).size===rows.length;
 const tags=v.tag??[],triggers=v.trigger??[],dlvs=v.variable??[],settings=v.gtagConfig??[],builtins=v.builtInVariable??[];
 check(doc.exportFormatVersion===2,'EXPORT_FORMAT');
 check(Array.isArray(v.container.tagIds)&&same([...v.container.tagIds].sort(),[p.container,p.measurement].sort()),'CONTAINER_DESTINATIONS');
 check(tags.length===3&&idSet(tags,'tagId'),'TAG_INVENTORY');
 check(triggers.length===3&&idSet(triggers,'triggerId'),'TRIGGER_INVENTORY');
 check(dlvs.length===6&&idSet(dlvs,'variableId'),'VARIABLE_INVENTORY');
 check(settings.length===3&&idSet(settings,'gtagConfigId'),'SETTING_INVENTORY');
 check(Array.isArray(builtins)&&builtins.some(x=>x.type==='EVENT'&&x.name==='Event'),'EVENT_BUILTIN');
 const componentKeys=['tag','trigger','variable','gtagConfig','builtInVariable'];
 for(const key of componentKeys)check(Array.isArray(v[key])&&v[key].every(x=>object(x)&&x.accountId===v.accountId&&x.containerId===v.containerId),'COMPONENT_IDENTITY');
 check(typeof v.accountId==='string'&&typeof v.containerId==='string'&&v.accountId===v.container.accountId&&v.containerId===v.container.containerId,'CONTAINER_IDENTITY');
 const baseTag=tags.find(x=>x.type==='dest_ga'),pv=tags.find(x=>x.name==='TS - GA4 Page View'),eng=tags.find(x=>x.name==='TS - GA4 Commercial Engagement');
 check(!!baseTag&&baseTag.name==='Google Analytics '+p.measurement&&pv?.type==='gaawe'&&eng?.type==='gaawe','TAG_TYPES');
 let cookieIsolationConfigured=false;
 attempt(()=>{
  const actual=normalize(params(baseTag.parameter));
  const legacy=normalize({destinationId:t(p.measurement),ignoreDupeGtagConfigCalls:b(true),configSettingsTable:table(baseValues)});
  const isolated=normalize({destinationId:t(p.measurement),ignoreDupeGtagConfigCalls:b(true),configSettingsTable:table({...baseValues,...analyticsCookieSettings(platform)})});
  cookieIsolationConfigured=same(actual,isolated);
  return cookieIsolationConfigured||same(actual,legacy);
 },'BASE_TAG_PARAMETERS');
 attempt(()=>same(normalize(params(pv.parameter)),normalize({eventName:t('page_view'),measurementIdOverride:t(p.measurement),sendEcommerceData:b(false),eventSettingsTable:table(eventValues)})),'PAGE_VIEW_PARAMETERS');
 attempt(()=>same(normalize(params(eng.parameter)),normalize({eventName:t('{{Event}}'),measurementIdOverride:t(p.measurement),sendEcommerceData:b(false),eventSettingsTable:table({...eventValues,ts_target_key:'{{DLV - Target Key}}'})})),'ENGAGEMENT_PARAMETERS');
 for(const [tag,option,type,match] of [[baseTag,'ONCE_PER_LOAD','EQUALS','ts_analytics_ready'],[pv,'ONCE_PER_EVENT','EQUALS','ts_page_view'],[eng,'ONCE_PER_EVENT','MATCH_REGEX',engagementRegex]]){
  attempt(()=>tag.tagFiringOption===option&&!tag.paused&&!tag.liveOnly&&!tag.blockingTriggerId?.length&&!tag.setupTag?.length&&!tag.teardownTag?.length&&!tag.scheduleStartMs&&!tag.scheduleEndMs&&!tag.priority,'TAG_FIRING_OPTION');
  attempt(()=>tag.consentSettings.consentStatus==='NEEDED'&&same(tag.consentSettings.consentType,{type:'LIST',list:[{type:'TEMPLATE',value:'analytics_storage'}]}),'TAG_CONSENT');
  attempt(()=>{
   if(tag.firingTriggerId?.length!==1)return false;
   const trigger=triggers.find(x=>x.triggerId===tag.firingTriggerId[0]);
   if(trigger?.type!=='CUSTOM_EVENT'||trigger.customEventFilter?.length!==1||trigger.filter?.length||trigger.autoEventFilter?.length)return false;
   const filter=trigger.customEventFilter[0];
   return filter.type===type&&same(params(filter.parameter),sorted({arg0:t('{{_event}}'),arg1:t(match)}));
  },'TRIGGER_SEMANTICS');
 }
 for(const [name,key] of Object.entries(variables))attempt(()=>{
  const variable=dlvs.find(x=>x.name==='DLV - '+name);
  return variable?.type==='v'&&same(params(variable.parameter),sorted({name:t(key),dataLayerVersion:i(2),setDefaultValue:b(false)}))&&(!variable.formatValue||Object.keys(variable.formatValue).length===0);
 },'DLV_SEMANTICS');
 const expectedSettings={ogt_auto_events:Object.fromEntries(['enableOutboundClick','enableScroll','enableDownload','enableHistoryEvents','enableForm','enableVideo'].map(k=>[k,b(false)])),ogt_1p_data_v2:{isEnabled:b(false)},ogt_dtc:{level:t('aggregatedOnly'),preventAnalytics:b(false),restrictAdvertisingTransmission:b(true),preventAllConsent:b(false)}};
 for(const [type,expected] of Object.entries(expectedSettings))attempt(()=>same(params(settings.find(x=>x.type===type).parameter),sorted(expected)),'GOOGLE_TAG_PRIVACY_SETTINGS');
 return {...inventory,mode:'STATIC_SEMANTIC_REVIEW_ONLY',flags:[...flags].sort(),staticSemanticsPassed:flags.size===0,cookieIsolationConfigured,staticActivationChecksPassed:flags.size===0&&cookieIsolationConfigured,publishedVersionVerified:false,destinationVerified:false,triggerAndConsentSemanticsVerified:false,livePayloadVerified:false,deployAuthorized:false};
}
