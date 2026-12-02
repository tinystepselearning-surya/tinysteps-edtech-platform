// Review-only per-route policy proposals, never a Firebase deploy config.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {eligiblePage,platforms} from '../packages/analytics/ga01-policy.mjs';
const tag='https://www.googletagmanager.com';
const collection=['https://www.google-analytics.com','https://region1.google-analytics.com'];
const additions={'script-src':["'self'",tag],'img-src':[tag,...collection],'connect-src':[tag,...collection,'https://www.google.com']};
export function proposedPolicy(platform,path,baseline){
 assert.equal(eligiblePage(platform,platforms[platform].origin+path),platforms[platform].origin+path,'Not an approved marketing path');
 assert.equal(baseline.hosting.site,platforms[platform].site,'Wrong Hosting site');
 const source=platform==='academy'?'**':path==='/'?'/':path==='/sri-raama/'?'/sri-raama':'/sri-raama/**';
 const rule=baseline.hosting.headers.find(h=>h.source===source);
 const value=rule?.headers.find(h=>h.key==='Content-Security-Policy')?.value;
 assert.ok(value,'Missing baseline CSP');
 const parts=new Map();
 for(const directive of value.split(';').map(s=>s.trim()).filter(Boolean)){
  const [name,...values]=directive.split(/\s+/);assert.ok(!parts.has(name),'Duplicate CSP directive');parts.set(name,values);
 }
 for(const name of Object.keys(additions)){
  assert.ok(parts.has(name),'Missing directive '+name);
  const old=parts.get(name);assert.ok(old.every(v=>!v.includes('*')&&!v.includes('unsafe-')&&!v.startsWith('http')),'Unexpected existing permission');
  parts.set(name,[...new Set([...old.filter(v=>v!=="'none'"),...additions[name]])]);
 }
 assert.deepEqual(parts.get('form-action'),["'none'"]);assert.deepEqual(parts.get('frame-ancestors'),["'none'"]);assert.deepEqual(parts.get('object-src'),["'none'"]);
 return {mode:'REVIEW_ONLY_NOT_HOSTING_CONFIG',platform,path,baselineSource:source,baseline:value,proposed:[...parts].map(([k,v])=>[k,...v].join(' ')).join('; '),deployAuthorized:false,headerPrecedenceVerified:false,vendorEndpointsVerified:false};
}
export function readBaseline(platform){
 const file=platform==='academy'?'firebase.academy-public.json':'firebase.admissions-multibrand-public.json';
 return JSON.parse(readFileSync(new URL('../'+file,import.meta.url),'utf8'));
}
