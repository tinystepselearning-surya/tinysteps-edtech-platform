// GA01G: inspect the final Hosting artifact without modifying it or contacting vendors.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {platforms,eligiblePage,pageContext} from '../packages/analytics/ga01-policy.mjs';
import {sitemapUrls,verifyManifestFiles,checkHtml} from './search-release.mjs';
import {proposedPolicy} from './ga01-csp-review.mjs';
import {insertCandidate} from './ga01-analytics-candidate.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
const vendor=/googletagmanager\.com|google-analytics\.com|doubleclick\.net|googlesyndication\.com/i;
// Conservative static review, not evidence of runtime absence of sensitive controls.
export function reviewContactSurface(html){
 const inputs=[...html.matchAll(/<input\b[^>]*>/gi)].map(m=>m[0]);
 const sensitive=inputs.filter(t=>/\b(?:name\s*=\s*["'](?:adultName|mobile|parentName|studentName|email|phone)["']|type\s*=\s*["'](?:tel|email|password)["']|autocomplete\s*=\s*["'](?:name|tel|email)["'])/i.test(t));
 const forms=/<(?:form|textarea|iframe)\b/i.test(html);
 return {formOrEmbeddedSurface:forms,contactInputCount:sensitive.length,enabledContactInputCount:sensitive.filter(t=>!/\sdisabled(?:\s|=|>)/i.test(t)).length,requiresSeparation:forms||sensitive.length>0};
}
export function reviewRelease(platform,dir,manifest,config){
 assert.ok(Object.hasOwn(platforms,platform),'Unknown platform');
 const p=platforms[platform];
 assert.equal(config.hosting.site,p.site,'Wrong Hosting site');
 assert.equal(manifest.deployAuthorized,false,'Expected candidate only');
 assert.match(manifest.sourceHead,/^[a-f0-9]{40}$/);
 const hashes=verifyManifestFiles(dir,manifest.files);
 const xml=readFileSync(join(dir,'sitemap.xml'),'utf8'),urls=sitemapUrls(xml,p.origin);
 assert.equal(urls.length,manifest.indexable,'Sitemap count changed');
 for(const rule of config.hosting.headers??[])for(const h of rule.headers??[])if(h.key.toLowerCase()==='content-security-policy')assert.doesNotMatch(h.value,vendor,'Unexpected vendor allowance in baseline');
 const rows=[];
 for(const url of urls){
  const path=new URL(url).pathname,file=path.slice(1)+'index.html';
  const html=readFileSync(join(dir,file),'utf8');
  assert.ok(hashes.has(file),'Unmanifested public page');
  assert.doesNotMatch(html,/<script\b[^>]*src=["'][^"']*(?:googletagmanager\.com|google-analytics\.com|ga01-browser\.mjs)/i,'Unexpected active analytics script');
  if(!eligiblePage(platform,url))continue;
  checkHtml(html,url);
  const contact=reviewContactSurface(html),policy=proposedPolicy(platform,path,config);
  const candidateHash=contact.requiresSeparation?null:digest(insertCandidate(html));
  const context=pageContext(platform,url);
  rows.push({path,kind:context.ts_page_kind,key:context.ts_content_key,originalSha256:hashes.get(file),contact,proposedHtmlSha256:candidateHash,csp:policy,disposition:contact.requiresSeparation?'HOLD_CONTACT_SURFACE':'REVIEW_ONLY'});
 }
 assert.ok(rows.length,'No eligible analytics routes found');
 if(platform==='admissions'){
  for(const file of ['surya/index.html','surya/portal.js','surya/portal.css'])assert.ok(hashes.has(file),'Missing owner portal artifact');
  for(const file of ['surya/index.html','surya/portal.js'])assert.doesNotMatch(readFileSync(join(dir,file),'utf8'),/ga01-browser\.mjs|googletagmanager\.com|GTM-MVP46SKZ/,'Analytics in owner portal');
 }
 const blocked=rows.filter(r=>r.contact.requiresSeparation).map(r=>r.path);
 return {mode:'GA01_FINAL_ARTIFACT_REVIEW_ONLY',platform,sourceHead:manifest.sourceHead,hostingSite:p.site,measurement:p.measurement,container:p.container,filesVerified:hashes.size,indexablePages:urls.length,eligibleMarketingPages:rows.length,heldContactPages:blocked,reviewablePages:rows.length-blocked.length,excludedPublicPages:urls.length-rows.length,sitemapSha256:digest(xml),originalConfigSha256:digest(JSON.stringify(config)),rows,productionConfigChanged:false,sourceArtifactChanged:false,containerDestinationVerified:false,privacyApproved:false,headerPrecedenceVerified:false,realVendorPayloadVerified:false,deployAuthorized:false};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [platform,dir,manifestPath,configPath,reportPath]=process.argv.slice(2);
 assert.equal(process.argv.length,7,'Usage: ga01-release-review.mjs PLATFORM SITE MANIFEST CONFIG REPORT');
 const output=resolve(reportPath),root=resolve(dir);assert.ok(output!==root&&!output.startsWith(root+sep),'Report must be outside public site');
 const json=p=>JSON.parse(readFileSync(p,'utf8'));
 const report=reviewRelease(platform,dir,json(manifestPath),json(configPath));
 writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log('GA01 '+platform+': '+report.eligibleMarketingPages+' marketing routes reviewed, '+report.heldContactPages.length+' contact holds; no activation.');
}
