import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync,symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {planPostDeploy} from '../scripts/search-postdeploy.mjs';
import {provision,writeIndexNowKey} from '../scripts/indexnow-key.mjs';
import {origins,sitemapUrls,checkHtml,checkRobots,validateArtifact,delta,checkPublicContent,summarizeContent,checkHeldHtml,publicationPolicy,verifyManifestFiles,auditPublicLinks} from '../scripts/search-release.mjs';
const origin=origins.academy,home=origin+'/',other=origin+'/jee-main/';
const xml=urls=>'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+u+'</loc></url>').join('')+'</urlset>\n';
const html=url=>'<html><head><title>Public topic</title><meta name="description" content="Useful explanation"><meta name="robots" content="index,follow"><link rel="canonical" href="'+url+'"></head><body><h1>Public topic</h1><p>Useful explanation</p></body></html>';
const robots='User-agent: *\nAllow: /\nDisallow: /review/\nSitemap: '+origin+'/sitemap.xml\n';
test('sitemap rejects duplicates, foreign hosts, private routes and query strings',()=>{
 assert.deepEqual(sitemapUrls(xml([home,other]),origin),[home,other]);
 for(const bad of [home,origins.admissions+'/',origin+'/surya/',origin+'/jee-main/review/',home+'?q=1',origin+'/jee-main'])assert.throws(()=>sitemapUrls(xml([home,bad]),origin));
 assert.throws(()=>sitemapUrls(xml([other]),origin));
 assert.throws(()=>sitemapUrls(xml([home,other]).replace('</url>',''),origin));
 assert.throws(()=>sitemapUrls(xml([home]).replace('</urlset>','<url></url></urlset>'),origin));
});
test('canonical must match exactly and all supported robots directives must allow indexing',()=>{
 checkHtml(html(home),home);
 assert.throws(()=>checkHtml(html(other),home));
 assert.throws(()=>checkHtml(html(home).replace('index,follow','noindex,follow'),home));
 assert.throws(()=>checkHtml(html(home).replace('</head>','<meta name="bingbot" content="noindex"></head>'),home));
});
test('robots evaluates wildcard rules, explicit crawler groups, specificity and sitemap',()=>{
 checkRobots(robots,origin,[home,other]);
 assert.throws(()=>checkRobots(robots.replace('Allow: /','Disallow: /'),origin,[home]));
 assert.throws(()=>checkRobots(robots+'User-agent: OAI-SearchBot\nDisallow: /jee-*/\n',origin,[other]));
 checkRobots(robots+'User-agent: Bingbot\nDisallow: /\nAllow: /jee-main/\n',origin,[other]);
 assert.throws(()=>checkRobots('User-agent: *\nAllow: /',origin,[home]));
});
test('actual artifact checks hashes, site targeting, and noindex header',()=>{
 const dir=mkdtempSync(join(tmpdir(),'search-release-'));
 try{
  const files={'index.html':html(home),'sitemap.xml':xml([home]),'robots.txt':robots};
  for(const [p,b] of Object.entries(files))writeFileSync(join(dir,p),b);
  const manifest={indexable:1,sourceHead:'a'.repeat(40),files:Object.entries(files).map(([path,b])=>({path,sha256:createHash('sha256').update(b).digest('hex')}))};
  const config={hosting:{site:'tiny-steps-academy-7a886',headers:[]}};
  assert.equal(Object.keys(validateArtifact('academy',dir,manifest,config).urls).length,1);
  assert.throws(()=>validateArtifact('academy',dir,{...manifest,indexable:2},config));
  assert.throws(()=>validateArtifact('academy',dir,manifest,{hosting:{...config.hosting,site:'wrong'}}));
  assert.throws(()=>validateArtifact('academy',dir,manifest,{hosting:{...config.hosting,headers:[{source:'**',headers:[{key:'X-Robots-Tag',value:'noindex'}]}]}}));
  writeFileSync(join(dir,'index.html'),html(home)+'tampered');
  assert.throws(()=>validateArtifact('academy',dir,manifest,config));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('IndexNow delta only changes and removals, rejects cross-host baseline',()=>{
 const old={site:'academy',origin,urls:{[home]:'a'.repeat(64),[other]:'b'.repeat(64)}};
 const newer={site:'academy',origin,urls:{[home]:'c'.repeat(64)}};
 assert.deepEqual(delta(newer,old),{changed:[home],removed:[other]});
 assert.deepEqual(delta(old,old),{changed:[],removed:[]});
 assert.throws(()=>delta(newer,{...old,origin:origins.admissions}));
 assert.throws(()=>delta(newer,{...old,urls:{[origin+'/surya/']:'a'.repeat(64)}}));
});

test('owner-local keys are distinct, persistent, host scoped and never silently overwritten',()=>{
 const dir=mkdtempSync(join(tmpdir(),'indexnow-key-test-'));
 try{
  const keys=provision(join(dir,'keys'));
  assert.notEqual(keys.academy,keys.admissions);
  assert.deepEqual(provision(join(dir,'keys')),keys);
  assert.equal(writeIndexNowKey('academy',dir,{}),null);
  const env={EDX_INDEXNOW_KEY_SITE:'academy',EDX_INDEXNOW_KEY:keys.academy};
  const file=writeIndexNowKey('academy',dir,env);
  assert.equal(file.path,keys.academy+'.txt');
  assert.equal(file.sha256,createHash('sha256').update(keys.academy).digest('hex'));
  assert.throws(()=>writeIndexNowKey('admissions',dir,env));
  assert.throws(()=>writeIndexNowKey('academy',dir,env));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('post-deployment planning is explicit, host scoped and preserves an existing baseline',()=>{
 const p=planPostDeploy('academy','site','manifest.json','config.json','state',['--bootstrap'],false);
 assert.equal(p.submit,false);assert.equal(p.baseline,'--bootstrap');
 assert.throws(()=>planPostDeploy('academy','site','manifest.json','config.json','state',[],false));
 assert.throws(()=>planPostDeploy('academy','site','manifest.json','config.json','state',['--bootstrap'],true));
 assert.throws(()=>planPostDeploy('english','site','manifest.json','config.json','state',[],true));
 assert.throws(()=>planPostDeploy('academy','site','manifest.json','config.json','state',['--deploy'],true));
 const next=planPostDeploy('admissions','site','manifest.json','config.json','state',['--submit'],true);
 assert.equal(next.submit,true);assert.equal(next.baseline,join('state','accepted.json'));
});

test('R12 crawler policy rejects search and retrieval blocks without changing training preferences',()=>{
 for(const bot of [...publicationPolicy.searchCrawlers,...publicationPolicy.userRetrievalAgents]){
  assert.throws(()=>checkRobots(robots+'User-agent: '+bot+'\nDisallow: /\n',origin,[home]));
 }
 checkRobots(robots+'User-agent: GPTBot\nDisallow: /\nUser-agent: ClaudeBot\nDisallow: /\n',origin,[home]);
 checkRobots('User-agent: *\nDisallow: /\nUser-agent: OAI-SearchBot\nDisallow:\nUser-agent: Googlebot\nAllow: /\nUser-agent: Bingbot\nAllow: /\nUser-agent: Claude-SearchBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: ChatGPT-User\nAllow: /\nUser-agent: Claude-User\nAllow: /\nUser-agent: Perplexity-User\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n',origin,[home]);
});
test('R12 structural content checks and human-review report',()=>{
 const row=checkPublicContent(html(home),home);
 assert.equal(row.title,'Public topic');
 assert.throws(()=>checkPublicContent(html(home).replace('<title>Public topic</title>',''),home));
 assert.throws(()=>checkPublicContent(html(home).replace('<h1>Public topic</h1>',''),home));
 assert.throws(()=>checkPublicContent(html(home).replace('</head>','<script type="application/ld+json">{broken}</script></head>'),home));
 const summary=summarizeContent({[home]:row,[other]:row});
 assert.equal(summary.duplicateTitles.length,1);assert.equal(summary.duplicateDescriptions.length,1);
 assert.equal(summary.missingStructuredData.length,2);
 assert.throws(()=>checkHeldHtml(html(home),'held/index.html'));
 checkHeldHtml(html(home).replace('index,follow','noindex,follow'),'held/index.html');
});

test('R13 exact manifest coverage rejects extras, missing files, wrong hashes and symlinks',()=>{
 const dir=mkdtempSync(join(tmpdir(),'search-manifest-'));
 try{
  const path='asset.txt',bytes='asset',sha256=createHash('sha256').update(bytes).digest('hex');
  writeFileSync(join(dir,path),bytes);
  const entries=[{path,sha256}];
  assert.equal(verifyManifestFiles(dir,entries).size,1);
  assert.throws(()=>verifyManifestFiles(dir,[{path:'../asset.txt',sha256}]));
  assert.throws(()=>verifyManifestFiles(dir,[{path,sha256:'0'.repeat(64)}]));
  assert.throws(()=>verifyManifestFiles(dir,[...entries,{path:'missing.txt',sha256}]));
  writeFileSync(join(dir,'extra.txt'),'extra');
  assert.throws(()=>verifyManifestFiles(dir,entries));
  rmSync(join(dir,'extra.txt'));
  symlinkSync(join(dir,path),join(dir,'link.txt'));
  assert.throws(()=>verifyManifestFiles(dir,[...entries,{path:'link.txt',sha256}]));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('R13 key-bearing artifact validates real file bytes and declared manifest binding',()=>{
 const dir=mkdtempSync(join(tmpdir(),'search-key-artifact-'));
 try{
  const files={'index.html':html(home),'sitemap.xml':xml([home]),'robots.txt':robots};
  for(const [p,b] of Object.entries(files))writeFileSync(join(dir,p),b);
  const key='a'.repeat(64);
  const indexNowKeyFile=writeIndexNowKey('academy',dir,{EDX_INDEXNOW_KEY_SITE:'academy',EDX_INDEXNOW_KEY:key});
  const entries=Object.entries(files).map(([path,b])=>({path,sha256:createHash('sha256').update(b).digest('hex')}));
  const manifest={indexable:1,sourceHead:'a'.repeat(40),files:[...entries,indexNowKeyFile],indexNowKeyFile};
  const config={hosting:{site:'tiny-steps-academy-7a886',headers:[]}};
  const report=validateArtifact('academy',dir,manifest,config);
  assert.equal(report.manifestFilesVerified,4);assert.equal(report.keyFileVerified,true);
  assert.throws(()=>validateArtifact('academy',dir,{...manifest,indexNowKeyFile:{...indexNowKeyFile,sha256:'0'.repeat(64)}},config));
  writeFileSync(join(dir,indexNowKeyFile.path),'invalid');
  assert.throws(()=>validateArtifact('academy',dir,manifest,config));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('R06 link graph distinguishes canonical pages, contextual paths and review findings',()=>{
 const third=origin+'/third/',orphan=origin+'/orphan/';
 const docs={
  [home]:'<header><a href="/jee-main">JEE</a></header><main><a href="/third/#topic">Topic</a><a href="/missing/">Missing</a><a href="/guide/">Held</a><a href="/surya/">Private</a><a href="/assets/a.pdf">PDF</a><a href="https://admissions.tinystepslearning.com/sri-raama/">Admissions</a><!-- <a href="/ignored/">Ignored</a> --></main>',
  [other]:'<main><a href="/third/#dynamic">Dynamic</a><a href="/">Home</a></main>',
  [third]:'<main id="topic"><a href="/">Home</a></main>',
  [orphan]:'<main>Unlinked</main>'
 };
 const r=auditPublicLinks(docs,['guide/index.html','assets/a.pdf'],origin);
 assert.equal(r.checked,4);assert.equal(r.reachableFromHomepage,3);
 assert.deepEqual(r.unreachable,[orphan]);assert.deepEqual(r.noIncomingLinks,[orphan]);
 assert.deepEqual(r.noContextualIncomingLinks,[other,orphan]);
 assert.deepEqual(r.noncanonicalTargets,[{source:home,target:origin+'/jee-main'}]);
 assert.deepEqual(r.missingArtifactTargets,[{source:home,target:origin+'/missing/'}]);
 assert.deepEqual(r.heldTargets,[{source:home,target:origin+'/guide/'}]);
 assert.deepEqual(r.privateTargets,[{source:home,target:origin+'/surya/'}]);
 assert.deepEqual(r.unresolvedStaticFragments,[{source:other,target:third+'#dynamic'}]);
 assert.deepEqual(r.crossSiteTargets,[{target:origins.admissions+'/sri-raama/',sources:[home]}]);
 assert.equal(r.liveReachabilityVerified,false);
});

test('R10 detects missing, blank and script-only anchor destinations without flagging valid links or named targets',()=>{
 const docs={[home]:'<main><dialog><a data-original target="_blank">Open original</a></dialog><a href="">Blank</a><a href="   ">Whitespace</a><a href="javascript:void(0)">Action</a><a href=/ >Home</a><a href="#topic">Topic</a><a name="legacy"></a><h2 id="topic">Topic</h2><!-- <a>Ignored</a> --><script>const example="<a>Ignored</a>";</script></main>'};
 const r=auditPublicLinks(docs,[],origin);
 assert.deepEqual(r.uncrawlableAnchors.map(x=>x.reason),['missing-href','empty-href','empty-href','javascript-href']);
 assert.equal(r.uncrawlableAnchors[0].source,home);
 assert.match(r.uncrawlableAnchors[0].markup,/data-original/);
 assert.deepEqual(r.unresolvedStaticFragments,[]);
 assert.deepEqual(r.missingArtifactTargets,[]);
});
