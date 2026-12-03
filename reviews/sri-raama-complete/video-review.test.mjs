import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {createVideoReview,youtubeId,validate} from './video-review.mjs';
const candidate={url:'https://youtu.be/4UbnfQrZCCo',title:'Synthetic test video',summary:'Synthetic test summary',category:'Classroom learning',uploadedAt:'2026-01-01T10:00:00+05:30',duration:120,routes:['/sri-rama/','/sri-rama/programmes/jee/'],rights:true,preview:true};
test('canonical YouTube URLs and validated metadata',()=>{
 assert.equal(youtubeId(candidate.url),'4UbnfQrZCCo');
 assert.equal(youtubeId('https://www.youtube.com/watch?v=4UbnfQrZCCo'),'4UbnfQrZCCo');
 for(const url of ['https://youtube.com.evil.test/watch?v=4UbnfQrZCCo','http://youtu.be/4UbnfQrZCCo','https://youtu.be/abc','https://user@youtu.be/4UbnfQrZCCo'])assert.throws(()=>youtubeId(url));
 assert.throws(()=>validate({...candidate,rights:false}));
 assert.throws(()=>validate({...candidate,routes:['/surya/']}));
 assert.throws(()=>validate({...candidate,uploadedAt:'2026-01-01'}));
 assert.throws(()=>validate({...candidate,duration:0}));
 assert.equal(validate(candidate).id,'4UbnfQrZCCo');
});
test('local-only persistence, page mapping, watch page, and same-origin gate',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sri-raama-video-test-')),file=join(dir,'catalogue.json');
 const extension=createVideoReview(file);
 const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'"};
 const server=createServer(async(req,res)=>{if(!await extension.handle(req,res,headers)){res.writeHead(404);res.end();}});
 try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port;
  const url=origin+'/surya/videos/api';
  assert.deepEqual((await (await fetch(url)).json()).rows,[]);
  const put=(data,source=origin)=>fetch(url,{method:'PUT',headers:{Origin:source,'Content-Type':'application/json'},body:JSON.stringify(data)});
  assert.equal((await put([candidate],'https://untrusted.example')).status,403);
  assert.equal((await put([candidate,candidate])).status,400);
  assert.equal((await put([candidate])).status,200);
  assert.equal(JSON.parse(readFileSync(file,'utf8')).length,1);
  assert.equal((await (await fetch(url)).json()).rows[0].id,'4UbnfQrZCCo');
  const html='<main></main>';
  assert.match(extension.render(html,'/sri-rama/'),/Synthetic test video/);
  assert.match(extension.render(html,'/sri-rama/programmes/jee/'),/Synthetic test video/);
  assert.doesNotMatch(extension.render(html,'/sri-rama/programmes/neet/'),/Synthetic test video/);
  const watch=await fetch(origin+'/sri-rama/videos/4UbnfQrZCCo/');
  assert.equal(watch.status,200);assert.equal(watch.headers.get('x-robots-tag'),'noindex, nofollow');assert.match(await watch.text(),/VideoObject/);
  assert.equal((await put([{...candidate,preview:false}])).status,200);
  assert.equal((await fetch(origin+'/sri-rama/videos/4UbnfQrZCCo/')).status,404);
  assert.doesNotMatch(extension.render(html,'/sri-rama/'),/Synthetic test video/);
 }finally{await new Promise(ok=>server.close(ok));rmSync(dir,{recursive:true,force:true});}
});
test('three scholarship tiers only, no real intake',()=>{
 const fragment=readFileSync(new URL('merit-scholars.html',import.meta.url),'utf8');
 assert.deepEqual([...fragment.matchAll(/<strong>(\d+%)<\/strong>/g)].map(x=>x[1]),['100%','75%','50%']);
 assert.equal((fragment.match(/<details\b/g)||[]).length,7);
 assert.doesNotMatch(fragment,/<form\b|<input\b|25%/);
});
