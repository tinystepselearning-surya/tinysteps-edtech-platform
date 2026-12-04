import test from 'node:test';
import assert from 'node:assert/strict';
import {joinExam} from '../scripts/ci-academy-browser-evidence.mjs';
const sourceHead='a'.repeat(40),manifestSha256='b'.repeat(64),identity={sourceHead,manifestSha256};
const shard=engine=>({...identity,engine,mode:'ISOLATED_PREVIEW_NOT_PUBLIC_ARTIFACT',deployAuthorized:false,liveVerified:false,rows:[1440,390].map(width=>({engine,width,status:'passed',errors:[],violations:[],unexpected:[]}))});
test('exam shards preserve four ordered journeys and no publication authority',()=>{
 const combined=joinExam([shard('chromium'),shard('webkit')],identity);
 assert.equal(combined.rows.length,4);assert.equal(combined.deployAuthorized,false);
 assert.deepEqual(combined.rows.map(r=>r.engine+':'+r.width),['chromium:1440','chromium:390','webkit:1440','webkit:390']);
});
test('missing, stale, duplicate, failed or wrong-engine evidence rejects fan-in',()=>{
 assert.throws(()=>joinExam([shard('chromium')],identity));
 assert.throws(()=>joinExam([shard('chromium'),shard('chromium')],identity));
 for(const patch of [{sourceHead:'c'.repeat(40)},{manifestSha256:'c'.repeat(64)},{deployAuthorized:true},{rows:[shard('webkit').rows[0],shard('webkit').rows[0]]},{rows:shard('webkit').rows.map(r=>({...r,status:'failed'}))},{rows:shard('webkit').rows.map(r=>({...r,violations:['CSP']}))}]){
  assert.throws(()=>joinExam([shard('chromium'),{...shard('webkit'),...patch}],identity));
 }
});
