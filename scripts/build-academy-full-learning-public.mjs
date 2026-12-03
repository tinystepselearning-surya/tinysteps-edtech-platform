// Owner-authorized provisional learning release. Extend only the verified unified
// candidate. Never mutate the legacy artifact, preview guards, Firebase rules or live state.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,cpSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {resolve,join,relative,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {build} from 'vite';
import {verifyManifestFiles,validateArtifact} from './search-release.mjs';
import {publishStudentPage,verifyIndexablePage,publicOrigin} from './academy-public-indexing.mjs';
import {ilpPublicRoute,ilpNavLink} from '../packages/academy/site/ilp-public-route.mjs';
import {programmeQuestions,attachProgrammeQuestions,priorityCss,priorityCssPath,resourceHref,withPriorityStyles,enrichProgrammePayload,enrichPriorityRouter} from '../packages/academy/site/programme-question-priorities.mjs';
import {subjectMarkupPaths,subjectRoots,attachSubjectPriorities,enrichSubjectPayload,subjectCss,subjectFragmentPath,subjectFragmentModule,enrichSubjectRouter,subjectPrioritySummary} from '../packages/academy/site/subject-question-priorities.mjs';
import {agricultureGroups,agricultureRoots,agriculturePaths,attachAgriculturePriorities,enrichAgriculturePayload,agricultureSummary} from '../packages/academy/site/agriculture-question-priorities.mjs';
import {stemPath,attachStemPriorities,enrichStemPayload,stemPrioritySummary} from '../packages/academy/site/stem-question-priorities.mjs';
import {commercialGroups,commercialPaths,enrichCommercialCatalogue,enrichCommercialPayload,commercialPrioritySummary} from '../packages/academy/site/commercial-question-priorities.mjs';
import {reviewInventory} from '../packages/interactive-learning/assessment/concept-review.ts';
import {priorityAccessCss,attachPriorityAccess,enrichPriorityAccessRouter} from '../packages/academy/site/priority-access.mjs';
import {stemLessonFromHash} from '../packages/academy/content/school-stem-student-navigation.ts';
import {auditAcademicInventory,auditPublicArtifact} from './ilp-release-acceptance.mjs';
const baseline=resolve(process.argv[2]??'release-evidence/academy-unified-public'),out=resolve(process.argv[3]??'release-evidence/academy-full-learning-public'),site=join(out,'site');
assert.ok(process.argv.length<=4&&out!==baseline&&!existsSync(out)&&!out.startsWith(baseline+sep)&&!baseline.startsWith(out+sep),'Use a new separate candidate directory');
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),hash=b=>createHash('sha256').update(b).digest('hex');
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),old=json(join(baseline,'manifest.json')),accept=json(join(baseline,'ilp-release-acceptance.json'));
assert.equal(accept.sourceHead,head);assert.equal(accept.automatedEvidenceAccepted,true);assert.equal(accept.deployAuthorized,false);assert.equal(old.routes,786);assert.equal(old.indexable,786);
auditPublicArtifact(old,join(baseline,'site'),head);
const inventory=auditAcademicInventory(),conceptReviewRelease=reviewInventory();assert.equal(conceptReviewRelease.deckAssociations,275);assert.equal(conceptReviewRelease.cardAssociations,825);assert.equal(inventory.distinctModules,76);assert.equal(inventory.slots,825);assert.equal(inventory.facultyApproved,0);
mkdirSync(out,{recursive:true});cpSync(join(baseline,'site'),site,{recursive:true});
for(const file of ['firebase.unified-public.json','firebase.unified-emulator.json'])cpSync(join(baseline,file),join(out,file));
const target=join(site,'learning-lab');assert.ok(!existsSync(target));
const forbiddenModule=id=>/(?:^|\/)(?:apps\/(?:ilp-preview|master-data-lab|admissions[^/]*|academy-review[^/]*)|packages\/interactive-learning\/assessment\/academy-handoff\.ts|infrastructure\/admissions)(?:\/|$)/i.test(id.replaceAll('\\','/').split('?')[0]);
await build({configFile:false,root:resolve('apps/ilp-public'),base:ilpPublicRoute.path,plugins:[{name:'public-learning-module-boundary',generateBundle(){for(const id of this.getModuleIds())if(forbiddenModule(id))this.error('Private module in student learning graph: '+id);}}],build:{outDir:target,emptyOutDir:false,sourcemap:false},logLevel:'warn'});
const page=join(target,'index.html'),published=publishStudentPage(read(page),ilpPublicRoute.path,ilpPublicRoute).html;verifyIndexablePage(published,ilpPublicRoute.path);writeFileSync(page,published);
const oldHtml=old.files.filter(f=>f.path.endsWith('index.html'));
assert.equal(oldHtml.length,786);
for(const f of oldHtml){
 const file=join(site,f.path),html=read(file),needle='</div></nav></header><!--academy-shell-end-->';
 assert.equal(html.split(needle).length,2,'Shared navigation boundary missing: '+f.path);
 writeFileSync(file,withPriorityStyles(html.replace(needle,ilpNavLink+needle)));
}
// Keep the legacy 786-route artifact unchanged; enrich six canonical roots in this derived release only.
for(const group of programmeQuestions){
 const file=join(site,group.path.slice(1),'index.html');
 assert.ok(existsSync(file),'Missing programme landing: '+group.path);
 for(const row of group.rows){const href=resourceHref(group,row);if(href){const p=new URL(href,publicOrigin).pathname;assert.ok(existsSync(join(site,p.slice(1),'index.html')),'Missing study resource: '+href);}}
 const enriched=attachProgrammeQuestions(read(file),group);verifyIndexablePage(enriched,group.path);writeFileSync(file,enriched);
 const payload=join(site,'academy-shell-routes',group.path.slice(1,-1)+'.js');
 writeFileSync(payload,enrichProgrammePayload(read(payload),group));
}
// R02: deepen existing canonical subject pages; NEET retains its single programme hub.
for(const path of subjectMarkupPaths){
 const file=join(site,path.slice(1),'index.html');assert.ok(existsSync(file),'Missing canonical subject page: '+path);
 const html=attachSubjectPriorities(read(file),path);verifyIndexablePage(html,path);writeFileSync(file,html);
 if(subjectRoots.includes(path)){
  const payload=join(site,'academy-shell-routes',path.slice(1,-1)+'.js');
  writeFileSync(payload,enrichSubjectPayload(read(payload),path));
 }
}
// R03: extend existing stream and biology subject pages only; no exam-bank misrouting.
for(const group of agricultureGroups)for(const row of group.rows)assert.ok(existsSync(join(site,row.href.slice(1),'index.html')),'Missing agriculture chapter: '+row.href);
for(const path of agriculturePaths){
 const file=join(site,path.slice(1),'index.html');assert.ok(existsSync(file),'Missing agriculture canonical route: '+path);
 const html=attachAgriculturePriorities(read(file),path);verifyIndexablePage(html,path);writeFileSync(file,html);
 if(agricultureRoots.includes(path)){
  const payload=join(site,'academy-shell-routes',path.slice(1,-1)+'.js');
  writeFileSync(payload,enrichAgriculturePayload(read(payload),path));
 }
}
// R04: reuse the existing STEM hub, lesson catalogue and exact local lesson fragments.
const stemFile=join(site,stemPath.slice(1),'index.html'),stemPayload=join(site,'academy-shell-routes',stemPath.slice(1,-1)+'.js');
const stemHtml=attachStemPriorities(read(stemFile));verifyIndexablePage(stemHtml,stemPath);writeFileSync(stemFile,stemHtml);
writeFileSync(stemPayload,enrichStemPayload(read(stemPayload)));
// R05: retain catalogue and existing enquiry dialog; add guidance to the current view.
for(const group of commercialGroups)for(const row of group.rows){
 const url=new URL(row.href,publicOrigin+group.path);
 assert.equal(url.origin,publicOrigin);assert.ok(existsSync(join(site,url.pathname.slice(1),'index.html')),'Missing commercial study resource '+row.href);
 if(url.hash.startsWith('#stem-lesson='))assert.ok(url.pathname===stemPath&&stemLessonFromHash(url.hash),'Invalid commercial STEM lesson '+row.href);
 else if(url.hash)assert.ok(read(join(site,url.pathname.slice(1),'index.html')).includes('id="'+decodeURIComponent(url.hash.slice(1))+'"'),'Missing commercial anchor '+row.href);
}
for(const path of commercialPaths){
 const file=join(site,path.slice(1),'index.html'),payload=join(site,'academy-shell-routes',path==='/'?'home.js':path.slice(1,-1)+'.js');
 const html=enrichCommercialCatalogue(read(file),path);verifyIndexablePage(html,path);writeFileSync(file,html);
 writeFileSync(payload,enrichCommercialPayload(read(payload),path));
}
const priorityAccessPaths=Object.fromEntries([...agriculturePaths.map(path=>[path,'academy-agriculture-priority-start']),...subjectMarkupPaths.map(path=>[path,'academy-subject-priority-start']),[stemPath,'academy-stem-priority-start'],...programmeQuestions.map(g=>[g.path,'academy-programme-priority-start'])]);
for(const [path,id] of Object.entries(priorityAccessPaths)){const file=join(site,path.slice(1),'index.html');const html=attachPriorityAccess(read(file),id);verifyIndexablePage(html,path);writeFileSync(file,html);}
writeFileSync(join(site,priorityCssPath.slice(1)),priorityCss+'\n'+subjectCss+'\n'+priorityAccessCss);
writeFileSync(join(site,subjectFragmentPath.slice(1)),subjectFragmentModule());
const router=join(site,'academy-shell-router.js');writeFileSync(router,enrichPriorityAccessRouter(enrichSubjectRouter(enrichPriorityRouter(read(router))),priorityAccessPaths));
const sitemap=join(site,'sitemap.xml'),xml=read(sitemap),url=publicOrigin+ilpPublicRoute.path;
assert.ok(!xml.includes(url)&&xml.includes('</urlset>'));writeFileSync(sitemap,xml.replace('</urlset>','  <url><loc>'+url+'</loc></url>\n</urlset>'));
const files=[];function scan(dir){for(const name of readdirSync(dir).sort()){const p=join(dir,name),st=lstatSync(p);assert.ok(!st.isSymbolicLink());if(st.isDirectory())scan(p);else{assert.ok(st.isFile());files.push({path:relative(site,p).split(sep).join('/'),sha256:hash(readFileSync(p))});}}}scan(site);
const changed=new Set([...oldHtml.map(f=>f.path),'sitemap.xml','academy-shell-router.js','academy-shell-routes/home.js',...programmeQuestions.map(g=>'academy-shell-routes/'+g.path.slice(1,-1)+'.js')]),byPath=new Map(files.map(f=>[f.path,f.sha256]));
for(const f of old.files){assert.ok(byPath.has(f.path));if(!changed.has(f.path))assert.equal(byPath.get(f.path),f.sha256,'Baseline artifact changed: '+f.path);}
for(const f of files.filter(f=>!old.files.some(x=>x.path===f.path))){assert.match(f.path,/^learning-lab\/(?:index\.html|assets\/[A-Za-z0-9_.-]+\.(?:js|css))$/,'Unexpected learning output');}
assert.equal(files.filter(f=>f.path.endsWith('index.html')).length,787);
const manifest={...old,mode:'UNIFIED_FULL_LEARNING_PUBLIC_CANDIDATE_NO_DEPLOYMENT',routes:787,indexable:787,newlyIndexable:old.newlyIndexable+1,files,ilpPublicRelease:{ownerRequested:true,path:ilpPublicRoute.path,disposition:'indexable-provisional-self-study',modules:inventory.distinctModules,questionSlots:inventory.slots,facultyApproved:0,officialMock:false,sourceClaimsIndependentlyReverified:false,persistentStudentRecords:false},subjectPriorityRelease:subjectPrioritySummary,agriculturePriorityRelease:agricultureSummary,stemPriorityRelease:stemPrioritySummary,commercialPriorityRelease:commercialPrioritySummary,conceptReviewRelease,deployAuthorized:false};
const config=json(join(out,'firebase.unified-public.json')),report=validateArtifact('academy',site,manifest,config);
assert.equal(report.manifestFilesVerified,files.length);
writeFileSync(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
writeFileSync(join(out,'search-report.json'),JSON.stringify(report,null,2)+'\n');
verifyManifestFiles(site,files);verifyManifestFiles(join(baseline,'site'),old.files);
console.log('Full-learning public candidate: 787 routes, 76 laboratories, 825 provisional question slots. No deployment.');
