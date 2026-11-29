import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyReleasePolicy,assertNoCredentialMaterial,assertDeployAllowed,inspectPublicPackage} from './admissions-enterprise-release-preflight.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const policy=read('infrastructure/admissions/w079c-release-policy.json'),review=read('firebase.admissions-permanent-review.json'),owner=read('firebase.admissions-owner-portal.json'),readiness=read('infrastructure/admissions/production-readiness.json');
test('actual configs preserve isolated public review and production hold',()=>{
 verifyReleasePolicy(policy,review,owner,readiness);
 for(const mutate of [p=>p.productionAuthorized=true,p=>p.cloudDeploymentAuthorized=true,p=>p.enterpriseReview.project='tiny-steps-admissions',p=>p.session.localStoreDeployable=true,p=>p.credentials.prCiCloudAccess=true,p=>p.publicReview.deploymentAuthorized=true]){const p=structuredClone(policy);mutate(p);assert.throws(()=>verifyReleasePolicy(p,review,owner,readiness));}
 for(const mutate of [r=>r.hosting.site='tiny-steps-admissions',r=>r.hosting.rewrites=[{source:'**',function:'demo'}],r=>r.hosting.headers[0].headers.find(x=>x.key==='Content-Security-Policy').value="default-src 'self'; connect-src 'self'",r=>r.functions=[]]){const r=structuredClone(review);mutate(r);assert.throws(()=>verifyReleasePolicy(policy,r,owner,readiness));}
 assert.throws(()=>assertDeployAllowed(),/not authorised/);
});
test('credential patterns fail without emitting material',()=>{
 assert.doesNotThrow(()=>assertNoCredentialMaterial('x.js',Buffer.from('const project="tiny-steps-admissions"')));
 assert.throws(()=>assertNoCredentialMaterial('x.json',Buffer.from('{"type":"service_'+'account"}')),/suspected/);
 assert.throws(()=>assertNoCredentialMaterial('x.txt',Buffer.from('-----BEGIN '+'PRIVATE KEY-----')),/suspected/);
});
