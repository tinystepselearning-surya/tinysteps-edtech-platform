// R04: compose an explicitly public student candidate from the exact source.
// Never authenticates or deploys. The narrower JEE build and owner preview remain separate.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,cpSync,rmSync,mkdtempSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {resolve,join,relative,sep,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {spawnSync,execFileSync} from 'node:child_process';
import {buildApProvisional} from './build-ap-eapcet-provisional.mjs';
import {verifyIntegrated} from './verify-ap-integrated-release.mjs';
import {buildProgrammeSubtrees} from './build-academy-owner-preview.mjs';
import {programmeRegistry} from '../packages/academy/site/programme-registry.ts';
import {candidateRoutes,routeById,children} from '../packages/academy/advanced/programme-routes.ts';
import {publishStudentPage,verifyIndexablePage} from './academy-public-indexing.mjs';
import {writeAcademicEvidence} from './academy-r05-academic-evidence.mjs';
import {canonicalEnquiryEntries,coachingRedirects,retiredCoachingRoutes,retiredBitsatPath,renderCanonicalEnquiry,renderCanonicalCourses} from '../packages/academy/site/canonical-enquiry-experience.mjs';
import {writeIndexNowKey} from './indexnow-key.mjs';
import {sitemapUrls as validateSitemapUrls} from './search-release.mjs';
const familyIntakeCandidate=process.argv[3]==='--family-intake-candidate';
assert.ok(process.argv.length<=4&&(process.argv[3]===undefined||familyIntakeCandidate),'Unknown release argument');
const root=process.cwd(),out=resolve(process.argv[2]??'release-evidence/academy-unified-public'),site=join(out,'site');
if(familyIntakeCandidate)assert.equal(out,resolve('release-evidence/academy-family-intake-candidate'),'Use the isolated family intake candidate output');
assert.ok(out!==root&&!existsSync(out),'Use a new output directory');
const scratch=mkdtempSync(join(tmpdir(),'academy-unified-'));
const dist=resolve('apps/academy-public/dist'),base=join(scratch,'base'),baseEvidence=join(scratch,'base-evidence.json');
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
const scan=dir=>{const files=[];function visit(d){for(const name of readdirSync(d).sort()){const p=join(d,name),s=lstatSync(p);assert.ok(!s.isSymbolicLink());if(s.isDirectory())visit(p);else{assert.ok(s.isFile());files.push({path:relative(dir,p).split(sep).join('/'),sha256:sha(p)});}}}visit(dir);return files;};
const run=(cmd,args,full=false)=>{const env={...process.env,CI:'true'};delete env.VITE_ACADEMY_FULL_RELEASE;if(full)env.VITE_ACADEMY_FULL_RELEASE='1';const r=spawnSync(cmd,args,{cwd:root,stdio:'inherit',env});if(r.error)throw r.error;assert.equal(r.status,0,cmd+' '+args.join(' '));};
const sitemapUrls=s=>[...s.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const route=f=>f==='index.html'?'/':'/'+f.slice(0,-'index.html'.length);
const origin='https://academy.tinystepslearning.com';
const safeNames=['jee-advanced','neet','tg-eapcet','ap-eapcet','classes-6-10'];
try{
 run('npm',['run','build:academy-public']);
 run(process.execPath,['scripts/academy-public-seo-audit.mjs']);
 cpSync(dist,base,{recursive:true});cpSync('release-evidence/academy-public-build.json',baseEvidence);
 const apDir=join(scratch,'ap'),combined=join(scratch,'combined');
 const ap=await buildApProvisional(apDir);
 const integrated=verifyIntegrated(base,apDir,combined,baseEvidence,'firebase.academy-public.json','3a553b77aa4f3ea863baf216defaf24527be4a39','7fd0a212831b34b7ae9ba8420c37a157e007b14b');
 assert.equal(integrated.routes,321);assert.equal(integrated.indexable,185);
 // Build the actual full-home component using the same env flag in browser and SSR.
 try{
  run('npm',['run','build:academy-public'],true);
  const evidence=json('release-evidence/academy-public-build.json');
  assert.equal(evidence.mode,'FULL_ROOT_COMPONENT_NO_DEPLOYMENT');
  assert.deepEqual(scan(dist),evidence.files);
  assert.deepEqual(evidence.files.filter(f=>f.path.endsWith('index.html')).map(f=>f.path),json(baseEvidence).files.filter(f=>f.path.endsWith('index.html')).map(f=>f.path));
  assert.equal(read(join(dist,'sitemap.xml')),read(join(base,'sitemap.xml')));
  assert.equal(read(join(dist,'robots.txt')),read(join(base,'robots.txt')));
  mkdirSync(out,{recursive:true});cpSync(dist,site,{recursive:true});
 }finally{
  // Never leave a standalone root with active programme links in the legacy Hosting directory.
  rmSync(dist,{recursive:true,force:true});cpSync(base,dist,{recursive:true});
  cpSync(baseEvidence,'release-evidence/academy-public-build.json');
 }
 assert.equal(ap.routeCount,137);assert.equal(ap.indexable.length,8);
 cpSync(join(combined,'ap-eapcet'),join(site,'ap-eapcet'),{recursive:true,errorOnExist:true,force:false});
 assert.deepEqual(scan(join(site,'ap-eapcet')).map(f=>({...f,path:'ap-eapcet/'+f.path})),ap.files);
 // Student-only Advanced, NEET, TG full integrated Academy + test centre, and STEM.
 await buildProgrammeSubtrees({root,out:site,student:true});
 // Preserve the authored TG teaching pages; final student indexing is decided below.
 run(process.execPath,['scripts/build-tg-eapcet-search-preview.mjs']);
 const tg=json('release-evidence/tg-eapcet-search-preview.json'),tgRoot=resolve('apps/tg-eapcet-search-preview/dist');
 assert.equal(tg.authored,135);assert.equal(tg.publiclyIndexable,0);assert.equal(tg.deployAuthorized,false);
 cpSync(join(tgRoot,'preview.css'),join(site,'tg-eapcet/guides.css'),{force:false,errorOnExist:true});
 let guideCount=0;
 for(const f of tg.files.filter(f=>f.path.startsWith('tg-eapcet/')&&f.path.endsWith('/index.html'))){
  assert.equal(sha(join(tgRoot,f.path)),f.sha256);
  const p=f.path==='tg-eapcet/index.html'?'tg-eapcet/study-guides/index.html':f.path,dest=join(site,p);
  assert.ok(!existsSync(dest),'TG guide collision: '+p);mkdirSync(dirname(dest),{recursive:true});
  const html=read(join(tgRoot,f.path)).replaceAll('href="/preview.css"','href="/tg-eapcet/guides.css"').replace('Internal editorial preview · Not for public release','Provisional self-study guide').replace('No student records or released question bank.','No student records or secure examination delivery.');
  writeFileSync(dest,html);guideCount++;
 }
 assert.equal(guideCount,135);
 // Shared programme navigation styling across all six student surfaces.
 const groupFor=path=>programmeRegistry.find(p=>p.id!=='jee-main'&&path.startsWith(p.entry))?.id??'jee-main';
 const globalPath=path=>['/','/about/','/blog/'].includes(path);
 const navFor=path=>'<nav class="academy-release-nav" aria-label="All Academy programmes"><div class="academy-release-inner"><a class="academy-release-home" href="/"'+(path==='/'?' aria-current="page"':'')+'>Academy home</a>'+programmeRegistry.map(p=>'<span data-programme-nav="'+p.id+'"'+((p.id===groupFor(path)&&!globalPath(path))?' data-active="true"':'')+'><a href="'+p.entry+'"'+(path===p.entry?' aria-current="page"':p.id===groupFor(path)&&!globalPath(path)?' aria-current="location"':'')+'>'+p.title+'</a></span>').join('')+'</div></nav>';
 const shellFor=path=>'<header class="academy-shared-header academy-document-header academy-shell-fixed"><a class="academy-global-skip" href="#academy-content-start">Skip to main content</a><div class="academy-shared-top"><a class="academy-shared-brand" href="/" aria-label="Tiny Steps Academy home"><span aria-hidden="true" class="academy-brand-mark"><span class="academy-mark-core">◈</span><span class="academy-mark-orbit"><svg class="academy-mark-sparkle" viewBox="0 0 12 12" focusable="false"><path d="M6 0 7.2 4.8 12 6 7.2 7.2 6 12 4.8 7.2 0 6 4.8 4.8Z" fill="currentColor"/></svg></span></span><span><strong>Tiny Steps</strong><small>ACADEMY</small></span></a></div>'+navFor(path)+'</header>';
 writeFileSync(join(site,'assets/tiny-steps-icon.svg'),readFileSync(join(root,'packages/design-system/tiny-steps-icon.svg')));
 writeFileSync(join(site,'academy-navigation.css'),read(join(root,'packages/design-system/academy-programme-navigation.css')));
 const apSet=new Set(ap.indexable),baseSitemap=sitemapUrls(read(join(base,'sitemap.xml')));
 const previousIndexable=[...baseSitemap,...ap.indexable];assert.equal(new Set(previousIndexable).size,185);
 for(const f of scan(site).filter(f=>f.path.endsWith('index.html')&&safeNames.some(n=>f.path.startsWith(n+'/')))){
  const p=join(site,f.path),path=route(f.path);let h=read(p);assert.ok(h.includes('</head>')&&h.includes('</body>'),path);
  // Preserve historical builder isolation; final public indexing is applied after assembly.
  if(!path.startsWith('/ap-eapcet/')){
   h=h.replace(/<meta\b[^>]*name=["']robots["'][^>]*>/gi,'').replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi,'').replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,'');
   h=h.replace('</head>','<meta name="robots" content="noindex,follow"></head>');
  }else{
   assert.ok(h.includes('name="robots" content="'+(apSet.has(origin+path)?'index,follow':'noindex,follow')+'"'),path);
  }
  h=h.replace('</head>','<link rel="stylesheet" href="/academy-navigation.css"></head>');
  if(path.startsWith('/tg-eapcet/'))h=h.replace(path==='/tg-eapcet/'?/<\/body>/i:/<body\b[^>]*>/i,m=> (path==='/tg-eapcet/'?'':m)+'<nav class="academy-programme-local" aria-label="TG EAPCET study links"><a href="/tg-eapcet/study-guides/"'+(path==='/tg-eapcet/study-guides/'?' aria-current="page"':'')+'>Study guides</a><a href="/tg-eapcet/test-centre/"'+(path==='/tg-eapcet/test-centre/'?' aria-current="page"':'')+'>Test centre</a></nav>'+(path==='/tg-eapcet/'?m:''));
  if(path.startsWith('/ap-eapcet/')&&!path.startsWith('/ap-eapcet/practice/')){
   h=h.replace('<body>','<body class="academy-ap-guide">');
   h=h.replace('<header><a href="/">Tiny Steps Academy</a><a href="/jee/">JEE Main</a><a href="/ap-eapcet/">AP EAPCET</a><a href="/ap-eapcet/practice/">Student workspace</a></header>',path==='/ap-eapcet/'?'':'<nav class="academy-programme-local" aria-label="AP EAPCET study links"><a href="/ap-eapcet/practice/">Student workspace</a></nav>');
  }
  if(path.startsWith('/neet/')){const previous='<header><strong>Tiny Steps <span>ACADEMY</span></strong><span>NEET UG · SELF-STUDY</span></header>';assert.ok(h.includes(previous),'Unexpected NEET brand shell');h=h.replace(previous,'');}
  if(path.startsWith('/tg-eapcet/'))h=h.replace('<strong>Tiny Steps Academy · TG EAPCET</strong>','');
  h=h.replace(/<body\b([^>]*)>/i,(_m,attrs)=>'<body'+(/\bclass="[^"]*"/.test(attrs)?attrs.replace(/\bclass="([^"]*)"/,'class="$1 academy-programme-document"'):attrs+' class="academy-programme-document"')+'>');
  writeFileSync(p,h);
 }
 // Owner-directed indexing is applied only to the final assembled student artifact.
 const advancedByPath=new Map(candidateRoutes.map(r=>[r.path,r]));
 // Retire duplicate commercial pages; the exact canonical entry pages own CTAs.
 const allPages=scan(site).filter(f=>f.path.endsWith('index.html'));
 const indexable=allPages.map(f=>origin+route(f.path)).sort();
 assert.equal(indexable.length,786);assert.equal(new Set(indexable).size,indexable.length);
 assert.ok(previousIndexable.every(u=>indexable.includes(u)),'Lost previously indexable route');
 const staticFallbacks=[];
 const entryPaths=new Set(['/','/jee/',...programmeRegistry.filter(p=>p.id!=='jee-main').map(p=>p.entry)]);
 const routePayloads=[];
 for(const f of allPages){
  const path=route(f.path),file=join(site,f.path),advanced=advancedByPath.get(path);
  const details=advanced?{title:advanced.title+(advanced.kind==='concept'?' · '+routeById(advanced.chapterId).title:'')+(advanced.subject?' · '+advanced.subject.charAt(0).toUpperCase()+advanced.subject.slice(1):'')+' | JEE Advanced | Tiny Steps Academy',heading:advanced.title,description:advanced.description.replace('Development preview of','Explore').replace('draft learning resources','provisional learning resources'),links:[...(advanced.parentId?[routeById(advanced.parentId)]:[]),...children(advanced.id)].map(r=>({path:r.path,title:r.title}))}:undefined;
  const result=publishStudentPage(read(file),path,details);
  result.html=result.html.replace('</head>','<link rel="icon" type="image/svg+xml" href="/assets/tiny-steps-icon.svg"></head>');
  if(!result.html.includes('href="/academy-navigation.css"'))result.html=result.html.replace('</head>','<link rel="stylesheet" href="/academy-navigation.css"></head>');
  result.html=result.html.replace(/<html\b/i,'<html data-academy-shell="true"').replace(/<body\b[^>]*>/i,m=>m.slice(0,-1)+' data-academy-programme="'+groupFor(path)+'">'+shellFor(path)+'<!--academy-shell-end--><div id="academy-content-start" tabindex="-1"></div>');
  result.html=result.html.replace(/<head\b[^>]*>/i,m=>m+'<script src="/academy-shell-router.js"></script>');
  if(entryPaths.has(path)){
   const {band,dialog}=renderCanonicalEnquiry(path,{familyIntakeCandidate});
   result.html=result.html.replace('<div id="academy-content-start" tabindex="-1"></div>','<div id="academy-content-start" tabindex="-1"></div>'+band).replace('</body>',renderCanonicalCourses(path)+dialog+'</body>');
  }
  if(entryPaths.has(path)){
   const h=result.html,head=h.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)[1],body=h.match(/<!--academy-shell-end-->([\s\S]*?)<\/body>/i)[1];
   const scripts=[...h.matchAll(/<script\b[^>]*type="module"[^>]*src="([^"]+)"[^>]*>/gi)].map(m=>m[1]);
   const styles=[...head.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/gi)].map(m=>m[1]).filter(x=>x!=='/academy-navigation.css');
   const meta=(name)=>head.match(new RegExp('<meta name="'+name+'" content="([^"]*)">'))?.[1]??'';
   const payload={path,group:groupFor(path),bodyClass:h.match(/<body\b[^>]*class="([^"]*)"/i)?.[1]??'',body:body.replace(/<script\b[^>]*type="module"[^>]*>[\s\S]*?<\/script>/gi,''),scripts,styles,title:head.match(/<title>([^<]*)<\/title>/i)[1],description:meta('description'),schema:[...head.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1])};
   assert.ok(scripts.every(x=>x.startsWith('/'))&&styles.every(x=>x.startsWith('/')),path+' non-local programme assets');
   if(path!=='/ap-eapcet/')assert.ok(scripts.length,path+' missing mount modules');
   routePayloads.push(payload);
  }
  verifyIndexablePage(result.html,path);
  if(result.fallback)staticFallbacks.push(path);
  writeFileSync(file,result.html);
 }
 assert.equal(routePayloads.length,7);
 mkdirSync(join(site,'academy-shell-routes'),{recursive:true});
 for(const payload of routePayloads)writeFileSync(join(site,'academy-shell-routes',payload.path==='/'?'home.js':payload.path.slice(1,-1)+'.js'),'export default '+JSON.stringify(payload)+';\n');
 writeFileSync(join(site,'academy-shell-router.js'),read(join(root,'scripts/academy-shell-router.js')));
 writeFileSync(join(site,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+indexable.map(u=>'  <url><loc>'+u+'</loc></url>').join('\n')+'\n</urlset>\n');
 assert.match(read(join(site,'404.html')),/noindex/,'404 document must not be indexed');
 if(familyIntakeCandidate){
  const dir=resolve('release-evidence/admissions-multibrand/online-enquiry-browser-candidate'),sdk=json(join(dir,'manifest.json'));
  assert.equal(sdk.mode,'ISOLATED_BROWSER_SDK_CANDIDATE');assert.equal(sdk.sourceHead,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());assert.equal(sdk.firebaseVersion,'13.4.0');assert.equal(sdk.productionAuthorized,false);assert.equal(sdk.liveAppCheckVerified,false);
  const dest=join(site,'academy-enquiry');mkdirSync(dest,{recursive:true});assert.ok(sdk.files.length>1&&sdk.files.some(f=>f.path==='online-enquiry-firebase.mjs'));
  for(const f of sdk.files){assert.match(f.path,/^(?:online-enquiry-firebase|sdk-[A-Za-z0-9_-]+)\.mjs$/);assert.equal(sha(join(dir,f.path)),f.sha256);cpSync(join(dir,f.path),join(dest,f.path));}
 }
 const indexNowKeyFile=familyIntakeCandidate?null:writeIndexNowKey('academy',site);
 const files=scan(site),paths=new Set(files.map(f=>f.path)),routes=files.filter(f=>f.path.endsWith('index.html')).map(f=>route(f.path));
 const routeSet=new Set(routes);assert.equal(routes.length,786);assert.equal(routeSet.size,routes.length);
 for(const p of programmeRegistry)assert.ok(routeSet.has(p.entry),p.id+' missing programme');
 for(const u of indexable)assert.ok(routeSet.has(new URL(u).pathname),u);
 assert.deepEqual(validateSitemapUrls(read(join(site,'sitemap.xml')),origin),indexable);
 const blocked=/(?:^|\/)(?:faculty|owner-review|review|content-studio|release-evidence|bitsat)(?:\/|$)|\.map$|\.json$/i;
 assert.ok(files.every(f=>!blocked.test(f.path)),'Unexpected private/review files');
 const home=read(join(site,'index.html'));
 for(const p of programmeRegistry)assert.ok(home.includes('href="'+p.entry+'"'),p.id+' missing homepage link');
 assert.doesNotMatch(home,/Resources under review|Coming soon/i);
 const noindexPaths=routes.filter(p=>!indexable.includes(origin+p));assert.equal(noindexPaths.length,0);
 for(const f of files){
  if(f.path.endsWith('.js'))assert.doesNotMatch(read(join(site,f.path)),/Inspect expanded academic review|Inspect structural capacity|Faculty authoring · simulation|Master data management|HISTORICAL_NEET_COHORT_RECONCILIATION/,'Internal workbench leaked '+f.path);
  if(f.path.endsWith('index.html')){
   const p=route(f.path),h=read(join(site,f.path));
   assert.doesNotMatch(h,/academy-owner-preview|href="\/owner-review\/|href="\/review\//,p);
   assert.equal(/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(h),noindexPaths.includes(p),p+' robots');
   for(const m of h.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)){
    const target=m[1];assert.ok(routeSet.has(target)||paths.has(target.slice(1)),p+' broken local link '+target);
   }
  }
 }
 const config=json('firebase.academy-public.json');
 assert.deepEqual(Object.keys(config),['hosting']);assert.equal(config.hosting.site,'tiny-steps-academy-7a886');
 const hosting={...config.hosting,public:'site'};
 assert.ok(!hosting.rewrites&&!hosting.redirects&&!hosting.predeploy&&!hosting.postdeploy);
 hosting.redirects=coachingRedirects.map(x=>({...x}));
 for(const rule of hosting.redirects){assert.ok(!routeSet.has(rule.source)&&routeSet.has(rule.destination));}
 assert.ok(!routeSet.has(retiredBitsatPath));
 // The full intake rehearsal has no deployable Hosting configuration until live provider CSP and privacy gates pass.
 if(!familyIntakeCandidate){
  writeFileSync(join(out,'firebase.unified-public.json'),JSON.stringify({hosting},null,2)+'\n');
  const {site:ignored,...local}=hosting;
  writeFileSync(join(out,'firebase.unified-emulator.json'),JSON.stringify({hosting:local,emulators:{hosting:{host:'127.0.0.1',port:5097},ui:{enabled:false},singleProjectMode:true}},null,2)+'\n');
 }
 const report={mode:familyIntakeCandidate?'FAMILY_INTAKE_REHEARSAL_NO_DEPLOYMENT':'UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT',sourceHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),ownerRequestedSixProgrammePublication:true,ownerRequestedAllPublicRoutesIndexable:true,previousIndexable:185,newlyIndexable:indexable.length-185,coachingGuidanceRoutes:[],retiredCoachingRoutes,retiredBitsatPath,coachingRedirects,onlineEnquiryCta:familyIntakeCandidate?{mode:'CANONICAL_FAMILY_FORM_REHEARSAL',routes:canonicalEnquiryEntries,contactInputsEnabled:false,networkSubmission:false,secureAdapterIncluded:true,productionAuthorized:false}:{mode:'CANONICAL_WHATSAPP_SINGLE_SCREEN',routes:canonicalEnquiryEntries,contactInputsEnabled:false,networkSubmission:false},staticFallbacks,academicReviewStatus:'pending-independent-review',programmes:programmeRegistry.map(p=>({id:p.id,name:p.title,path:p.entry})),routes:routes.length,indexable:indexable.length,held:noindexPaths.length,tgAuthoredGuides:guideCount,schoolStemScope:'Classes 6–7 available; 8–10 planned',currentCycleVerified:false,independentFacultyApproved:false,files,indexNowKeyFile,productionBaselineVerified:false,deployAuthorized:false};
 writeAcademicEvidence(root,out,report.sourceHead);
 writeFileSync(join(out,'manifest.json'),JSON.stringify(report,null,2)+'\n');
 console.log('Unified student candidate: '+routes.length+' routes; '+indexable.length+' sitemap entries; '+guideCount+' TG guides; six programmes. No deployment.');
}finally{rmSync(scratch,{recursive:true,force:true});}
