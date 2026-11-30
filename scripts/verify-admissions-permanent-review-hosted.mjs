// Owner-run read-only smoke check after Hosting deployment. Fixed review host only.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const evidence=new URL('../release-evidence/admissions-multibrand/',import.meta.url);
const m=JSON.parse(readFileSync(new URL('permanent-review-manifest.json',evidence),'utf8'));
const origin='https://tiny-steps-admissions-preview.web.app';
assert.equal(m.url,origin);assert.equal(m.site,'tiny-steps-admissions-preview');assert.equal(m.project,'tiny-steps-admissions');assert.equal(m.productionAuthorized,false);assert.equal(m.routes.length,26);
const results=[];
for(const f of m.entries){
 const path=f.path==='index.html'?'/':f.path.endsWith('/index.html')?'/'+f.path.slice(0,-'index.html'.length):'/'+f.path;
 const r=await fetch(origin+path,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(20000)});
 assert.equal(r.status,200,path);
 assert.match(r.headers.get('x-robots-tag')||'',/noindex/i,path);
 const bytes=Buffer.from(await r.arrayBuffer());
 assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256,path+' deployed bytes differ');
 if(f.path.endsWith('.html')){assert.match(r.headers.get('content-security-policy')||'',/connect-src 'none'/);assert.match(bytes.toString('utf8'),/name="robots" content="noindex,/);}
 results.push({path,status:r.status,bytes:bytes.length});
}
for(const path of ['/surya/','/surya/api/session','/sitemap.xml','/not-a-route/']){
 const r=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(20000)});assert.equal(r.status,404,path+' must not exist on review');
}
writeFileSync(new URL('hosted-review-verification.json',evidence),JSON.stringify({url:origin,commit:m.commit,checkedAt:new Date().toISOString(),results,protectedRoutesAbsent:true},null,2)+'\n');
console.log('Hosted permanent review verified: '+results.length+' exact files; 26 public routes; protected routes and sitemap absent. '+origin);
