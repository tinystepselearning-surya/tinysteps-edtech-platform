import test from 'node:test';
import assert from 'node:assert/strict';
import {impact,requirePreserved} from '../scripts/edx-hosting-deploy.mjs';
test('only known isolated paths receive focused routing',()=>{
 assert.equal(impact(['README.md']),'none');
 assert.equal(impact(['apps/academy-public/src/App.tsx']),'academy');
 assert.equal(impact(['packages/academy/content/foo.ts']),'academy');
 for(const path of ['packages/analytics/a.js','scripts/build-academy-full-learning-public.mjs','infrastructure/admissions/firestore.rules','apps/admissions-homepage/a.js','package-lock.json','unknown'])assert.equal(impact([path]),'both');
 assert.throws(()=>impact([]));
});
test('live inventory and ordered serving rules cannot regress',()=>{
 const config={rewrites:[{glob:'/api/**',function:'f'}],headers:[{glob:'/**',headers:{'X-Test':'a'}}]};
 assert.doesNotThrow(()=>requirePreserved(['a','b'],['b','a','c'],config,config));
 assert.throws(()=>requirePreserved(['a','b'],['a'],config,config),/removed/);
 assert.throws(()=>requirePreserved(['a'],['a'],config,{...config,rewrites:[]}),/rewrites/);
 assert.throws(()=>requirePreserved(['a'],['a'],config,{...config,headers:[]}),/headers/);
 assert.throws(()=>requirePreserved(['a'],['a','a'],config,config),/Duplicate/);
});
