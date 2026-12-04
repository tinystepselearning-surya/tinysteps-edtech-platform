// Native GTM release overlay; never contacts Google, authenticates or deploys.
// Apply to a verified, exact-head public Hosting artifact, not the source or preview.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,cpSync,mkdirSync,existsSync,realpathSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {platforms} from '../packages/analytics/ga01-policy.mjs';
import {validateArtifact,sitemapUrls,verifyManifestFiles} from './search-release.mjs';

const cspKey='Content-Security-Policy';
const tagHost='https://www.googletagmanager.com';
const analyticsHosts=[tagHost,'https://*.google-analytics.com','https://*.analytics.google.com'];
const digest=b=>createHash('sha256').update(b).digest('hex');
const read=p=>readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
const write=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n');
// Keep student/assessment, personal-data and operational surfaces out of the first
// release. Academy entry documents share a student router; browser acceptance and
// a lawful child-data/consent review are required before any live activation.
const academyEntries=new Set(['/','/jee/','/jee-advanced/','/neet/','/tg-eapcet/','/ap-eapcet/']);
const sensitive=/(?:^|\/)(?:apply|enquiry|enquiries|contact|login|auth|admin|surya|crm|api|private|practice|assessment|test-centre|learning-lab|classes-6-10|study-materials|dashboard|workspace|register|registration)(?:\/|$)/i;
export function eligibleRoutes(platform,urls){
 assert.ok(Object.hasOwn(platforms,platform));
 return urls.map(url=>{const u=new URL(url);assert.equal(u.origin,platforms[platform].origin);assert.ok(!u.search&&!u.hash);return u.pathname;})
  .filter(p=>!sensitive.test(p)&&(platform==='academy'?academyEntries.has(p):p==='/'||p.startsWith('/sri-raama/')));
}
export function nativeSnippet(platform){
 assert.ok(Object.hasOwn(platforms,platform));
 // Google's standard synchronous dataLayer bootstrap with async container loader.
 // No consent commands, preference reads, event allowlists or custom event engine.
 return "(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','"+platforms[platform].container+"');";
}
export function insertTag(html,platform){
 assert.doesNotMatch(html,/googletagmanager\.com|google-analytics\.com|\bGTM-[A-Z0-9]+\b|\bG-[A-Z0-9]{7,}\b|(?:\bgtag\s*\(|\bdataLayer\s*(?:=|\.\s*push\s*\())|ga01-browser|ts-analytics-choice/i,'Existing tag or analytics implementation: reconcile rather than duplicate');
 assert.equal((html.match(/<head\b[^>]*>/gi)||[]).length,1,'Missing or ambiguous document head');
 return html.replace(/<head\b[^>]*>/i,m=>m+'<script>'+nativeSnippet(platform)+'</script>');
}
export function extendCsp(value,platform){
 const dirs=new Map();
 for(const part of value.split(';').map(x=>x.trim()).filter(Boolean)){
  const [key,...tokens]=part.split(/\s+/);assert.ok(!dirs.has(key),'Duplicate CSP directive');dirs.set(key,tokens);
 }
 assert.ok(!dirs.has('script-src-elem')&&!dirs.has('connect-src-elem'),'Review CSP overrides before restoration');
 const hash="'sha256-"+createHash('sha256').update(nativeSnippet(platform)).digest('base64')+"'";
 function add(key,tokens){
  assert.ok(dirs.has(key),'Missing CSP '+key);
  dirs.set(key,[...new Set([...dirs.get(key).filter(x=>x!=="'none'"),...tokens])]);
 }
 add('script-src',[tagHost,hash]);add('connect-src',analyticsHosts);add('img-src',analyticsHosts);
 return [...dirs].map(([k,v])=>k+' '+v.join(' ')).join('; ');
}
export function extendHosting(config,platform,routes){
 const out=structuredClone(config),h=out.hosting;
 assert.equal(h.site,platforms[platform].site);
 assert.equal(routes.length,new Set(routes).size);
 // Firebase Hosting applies the last matching value for a header. Append only
 // exact page paths; keep existing CSP for assets, API, CRM and student routes.
 const base=source=>{const rule=h.headers.find(r=>r.source===source);const value=rule?.headers.find(x=>x.key.toLowerCase()===cspKey.toLowerCase())?.value;assert.ok(value,'Missing baseline CSP for '+source);return value;};
 for(const path of routes){
  assert.ok(/^\/(?:[a-z0-9-]+\/)*$/.test(path)&&!sensitive.test(path),'Unsafe route');
  assert.ok(platform==='academy'?academyEntries.has(path):path==='/'||path.startsWith('/sri-raama/'),'Outside public information scope');
  const policy=extendCsp(base(platform==='academy'?'**':path==='/'?'/':'/sri-raama/**'),platform);
  const aliases=path==='/'?['/','/index.html']:[path,path.slice(0,-1),path+'index.html'];
  for(const source of aliases)h.headers.push({source,headers:[{key:cspKey,value:policy}]});
 }
 return out;
}
export function prepare(platform,source,manifestPath,configPath,destination,expectedHead){
 assert.ok(Object.hasOwn(platforms,platform));
 const src=realpathSync(source),out=resolve(destination);
 assert.ok(!existsSync(out)&&!out.startsWith(src+sep)&&!src.startsWith(out+sep)&&src!==out,'Use a separate new output directory');
 const original=json(manifestPath),config=json(configPath);
 assert.equal(original.sourceHead,expectedHead,'Stale baseline');
 assert.equal(original.deployAuthorized,false);
 const baseline=validateArtifact(platform,src,original,config);
 // No runtime activation, including for the newest joint CRM/video candidate.
 assert.notEqual(original.productionAuthorized,true);assert.notEqual(original.cloudDeploymentAuthorized,true);
 const urls=sitemapUrls(read(join(src,'sitemap.xml')),platforms[platform].origin);
 const routes=eligibleRoutes(platform,urls);assert.ok(routes.length,'No candidate routes');
 const files=new Set(original.files.map(f=>f.path));
 const selected=new Set(routes.map(p=>p.slice(1)+'index.html'));
 for(const p of selected){assert.ok(files.has(p));insertTag(read(join(src,p)),platform);}
 const patched=extendHosting(config,platform,routes);
 mkdirSync(out,{recursive:true});const site=join(out,'site');cpSync(src,site,{recursive:true});
 for(const p of selected){const target=join(site,p);writeFileSync(target,insertTag(read(target),platform));}
 const manifest={...original,productionAuthorized:false,stagingAuthorized:false,files:original.files.map(f=>({...f,sha256:digest(readFileSync(join(site,f.path)))})),nativeAnalyticsCandidate:{platform,container:platforms[platform].container,measurement:platforms[platform].measurement,routes,googleConfigurationVerified:false,consentAndChildPrivacyVerified:false,liveTransmissionVerified:false,liveSourceReconciled:false},deployAuthorized:false};
 for(const f of original.files)if(!selected.has(f.path))assert.equal(digest(readFileSync(join(site,f.path))),f.sha256,'Unexpected artifact change: '+f.path);
 const final=validateArtifact(platform,site,manifest,patched);
 assert.equal(final.sitemapHash,baseline.sitemapHash);assert.equal(final.robotsHash,baseline.robotsHash);
 assert.deepEqual(Object.keys(final.urls).sort(),Object.keys(baseline.urls).sort());
 assert.deepEqual(patched.hosting.rewrites,config.hosting.rewrites);assert.deepEqual(patched.hosting.redirects,config.hosting.redirects);
 assert.deepEqual(patched.hosting.headers.slice(0,config.hosting.headers.length),config.hosting.headers);
 assert.deepEqual({...patched.hosting,headers:config.hosting.headers},config.hosting,'Only additive public CSP rules may change');
 verifyManifestFiles(src,original.files);
 // Hosting-only candidate; do not create firebase.json or change cloud settings.
 write(join(out,'hosting-proposal.json'),{hosting:{...patched.hosting,public:'site'}});
 write(join(out,'manifest.json'),manifest);
 write(join(out,'search-report.json'),final);
 write(join(out,'analytics-review.json'),{sourceHead:expectedHead,platform,routes,excluded:urls.map(u=>new URL(u).pathname).filter(p=>!routes.includes(p)),container:platforms[platform].container,measurement:platforms[platform].measurement,liveSourceReconciled:false,googleConfigurationVerified:false,productionAuthorized:false,stagingAuthorized:false,deployAuthorized:false,required:['published GTM destination and consent configuration verified','lawful audience and child-data scope verified; prior refusals retained','Hosting emulator CSP headers verified on tagged and untagged paths','real browser tag transmission, SPA boundary, page-view and conversion deduplication verified','GA4 realtime and DebugView acceptance']});
 return {routes,output:out,deployAuthorized:false};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [platform,site,manifest,config,out]=process.argv.slice(2);assert.ok(platform&&site&&manifest&&config&&out&&process.argv.length===7,'Usage: node scripts/prepare-native-analytics-release.mjs <academy|admissions> <site> <manifest> <hosting-config> <new-output>');
 const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 console.log(JSON.stringify(prepare(platform,site,manifest,config,out,head),null,2));
}
