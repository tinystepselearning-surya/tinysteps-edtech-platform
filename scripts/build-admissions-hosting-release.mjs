// R02: assemble informational Hosting candidate only. Never calls Firebase or enables enterprise authority.
import assert from 'node:assert/strict';
assert.equal(process.argv.length,2,'Unknown release option');
import {writeIndexNowKey} from './indexnow-key.mjs';
import {readFileSync,writeFileSync,mkdirSync,rmSync,cpSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {resolve,relative,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {demoPages} from './build-admissions-smart-demo.mjs';
import {enrichPublicContactNavigation} from './admissions-enquiry-handoff.mjs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {aggregateRelease,enrichAggregate,primary,datasetPath,datasetSchema,insightCards} from './admissions-academic-publication.mjs';
import {routes as galleryRoutes,assets as galleryAssets,enrich as enrichGallery,writeApprovedGallery,integrity as galleryIntegrity,assetCommit as gallerySource} from './sri-raama-approved-gallery.mjs';
import {institutionalCopy,institutionalCopyAudit} from './admissions-institutional-copy.mjs';
import {redesignAchievements,achievementCss,excellenceCss} from './admissions-achievements-experience.mjs';
import {redirects,migrateUrl,migrateFile,migrateArtifact,publicCopy,eapcetCss} from './admissions-sri-raama-public-migration.mjs';
import {campusPublication,eligibleForHosting,expandCampusSitemap,campusPublicationEvidence,publicCampusAudit} from './admissions-campus-publication.mjs';
import {publishCampusSearchPriorities} from './admissions-campus-search-priorities.mjs';
import {localIntentSummary} from './admissions-regional-search-intents.mjs';
import {publishDiscovery,discoveryRoutes} from './admissions-college-discovery.mjs';
import {publishInstitutionalEntities} from './admissions-institutional-search-entity.mjs';
import {auditFinalSearch} from './admissions-final-search-audit.mjs';
import {assertEditorialHold} from './admissions-dal06-release.mjs';
import {publishPublicHomepage,valuesIntegrity} from './sri-raama-homepage-public.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(resolve(root,p),'utf8'),json=p=>JSON.parse(read(p));
const source=resolve(root,'release-evidence/admissions-multibrand/site');
const out=resolve(root,'release-evidence/admissions-hosting-release/site');
const config=json('firebase.admissions-multibrand-public.json');
const old=json('firebase.admissions-owner-portal.json');
const preview=json('firebase.admissions-multibrand-preview.json');
const policy=json('infrastructure/admissions/w079c-release-policy.json');
assert.equal(policy.productionAuthorized,false);assert.equal(policy.cloudDeploymentAuthorized,false);
assert.deepEqual(Object.keys(config),['hosting']);
const h=config.hosting,previous=old.hosting;
assert.equal(h.site,'tiny-steps-admissions');assert.equal(h.public,'release-evidence/admissions-hosting-release/site');
assert.equal(h.trailingSlash,true);assert.deepEqual(h.ignore,previous.ignore);assert.deepEqual(h.rewrites,previous.rewrites);
assert.deepEqual(h.redirects,redirects);assert.ok(!h.predeploy&&!h.postdeploy&&!h.target);
const header=(c,p)=>c.headers.find(x=>x.source===p);
for(const rule of previous.headers){
 const now=header(h,migrateUrl(rule.source));assert.ok(now,rule.source);
 if(rule.source==='/'){
  const expected=structuredClone(rule);
  expected.headers.find(x=>x.key==='Content-Security-Policy').value=preview.hosting.headers[0].headers.find(x=>x.key==='Content-Security-Policy').value;
  assert.deepEqual(now,expected);
 }else if(['/sri-rama','/sri-rama/**'].includes(rule.source)){
  const expected=structuredClone(rule);expected.source=migrateUrl(expected.source);const c=expected.headers.find(x=>x.key==='Content-Security-Policy');c.value=c.value.replace("script-src 'none'","script-src '"+galleryIntegrity+"' '"+valuesIntegrity+"'");assert.deepEqual(now,expected);
 }else if(rule.source==='/404.html'){
  assert.deepEqual(now.headers,[...rule.headers,{key:'X-Robots-Tag',value:'noindex, follow'}]);
 }else assert.deepEqual(now,rule);
}
assert.deepEqual(header(h,'/images/**').headers,header(previous,'/assets/**').headers);
assert.equal(h.headers.length,previous.headers.length+1);
assert.ok(!header(h,'**').headers.some(x=>x.key==='X-Robots-Tag'));
for(const p of ['/surya','/surya/**']){
 const values=Object.fromEntries(header(h,p).headers.map(x=>[x.key,x.value]));
 assert.match(values['X-Robots-Tag'],/noindex/);assert.equal(values['Cache-Control'],'no-store');
 assert.match(values['Content-Security-Policy'],/connect-src 'self' https:\/\/identitytoolkit\.googleapis\.com/);
}
const audit=json('release-evidence/admissions-multibrand/seo-audit.json');
const search=json('release-evidence/admissions-multibrand/search-candidate.json');
const manifest=json('release-evidence/admissions-multibrand/preview-manifest.json');
const lab=json('release-evidence/admissions-multibrand/browser-lab.json');
assert.equal(audit.mode,'PREVIEW_ONLY');assert.equal(audit.routes.length,26);assert.equal(audit.reachableFromRoot,26);assert.equal(audit.priorEligible,23);assert.equal(audit.held,3);assert.deepEqual(audit.findings,[]);
assert.equal(manifest.totalPreviewRoutes,26);assert.equal(manifest.mode,'LOCAL_PREVIEW_ONLY');assert.equal(lab.rows.length,78);
assert.equal(search.enquiry.mode,'CONTACT_HANDOFF_ONLY');assert.equal(search.enquiry.crm.enabled,false);assert.equal(search.enquiry.whatsapp.enabled,false);assert.ok(search.combinations.every(x=>x.publication==='BLOCKED'));
const origin='https://admissions.tinystepslearning.com';
const routeFiles=new Set(audit.routes.map(r=>r.path.slice(1)+'index.html'));
assert.equal(routeFiles.size,26);
function walk(dir){const files=[];function visit(d){for(const name of readdirSync(d).sort()){const p=resolve(d,name),s=lstatSync(p);assert.ok(!s.isSymbolicLink(),p);if(s.isDirectory())visit(p);else{assert.ok(s.isFile(),p);files.push(relative(dir,p).split(sep).join('/'));}}}visit(dir);return files.sort();}
const allowed=p=>routeFiles.has(p)||['robots.txt','404.html','assets/tiny-steps-icon.svg','assets/sri-raama-logo.jpg','assets/founder-vijay-vardhan.webp','assets/academic-director-hari-prasad.webp','assets/founder-vijay-vardhan.jpeg','assets/space-grotesk.ttf','assets/manrope.ttf','assets/space-grotesk-OFL.txt','assets/manrope-OFL.txt','assets/site.css'].includes(p)||/^assets\/index-[A-Za-z0-9_-]+\.(css|js)$/.test(p)||/^images\/homepage\/(?:academy|admissions|english|hero-master|hero-mobile)\.webp$/.test(p);
const files=walk(source);assert.ok(files.every(allowed),'Unexpected files '+files.filter(p=>!allowed(p)).join(', '));assert.equal(files.filter(p=>routeFiles.has(p)).length,26);
assert.ok(!existsSync(resolve(source,'sitemap.xml')));
const sitemap=read('release-evidence/admissions-multibrand/production-sitemap-candidate.xml');
const expected=audit.routes.filter(r=>!r.hold).map(r=>r.canonicalCandidate);
assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]),expected);assert.equal(new Set(expected).size,23);
// Only previously public historical aggregates are added after reviewed preview checks.
const academicData=aggregateRelease(),academicChanged=[],galleryChanged=[],institutionalCopyRows=[],contactRoutes=[];
const demoCatalogue=new Map(demoPages.map(p=>[p.path,p]));
assert.ok(galleryRoutes.every(path=>audit.routes.some(r=>r.path===path&&!r.hold)));
assert.equal(audit.routes.filter(r=>r.path===primary&&!r.hold).length,1);
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});cpSync(source,out,{recursive:true});
for(const r of audit.routes){
 assert.match(r.path,/^\/(?:[a-z0-9-]+\/)*$/);
 const p=resolve(out,r.path.slice(1)+'index.html'),before=readFileSync(p,'utf8');
 const matches=before.match(/<meta name="robots" content="noindex,nofollow">/g);assert.equal(matches?.length,1,r.path);
 const after=r.hold?before:before.replace(matches[0],'<meta name="robots" content="index,follow">');
 assert.equal(after.slice(after.indexOf('</head>')),before.slice(before.indexOf('</head>')),'Body altered '+r.path);
 if(r.hold){assert.equal(r.canonicalCandidate,null);assert.doesNotMatch(after,/rel="canonical"|type="application\/ld\+json"/);assert.match(after,/noindex,nofollow/);}
 else{assert.equal(r.canonicalCandidate,origin+r.path);assert.ok(after.includes('<link rel="canonical" href="'+r.canonicalCandidate+'">'));assert.equal((after.match(/type="application\/ld\+json"/g)||[]).length,1);assert.match(after,/name="robots" content="index,follow"/);}
 assert.equal((after.match(/<h1(?:\s|>)/g)||[]).length,1);assert.doesNotMatch(after,/<(?:form|input|textarea|iframe)\b/i);
 if(r.path!=='/')assert.doesNotMatch(after,/<script\b(?! type="application\/ld\+json">)/i);
 const enriched=r.hold?after:enrichAggregate(r.path,after,'r02');
 if(enriched!==after){
  assert.ok(r.path===primary||insightCards(r.path).length);
  assert.equal((enriched.match(/<h1(?:\s|>)/g)||[]).length,1);
  assert.equal((enriched.match(/type="application\/ld\+json"/g)||[]).length,1);
  assert.doesNotMatch(enriched,/<script\b(?! type="application\/ld\+json">)/i);
  academicChanged.push(r.path);
 }
 const rendered=r.hold?enriched:enrichGallery(r.path,enriched);
 if(rendered!==enriched){assert.ok(galleryRoutes.includes(r.path));assert.equal((rendered.match(/<script\b(?! type="application\/ld\+json">)/gi)||[]).length,1);assert.ok(rendered.includes('integrity="'+galleryIntegrity+'"'));galleryChanged.push(r.path);}
 const editorial=institutionalCopy(r.path,r.path===primary?redesignAchievements(rendered):rendered);
 if(r.path.startsWith('/sri-rama/'))institutionalCopyRows.push({...institutionalCopyAudit(r.path,editorial.html),replacements:editorial.hits});
 let final=publicCopy(r.path,editorial.html);
 if(r.path!=='/'){
  const page=demoCatalogue.get(r.path);assert.ok(page,'Missing smart demo context '+r.path);
  final=enrichPublicContactNavigation(final,page);
  assert.equal((final.match(/id="admissions-enquiry"/g)||[]).length,1,r.path);
  assert.doesNotMatch(final,/<(?:form|input|textarea|iframe)\b|sr-smart-admission-demo|sr-admissions-smart-demo|https:\/\/wa\.me\//i);
  contactRoutes.push(migrateUrl(r.path));
 }
 final=campusPublication(r.path,final);
 if(r.path.startsWith('/sri-rama/campuses/')&&r.path!=='/sri-rama/campuses/')publicCampusAudit(r.path,final);
 writeFileSync(p,final);
}
assert.deepEqual(galleryChanged.sort(),[...galleryRoutes].sort());
assert.equal(institutionalCopyRows.length,25);
assert.deepEqual(contactRoutes.sort(),[...demoCatalogue.keys()].map(migrateUrl).sort());
writeFileSync(resolve(out,'../institutional-copy-audit.json'),JSON.stringify({mode:'PUBLIC_INSTITUTIONAL_COPY_AUDIT',routes:institutionalCopyRows.map(r=>({...r,path:migrateUrl(r.path)}))},null,2)+'\n');
const galleryFiles=writeApprovedGallery(root,out);
assert.equal(galleryFiles.length,11);
const galleryCss=resolve(out,'images/sri-raama/gallery.css');writeFileSync(galleryCss,readFileSync(galleryCss,'utf8')+'\n'+achievementCss+'\n'+excellenceCss);
assert.equal(academicChanged.length,8);
assert.ok(academicChanged.includes(primary));
// Each published legacy route must have a unique explicit 301, with or without trailing slash.
for(const {path} of audit.routes.filter(r=>r.path.startsWith('/sri-rama/'))){for(const alias of [path,path.replace(/\/$/,'')]){const matches=redirects.filter(r=>r.regex&&new RegExp(r.regex).test(alias));assert.equal(matches.length,1,alias);assert.equal(matches[0].type,301,alias);assert.equal(matches[0].destination,migrateUrl(path),alias);}}
const migrated=migrateArtifact(out,files);for(const f of migrated.retiredBundles)rmSync(resolve(out,f));
const extraFile='images/sri-raama/eapcet-achievements.css';writeFileSync(resolve(out,extraFile),eapcetCss,{flag:'wx'});
const datasetFile=migrateFile(datasetPath.slice(1));
writeFileSync(resolve(out,datasetFile),migrateUrl(JSON.stringify(academicData,null,2))+'\n',{flag:'wx'});
const academicHtml=readFileSync(resolve(out,migrateFile(primary.slice(1)+'index.html')),'utf8');
assert.ok(!academicHtml.includes('href="'+migrateUrl(datasetPath)+'"'),'Raw JSON must not appear as a visitor-facing download link');
const academicGraph=JSON.parse(academicHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
assert.deepEqual(academicGraph.filter(x=>x['@type']==='Dataset'),[JSON.parse(migrateUrl(JSON.stringify(datasetSchema())))]);
assert.doesNotMatch(JSON.stringify(academicData),/student_name|hall_ticket|consent_verified|record_id/);
const legacyPublicRoutes=audit.routes.map(r=>({path:migrateUrl(r.path),indexable:eligibleForHosting(r),hold:eligibleForHosting(r)?null:r.hold}));
const discovery=publishDiscovery(out,legacyPublicRoutes,migrateUrl(expandCampusSitemap(sitemap)));
const campusSearchRelease=publishCampusSearchPriorities(out,legacyPublicRoutes);
const homepageFiles=publishPublicHomepage(root,out);
const institutionalEntityRelease=publishInstitutionalEntities(out,[...legacyPublicRoutes,...discovery.routes]);
writeFileSync(resolve(out,'sitemap.xml'),discovery.sitemap);
writeFileSync(resolve(out,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
const admin=['index.html','portal.js','portal.css'];mkdirSync(resolve(out,'surya'));
for(const name of admin)cpSync(resolve(root,'infrastructure/admissions/owner-portal/web',name),resolve(out,'surya',name),{errorOnExist:true,force:false});
assert.match(readFileSync(resolve(out,'surya/index.html'),'utf8'),/noindex,nofollow,noarchive/);
assert.match(readFileSync(resolve(out,'404.html'),'utf8'),/noindex/);
const indexNowKeyFile=writeIndexNowKey('admissions',out);
const all=walk(out);
assert.deepEqual(all,[...migrated.files,...discovery.files,...galleryFiles,...homepageFiles,extraFile,'sitemap.xml',datasetFile,...admin.map(n=>'surya/'+n),...(indexNowKeyFile?[indexNowKeyFile.path]:[])].sort());
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const entries=all.map(path=>({path,sha256:hash(resolve(out,path))}));
for(const name of admin)assert.equal(hash(resolve(out,'surya',name)),hash(resolve(root,'infrastructure/admissions/owner-portal/web',name)));
const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const publicRoutes=[...legacyPublicRoutes,...discovery.routes];
const finalSearchAudit=auditFinalSearch(out,publicRoutes);
const editorialHold=assertEditorialHold(out,{routes:publicRoutes,sitemap:discovery.sitemap});
writeFileSync(resolve(out,'../editorial-hold.json'),JSON.stringify(editorialHold,null,2)+'\n');
assert.equal(publicRoutes.filter(r=>r.indexable).length,25+discoveryRoutes.length);assert.equal(publicRoutes.filter(r=>!r.indexable).length,1);
const campusReadiness=campusPublicationEvidence().map(r=>({...r,path:migrateUrl(r.path)}));
const result={mode:'INFORMATIONAL_HOSTING_CANDIDATE_ONLY',sourceHead:head,site:h.site,routes:publicRoutes,indexable:25+discoveryRoutes.length,held:1,discoveryRoutes:discovery.routes,campusReadiness,campusSearchRelease,regionalSearchRelease:localIntentSummary,institutionalEntityRelease,finalSearchAudit,adminFiles:admin.map(n=>'surya/'+n),existingRewrite:h.rewrites,publicEnquiry:{mode:'NATIVE_CONTACT_HANDOFF_ONLY',routes:contactRoutes,localDemoPublished:false,networkSubmission:false,firestoreWrites:false,whatsappDelivery:false},urlMigration:{oldPrefix:'/sri-rama/',canonicalPrefix:'/sri-raama/',redirects,oldRoutes:audit.routes.filter(r=>r.path.startsWith('/sri-rama/')).map(r=>({from:r.path,to:migrateUrl(r.path),indexable:eligibleForHosting(r)}))},academicPublication:{mode:'AGGREGATE_ONLY',primary:migrateUrl(primary),datasetPath:migrateUrl(datasetPath),changedRoutes:academicChanged.map(migrateUrl).sort(),namedRecords:0,firestoreReads:0},visualGallery:{mode:'INSTITUTION_APPROVED_HISTORICAL_BROCHURE_IMAGES',sourceCommit:gallerySource,approvedImageCount:galleryAssets.length,routes:galleryChanged.map(migrateUrl).sort(),files:galleryFiles.sort(),scriptIntegrity:galleryIntegrity,approval:'Owner confirmed institutional publication permission on 2026-11-30; limited to nine existing panels'},files:entries,indexNowKeyFile,productionAuthorized:false,enterprisePublicationAuthorized:false,liveBaselineVerified:false,deployAuthorized:false};
writeFileSync(resolve(out,'../manifest.json'),JSON.stringify(result,null,2)+'\n');
console.log('Hosting candidate: '+all.length+' files, 34 public pages, 33 eligible, one held, existing admin files and rewrite preserved. No deployment.');

// Opt-in review stage only; the standard build and production config stay unchanged.
