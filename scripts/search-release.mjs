// Validate only final public Hosting artifacts. No deploy or cloud authentication.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,lstatSync,readdirSync} from 'node:fs';
import {resolve,sep,relative,join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
export const origins=Object.freeze({academy:'https://academy.tinystepslearning.com',admissions:'https://admissions.tinystepslearning.com'});
export const publicationPolicy=JSON.parse(readFileSync(new URL('../infrastructure/search/publication-policy.json',import.meta.url),'utf8'));
const crawlerTokens=[...publicationPolicy.searchCrawlers,...publicationPolicy.userRetrievalAgents].map(s=>s.toLowerCase());
const digest=b=>createHash('sha256').update(b).digest('hex');
const forbidden=p=>/(?:^|\/)(?:surya|admin|crm|review|preview|internal|owner|owner-portal|staff|dashboard|api|auth|login|private)(?:\/|$)/i.test(p);
export function sitemapUrls(xml,origin){
 assert.match(xml,/<urlset\b[^>]*xmlns=["']http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9["'][^>]*>/);
 assert.match(xml,/<\/urlset>\s*$/);
 const urls=[...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g)].map(m=>m[1].trim());
 assert.equal(urls.length,(xml.match(/<loc>/g)||[]).length,'Unexpected sitemap structure');
 assert.equal(urls.length,(xml.match(/<url>/g)||[]).length,'Unclosed or nested URL elements');
 assert.equal(urls.length,(xml.match(/<\/url>/g)||[]).length,'Unclosed URL elements');
 assert.ok(urls.length>0&&urls.length<=50000,'Sitemap count');
 assert.equal(new Set(urls).size,urls.length,'Duplicate URLs');
 for(const url of urls){
  const u=new URL(url);
  assert.equal(u.origin,origin,'Cross-host URL: '+url);
  assert.equal(u.href,url,'Non-normalized URL: '+url);
  assert.ok(!u.username&&!u.password&&!u.search&&!u.hash&&/^\/(?:[a-z0-9-]+\/)*$/.test(u.pathname)&&!forbidden(u.pathname),'Ineligible URL: '+url);
 }
 assert.ok(urls.includes(origin+'/'),'Homepage missing');
 return urls;
}
function attrs(tag){return Object.fromEntries([...tag.matchAll(/([a-zA-Z][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),m[2]??m[3]]));}
export function checkHtml(html,url){
 const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
 assert.ok(head,'Missing head: '+url);
 const robots=[...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>attrs(m[0])).filter(a=>['robots',...crawlerTokens].includes(a.name?.toLowerCase()));
 assert.ok(robots.some(a=>a.name.toLowerCase()==='robots'&&/\bindex\b/i.test(a.content??'')),'Missing index policy: '+url);
 assert.ok(robots.every(a=>!/\b(?:noindex|none)\b/i.test(a.content??'')),'Noindex: '+url);
 const canon=[...head.matchAll(/<link\b[^>]*>/gi)].map(m=>attrs(m[0])).filter(a=>a.rel?.toLowerCase()==='canonical');
 assert.deepEqual(canon.map(a=>a.href),[url],'Canonical mismatch: '+url);
}
const plain=s=>s.replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/\s+/g,' ').trim();
export function checkPublicContent(html,url){
 const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]??'';
 const titles=[...head.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)].map(m=>plain(m[1]));
 assert.ok(titles.length===1&&titles[0], 'Missing or ambiguous title: '+url);
 const descriptions=[...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>attrs(m[0])).filter(a=>a.name?.toLowerCase()==='description').map(a=>plain(a.content??''));
 assert.ok(descriptions.length===1&&descriptions[0],'Missing or ambiguous description: '+url);
 const headings=[...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m=>plain(m[1]));
 assert.ok(headings.length===1&&headings[0],'Missing or ambiguous H1: '+url);
 const body=html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1]??'';
 assert.ok(plain(body.replace(/<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)>/gi,'')).length>0,'Missing static body text: '+url);
 const schemas=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>attrs(m[1]).type?.toLowerCase()==='application/ld+json');
 for(const schema of schemas){try{const j=JSON.parse(schema[2]);assert.ok(j&&typeof j==='object');}catch{throw new Error('Invalid JSON-LD: '+url);}}
 return {title:titles[0],description:descriptions[0],h1:headings[0],structuredData:schemas.length>0};
}
export function summarizeContent(rows){
 const duplicates=key=>{
  const map=new Map();for(const [url,row] of Object.entries(rows)){const value=row[key].toLowerCase().replace(/\s+/g,' ').trim();const urls=map.get(value)??[];urls.push(url);map.set(value,urls);}
  return [...map.values()].filter(urls=>urls.length>1);
 };
 return {checked:Object.keys(rows).length,duplicateTitles:duplicates('title'),duplicateDescriptions:duplicates('description'),missingStructuredData:Object.entries(rows).filter(([,r])=>!r.structuredData).map(([u])=>u),semanticReviewRequired:true};
}

// Final static artifact link graph. Advisory findings require human review:
// a dynamic anchor, deliberate redirect or external URL is not a proven live failure.
export function auditPublicLinks(htmlByUrl,artifactPaths,origin){
 const urls=Object.keys(htmlByUrl).sort(),canonical=new Set(urls),files=new Set(artifactPaths);
 const edges=new Map(),mainEdges=new Map(),missing=[],noncanonical=[],crossSite=new Map(),held=[],privateLinks=[],missingAnchors=[],uncrawlableAnchors=[];
 const clean=html=>html.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
 const body=Object.fromEntries(urls.map(url=>[url,clean(htmlByUrl[url])]));
 const ids=new Map(urls.map(url=>[url,new Set([...body[url].matchAll(/<[a-z][^>]*>/gi)].map(m=>attrs(m[0]).id).filter(Boolean))]));
 // Generated HTML uses quoted attributes; also recognize valid unquoted hrefs.
 const anchorTags=html=>[...html.matchAll(/<a\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)].map(m=>m[0]);
 const href=tag=>attrs(tag).href??tag.match(/\shref\s*=\s*([^\s"'=<>\x60]+)/i)?.[1];
 const hrefs=html=>anchorTags(html).map(href).filter(Boolean);
 const decode=s=>s.replace(/&amp;|&#38;|&#x26;/gi,'&');
 const push=(arr,source,target)=>{if(!arr.some(x=>x.source===source&&x.target===target))arr.push({source,target});};
 for(const source of urls){
  const links=new Set(),contextual=new Set();edges.set(source,links);mainEdges.set(source,contextual);
  for(const tag of anchorTags(body[source])){
   const a=attrs(tag),raw=href(tag);
   // Legacy named anchors may be fragment destinations rather than links.
   if(raw===undefined&&a.name&&!a.role&&!a['aria-label'])continue;
   if(raw===undefined||!raw.trim()||/^javascript\s*:/i.test(raw.trim())){
    uncrawlableAnchors.push({source,reason:raw===undefined?'missing-href':!raw.trim()?'empty-href':'javascript-href',markup:tag.slice(0,240)});
   }
  }
  const mainHrefs=new Set(hrefs(body[source].match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]??''));
  for(const raw of new Set(hrefs(body[source]))){
   let u;try{u=new URL(decode(raw),source);}catch{continue;}
   if(!['http:','https:'].includes(u.protocol)||u.username||u.password)continue;
   if(u.origin!==origin){
    if(Object.values(origins).includes(u.origin)){const target=u.origin+u.pathname+u.hash;const sources=crossSite.get(target)??new Set();sources.add(source);crossSite.set(target,sources);}
    continue;
   }
   const pathname=u.pathname,exact=u.origin+pathname,normalized=pathname.endsWith('/')?exact:exact+'/';
   const target=canonical.has(exact)?exact:canonical.has(normalized)?normalized:null;
   if(target){
    if(target!==source){links.add(target);if(mainHrefs.has(raw))contextual.add(target);}
    if(target!==exact)push(noncanonical,source,exact);
    if(u.hash.length>1){let id;try{id=decodeURIComponent(u.hash.slice(1));}catch{continue;}if(!ids.get(target).has(id))push(missingAnchors,source,target+u.hash);}
    continue;
   }
   if(forbidden(pathname)){push(privateLinks,source,exact);continue;}
   const file=pathname.slice(1),index=(file.endsWith('/')?file:file+'/')+'index.html';
   if(files.has(index)||(file.endsWith('.html')&&files.has(file))){push(held,source,exact);continue;}
   if(files.has(file))continue;
   push(missing,source,exact);
  }
 }
 const reached=new Set(),queue=[origin+'/'];
 for(let i=0;i<queue.length;i++){const url=queue[i];if(reached.has(url)||!canonical.has(url))continue;reached.add(url);for(const target of edges.get(url))if(!reached.has(target))queue.push(target);}
 const incoming=new Map(urls.map(u=>[u,0])),contextualIncoming=new Map(urls.map(u=>[u,0]));
 for(const targets of edges.values())for(const t of targets)incoming.set(t,incoming.get(t)+1);
 for(const targets of mainEdges.values())for(const t of targets)contextualIncoming.set(t,contextualIncoming.get(t)+1);
 return {mode:'STATIC_LINK_REVIEW',checked:urls.length,reachableFromHomepage:reached.size,unreachable:urls.filter(u=>!reached.has(u)),noIncomingLinks:urls.filter(u=>u!==origin+'/'&&!incoming.get(u)),noContextualIncomingLinks:urls.filter(u=>u!==origin+'/'&&!contextualIncoming.get(u)),missingArtifactTargets:missing,noncanonicalTargets:noncanonical,heldTargets:held,privateTargets:privateLinks,unresolvedStaticFragments:missingAnchors,uncrawlableAnchors,crossSiteTargets:[...crossSite].sort(([a],[b])=>a.localeCompare(b)).map(([target,sources])=>({target,sources:[...sources].sort()})),reviewRequired:true,liveReachabilityVerified:false};
}

export function checkHeldHtml(html,path){
 const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]??'';
 const tags=[...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>attrs(m[0]));
 assert.ok(tags.some(a=>a.name?.toLowerCase()==='robots'&&/\bnoindex\b/i.test(a.content??'')),'Unsitemapped HTML lacks noindex: '+path);
}
export function checkRobots(text,origin,urls){
 const groups=[];let group=null;const maps=[];
 for(const raw of text.split(/\r?\n/)){
  const line=raw.split('#')[0].trim();if(!line)continue;
  const m=line.match(/^([^:]+):\s*(.*)$/);if(!m)continue;
  const k=m[1].toLowerCase(),v=m[2];
  if(k==='sitemap'){maps.push(v);continue;}
  if(k==='user-agent'){
   if(!group||group.hasRule){group={agents:[],rules:[],hasRule:false};groups.push(group);}
   group.agents.push(v.toLowerCase());
  }else if((k==='allow'||k==='disallow')&&group){group.hasRule=true;if(v)group.rules.push({k,v});}
 }
 assert.ok(maps.includes(origin+'/sitemap.xml'),'Missing sitemap declaration');
 for(const bot of crawlerTokens){
  const exact=groups.filter(g=>g.agents.includes(bot));
  const selected=exact.length?exact:groups.filter(g=>g.agents.includes('*'));
  for(const url of urls){
   const path=new URL(url).pathname;
   const rules=selected.flatMap(g=>g.rules).filter(({v})=>{
    const end=v.endsWith('$'),body=end?v.slice(0,-1):v;
    const escaped=body.split('*').map(s=>[...s].map(c=>'\\.^$+?()[]{}|'.includes(c)?'\\'+c:c).join('')).join('.*');
    return new RegExp('^'+escaped+(end?'$':'')).test(path);
   }).sort((a,b)=>b.v.replace(/[*$]/g,'').length-a.v.replace(/[*$]/g,'').length||Number(b.k==='allow')-Number(a.k==='allow'));
   assert.notEqual(rules[0]?.k,'disallow',bot+' blocked: '+url);
  }
 }
}
const pageFile=url=>new URL(url).pathname.slice(1)+'index.html';
const safeRead=(dir,p)=>{
 const root=resolve(dir),file=resolve(root,p);
 assert.ok(file.startsWith(root+sep),'Artifact path escaped');
 assert.ok(lstatSync(file).isFile()&&!lstatSync(file).isSymbolicLink(),'Not a regular artifact: '+p);
 return readFileSync(file);
};
export function verifyManifestFiles(dir,files){
 const root=resolve(dir);assert.ok(lstatSync(root).isDirectory()&&!lstatSync(root).isSymbolicLink(),'Invalid artifact root');
 const hashes=new Map();
 for(const {path,sha256} of files){
  assert.ok(typeof path==='string'&&path.length>0&&path.split('/').every(p=>p&&p!=='.'&&p!=='..')&&!path.includes('\\'),'Invalid manifest path');
  assert.match(sha256,/^[a-f0-9]{64}$/);
  assert.ok(!hashes.has(path),'Duplicate manifest path: '+path);hashes.set(path,sha256);
 }
 const seen=new Set();
 function walk(d){
  for(const name of readdirSync(d)){
   const p=join(d,name),stat=lstatSync(p),key=relative(root,p).split(sep).join('/');
   assert.ok(!stat.isSymbolicLink(),'Symlink in artifact: '+key);
   if(stat.isDirectory()){walk(p);continue;}
   assert.ok(stat.isFile()&&hashes.has(key),'Unmanifested artifact file: '+key);
   assert.equal(digest(readFileSync(p)),hashes.get(key),'Manifest hash mismatch: '+key);
   seen.add(key);
  }
 }
 walk(root);assert.equal(seen.size,hashes.size,'Manifest file missing from artifact');
 return hashes;
}
export function validateArtifact(site,dir,manifest,config){
 assert.ok(Object.hasOwn(origins,site),'Unknown site');const origin=origins[site];
 const read=p=>safeRead(dir,p),xml=read('sitemap.xml').toString(),robots=read('robots.txt').toString();
 const urls=sitemapUrls(xml,origin);checkRobots(robots,origin,urls);
 assert.equal(urls.length,manifest.indexable,'Sitemap count differs from manifest');
 assert.match(manifest.sourceHead,/^[a-f0-9]{40}$/);
 const hashes=verifyManifestFiles(dir,manifest.files);
 assert.equal(config.hosting.site,site==='academy'?'tiny-steps-academy-7a886':'tiny-steps-admissions','Wrong Hosting site');
 assert.ok(!(config.hosting.headers??[]).some(r=>['**','/**','/','*.html'].includes(r.source)&&r.headers.some(h=>h.key.toLowerCase()==='x-robots-tag'&&/\b(?:noindex|none)\b/i.test(h.value))),'Global production noindex');
 if(site==='admissions')assert.ok((config.hosting.headers??[]).some(r=>r.source==='/surya/**'&&r.headers.some(h=>h.key.toLowerCase()==='x-robots-tag'&&/\bnoindex\b/i.test(h.value))),'Owner portal noindex missing');
 for(const p of ['robots.txt','sitemap.xml'])assert.equal(digest(read(p)),hashes.get(p),'Manifest hash mismatch: '+p);
 if(manifest.indexNowKeyFile){
  const {path,sha256}=manifest.indexNowKeyFile;
  assert.match(path,/^[a-f0-9]{64}\.txt$/,'Invalid IndexNow key filename');
  const bytes=read(path);assert.equal(bytes.toString(),path.slice(0,-4),'Invalid key file content');
  assert.equal(digest(bytes),sha256,'IndexNow key metadata hash mismatch');
  assert.equal(sha256,hashes.get(path),'IndexNow key missing from manifest hashes');
 }
 const contentRows={},htmlByUrl={};
 const publicFiles=new Set(urls.map(pageFile));
 for(const [p,h] of hashes){if(!p.endsWith('.html')||publicFiles.has(p))continue;const bytes=read(p);assert.equal(digest(bytes),h,'Manifest hash mismatch: '+p);checkHeldHtml(bytes.toString(),p);}
 const pages=Object.fromEntries(urls.map(url=>{
  const p=pageFile(url),bytes=read(p),hash=digest(bytes);
  assert.equal(hash,hashes.get(p),'Manifest hash mismatch: '+p);
  const html=bytes.toString();checkHtml(html,url);contentRows[url]=checkPublicContent(html,url);htmlByUrl[url]=html;return [url,hash];
 }));
 const linkQuality=auditPublicLinks(htmlByUrl,[...hashes.keys()],origin);
 assert.deepEqual(linkQuality.uncrawlableAnchors,[],'Indexable artifact contains uncrawlable anchors');
 return {site,origin,sourceHead:manifest.sourceHead,manifestFilesVerified:hashes.size,keyFileVerified:!!manifest.indexNowKeyFile,urls:pages,sitemapHash:digest(xml),robotsHash:digest(robots),policyVersion:publicationPolicy.version,crawlerPolicy:{search:publicationPolicy.searchCrawlers,retrieval:publicationPolicy.userRetrievalAgents,robotsCompatibilityChecked:true,actualBotReachabilityVerified:false},contentQuality:summarizeContent(contentRows),linkQuality};
}
export function delta(current,previous){
 assert.equal(previous.site,current.site,'Previous report site mismatch');assert.equal(previous.origin,current.origin,'Previous report origin mismatch');
 for(const report of [current,previous])for(const [u,h] of Object.entries(report.urls)){
  const url=new URL(u);assert.equal(url.origin,report.origin);assert.ok(!forbidden(url.pathname)&&!url.search&&!url.hash&&!url.username&&!url.password);assert.match(h,/^[a-f0-9]{64}$/);
 }
 return {changed:Object.keys(current.urls).filter(u=>current.urls[u]!==previous.urls[u]),removed:Object.keys(previous.urls).filter(u=>!Object.hasOwn(current.urls,u))};
}
async function request(url){return fetch(url,{redirect:'manual',signal:AbortSignal.timeout(20000),headers:{'User-Agent':'TinySteps-Release-Search-Audit/1.0'}});}
export async function verifyLive(report,dir){
 const origin=origins[report.site];assert.equal(report.origin,origin);
 for(const name of ['sitemap.xml','robots.txt']){
  const r=await request(origin+'/'+name);assert.equal(r.status,200,name);
  assert.match(r.headers.get('content-type')??'',name.endsWith('.xml')?/xml/i:/text\/plain/i);
  assert.equal(digest(Buffer.from(await r.arrayBuffer())),digest(safeRead(dir,name)),name+' differs from artifact');
 }
 const urls=Object.keys(report.urls);
 for(let i=0;i<urls.length;i+=5)await Promise.all(urls.slice(i,i+5).map(async url=>{
  const r=await request(url);assert.equal(r.status,200,url);
  assert.match(r.headers.get('content-type')??'',/text\/html/i);
  assert.doesNotMatch(r.headers.get('x-robots-tag')??'',/\b(?:noindex|none)\b/i,url);
  const body=Buffer.from(await r.arrayBuffer());
  assert.equal(digest(body),report.urls[url],'Live artifact differs: '+url);checkHtml(body.toString(),url);
 }));
 return urls.length;
}
async function cli(){
 const [mode,site,dir,manifestPath,configPath,reportPath,baseline,flag]=process.argv.slice(2);
 assert.ok(['validate','live','indexnow'].includes(mode),'Usage: search-release.mjs validate|live|indexnow SITE SITE_DIR MANIFEST CONFIG REPORT [PREVIOUS_REPORT|--bootstrap] [--submit]');
 assert.ok(origins[site]&&dir&&manifestPath&&configPath&&reportPath,'Missing arguments');
 const json=p=>JSON.parse(readFileSync(p,'utf8'));
 const manifest=json(manifestPath);
 const report=validateArtifact(site,dir,manifest,json(configPath));
 if(mode==='validate'){
  writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
  console.log(site+': '+Object.keys(report.urls).length+' sitemap URLs');
  // Surface exact-source, advisory search findings in CI without requiring ZIP extraction.
  const {contentQuality:c,linkQuality:l}=report;
  console.log('R07 static search acceptance '+JSON.stringify({site,sourceHead:report.sourceHead,checked:c.checked,reachableFromHomepage:l.reachableFromHomepage,duplicateTitleGroups:c.duplicateTitles.length,duplicateDescriptionGroups:c.duplicateDescriptions.length,missingStructuredData:c.missingStructuredData.length,unreachable:l.unreachable.length,noIncomingLinks:l.noIncomingLinks.length,noContextualIncomingLinks:l.noContextualIncomingLinks.length,missingArtifactTargets:l.missingArtifactTargets.length,noncanonicalTargets:l.noncanonicalTargets.length,heldTargets:l.heldTargets.length,privateTargets:l.privateTargets.length,unresolvedStaticFragments:l.unresolvedStaticFragments.length,uncrawlableAnchors:l.uncrawlableAnchors.length,actualBotReachabilityVerified:false,liveReachabilityVerified:false}));
  return;
 }
 if(mode==='live'){await verifyLive(report,dir);writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');console.log('Verified live '+site);return;}
 assert.ok(baseline,'Provide previous accepted report or --bootstrap explicitly');
 const changes=delta(report,baseline==='--bootstrap'?{site,origin:report.origin,urls:{}}:json(baseline));
 if(flag!=='--submit'){assert.ok(!flag,'Unknown flag');console.log(JSON.stringify({mode:'DRY_RUN',site,...changes},null,2));return;}
 assert.ok(!process.env.CI&&!process.env.GITHUB_ACTIONS,'IndexNow submission is owner-local only');
 await verifyLive(report,dir);
 const removed=[];
 for(const u of changes.removed){const r=await request(u);if([404,410].includes(r.status))removed.push(u);else console.warn('Removal withheld: '+u+' status '+r.status);}
 const list=[...changes.changed,...removed];
 if(!list.length){console.log('No eligible IndexNow changes');return;}
 assert.ok(manifest.indexNowKeyFile,'Build approved artifact with a provisioned IndexNow key first');
 const key=safeRead(dir,manifest.indexNowKeyFile.path).toString();
 const keyLocation=report.origin+'/'+key+'.txt';
 const keyResponse=await request(keyLocation);assert.equal(keyResponse.status,200,'Publish host root key file first');
 assert.match(keyResponse.headers.get('content-type')??'',/text\/plain/i,'Key file content type');
 assert.equal((await keyResponse.text()).trim(),key,'Key file mismatch');
 for(let i=0;i<list.length;i+=10000){
  const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify({host:new URL(report.origin).host,key,keyLocation,urlList:list.slice(i,i+10000)})});
  assert.ok([200,202].includes(r.status),'IndexNow rejected request: '+r.status);console.log('IndexNow accepted batch: '+r.status);
 }
 const next={...report,urls:{...report.urls}};
 if(baseline!=='--bootstrap'){const previous=json(baseline);for(const u of changes.removed.filter(u=>!removed.includes(u)))next.urls[u]=previous.urls[u];}
 writeFileSync(reportPath,JSON.stringify(next,null,2)+'\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await cli();
