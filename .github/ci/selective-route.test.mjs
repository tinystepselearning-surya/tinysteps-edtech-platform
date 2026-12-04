import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {focusedProfile,selectRoute} from './selective-route.mjs';
const base='a'.repeat(40),head='b'.repeat(40),tree='c'.repeat(40);
const cloud='scripts/admissions-crm-cloud-preflight.mjs', companion='tests/admissions-crm-cloud-preflight.test.mjs';
const m=path=>({status:'M',path});
const env={CI_SELECTIVE_ENABLED:'enabled',GITHUB_EVENT_NAME:'pull_request',CI_BASE_REF:'main',GITHUB_REPOSITORY:'org/repo',CI_HEAD_REPO:'org/repo',CI_BASE_SHA:base,CI_HEAD_SHA:head};
const branch=()=>({protected:true,commit:{sha:base},protection:{required_status_checks:{enforcement_level:'everyone',checks:[{context:'EDX applicable CI merge gate',app_id:15368}]}}});
const git=entries=>args=>{
  if(args[0]==='merge-base')return '';
  if(args[0]==='rev-parse')return tree+'\n';
  if(args[0]==='diff')return entries.map(e=>e.status+'\0'+e.path+'\0').join('');
  throw Error('Unexpected git command');
};
test('exact reviewed modifications only',()=>{
  assert.equal(focusedProfile([m('README.md')]),'documentation');
  assert.equal(focusedProfile([m(cloud),m(companion)]),'cloud-preflight');
  assert.equal(focusedProfile([m(companion)]),'full');
  assert.equal(focusedProfile([m(cloud),m('README.md')]),'full');
});
test('security, CI, dependencies, shared code, UI, structural and unknown changes stay full',()=>{
  for(const path of ['.github/workflows/admissions-crm-cloud-preflight.yml','.github/ci/selective-route.mjs','package-lock.json','infrastructure/admissions/firestore.rules','infrastructure/admissions/owner-portal/functions/owner-session.mjs','packages/analytics/index.mjs','apps/academy-public/src/App.tsx','docs/architecture/EDX_CI_BRANCH_PROTECTION_RUNBOOK.md','unknown.md'])assert.equal(focusedProfile([m(cloud),m(path)]),'full');
  for(const status of ['A','D','R100','T','U'])assert.equal(focusedProfile([{status,path:cloud}]),'full');
  for(const entries of [[],null,[null]])assert.equal(focusedProfile(entries),'full');
});
test('explicit activation, internal main PR only, no release authorization',()=>{
  for(const patch of [{CI_SELECTIVE_ENABLED:''},{GITHUB_EVENT_NAME:'push'},{GITHUB_EVENT_NAME:'schedule'},{GITHUB_EVENT_NAME:'workflow_dispatch'},{CI_HEAD_REPO:'fork/repo'},{CI_BASE_REF:'dev'},{CI_HEAD_SHA:'invalid'}])assert.equal(selectRoute({...env,...patch},git([m(cloud)]),branch).profile,'full');
  const r=selectRoute(env,git([m(cloud)]),branch);
  assert.equal(r.profile,'cloud-preflight');assert.equal(r.releaseAuthorized,false);assert.equal(r.deployAuthorized,false);
});
test('unprotected main, drift, API failure, tree mismatch and ancestry errors stay full',()=>{
  for(const b of [()=>({protected:false,commit:{sha:base}}),()=>({protected:true,commit:{sha:head}}),()=>{throw Error('API unavailable')}])assert.equal(selectRoute(env,git([m(cloud)]),b).profile,'full');
  for(const bad of [args=>{if(args[0]==='merge-base')throw Error('diverged');return git([m(cloud)])(args)},args=>args[1]==='HEAD^{tree}'?base:git([m(cloud)])(args),args=>args[0]==='diff'?'broken':git([m(cloud)])(args)])assert.equal(selectRoute(env,bad,branch).profile,'full');
});

test('site-local UI profiles retain affected producer; mixed or uncertain paths stay full',()=>{
  for(const path of ['apps/academy-public/src/AcademyHome.tsx','apps/academy-public/src/DiscoveryLab.tsx','apps/academy-public/src/premium.css'])assert.equal(focusedProfile([m(path)]),'academy-ui');
  for(const path of ['apps/admissions-homepage/src/App.tsx','apps/admissions-homepage/src/homepage.css','apps/admissions-homepage/public/images/homepage/hero-master.webp'])assert.equal(focusedProfile([m(path)]),'admissions-ui');
  for(const path of ['apps/academy-public/src/PublicAcademy.tsx','apps/academy-public/src/main.tsx','apps/admissions-homepage/src/main.tsx','apps/admissions-homepage/public/images/homepage/new.webp','packages/design-system/index.ts','firebase.admissions-multibrand-public.json','infrastructure/admissions/firestore.rules','scripts/build-academy-unified-public.mjs','.github/workflows/deploy.yml','tests/academy-public-release.test.mjs'])assert.equal(focusedProfile([m(path)]),'full');
  assert.equal(focusedProfile([m('apps/academy-public/src/premium.css'),m('apps/admissions-homepage/src/homepage.css')]),'full');
  assert.equal(focusedProfile([{status:'A',path:'apps/academy-public/src/premium.css'}]),'full');
  assert.equal(selectRoute(env,git([m('apps/admissions-homepage/src/homepage.css')]),branch).profile,'admissions-ui');
});
test('native exact app-bound merge gate and administrator enforcement required',()=>{
 const valid=branch();
 for(const protection of [undefined,{required_status_checks:{enforcement_level:'non_admins',checks:[{context:'EDX applicable CI merge gate',app_id:15368}]}},{required_status_checks:{enforcement_level:'everyone',checks:[]}},{required_status_checks:{enforcement_level:'everyone',checks:[{context:'EDX applicable CI merge gate',app_id:1}]}}]){
   assert.equal(selectRoute(env,git([m('README.md')]),()=>({...valid,protection})).profile,'full');
 }
});

test('affected artifact producers preserve full profile and exact UI scope guards',()=>{
 for(const [file,profile,opposite] of [['academy-unified-public.yml','academy-ui','admissions-ui'],['admissions-hosting-release.yml','admissions-ui','academy-ui']]){
  const text=readFileSync(new URL('../workflows/'+file,import.meta.url),'utf8');
  const guards=["(steps.selective.outputs.profile == 'full' || steps.selective.outputs.profile == '"+profile+"')","(needs.prepare.outputs.profile == 'full' || needs.prepare.outputs.profile == '"+profile+"')"];
  assert.ok(text.includes('Require valid CI routing decision'));
  const conditions=text.split('\n').filter(l=>/if:.*(?:steps\.selective|needs\.prepare)\.outputs\.profile/.test(l));
  assert.ok(conditions.length>=20);
  assert.ok(conditions.every(l=>guards.some(g=>l.includes(g))&&!l.includes(opposite)));
  if(profile==='academy-ui'){
   assert.match(text,/lane: \[public, chromium, webkit\]/);
   assert.match(text,/needs: \[prepare, browser\]/);
   assert.ok(text.includes('Require and combine every browser lane before publication evidence'));
  }
  assert.ok(text.includes('workflow_call:')&&text.includes('workflow_dispatch:'));
 }
});
