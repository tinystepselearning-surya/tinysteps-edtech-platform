import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('local master-data lab excluded from public apps and Hosting configs',()=>{
 for(const d of ['academy','admissions']){
  assert.doesNotMatch(read('apps/'+d+'/src/App.tsx')+read('apps/'+d+'/src/main.tsx'),/master-data|sample-partner/);
  assert.equal(JSON.parse(read('firebase.'+d+'.json')).hosting.public,'apps/'+d+'/dist');
 }
 assert.doesNotMatch(JSON.parse(read('package.json')).scripts.build,/master-data-lab/);
});
