import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewSemantics} from '../packages/analytics/ga01-gtm-semantic-review.mjs';
import {platforms,analyticsCookieSettings} from '../packages/analytics/ga01-policy.mjs';
const t=(key,value)=>({type:'TEMPLATE',key,value}),b=(key,value)=>({type:'BOOLEAN',key,value:String(value)}),i=(key,value)=>({type:'INTEGER',key,value:String(value)});
const table=(key,values)=>({type:'LIST',key,list:Object.entries(values).map(([k,v])=>({type:'MAP',map:[t('parameter',k),t('parameterValue',v)]}))});
function fixture(platform){
 const p=platforms[platform],identity={accountId:'999',containerId:'123'};
 const variables={'Page Location':'ts_page_location','Page Referrer':'ts_page_referrer','Page Kind':'ts_page_kind','Content Key':'ts_content_key','Funnel':'ts_funnel','Target Key':'ts_target_key'};
 const events={page_location:'{{DLV - Page Location}}',page_referrer:'{{DLV - Page Referrer}}',ts_page_kind:'{{DLV - Page Kind}}',ts_content_key:'{{DLV - Content Key}}',ts_funnel:'{{DLV - Funnel}}'};
 const base={send_page_view:'false',allow_google_signals:'false',allow_ad_personalization_signals:'false',page_location:events.page_location,page_referrer:events.page_referrer};
 const tag=(tagId,type,name,parameter,trigger,tagFiringOption)=>({...identity,tagId,type,name,parameter,firingTriggerId:[trigger],tagFiringOption,consentSettings:{consentStatus:'NEEDED',consentType:{type:'LIST',list:[{type:'TEMPLATE',value:'analytics_storage'}]}}});
 const trigger=(triggerId,type,value)=>({...identity,triggerId,type:'CUSTOM_EVENT',customEventFilter:[{type,parameter:[t('arg0','{{_event}}'),t('arg1',value)]}]});
 return {exportFormatVersion:2,containerVersion:{...identity,containerVersionId:'0',container:{...identity,publicId:p.container,tagIds:[p.container,p.measurement]},tag:[tag('1','dest_ga','Google Analytics '+p.measurement,[t('destinationId',p.measurement),b('ignoreDupeGtagConfigCalls',true),table('configSettingsTable',base)],'8','ONCE_PER_LOAD'),tag('2','gaawe','TS - GA4 Page View',[t('eventName','page_view'),t('measurementIdOverride',p.measurement),b('sendEcommerceData',false),table('eventSettingsTable',events)],'9','ONCE_PER_EVENT'),tag('3','gaawe','TS - GA4 Commercial Engagement',[t('eventName','{{Event}}'),t('measurementIdOverride',p.measurement),b('sendEcommerceData',false),table('eventSettingsTable',{...events,ts_target_key:'{{DLV - Target Key}}'})],'10','ONCE_PER_EVENT')],trigger:[trigger('8','EQUALS','ts_analytics_ready'),trigger('9','EQUALS','ts_page_view'),trigger('10','MATCH_REGEX','^ts_(programme_select|campus_select|achievements_select|discovery_select|pathway_select|enquiry_cta_click|contact_click)$')],variable:Object.entries(variables).map(([name,key],n)=>({...identity,variableId:String(n+11),name:'DLV - '+name,type:'v',parameter:[i('dataLayerVersion',2),b('setDefaultValue',false),t('name',key)]})),builtInVariable:[{...identity,type:'EVENT',name:'Event'}],gtagConfig:[{...identity,gtagConfigId:'21',type:'ogt_auto_events',parameter:['enableOutboundClick','enableScroll','enableDownload','enableHistoryEvents','enableForm','enableVideo'].map(k=>b(k,false))},{...identity,gtagConfigId:'22',type:'ogt_1p_data_v2',parameter:[b('isEnabled',false)]},{...identity,gtagConfigId:'23',type:'ogt_dtc',parameter:[t('level','aggregatedOnly'),b('preventAnalytics',false),b('restrictAdvertisingTransmission',true),b('preventAllConsent',false)]}]}};
}
test('both upgraded workspace shapes pass static semantics, not activation',()=>{
 for(const p of Object.keys(platforms)){const r=reviewSemantics(p,fixture(p));assert.deepEqual(r.flags,[]);assert.equal(r.staticSemanticsPassed,true);assert.equal(r.cookieIsolationConfigured,false);assert.equal(r.staticActivationChecksPassed,false);assert.equal(r.workspaceExport,true);assert.equal(r.publishedVersionVerified,false);assert.equal(r.deployAuthorized,false);}
});
test('missing two base sanitized fields, broadened trigger, consent removal and foreign tag blocked',()=>{
 const doc=fixture('admissions'),v=doc.containerVersion;v.tag[0].parameter[2].list.splice(3);v.trigger[2].customEventFilter[0].parameter[1].value='.*';v.tag[1].consentSettings.consentStatus='NOT_SET';v.container.tagIds.push(platforms.academy.measurement);
 const r=reviewSemantics('admissions',doc);for(const flag of ['BASE_TAG_PARAMETERS','TRIGGER_SEMANTICS','TAG_CONSENT','CONTAINER_DESTINATIONS'])assert.ok(r.flags.includes(flag),flag);assert.equal(r.staticSemanticsPassed,false);
});
test('privacy settings, DLV, extra firing trigger, malformed parameters fail closed',()=>{
 const doc=fixture('academy'),v=doc.containerVersion;v.gtagConfig[0].parameter[0].value='true';v.variable[0].parameter[2].value='rawUrl';v.tag[0].firingTriggerId.push('9');v.tag[1].parameter.push(v.tag[1].parameter[0]);
 const r=reviewSemantics('academy',doc);for(const flag of ['GOOGLE_TAG_PRIVACY_SETTINGS','DLV_SEMANTICS','TRIGGER_SEMANTICS','PAGE_VIEW_PARAMETERS'])assert.ok(r.flags.includes(flag),flag);assert.equal(r.staticSemanticsPassed,false);assert.doesNotMatch(JSON.stringify(r),/rawUrl|999/);
});

test('static activation checks require both exact property-specific cookie settings',()=>{
 for(const platform of Object.keys(platforms)){
  const doc=fixture(platform),list=doc.containerVersion.tag[0].parameter[2].list;
  list.push(...table('ignored',analyticsCookieSettings(platform)).list);
  const passed=reviewSemantics(platform,doc);assert.equal(passed.staticActivationChecksPassed,true);assert.equal(passed.deployAuthorized,false);assert.equal(passed.publishedVersionVerified,false);
  list.at(-1).map[1].value='ts_wrong';
  const failed=reviewSemantics(platform,doc);assert.equal(failed.staticActivationChecksPassed,false);assert.ok(failed.flags.includes('BASE_TAG_PARAMETERS'));
 }
});
