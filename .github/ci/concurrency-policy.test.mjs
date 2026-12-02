import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const root=new URL('../workflows/',import.meta.url);
const preview=['admissions-smart-demo','ci-development-impact','tg-eapcet-academy','tg-eapcet-search','tg-eapcet-test-centre','tg-eapcet-visuals'];
const files=readdirSync(root).filter(name=>/\.ya?ml$/.test(name));
const read=name=>readFileSync(new URL(name+'.yml',root),'utf8');

// Stable default: no cancellation or concurrency replacement until
// a separate runtime-validated policy is accepted.
test('no workflow enables concurrency replacement or cancellation',()=>{
  for(const file of files){
    const source=readFileSync(new URL(file,root),'utf8');
    assert.doesNotMatch(source,/^\s*concurrency\s*:/m,file);
    assert.doesNotMatch(source,/^\s*cancel-in-progress\s*:/m,file);
  }
});
test('all six original preview workflows remain present',()=>{
  for(const name of preview)assert.ok(files.includes(name+'.yml'),name);
});
test('preview workflows retain original PR and ready-for-review events',()=>{
  for(const name of preview)assert.ok(read(name).includes('  pull_request:\n    types: [opened, synchronize, reopened, ready_for_review]\n'),name);
});
