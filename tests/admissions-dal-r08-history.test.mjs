import test from 'node:test';
import assert from 'node:assert/strict';
import {createAdminDraft,transition} from '../scripts/admissions-dal05-workflow.mjs';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {compactEditorialWrite,collectReleaseRows,recentAuditLimit,releaseReviewLimit} from '../infrastructure/admissions/emulator/editorial-history.mjs';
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
 await assert.rejects(collectReleaseRows(async()=>items.slice(0,25),scope,()=>true),/Invalid publication inventory/);
 await assert.rejects(collectReleaseRows(async()=>items,scope,()=>true),/Invalid publication page/);
 await assert.rejects(collectReleaseRows(query,scope,x=>x.articleId!=='0050'),/Invalid publication inventory/);
 const large=Array.from({length:releaseReviewLimit+1},(_,i)=>({articleId:String(i).padStart(4,'0')}));
 await assert.rejects(collectReleaseRows(async({after,limit})=>large.filter(x=>!after||x.articleId>after).slice(0,limit),scope,()=>true),/capacity/);
});
