import test from 'node:test';
import assert from 'node:assert/strict';
import { transform, workflows } from './prepare-recovery.mjs';
const base = 'name: test\non:\n  pull_request:\n    paths:\n      - \'apps/**\'\npermissions:\n  contents: read\njobs:\n  test:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: actions/checkout@v4\n        with:\n          persist-credentials: false\n      - run: npm test\n';
const phrase = 'Require exact selected commit for manual verification';
test('adds mandatory input and exact checkout guard before original tests',()=>{
  const out=transform('tg-eapcet-search',base);
  assert.ok(out.includes('expected_head:\n        description:'));
  assert.ok(out.includes('ref: ${{ github.sha }}'));
  assert.ok(out.indexOf(phrase)<out.indexOf('      - run: npm test'));
  assert.ok(out.includes('[[ "$CI_MANUAL_EXPECTED_HEAD" == "$GITHUB_SHA" && "$(git rev-parse HEAD)" == "$CI_MANUAL_EXPECTED_HEAD" ]]'));
  assert.ok(out.includes("      - 'apps/**'"));
});
test('retains exact PR head checkout with manual fallback and existing direct dispatch',()=>{
  const input=base.replace('permissions:','  workflow_dispatch:\npermissions:').replace('          persist-credentials:', '          ref: ${{ github.event.pull_request.head.sha }}\n          persist-credentials:');
  const out=transform('academy-responsive',input);
  assert.ok(out.includes('ref: ${{ github.event.pull_request.head.sha || github.sha }}'));
  assert.equal(out.match(/workflow_dispatch:\n/g).length,1);
});
test('integrated public checkout verified independently; pinned admin checkout unchanged',()=>{
  const pin='      - uses: actions/checkout@v4\n        with:\n          ref: 0aa806ba4ffd28df95cb23853d41e49ac6a3e34f\n          path: admin\n          persist-credentials: false\n';
  const input=base.replace('          persist-credentials: false\n','          path: public\n          persist-credentials: false\n'+pin);
  const out=transform('admissions-integrated-emulator',input);
  assert.ok(out.includes('working-directory: public'));
  assert.ok(out.includes(pin));
  assert.equal(out.split(phrase).length-1,1);
});
test('both Admissions review jobs guarded; EDX PR-only merge job unchanged',()=>{
  const job=base.slice(base.indexOf('  test:\n'));
  assert.equal(transform('admissions-review',base+job.replace('  test:','  review:')).split(phrase).length-1,2);
  const tail='  merge-evidence:\n'+job.slice(job.indexOf('    runs-on:'));
  assert.ok(transform('verify',base+tail).endsWith(tail));
});
test('advisory needs explicit base; AP retains exact PR or manual source',()=>{
  const advisory=base+'        env:\n          CI_BASE_SHA: ${{ github.event.pull_request.base.sha }}\n          CI_HEAD_SHA: ${{ github.event.pull_request.head.sha }}\n';
  const out=transform('ci-development-impact',advisory);
  assert.ok(out.includes('expected_base:'));
  assert.ok(out.includes('github.event.pull_request.base.sha || github.event.inputs.expected_base'));
  assert.ok(out.includes('git merge-base --is-ancestor'));
  assert.ok(transform('ap-integrated-release-rehearsal',base+'        env:\n          AP_SHA: ${{ github.event.pull_request.head.sha }}\n').includes('AP_SHA: ${{ github.event.pull_request.head.sha || github.sha }}'));
});
test('unexpected source, live observer, duplicate preparation and changed checkout fail closed',()=>{
  assert.equal(workflows.length,20);
  assert.throws(()=>transform('academy-r05-production-audit',base));
  assert.throws(()=>transform('verify',base));
  assert.throws(()=>transform('tg-eapcet-search',transform('tg-eapcet-search',base)));
  assert.throws(()=>transform('tg-eapcet-search',base.replace('          persist-credentials:', '          ref: main\n          persist-credentials:')));
});
test('analytics exact-head acceptance is preserved for manual and PR runs',()=>{
  const input=base+'        env:\n          GA01_EXPECTED_HEAD: ${{ github.event.pull_request.head.sha }}\n';
  assert.ok(transform('ga01-analytics',input).includes('GA01_EXPECTED_HEAD: ${{ github.event.pull_request.head.sha || github.sha }}'));
});
