import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const config=JSON.parse(readFileSync('firebase.academy-public.json','utf8'));
assert.equal(config.hosting.public,'apps/academy-public/dist');
assert.deepEqual(Object.keys(config),['hosting']);
assert.ok(!config.hosting.rewrites&&!config.hosting.redirects);
const project='demo-edx-academy-public';
writeFileSync('.edx-emulator-academy-public.json',JSON.stringify({hosting:{...config.hosting,site:project},emulators:{hosting:{host:'127.0.0.1',port:5094},ui:{enabled:false},singleProjectMode:true}},null,2)+'\n');
