import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectExport} from '../packages/analytics/ga01-gtm-export-review.mjs';
const fixture=()=>({exportFormatVersion:2,containerVersion:{containerVersionId:'7',container:{publicId:'GTM-MVP46SKZ'},tag:[{type:'googtag',name:'private name',parameter:[{key:'tagId',value:'G-1R562HNRC8'}]},{type:'gaawe',parameter:[{key:'eventName',value:'page_view'}]}],trigger:[{type:'customEvent'}],variable:[{type:'v',parameter:[{value:'synthetic-secret'}]}]}});
test('matching export inventory is not a verified or publishable container',()=>{
 const r=inspectExport('admissions',fixture());assert.deepEqual(r.flags,[]);assert.equal(r.literalExpectedMeasurementFound,true);assert.equal(r.deployAuthorized,false);assert.equal(r.destinationVerified,false);assert.doesNotMatch(JSON.stringify(r),/private name|synthetic-secret/);
});
test('wrong platform, incomplete export and unexpected destination fail closed',()=>{
 assert.throws(()=>inspectExport('academy',fixture()));assert.throws(()=>inspectExport('admissions',{}));
 const f=fixture();f.containerVersion.tag.push({type:'html',parameter:[{value:'AW-123456 G-9PG73LDPK7'}]});f.containerVersion.customTemplate=[{}];
 const r=inspectExport('admissions',f);assert.deepEqual(r.flags,['CUSTOM_OR_SERVER_COMPONENT','UNEXPECTED_LITERAL_DESTINATION','UNREVIEWED_TAG_TYPE']);
 assert.equal(r.deployAuthorized,false);
});
test('unresolved destination and malformed inventory never imply acceptance',()=>{
 const f=fixture();f.containerVersion.tag=[{type:'googtag',parameter:[{value:'{{Google tag ID}}'}]}];
 assert.deepEqual(inspectExport('admissions',f).flags,['EXPECTED_LITERAL_MEASUREMENT_NOT_FOUND']);
 f.containerVersion.variable={};assert.throws(()=>inspectExport('admissions',f));
});

test('upgraded GA destination tag and gtagConfig inventory recognized without claiming published acceptance',()=>{
 const f=fixture();f.containerVersion.containerVersionId='0';f.containerVersion.tag[0].type='dest_ga';
 f.containerVersion.container.tagIds=['GTM-MVP46SKZ','G-1R562HNRC8'];
 f.containerVersion.gtagConfig=[{type:'ogt_auto_events',parameter:[{key:'enableForm',value:'false'}]}];
 const r=inspectExport('admissions',f);assert.deepEqual(r.flags,[]);assert.equal(r.workspaceExport,true);assert.equal(r.tagTypes.dest_ga,1);assert.equal(r.containerSettingTypes.ogt_auto_events,1);
 assert.equal(r.publishedVersionVerified,false);f.containerVersion.container.tagIds.push('G-9PG73LDPK7');assert.ok(inspectExport('admissions',f).flags.includes('UNEXPECTED_LITERAL_DESTINATION'));
});
