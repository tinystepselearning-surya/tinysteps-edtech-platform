// Produce a non-deployable local rehearsal overlay from existing release outputs.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {platforms,eligiblePage} from '../packages/analytics/ga01-policy.mjs';
import {reviewContactSurface} from '../packages/analytics/ga01-contact-boundary.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export function candidatePages(platform,sitemap){
 const p=platforms[platform];assert.ok(p);
 return [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>eligiblePage(platform,m[1])).filter(Boolean).map(u=>new URL(u).pathname);
}
export function insertCandidate(html){
 assert.equal((html.match(/<\/body>/gi)||[]).length,1);assert.doesNotMatch(html,/googletagmanager\.com|ga01-browser\.mjs|noindex/i);
 assert.ok(!reviewContactSurface(html).requiresSeparation,'Contact surface held from analytics rehearsal');
 return html.replace(/<\/body>/i,'<script type="module" src="/ga01-candidate/ga01-browser.mjs"></script></body>');
}
export function buildCandidate(platform,source,dest){
 assert.ok(platforms[platform]);assert.ok(!existsSync(dest),'Choose a new candidate output directory');
 const routes=candidatePages(platform,readFileSync(join(source,'sitemap.xml'),'utf8'));assert.ok(routes.length);
 const inspected=routes.map(route=>{const path=route.slice(1)+'index.html';const before=readFileSync(join(source,path),'utf8');return {route,path,before,held:reviewContactSurface(before).requiresSeparation};});
 const changes=inspected.filter(x=>!x.held).map(x=>({...x,after:insertCandidate(x.before)}));
 mkdirSync(dest,{recursive:true});const digest=s=>createHash('sha256').update(s).digest('hex');
 for(const item of changes){const path=join(dest,item.path);mkdirSync(resolve(path,'..'),{recursive:true});writeFileSync(path,item.after);}
 if(changes.length){mkdirSync(join(dest,'ga01-candidate'));for(const file of ['ga01-policy.mjs','ga01-browser.mjs','ga01-contact-boundary.mjs','ga01.css'])writeFileSync(join(dest,'ga01-candidate',file),readFileSync(join(root,'packages/analytics',file)));}
 const report={mode:'GA01_PARTIAL_NON_DEPLOYABLE_OVERLAY',platform,configuration:platforms[platform],heldContactPages:inspected.filter(x=>x.held).map(x=>x.route),routes:changes.map(x=>({route:x.route,originalSha256:digest(x.before),candidateSha256:digest(x.after)})),deployAuthorized:false,containerDestinationVerified:false,privacyApproved:false,liveVerified:false,productionConfigChanged:false};
 writeFileSync(join(dest,'candidate-report.json'),JSON.stringify(report,null,2)+'\n');return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 assert.equal(process.argv.length,5,'Usage: node scripts/ga01-analytics-candidate.mjs PLATFORM RELEASE_SITE NEW_OUTPUT');
 const [platform,source,dest]=process.argv.slice(2);console.log(JSON.stringify(buildCandidate(platform,resolve(source),resolve(dest)),null,2));
}
