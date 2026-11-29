import test from 'node:test';
import assert from 'node:assert/strict';
import {createReviewSessions,cookieHandle,createReviewSessionGateway} from './admissions-enterprise-local-session.mjs';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
test('opaque local sessions expire, rotate and are bounded',()=>{
 let time=0;const store=createReviewSessions({now:()=>time,idleMs:10,absoluteMs:25,max:2});
 const a=store.issue('fictional-provider-token');assert.equal(a.length,43);assert.notEqual(a,'fictional-provider-token');
 assert.equal(cookieHandle('ts_review_session='+a),a);assert.equal(cookieHandle('ts_review_session='+a+'; ts_review_session='+a),null);assert.equal(cookieHandle('ts_review_session=bad'),null);
 time=9;assert.equal(store.lookup(a),'fictional-provider-token');time=18;assert.equal(store.lookup(a),'fictional-provider-token');time=25;assert.equal(store.lookup(a),null);
 const b=store.issue('one'),c=store.issue('two');assert.throws(()=>store.issue('three'));const d=store.issue('new',b);assert.equal(store.lookup(b),null);assert.equal(store.lookup(d),'new');store.revoke(c);assert.equal(store.lookup(c),null);store.clear();assert.equal(store.lookup(d),null);
 const e=store.issue('idle');time+=10;assert.equal(store.lookup(e),null);
});

test('custom status is bounded, rejects malformed bodies, and cannot revive a logged-out handle',async()=>{
 const root=mkdtempSync(join(tmpdir(),'admissions-session-test-')),dir=join(root,'infrastructure/admissions/emulator');mkdirSync(dir,{recursive:true});
 const scripts=[['canonical-portal.js','await list();'],['institution-portal.js',"await loadContext();await show('institutions');"],['academic-portal.js',"await context();await show('catalogue');"],['crm-portal.js',"await refreshContext();await show('leads');"]];
 for(const [file,load] of scripts)writeFileSync(join(dir,file),(file==='crm-portal.js'?"async function api(path,input){const r=await fetch('/surya/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(input),cache:'no-store'});const v=await r.json();if(!r.ok){\n clear();throw Error('Denied');}return v;}":"async function api(path,input){return null;}")+"\non('signin',async()=>{const r=await api('login',{email:'sample-test@example.invalid',password:'fictional-only'});token=r.token;"+load+"});\non('logout',()=>{token=null;});");
 let release;const pending=new Promise(ok=>{release=ok;});let entered=0;
 const sessions=createReviewSessions(),h=sessions.issue('fictional-provider-token');
 const g=createReviewSessionGateway({admin:root,sessions,server:null,assertEmulatorEnvironment(){},canonical(){throw Error('Unexpected delegation');},service:{async workspaceSession(){entered++;await pending;}}});
 const invoke=async(path,body=Buffer.from('{}'),headers={})=>{
  const req=Readable.from([body]);req.url='/surya/api/'+path;req.method='POST';req.headers={host:'127.0.0.1:4178',origin:'http://127.0.0.1:4178',cookie:'ts_review_session='+h,'content-type':'application/json','content-length':String(body.length),...headers};req.socket={remoteAddress:'127.0.0.1'};
  const response={headersSent:false,writeHead(status,headers){this.status=status;this.headers=headers;this.headersSent=true;return this;},end(data){this.data=data;}};
  await g.handle(req,response);return response;
 };
 try{
  assert.equal((await invoke('review-session-status',Buffer.from([0x7b,0xff,0x7d]))).status,400);
  assert.equal((await invoke('review-session-status',Buffer.from(' '.repeat(65)+'{}'))).status,400);
  assert.equal((await invoke('review-session-status',Buffer.from('{}'),{'content-encoding':'gzip'})).status,400);
  assert.equal((await invoke('review-session-status',Buffer.from('{"extra":1}'))).status,400);
  assert.equal((await invoke('review-session-status',Buffer.from('{}'),{origin:'null'})).status,403);
  const requests=Array.from({length:8},()=>invoke('review-session-status'));
  // In-memory stream reads settle on the next event-loop turn.
  for(let i=0;i<20&&entered<8;i++)await new Promise(ok=>setImmediate(ok));
  assert.equal(entered,8);
  assert.equal((await invoke('review-session-status')).status,429);
  assert.equal((await invoke('review-session-logout')).status,200);
  release();
  assert.ok((await Promise.all(requests)).every(r=>r.status===401));
  assert.equal(sessions.lookup(h),null);
  assert.equal((await invoke('review-session-status')).status,401);
 }finally{release();g.close();rmSync(root,{recursive:true,force:true});}
});
