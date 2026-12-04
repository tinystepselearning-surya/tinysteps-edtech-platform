import test from 'node:test';
import assert from 'node:assert/strict';
import {compareAdmissionsBaseline,readAdmissionsBaseline} from '../scripts/admissions-production-reconciliation.mjs';
const site='tiny-steps-admissions',version='sites/'+site+'/versions/abc123';
const hash='a'.repeat(64);
function fixture(){
 const config={hosting:{site,rewrites:[{source:'/surya/api/session',function:'admissionsOwnerSession'}],headers:[],redirects:[],trailingSlash:true}};
 const manifest={mode:'INFORMATIONAL_HOSTING_CANDIDATE_ONLY',sourceHead:'a'.repeat(40),deployAuthorized:false,productionAuthorized:false,files:['index.html','surya/index.html','sri-raama/index.html'].map(path=>({path,sha256:hash}))};
 const live={site,version,status:'FINALIZED',complete:true,files:['index.html','surya/index.html','videos/sri-raama/index.html','b'.repeat(64)+'.txt'].map(path=>({path,hash})),config:{rewrites:[...config.hosting.rewrites,{source:'/videos/**',function:'admissionsPublicVideos'}],headers:[],redirects:[],trailingSlash:true}};
 return {live,manifest,config};
}
test('reports live omissions, protected overlap and ordered config changes without granting deployment',()=>{
 const r=compareAdmissionsBaseline(fixture());
 assert.deepEqual(r.counts,{live:4,candidate:3,missing:2,added:1,shared:2,protectedShared:1});
 assert.ok(r.missingLivePaths.includes('videos/sri-raama/index.html'));
 assert.ok(r.protectedSharedPaths.includes('surya/index.html'));
 assert.ok(r.serving.find(s=>s.key==='rewrites').exactRepresentationMatch===false);
 assert.ok(!JSON.stringify(r).includes('b'.repeat(64)));
 assert.equal(r.deployAuthorized,false);assert.equal(r.liveBytesCompared,false);
});
test('even identical inventory and config do not authorize deployment',()=>{
 const f=fixture();f.live.files=f.manifest.files.map(x=>({path:x.path,hash:x.sha256}));
 f.live.config=Object.fromEntries(Object.entries(f.config.hosting).filter(([k])=>k!=='site'));
 const r=compareAdmissionsBaseline(f);
 assert.equal(r.counts.missing,0);
 assert.ok(r.serving.every(s=>s.exactRepresentationMatch));
 assert.ok(r.blockers.length>0);assert.equal(r.sourceReconciled,false);
});
test('rejects wrong site, incomplete inventory, unsafe paths and production authority',()=>{
 for(const change of [f=>f.live.site='wrong',f=>f.live.complete=false,f=>f.live.files.push({path:'../escape',hash}),f=>f.manifest.deployAuthorized=true,f=>f.live.files.push(f.live.files[0])]){
  const f=fixture();change(f);assert.throws(()=>compareAdmissionsBaseline(f));
 }
});
test('pagination checks finalised version and rechecks the live release',async()=>{
 const prefix='sites/'+site;
 const channel={release:{name:'release-1',version:{name:version}}};
 const calls=[];
 const get=async path=>{calls.push(path);if(path===prefix+'/channels/live')return channel;if(path===version)return {name:version,status:'FINALIZED',config:{rewrites:[]}};if(path.includes('pageToken='))return {files:[{path:'/surya/index.html',hash,status:'ACTIVE'}]};return {files:[{path:'/index.html',hash,status:'ACTIVE'}],nextPageToken:'next'};};
 const r=await readAdmissionsBaseline(get);
 assert.equal(r.complete,true);assert.equal(r.files.length,2);assert.equal(calls.filter(x=>x===prefix+'/channels/live').length,2);
 let n=0;
 await assert.rejects(()=>readAdmissionsBaseline(async path=>{if(path===prefix+'/channels/live'&&++n===2)return {...channel,release:{...channel.release,name:'release-2'}};return get(path);}),/Live release changed/);
});
