import test from 'node:test';
import assert from 'node:assert/strict';
import {createAdminDraft,transition} from '../scripts/admissions-dal05-workflow.mjs';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {compactEditorialWrite,collectReleaseRows,recentAuditLimit,releaseReviewLimit,releasePageSize,releaseInventoryByteLimit,guardEditorialTransaction,editorialPayloadBytes,editorialTransactionLimits} from '../infrastructure/admissions/emulator/editorial-history.mjs';
const asOf='2026-12-02',actor={id:'admin',role:'platform-admin'},d=drafts[0],e=evidenceByArticle[d.slug];
test('bounded projection permits over 200 edits and deletion while preserving every new event',()=>{
 let r=createAdminDraft({title:d.title,slug:d.slug,topic:d.topic},actor,{asOf});
 const events=[];let saved=compactEditorialWrite(r,0);events.push(...saved.events);r=saved.current;
 const go=(action,extra={})=>{const next=transition(r,{action,...extra},actor,{expectedVersion:r.version,asOf});saved=compactEditorialWrite(next,r.version);events.push(...saved.events);r=saved.current;};
 go('assign-author',{author:{id:'founder',name:'Synthetic',designation:'Test',bio:'Test',slug:'fixture',approved:true,approvedAt:asOf}});
 for(let i=0;i<210;i++)go('edit',{patch:{title:'Revision '+i,summary:d.summary,sections:d.sections},evidence:e});
 go('delete',{confirmDelete:true});
 assert.equal(r.status,'deleted');assert.equal(r.audit.length,recentAuditLimit);assert.equal(events.length,r.version);
 assert.equal(new Set(events.map(x=>x.version)).size,r.version);
 assert.throws(()=>compactEditorialWrite(r,1),/Non-contiguous/);
});
test('publication collection validates 76 records across ordered pages; rejects duplicate, oversized and incomplete inventory',async()=>{
 const scope={tenantId:'tenant',organisationId:'org'},items=Array.from({length:76},(_,i)=>({articleId:String(i).padStart(4,'0'),status:'release-ready',...scope}));
 const query=async({limit,after})=>items.filter(x=>!after||x.articleId>after).slice(0,limit);
 assert.deepEqual(await collectReleaseRows(query,scope,x=>x.status==='release-ready'),items);
 await assert.rejects(collectReleaseRows(async()=>items.slice(0,releasePageSize),scope,()=>true),/Invalid publication inventory/);
 await assert.rejects(collectReleaseRows(async()=>items,scope,()=>true),/Invalid publication page/);
 await assert.rejects(collectReleaseRows(query,scope,x=>x.articleId!=='0050'),/Invalid publication inventory/);
 const large=Array.from({length:releaseReviewLimit+1},(_,i)=>({articleId:String(i).padStart(4,'0')}));
 await assert.rejects(collectReleaseRows(async({after,limit})=>large.filter(x=>!after||x.articleId>after).slice(0,limit),scope,()=>true),/capacity/);
});

test('release inventory stops on cumulative bytes even below article limit; no partial result',async()=>{
 const scope={tenantId:'tenant',organisationId:'org'};
 const items=Array.from({length:12},(_,i)=>({articleId:String(i).padStart(4,'0'),status:'release-ready',...scope,record:{body:'𐀀'.repeat(120000)}}));
 assert.ok(items.length<releaseReviewLimit);assert.ok(items.reduce((n,x)=>n+editorialPayloadBytes(x),0)>releaseInventoryByteLimit);
 let calls=0;const query=async({after,limit})=>{calls++;assert.equal(limit,releasePageSize);return items.filter(x=>!after||x.articleId>after).slice(0,limit);};
 await assert.rejects(collectReleaseRows(query,scope,()=>true),/safe payload capacity/);assert.equal(calls,2);
});
test('UTF-8 estimate, read/write count and byte guards are bounded and attempt-local',async()=>{
 const raw={read:async()=>({body:'𐀀'.repeat(100)}),queue:async()=>[{articleId:'a'},{articleId:'b'}],create:async()=>{},replace:async()=>{}};
 assert.equal(editorialPayloadBytes('𐀀')-editorialPayloadBytes('a'),3);
 const limits={readDocuments:3,readBytes:20000,writeDocuments:2,writeBytes:12000};
 const a=guardEditorialTransaction(raw,{limits});await a.read('x');await a.queue({});assert.equal(a.capacitySnapshot().readDocuments,3);
 await assert.rejects(a.read('x'),/read capacity/);
 await a.create('x',{x:'small'});await a.replace('x',{x:'small'});await assert.rejects(a.create('z',{}),/write capacity/);
 const b=guardEditorialTransaction(raw,{limits});assert.equal(b.capacitySnapshot().writeDocuments,0);assert.equal(b.capacitySnapshot().readDocuments,0);
 await assert.rejects(b.create('x',{body:'𐀀'.repeat(4000)}),/write capacity/);assert.equal(b.capacitySnapshot().writeDocuments,0);
 const c=guardEditorialTransaction(raw,{limits:{...limits,readBytes:2048}});await assert.rejects(c.read('x'),/read capacity/);
 const d=guardEditorialTransaction(raw,{limits,encode:(p,v)=>({stored:JSON.stringify(v)})});await d.create('x',{x:'value'});assert.equal(d.capacitySnapshot().writeBytes,editorialPayloadBytes({stored:JSON.stringify({x:'value'})}));
 assert.deepEqual(guardEditorialTransaction(raw).capacitySnapshot().limits,editorialTransactionLimits);
});
test('normal 20-draft import fits conservative budget; oversized record is rejected before persistence',async()=>{
 const writes=[];const tx=guardEditorialTransaction({create:async(p,v)=>writes.push([p,v]),replace:async()=>{}});
 for(const d of drafts){
  let r=createAdminDraft({title:d.title,slug:d.slug,topic:d.topic},actor,{asOf});
  r=transition(r,{action:'assign-author',author:{id:'founder',name:'Synthetic',designation:'Test',bio:'Fixture',slug:'fixture',approved:true,approvedAt:asOf}},actor,{expectedVersion:r.version,asOf});
  r=transition(r,{action:'edit',patch:{title:d.title,summary:d.summary,sections:d.sections},evidence:evidenceByArticle[d.slug]},actor,{expectedVersion:r.version,asOf});
  const compact=compactEditorialWrite(r,0);
  await tx.create('slug',{slug:d.slug});await tx.create('revision',{contentJson:compact.content});
  for(const ev of compact.events)await tx.create('audit',ev);
  await tx.create('article',{recordJson:JSON.stringify(compact.current)});
 }
 assert.equal(writes.length,120);assert.ok(tx.capacitySnapshot().writeBytes<editorialTransactionLimits.writeBytes);
 const oversized=createAdminDraft({title:'Test',slug:'fixture',topic:'jee'},actor,{asOf});oversized.article.summary='𐀀'.repeat(180000);
 assert.throws(()=>compactEditorialWrite(oversized,0),/Editorial record too large/);
});
