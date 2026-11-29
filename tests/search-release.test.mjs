import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {planPostDeploy} from '../scripts/search-postdeploy.mjs';
import {provision,writeIndexNowKey} from '../scripts/indexnow-key.mjs';
import {origins,sitemapUrls,checkHtml,checkRobots,validateArtifact,delta,checkPublicContent,summarizeContent,checkHeldHtml,publicationPolicy} from '../scripts/search-release.mjs';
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
