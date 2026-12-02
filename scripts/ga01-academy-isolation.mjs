// GA01 Academy closure: release-wide negative guard for both student and family-intake artifacts.
// No third-party analytics allowed; this is not a live privacy certification.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const digest=b=>createHash('sha256').update(b).digest('hex');
import {verifyManifestFiles,sitemapUrls} from './search-release.mjs';
import {platforms} from '../packages/analytics/ga01-policy.mjs';
export const canonicalEntries=Object.freeze(['/','/jee/','/jee-advanced/','/neet/','/tg-eapcet/','/ap-eapcet/','/classes-6-10/']);
const forbidden=/googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net|googlesyndication\.com|GTM-[A-Z0-9]{5,}|G-9PG73LDPK7|G-1R562HNRC8|ga01-candidate|ga01-browser\.mjs/i;
// Exact reviewed Firebase 13.4.0 shared utility chunk from failing run 46931089054.
 // Its only GA reference is a literal in the generic Trusted Types script URL allowlist.
 // All other chunks and all non-family artifacts remain subject to the unmodified ban.
const reviewedSdkChunk={path:'academy-enquiry/sdk-PK64E0uq.mjs',sha256:'02cf43917cc4e65bbfca5857213226bf10640ba6c5cd578301f61f8b4f1158a1'};
const allowlist='const H = "firebase-js-sdk-policy", Kt = [\n  "https://www.googletagmanager.com/gtag/js",\n  "https://apis.google.com/js/api.js",\n  "https://www.google.com/recaptcha/api.js",\n  "https://www.google.com/recaptcha/enterprise.js"\n];';
export function reviewTextForAnalytics(path,content,family,sha256){
 let text=content;
 const reviewed=family&&path===reviewedSdkChunk.path&&sha256===reviewedSdkChunk.sha256&&digest(content)===reviewedSdkChunk.sha256;
 if(reviewed){
  assert.equal(text.split(allowlist).length,2,'Reviewed SDK allowlist changed');
  text=text.replace(allowlist,allowlist.replace('  "https://www.googletagmanager.com/gtag/js",\n',''));
 }
 // Never dump an entire SDK or application asset into logs on failure.
 assert.ok(!forbidden.test(text),'Analytics reference in '+path);
 assert.ok(!/\bgtag\s*\(|\bdataLayer\s*(?:=|\.\s*push\s*\()/.test(text),'Analytics invocation in '+path);
 return reviewed;
}
const forbiddenPath=/(?:^|\/)(?:ga01-candidate|google-analytics|gtag|gtm)(?:\/|\.|$)/i;
export function verifyAcademyIsolation(root,manifest,config=null){
 assert.equal(manifest.deployAuthorized,false);
 assert.match(manifest.sourceHead,/^[a-f0-9]{40}$/);
 const family=manifest.mode==='FAMILY_INTAKE_REHEARSAL_NO_DEPLOYMENT';
 const full=manifest.mode==='UNIFIED_FULL_LEARNING_PUBLIC_CANDIDATE_NO_DEPLOYMENT';
 assert.ok(family||full||manifest.mode==='UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT','Unexpected artifact mode');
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
 if(full){
  assert.equal(manifest.ilpPublicRelease?.path,'/learning-lab/');
  assert.equal(manifest.ilpPublicRelease.persistentStudentRecords,false);
  assert.ok(files.has('learning-lab/index.html')&&urls.includes(platforms.academy.origin+'/learning-lab/'),'Missing new learning lab');
  assert.ok([...files.keys()].some(p=>/^learning-lab\/assets\/[^/]+\.js$/.test(p)),'Missing learning bundle');
 }else assert.ok(!files.has('learning-lab/index.html'),'Unexpected full-learning route');
 if(!family)assert.ok([...files.keys()].every(p=>!p.startsWith('academy-enquiry/')),'Family SDK in public artifact');
 let inspected=0,reviewedSdkAllowlistExceptions=0;
 for(const path of files.keys()){
  assert.doesNotMatch(path,forbiddenPath,'Analytics asset path '+path);
  if(!/\.(?:html?|[cm]?js|css|json|svg|xml)$/i.test(path))continue;
  const content=readFileSync(join(root,path),'utf8');
  // No literal vendor loaders/destinations, inline gtag invocation or analytics module.
  if(reviewTextForAnalytics(path,content,family,files.get(path)))reviewedSdkAllowlistExceptions++;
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
 return {mode:'ACADEMY_NO_GOOGLE_ANALYTICS_RELEASE_BOUNDARY',artifactMode:manifest.mode,sourceHead:manifest.sourceHead,indexableRoutes:urls.length,canonicalMixedEntries:canonicalEntries,eligibleGoogleAnalyticsRoutes:0,filesVerified:files.size,textFilesInspected:inspected,reviewedSdkAllowlistExceptions,allRoutesExcluded:true,familyIntakeCandidate:family,fullLearningCandidate:full,thirdPartyAnalyticsPermitted:false,searchConsoleAvailableIndependently:true,actualLiveVerified:false,deployAuthorized:false};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [directory,kind]=process.argv.slice(2);assert.ok(directory&&['student','family','full'].includes(kind));
 const dir=resolve(directory),json=path=>JSON.parse(readFileSync(join(dir,path),'utf8'));
 if(kind==='family')for(const name of ['firebase.unified-public.json','firebase.unified-emulator.json'])assert.ok(!existsSync(join(dir,name)),'Family release configuration exists');
 const manifest=json('manifest.json');
 assert.equal(manifest.mode,{student:'UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT',family:'FAMILY_INTAKE_REHEARSAL_NO_DEPLOYMENT',full:'UNIFIED_FULL_LEARNING_PUBLIC_CANDIDATE_NO_DEPLOYMENT'}[kind]);
 const report=verifyAcademyIsolation(join(dir,'site'),manifest,kind!=='family'?json('firebase.unified-public.json'):null);
 writeFileSync(join(dir,'ga01-academy-isolation.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log('Academy isolation: '+report.indexableRoutes+' routes, '+report.textFilesInspected+' text assets, zero eligible Google Analytics routes; no deployment.');
}
