// GA01G6: local-only full Admissions candidate with exact route CSP and module assets.
// No production config, site ID, cloud rewrites, or actual Google network requests.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,cpSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {reviewRelease} from './ga01-release-review.mjs';
import {insertCandidate} from './ga01-analytics-candidate.mjs';
const base=resolve('release-evidence/admissions-hosting-release'),out=resolve('release-evidence/ga01-admissions-local-only'),root=join(base,'site');
const json=p=>JSON.parse(readFileSync(p,'utf8')),manifest=json(join(base,'manifest.json')),config=json('firebase.admissions-multibrand-public.json');
const review=reviewRelease('admissions',root,manifest,config);
const digest=b=>createHash('sha256').update(b).digest('hex');
const eligible=review.rows.filter(r=>r.disposition==='REVIEW_ONLY');
assert.ok(eligible.length,'No reviewable Admissions route');
const paths=new Set(eligible.map(r=>r.path));
const xml=readFileSync(join(root,'sitemap.xml'),'utf8'),excluded=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname).filter(p=>!paths.has(p));
const local='http://127.0.0.1:5199';
if(process.argv[2]==='prepare'){
 assert.ok(!existsSync(out),'Use a fresh release-evidence directory');
 mkdirSync(out,{recursive:true});cpSync(root,join(out,'site'),{recursive:true});
 for(const row of eligible){
  const path=join(out,'site',row.path.slice(1),'index.html'),html=insertCandidate(readFileSync(path,'utf8'));
  assert.equal(digest(html),row.proposedHtmlSha256);writeFileSync(path,html);
 }
 const assetDir=join(out,'site','ga01-candidate');mkdirSync(assetDir);
 for(const name of ['ga01-browser.mjs','ga01-policy.mjs','ga01-contact-boundary.mjs','ga01.css'])cpSync(new URL('../packages/analytics/'+name,import.meta.url),join(assetDir,name));
 const {site,rewrites,...hosting}=structuredClone(config.hosting);
 // Append exact rules only. Firebase emulator must prove actual effective headers;
 // no wildcard route receives vendor allowances.
 for(const row of eligible){
  const variants=row.path==='/'?['/','/index.html']:[row.path,row.path.slice(0,-1),row.path+'index.html'];
  for(const source of variants)hosting.headers.push({source,headers:[{key:'Content-Security-Policy',value:row.csp.proposed},{key:'Referrer-Policy',value:'no-referrer'}]});
 }
 // A separate local-only config, no site selector or deployable artifact from CI.
 writeFileSync(join(out,'firebase.local-emulator.json'),JSON.stringify({hosting:{...hosting,public:'site'},emulators:{hosting:{host:'127.0.0.1',port:5199},ui:{enabled:false},singleProjectMode:true}},null,2)+'\n');
 writeFileSync(join(out,'README-LOCAL-ONLY.txt'),'Demo emulator only. No live GA configuration verification or deploy authority.\n');
 console.log('GA01 local Admissions candidate staged: '+eligible.length+' pages; no deployment.');
}else{
 assert.equal(process.argv[2],'verify');
 const get=path=>fetch(local+path,{redirect:'manual'});
 const checked=[];
 for(const row of eligible){
  const res=await get(row.path);assert.equal(res.status,200,row.path);
  assert.equal(res.headers.get('content-security-policy'),row.csp.proposed,'Effective emulator CSP differs: '+row.path);
  assert.equal(res.headers.get('referrer-policy'),'no-referrer',row.path);
  assert.equal(digest(await res.text()),row.proposedHtmlSha256,row.path);
  checked.push(row.path);
 }
 const untouched=[...new Set([...excluded,'/surya/','/sri-raama/apply/','/robots.txt','/sitemap.xml','/404.html'])];
 const vendor=/googletagmanager\.com|google-analytics\.com|doubleclick\.net|googlesyndication\.com/i;
 for(const path of untouched){
  const res=await get(path);assert.ok(res.status===200||res.status===404,path+' unexpected status '+res.status);
  assert.doesNotMatch(res.headers.get('content-security-policy')??'',vendor,path);
  assert.doesNotMatch(await res.text(),/ga01-candidate\/ga01-browser\.mjs/,path);
  if(path==='/surya/'){assert.equal(res.headers.get('cache-control'),'no-store');assert.match(res.headers.get('x-robots-tag')??'',/noindex/);}
 }
 for(const name of ['ga01-browser.mjs','ga01-policy.mjs','ga01-contact-boundary.mjs','ga01.css']){
  const res=await get('/ga01-candidate/'+name);assert.equal(res.status,200,name);
  assert.equal(digest(Buffer.from(await res.arrayBuffer())),digest(readFileSync(new URL('../packages/analytics/'+name,import.meta.url))),name);
 }
 writeFileSync(join(base,'ga01-emulator-review.json'),JSON.stringify({mode:'DEMO_EMULATOR_ONLY',sourceHead:manifest.sourceHead,platform:'admissions',exactPagesChecked:checked,excludedPathsChecked:untouched,emulatorHeaderPrecedenceVerified:true,productionHeaderPrecedenceVerified:false,realVendorPayloadVerified:false,deployAuthorized:false},null,2)+'\n',{flag:'wx'});
 console.log('GA01 Admissions: exact emulator CSP verified on '+checked.length+' eligible and '+untouched.length+' excluded paths; no deployment.');
}
