import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {validateTarget} from './release-plan.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const targets=read('infrastructure/targets.json');
for(const [division,port] of [['academy',5091],['admissions',5092]]){
 const target=targets[division],config=read('firebase.'+division+'.json');
 validateTarget(division,target.projectId,target.siteId,targets,config);
 const project='demo-edx-'+division;
 assert.ok(project.startsWith('demo-'));
 const local={hosting:{...config.hosting,site:project},emulators:{hosting:{host:'127.0.0.1',port},ui:{enabled:false},singleProjectMode:true}};
 writeFileSync(new URL('../.edx-emulator-'+division+'.json',import.meta.url),JSON.stringify(local,null,2)+'\n');
}
