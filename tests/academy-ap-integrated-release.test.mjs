import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {assessLiveInventory,previewOrigin,validateHosted} from '../scripts/ap-integrated-live-validation.mjs';
const m={mode:'INTEGRATED_CANDIDATE_NO_DEPLOYMENT',hosting:{hosting:{site:'tiny-steps-academy-7a886'}},routes:321,indexable:185,files:[{path:'index.html'},{path:'jee/index.html'},{path:'ap-eapcet/index.html'},{path:'assets/index-12345678.js'}]};
test('live inventory preserves pages and refuses loss of unknown programme content',()=>{
 const r=assessLiveInventory(m,[{path:'/index.html'},{path:'/jee/index.html'},{path:'/neet/index.html'},{path:'/assets/index-98765432.js'}]);
 assert.deepEqual(r.missingNonAssetFiles,['neet/index.html']);assert.deepEqual(r.retiredHashedAssets,['assets/index-98765432.js']);
 assert.deepEqual(r.newFiles,['ap-eapcet/index.html','assets/index-12345678.js']);
});
test('live inventory fails closed on ambiguous target, count and duplicate or traversal paths',()=>{
 assert.throws(()=>assessLiveInventory({...m,hosting:{hosting:{site:'tiny-steps-admissions'}}},[]));
 assert.throws(()=>assessLiveInventory({...m,routes:137},[]));
 assert.throws(()=>assessLiveInventory(m,[{path:'/index.html'},{path:'index.html'}]));
 assert.throws(()=>assessLiveInventory(m,[{path:'/../index.html'}]));
});

test('preview validation restricts the exact Academy site and rejects paths, credentials and other origins',()=>{
 const good='https://tiny-steps-academy-7a886--ap-review-abc.web.app';
 assert.equal(previewOrigin(good),good);
 for(const bad of ['https://tiny-steps-admissions--ap-review.web.app','https://tiny-steps-academy-7a886--ap-review.web.app.evil.example','http://tiny-steps-academy-7a886--ap-review.web.app','https://tiny-steps-academy-7a886--ap-review.web.app/a','https://user@tiny-steps-academy-7a886--ap-review.web.app','https://tiny-steps-academy-7a886--ap-review.web.app?x=1'])assert.throws(()=>previewOrigin(bad));
});
test('hosted verification checks asset bytes, page metadata, security headers and excluded routes',async()=>{
 const html='<html><meta name="robots" content="noindex,follow"><link rel="canonical" href="https://academy.tinystepslearning.com/ap-eapcet/practice/"></html>';
 const digest=s=>createHash('sha256').update(s).digest('hex');
 const assets=Array.from({length:321},(_,i)=>({path:'assets/file-'+i+'.js',sha256:digest('asset-'+i)}));
 const candidate={...m,files:[{path:'ap-eapcet/practice/index.html',sha256:digest(html)},...assets],rows:[{path:'/ap-eapcet/practice/',canonical:'https://academy.tinystepslearning.com/ap-eapcet/practice/',indexable:false}]};
 const host='https://tiny-steps-academy-7a886--ap-review-abc.web.app';
 const fetcher=(url,patch={})=>{
  const p=new URL(url).pathname;
  if(p==='/ap-eapcet/practice/')return new Response(html,{headers:{'content-security-policy':"connect-src 'none'",'x-content-type-options':'nosniff','x-robots-tag':'noindex'}});
  const asset=p.match(/^\/assets\/file-(\d+)\.js$/);
  return asset?new Response('asset-'+asset[1]):new Response('Not found',{status:404});
 };
 const pass=await validateHosted(candidate,host,{preview:true,fetcher});assert.equal(pass.checked,322);assert.equal(pass.success,true);
 const fail=await validateHosted(candidate,host,{preview:true,fetcher:url=>url.endsWith('/assets/file-12.js')?new Response('tampered'):fetcher(url)});
 assert.equal(fail.success,false);assert.equal(fail.rows.find(r=>r.path==='/assets/file-12.js').bytesMatch,false);
 const exposed=await validateHosted(candidate,host,{preview:true,fetcher:url=>url.endsWith('/ap-eapcet/faculty/')?new Response('exposed'):fetcher(url)});
 assert.equal(exposed.success,false);
 const live=await validateHosted(candidate,'https://academy.tinystepslearning.com',{fetcher});assert.equal(live.success,false);
});
