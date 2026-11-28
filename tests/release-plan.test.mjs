import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateTarget} from '../scripts/release-plan.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const manifest=read('infrastructure/targets.json');
for(const division of ['academy','admissions']){
  const id=manifest[division].projectId;
  const config=read('firebase.'+division+'.json');
  const check=(p=id,s=id,m=manifest,c=config,n=division)=>validateTarget(n,p,s,m,c);
  test(division+' accepts only its exact release target',()=>assert.doesNotThrow(()=>check()));
  test(division+' rejects English, demo and other division targets',()=>{
    for(const wrong of ['tinysteps-react-v1','sri-rama-digital-demo',manifest[division==='academy'?'admissions':'academy'].projectId]){assert.throws(()=>check(wrong));assert.throws(()=>check(id,wrong));}
  });
  test(division+' rejects configuration tampering',()=>{
    for(const c of [{...config,firestore:{}},{hosting:{...config.hosting,site:'tinysteps-react-v1'}},{hosting:{...config.hosting,public:'apps/other/dist'}},{hosting:{...config.hosting,rewrites:[{}]}},{hosting:{...config.hosting,headers:[]}}])assert.throws(()=>check(id,id,manifest,c));
  });
  test(division+' rejects manifest tampering and unknown division',()=>{
    assert.throws(()=>check(id,id,{...manifest,[division]:{...manifest[division],siteId:'tinysteps-react-v1'}}));
    assert.throws(()=>check(id,id,manifest,config,'__proto__'));
  });
}
