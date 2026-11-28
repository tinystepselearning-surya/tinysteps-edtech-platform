import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8');
const targets=JSON.parse(read('infrastructure/targets.json'));
const expected={academy:'tiny-steps-academy-7a886',admissions:'tiny-steps-admissions'};
test('production target allowlist is exact and separate',()=>{
  assert.deepEqual(Object.keys(targets).sort(),Object.keys(expected).sort());
  for(const [name,projectId] of Object.entries(expected)){
    const t=targets[name];
    assert.equal(t.projectId,projectId);
    assert.equal(t.siteId,projectId);
    assert.equal(t.databaseId,'(default)');
    assert.equal(t.authDomain,projectId+'.firebaseapp.com');
    assert.equal(t.storageBucket,projectId+'.firebasestorage.app');
    assert.ok(t.appId.startsWith('1:'+t.projectNumber+':web:'));
  }
  assert.notEqual(targets.academy.appId,targets.admissions.appId);
  assert.notEqual(targets.academy.measurementId,targets.admissions.measurementId);
});
for(const name of Object.keys(expected)){
  test(name+' hosting config explicitly scopes the site and build output',()=>{
    const h=JSON.parse(read('firebase.'+name+'.json')).hosting;
    assert.equal(h.site,expected[name]);
    assert.equal(h.public,'apps/'+name+'/dist');
    assert.ok(h.headers.some(r=>r.source==='**'&&r.headers.some(x=>x.key==='X-Robots-Tag'&&x.value.includes('noindex'))));
    assert.ok(!('rewrites' in h));
  });
  test(name+' source has preview indexing protection and no SDK bootstrap',()=>{
    assert.match(read('apps/'+name+'/index.html'),/noindex,nofollow/);
    assert.match(read('apps/'+name+'/public/robots.txt'),/Disallow: \/\s*$/);
    assert.doesNotMatch(read('apps/'+name+'/src/main.tsx')+read('apps/'+name+'/src/App.tsx'),/firebase|initializeApp|getFirestore|getAnalytics|fetch\(/i);
  });
}
test('draft rules deny client reads and writes',()=>assert.match(read('infrastructure/firestore/deny-all.rules'),/allow read, write: if false;/));
test('dependency manifest has no SDK or deployment scripts',()=>{
  const p=JSON.parse(read('package.json'));
  assert.ok(!('firebase' in p.dependencies));
  assert.ok(Object.keys(p.scripts).every(k=>!k.includes('deploy')));
});
