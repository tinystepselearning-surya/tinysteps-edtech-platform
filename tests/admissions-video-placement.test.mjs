import test from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {createHash} from 'node:crypto';
import {addPlacementSection,allowPlacementDelivery,placementClient,placementIntegrity,placementAsset} from '../scripts/admissions-video-placement.mjs';
test('native discovery fallback, one scoped mount and unchanged existing video links',()=>{
 const html='<html><head></head><body><main><section id="voices-of-sri-raama"><a href="https://youtu.be/4UbnfQrZCCo">Existing video</a></section><a href="/sri-raama/apply/">Apply</a></main></body></html>';
 const result=addPlacementSection(html,'jee');assert.match(result,/data-video-placement="jee"/);assert.match(result,/href="\/videos\/sri-raama\/\?placement=jee"/);assert.match(result,/Existing video/);assert.match(result,/Apply/);assert.equal(result.split('data-video-placement=').length,2);assert.ok(result.includes(placementAsset));assert.ok(result.includes(placementIntegrity));assert.doesNotThrow(()=>new Script(placementClient));assert.doesNotMatch(placementClient,/innerHTML|autoplay/);
});
test('CSP preserves existing script hash and allows only necessary new resources',()=>{
 const value="default-src 'none'; script-src 'sha256-original'; img-src 'self'; connect-src 'none'; frame-ancestors 'none'; form-action 'none'";
 const config={hosting:{headers:['/sri-raama','/sri-raama/**','/surya/**'].map(source=>({source,headers:[{key:'Content-Security-Policy',value}]}))}};
 allowPlacementDelivery(config);for(const item of config.hosting.headers.slice(0,2)){const c=item.headers[0].value;assert.match(c,/sha256-original/);assert.ok(c.includes(placementIntegrity));assert.match(c,/connect-src 'self'/);assert.match(c,/img-src 'self' https:\/\/i.ytimg.com/);assert.match(c,/form-action 'none'/);assert.doesNotMatch(c,/unsafe-inline/);}assert.equal(config.hosting.headers[2].headers[0].value,value);
 assert.equal(placementIntegrity,'sha256-'+createHash('sha256').update(placementClient).digest('base64'));
});
