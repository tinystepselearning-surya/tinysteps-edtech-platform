import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
test('committed lockfile matches dependency manifest and registry-only integrity-checked resolutions',()=>{
 const p=read('package.json'),l=read('package-lock.json');
 assert.equal(l.lockfileVersion,3);
 for(const k of ['dependencies','devDependencies','engines']) assert.deepEqual(l.packages[''][k],p[k]);
 for(const [path,v] of Object.entries(l.packages)) if(path){assert.ok(v.resolved?.startsWith('https://registry.npmjs.org/'),path);assert.match(v.integrity,/^sha(256|384|512)-/,path);}
 assert.equal(l.packages['node_modules/react'].version,l.packages['node_modules/react-dom'].version);
});
