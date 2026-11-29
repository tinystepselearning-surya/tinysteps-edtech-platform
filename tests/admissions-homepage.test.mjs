import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isAllowedReleaseFile} from '../scripts/release-plan.mjs';
const names=['hero-master','hero-mobile','english','academy','admissions'];
test('only approved admissions homepage images are release eligible',()=>{
 for(const name of names){
  const path='images/homepage/'+name+'.webp';
  assert.equal(isAllowedReleaseFile('admissions',path),true);
  assert.equal(isAllowedReleaseFile('academy',path),false);
  const bytes=readFileSync(new URL('../apps/admissions/public/'+path,import.meta.url));
  assert.equal(bytes.subarray(0,4).toString(),'RIFF');
  assert.equal(bytes.subarray(8,12).toString(),'WEBP');
 }
 for(const path of ['images/homepage/other.webp','images/homepage/hero-master.png','images/homepage/character-motion-test.mp4','images/homepage/../hero-master.webp'])assert.equal(isAllowedReleaseFile('admissions',path),false);
});
