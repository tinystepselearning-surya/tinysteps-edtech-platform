// R04: compose an explicitly public student candidate from the exact source.
// Never authenticates or deploys. The narrower JEE build and owner preview remain separate.
import assert from 'node:assert/strict';
import {writeIndexNowKey} from './indexnow-key.mjs';
import {readFileSync,writeFileSync,mkdirSync,cpSync,rmSync,mkdtempSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {resolve,join,relative,sep,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {spawnSync,execFileSync} from 'node:child_process';
import {buildApProvisional} from './build-ap-eapcet-provisional.mjs';
import {verifyIntegrated} from './verify-ap-integrated-release.mjs';
import {buildProgrammeSubtrees} from './build-academy-owner-preview.mjs';
import {programmeRegistry} from '../packages/academy/site/programme-registry.ts';
const root=process.cwd(),out=resolve(process.argv[2]??'release-evidence/academy-unified-public'),site=join(out,'site');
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
 // Preserve the authored TG search teaching pages without promoting unapproved indexing.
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
 const nav='<nav class="academy-release-nav" aria-label="All Academy programmes"><a href="/">Academy home</a>'+programmeRegistry.map(p=>'<a href="'+p.entry+'">'+p.title+'</a>').join('')+'<a href="/tg-eapcet/study-guides/">TG study guides</a><a href="/tg-eapcet/test-centre/">TG test centre</a></nav>';
 writeFileSync(join(site,'academy-navigation.css'),'.academy-release-nav{box-sizing:border-box;display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px;padding:10px clamp(12px,3vw,42px);background:#10283f;color:#eff8ff;font:650 14px/1.4 system-ui,sans-serif}.academy-release-nav a{box-sizing:border-box;display:inline-flex;align-items:center;min-height:44px;color:#e4f4ff;text-decoration:underline;text-underline-offset:3px}.academy-release-nav a:focus-visible{outline:3px solid #7ce5f5;outline-offset:2px}.academy-release-nav a:first-child{color:#8ee9f6;font-weight:750}');
 const apSet=new Set(ap.indexable),baseSitemap=sitemapUrls(read(join(base,'sitemap.xml')));
 const indexable=[...baseSitemap,...ap.indexable];assert.equal(new Set(indexable).size,185);
 for(const f of scan(site).filter(f=>f.path.endsWith('index.html')&&safeNames.some(n=>f.path.startsWith(n+'/')))){
  const p=join(site,f.path),path=route(f.path);let h=read(p);assert.ok(h.includes('</head>')&&h.includes('</body>'),path);
  // Keep the already-reviewed AP public metadata; hold the four new academic namespaces
  // out of search indexes until their separate editorial/current-cycle acceptance.
  if(!path.startsWith('/ap-eapcet/')){
   h=h.replace(/<meta\b[^>]*name=["']robots["'][^>]*>/gi,'').replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi,'').replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,'');
   h=h.replace('</head>','<meta name="robots" content="noindex,follow"></head>');
  }else{
   assert.ok(h.includes('name="robots" content="'+(apSet.has(origin+path)?'index,follow':'noindex,follow')+'"'),path);
  }
  h=h.replace('</head>','<link rel="stylesheet" href="/academy-navigation.css"></head>').replace(/<body\b[^>]*>/i,m=>m+(path.startsWith('/jee-advanced/')?'<noscript>'+nav+'</noscript>':nav));
  writeFileSync(p,h);
 }
 writeFileSync(join(site,'sitemap.xml'),read(join(base,'sitemap.xml')).replace('</urlset>',ap.indexable.map(u=>'  <url><loc>'+u+'</loc></url>').join('\n')+'\n</urlset>'));
 const indexNowKeyFile=writeIndexNowKey('academy',site);
 const files=scan(site),paths=new Set(files.map(f=>f.path)),routes=files.filter(f=>f.path.endsWith('index.html')).map(f=>route(f.path));
 const routeSet=new Set(routes);assert.equal(routes.length,786);assert.equal(routeSet.size,routes.length);
 for(const p of programmeRegistry)assert.ok(routeSet.has(p.entry),p.id+' missing programme');
 for(const u of indexable)assert.ok(routeSet.has(new URL(u).pathname),u);
 assert.deepEqual(sitemapUrls(read(join(site,'sitemap.xml'))),indexable);
 const blocked=/(?:^|\/)(?:faculty|owner-review|review|content-studio|release-evidence|bitsat)(?:\/|$)|\.map$|\.json$/i;
 assert.ok(files.every(f=>!blocked.test(f.path)),'Unexpected private/review files');
 const home=read(join(site,'index.html'));
 for(const p of programmeRegistry)assert.ok(home.includes('href="'+p.entry+'"'),p.id+' missing homepage link');
 assert.doesNotMatch(home,/Resources under review|Coming soon/i);
 const noindexPaths=routes.filter(p=>!indexable.includes(origin+p));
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
 writeFileSync(join(out,'firebase.unified-public.json'),JSON.stringify({hosting},null,2)+'\n');
 const {site:ignored,...local}=hosting;
 writeFileSync(join(out,'firebase.unified-emulator.json'),JSON.stringify({hosting:local,emulators:{hosting:{host:'127.0.0.1',port:5097},ui:{enabled:false},singleProjectMode:true}},null,2)+'\n');
 const report={mode:'UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT',sourceHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),ownerRequestedSixProgrammePublication:true,programmes:programmeRegistry.map(p=>({id:p.id,name:p.title,path:p.entry})),routes:routes.length,indexable:indexable.length,held:noindexPaths.length,tgAuthoredGuides:guideCount,schoolStemScope:'Classes 6–7 available; 8–10 planned',currentCycleVerified:false,independentFacultyApproved:false,files ,indexNowKeyFile,productionBaselineVerified:false,deployAuthorized:false};
 writeFileSync(join(out,'manifest.json'),JSON.stringify(report,null,2)+'\n');
 console.log('Unified student candidate: '+routes.length+' routes; '+indexable.length+' sitemap entries; '+guideCount+' TG guides; six programmes. No deployment.');
}finally{rmSync(scratch,{recursive:true,force:true});}
