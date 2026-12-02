// GA01 Academy closure: release-wide negative guard for both student and family-intake artifacts.
// No third-party analytics allowed; this is not a live privacy certification.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {verifyManifestFiles,sitemapUrls} from './search-release.mjs';
import {platforms} from '../packages/analytics/ga01-policy.mjs';
export const canonicalEntries=Object.freeze(['/','/jee/','/jee-advanced/','/neet/','/tg-eapcet/','/ap-eapcet/','/classes-6-10/']);
const forbidden=/googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net|googlesyndication\.com|GTM-[A-Z0-9]{5,}|G-9PG73LDPK7|G-1R562HNRC8|ga01-candidate|ga01-browser\.mjs/i;
const forbiddenPath=/(?:^|\/)(?:ga01-candidate|google-analytics|gtag|gtm)(?:\/|\.|$)/i;
export function verifyAcademyIsolation(root,manifest,config=null){
 assert.equal(manifest.deployAuthorized,false);
 assert.match(manifest.sourceHead,/^[a-f0-9]{40}$/);
 const family=manifest.mode==='FAMILY_INTAKE_REHEARSAL_NO_DEPLOYMENT';
 assert.ok(family||manifest.mode==='UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT','Unexpected artifact mode');
 const cta=manifest.onlineEnquiryCta;
 assert.equal(cta.mode,family?'CANONICAL_FAMILY_FORM_REHEARSAL':'CANONICAL_WHATSAPP_SINGLE_SCREEN');
 assert.deepEqual(new Set(cta.routes),new Set(canonicalEntries));
 assert.equal(cta.routes.length,canonicalEntries.length);
 assert.equal(cta.contactInputsEnabled,false);assert.equal(cta.networkSubmission,false);
 const files=verifyManifestFiles(root,manifest.files);
 const urls=sitemapUrls(readFileSync(join(root,'sitemap.xml'),'utf8'),platforms.academy.origin);
 assert.equal(urls.length,manifest.indexable);
 assert.ok(urls.every(u=>!new URL(u).pathname.startsWith('/online-coaching/')));
 for(const path of canonicalEntries)assert.ok(urls.includes(platforms.academy.origin+path),'Missing canonical entry '+path);
 assert.equal([...files.keys()].filter(path=>path.endsWith('index.html')).length,manifest.routes);
 let inspected=0;
 for(const path of files.keys()){
  assert.doesNotMatch(path,forbiddenPath,'Analytics asset path '+path);
  if(!/\.(?:html?|[cm]?js|css|json|svg|xml)$/i.test(path))continue;
  const content=readFileSync(join(root,path),'utf8');
  // No literal vendor loaders/destinations, inline gtag invocation or analytics module.
  assert.doesNotMatch(content,forbidden,'Analytics reference in '+path);
  assert.doesNotMatch(content,/\bgtag\s*\(|\bdataLayer\s*(?:=|\.\s*push\s*\()/,'Analytics invocation in '+path);
  inspected++;
 }
 if(family){
  assert.equal(config,null,'Family rehearsal must not have deploy configuration');
  assert.equal(cta.secureAdapterIncluded,true);assert.equal(cta.productionAuthorized,false);
  assert.ok(files.has('academy-enquiry/online-enquiry-firebase.mjs'),'Missing family adapter');
 }else{
  assert.equal(config?.hosting?.site,platforms.academy.site);
  const hosting=config.hosting;
  assert.ok(!hosting.rewrites&&!hosting.predeploy&&!hosting.postdeploy);
  const rules=hosting.headers??[];
  const policies=rules.flatMap(rule=>rule.headers.filter(x=>x.key.toLowerCase()==='content-security-policy').map(x=>({source:rule.source,value:x.value})));
  assert.equal(policies.length,1,'Unexpected additional Academy CSP');
  assert.equal(policies[0].source,'**');
  const directives=new Map();
  for(const part of policies[0].value.split(';').map(x=>x.trim()).filter(Boolean)){
   const [key,...values]=part.split(/\s+/);assert.ok(!directives.has(key));directives.set(key,values);
  }
  for(const [key,values] of Object.entries({'default-src':["'self'"],'script-src':["'self'"],'connect-src':["'none'"],'img-src':["'self'",'data:'],'object-src':["'none'"],'form-action':["'none'"],'frame-ancestors':["'none'"],'base-uri':["'none'"]}))assert.deepEqual(directives.get(key),values,key);
  for(const key of ['script-src-elem','script-src-attr','worker-src','child-src','frame-src'])assert.ok(!directives.has(key),'Unexpected override '+key);
  assert.doesNotMatch(JSON.stringify(rules),forbidden);
  assert.deepEqual(hosting.redirects,manifest.coachingRedirects);
  assert.ok(hosting.redirects.every(x=>x.type===301&&canonicalEntries.includes(x.destination)));
 }
 return {mode:'ACADEMY_NO_GOOGLE_ANALYTICS_RELEASE_BOUNDARY',artifactMode:manifest.mode,sourceHead:manifest.sourceHead,indexableRoutes:urls.length,canonicalMixedEntries:canonicalEntries,eligibleGoogleAnalyticsRoutes:0,filesVerified:files.size,textFilesInspected:inspected,allRoutesExcluded:true,familyIntakeCandidate:family,thirdPartyAnalyticsPermitted:false,searchConsoleAvailableIndependently:true,actualLiveVerified:false,deployAuthorized:false};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [directory,kind]=process.argv.slice(2);assert.ok(directory&&['student','family'].includes(kind));
 const dir=resolve(directory),json=path=>JSON.parse(readFileSync(join(dir,path),'utf8'));
 if(kind==='family')for(const name of ['firebase.unified-public.json','firebase.unified-emulator.json'])assert.ok(!existsSync(join(dir,name)),'Family release configuration exists');
 const manifest=json('manifest.json');
 assert.equal(manifest.mode==='FAMILY_INTAKE_REHEARSAL_NO_DEPLOYMENT',kind==='family');
 const report=verifyAcademyIsolation(join(dir,'site'),manifest,kind==='student'?json('firebase.unified-public.json'):null);
 writeFileSync(join(dir,'ga01-academy-isolation.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log('Academy isolation: '+report.indexableRoutes+' routes, '+report.textFilesInspected+' text assets, zero eligible Google Analytics routes; no deployment.');
}
