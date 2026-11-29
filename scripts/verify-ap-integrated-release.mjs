// 22B.11 — actual full-site artifact validation, not deployment authority.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {resolve,relative,sep,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {assembleApProvisional} from './assemble-ap-eapcet-provisional.mjs';
import {apSearchRoutes} from '../packages/academy/site/ap-eapcet-search.mjs';
const origin='https://academy.tinystepslearning.com';
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const read=p=>readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
const files=root=>{const a=[];function walk(dir){for(const n of readdirSync(dir).sort()){const p=resolve(dir,n),s=lstatSync(p);assert.ok(!s.isSymbolicLink(),'Symlink');if(s.isDirectory())walk(p);else{assert.ok(s.isFile());a.push({path:relative(root,p).split(sep).join('/'),sha256:hash(p)});}}}walk(root);return a;};
const sitemapUrls=s=>[...s.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);
const pagePath=p=>p==='index.html'?'/':'/'+p.slice(0,-'index.html'.length);
const allowedAp=new Set([...apSearchRoutes.map(r=>r.path),'/ap-eapcet/practice/']);
const indexableAp=new Set(apSearchRoutes.filter(r=>['programme','stream','guide'].includes(r.kind)).map(r=>origin+r.path));
export function verifyIntegrated(base,ap,combined,baseEvidence,baseConfig,expectedBaseSha,apSha){
 for(const sha of [expectedBaseSha,apSha])assert.match(sha,/^[a-f0-9]{40}$/);
 const baseline=json(baseEvidence),config=json(baseConfig);
 assert.equal(expectedBaseSha,'3a553b77aa4f3ea863baf216defaf24527be4a39','Unreviewed baseline; refresh pinned release input explicitly');
 assert.equal(baseline.mode,'PUBLIC_CANDIDATE_NO_DEPLOYMENT');
 assert.equal(baseline.routeCount,184);assert.equal(baseline.indexableCount,177);
 assert.deepEqual(files(base),baseline.files,'Baseline output differs from its own build evidence');
 assert.deepEqual(Object.keys(config),['hosting']);assert.equal(config.hosting.site,'tiny-steps-academy-7a886');
 assert.equal(config.hosting.public,'apps/academy-public/dist');
 for(const key of ['rewrites','redirects','predeploy','postdeploy'])assert.ok(!config.hosting[key]);
 assert.ok(config.hosting.headers.some(r=>r.source==='**'&&r.headers.some(h=>h.key==='Content-Security-Policy'&&h.value.includes("connect-src 'none'"))));
 const assembled=assembleApProvisional(base,ap,combined);
 const paths=new Set(assembled.files.filter(f=>f.path.endsWith('index.html')).map(f=>pagePath(f.path)));
 const urls=sitemapUrls(read(resolve(combined,'sitemap.xml'))),urlSet=new Set(urls);
 assert.equal(paths.size,321);assert.equal(urls.length,185);assert.equal(urlSet.size,185);
 for(const u of sitemapUrls(read(resolve(base,'sitemap.xml'))))assert.ok(urlSet.has(u),'Lost baseline URL '+u);
 for(const u of indexableAp)assert.ok(urlSet.has(u),'Missing AP sitemap URL '+u);
 assert.equal(urls.filter(u=>u.startsWith(origin+'/ap-eapcet/')).length,8);
 const rows=[];
 for(const p of allowedAp){
  assert.ok(paths.has(p),'Missing AP page '+p);
  const h=read(resolve(combined,p.slice(1),'index.html'));
  const canonical=origin+p,indexable=indexableAp.has(canonical);
  assert.ok(h.includes('rel="canonical" href="'+canonical+'"'),p+' canonical');
  assert.ok(h.includes('name="robots" content="'+(indexable?'index,follow':'noindex,follow')+'"'),p+' robots');
  assert.equal(urlSet.has(canonical),indexable,p+' sitemap');
  assert.equal((h.match(/<h1(?:\s|>)/g)||[]).length,1,p+' h1');
  assert.match(h,/name="description" content="[^"]+"/);
  if(p!=='/ap-eapcet/practice/'){
   assert.match(h,/Independent faculty review and 2027 syllabus verification are pending/);
   assert.match(h,/href="\/jee\/"/);assert.match(h,/href="\/ap-eapcet\/practice\/"/);
  }
  for(const m of h.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)){
   const target=m[1];assert.ok(paths.has(target)||existsSync(resolve(combined,target.slice(1))),p+' broken internal link '+target);
  }
  rows.push({path:p,indexable,canonical});
 }
 const robots=read(resolve(combined,'robots.txt'));
 assert.equal(robots,read(resolve(base,'robots.txt')));assert.match(robots,/Sitemap: https:\/\/academy\.tinystepslearning\.com\/sitemap\.xml/);
 assert.ok(!assembled.files.some(f=>/faculty-workbench|quality-review|release-evidence|(?:^|\/)review\//i.test(f.path)));
 assert.match(read(resolve(combined,'index.html')),/href="\/ap-eapcet\/"/);
 // Hosting config stays identical to the accepted JEE release except the artifact path.
 const hosting={...config.hosting,public:'combined'};
 return {mode:'INTEGRATED_CANDIDATE_NO_DEPLOYMENT',baseSha:expectedBaseSha,apSha,programmes:['jee-main','ap-eapcet'],routes:paths.size,indexable:urls.length,apRoutes:rows.length,apIndexable:indexableAp.size,sitemapUrls:urls,hosting:{hosting},files:assembled.files,rows,deployAuthorized:false,productionBaselineVerified:false};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [base,ap,combined,evidence,config,baseSha,apSha,out]=process.argv.slice(2);
 assert.ok(out,'Usage: BASE AP COMBINED BASE_EVIDENCE BASE_CONFIG BASE_SHA AP_SHA EVIDENCE_OUT');
 const r=verifyIntegrated(base,ap,combined,evidence,config,baseSha,apSha);
 mkdirSync(dirname(resolve(out)),{recursive:true});writeFileSync(out,JSON.stringify(r,null,2)+'\n');
 // The emulator uses only a synthetic demo project; real hosting target remains a documented candidate.
 const {site,...hosting}=r.hosting.hosting;
 writeFileSync(resolve(dirname(combined),'firebase.integrated-emulator.json'),JSON.stringify({hosting,emulators:{hosting:{host:'127.0.0.1',port:5095},ui:{enabled:false}}},null,2)+'\n');
 console.log(JSON.stringify({routes:r.routes,indexable:r.indexable,apRoutes:r.apRoutes,apIndexable:r.apIndexable,files:r.files.length,deployAuthorized:false},null,2));
}
