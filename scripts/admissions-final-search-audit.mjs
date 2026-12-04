// Audit the completed static Hosting candidate, never the live site or preview output.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
const origin='https://admissions.tinystepslearning.com';
const base='/sri-raama/',institutionId=origin+base+'#institution';
const decode=s=>s.replace(/&(?:amp|quot|apos|lt|gt|#39|#x27);/g,m=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>','&#39;':"'",'&#x27;':"'"})[m]);
const norm=s=>decode(s.replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();
const attrs=tag=>Object.fromEntries([...tag.matchAll(/\s([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),decode(m[2]??m[3])]));
const tags=(html,name)=>[...html.matchAll(new RegExp('<'+name+'\\b[^>]*>','gi'))].map(m=>attrs(m[0]));
const meta=(html,key,value)=>tags(html,'meta').filter(x=>x[key]?.toLowerCase()===value).map(x=>x.content??'');
const canonical=html=>tags(html,'link').filter(x=>x.rel?.toLowerCase()==='canonical').map(x=>x.href);
const heading=html=>[...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m=>norm(m[1]));
const withoutScripts=html=>html.replace(/<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)>/gi,'');
const normalizePath=p=>p.endsWith('/')?p:p+'/';
const oldPath=p=>/^\/sri-rama(?:\/|$)|^\/sri-raama\/programmes\/(?:tg-eapcet|ap-eapcet)(?:\/|$)/.test(p);
const file=path=>path.slice(1)+'index.html';
const safeRoute=p=>/^\/(?:[a-z0-9-]+\/)*$/.test(p);
export function inspectFinalSearch({routes,sitemap,robots,read,assetExists=()=>false}){
 const blocking=[],advisory=[],rows=[],ids=new Map(),links=new Map(),fragments=[],titles=new Map(),descriptions=new Map();
 const fail=(path,code,detail)=>blocking.push({path,code,detail});
 const warn=(path,code,detail)=>advisory.push({path,code,detail});
 const known=new Map(routes.map(r=>[r.path,r]));
 if(known.size!==routes.length)fail('/','DUPLICATE_ROUTE','Route inventory contains duplicates');
 const expected=routes.filter(r=>r.indexable).map(r=>origin+r.path).sort();
 const locs=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>decode(m[1]));
 if(!/<urlset\b[^>]*xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/.test(sitemap)||!/<\/urlset>\s*$/.test(sitemap))fail('/sitemap.xml','SITEMAP_FORMAT','Unexpected generated sitemap envelope');
 if(JSON.stringify([...locs].sort())!==JSON.stringify(expected))fail('/sitemap.xml','SITEMAP_COVERAGE','Expected exactly the eligible canonical route inventory');
 if(new Set(locs).size!==locs.length)fail('/sitemap.xml','DUPLICATE_SITEMAP_LOC','Repeated sitemap URL');
 const directives=robots.split(/\r?\n/).map(s=>s.replace(/#.*$/,'').trim()).filter(Boolean);
 if(!directives.includes('User-agent: *')||!directives.includes('Allow: /')||directives.some(s=>/^Disallow:\s*\S/i.test(s))||!directives.includes('Sitemap: '+origin+'/sitemap.xml'))fail('/robots.txt','ROBOTS_POLICY','Expected unrestricted public crawling and canonical sitemap declaration');
 for(const r of routes){
  const path=r.path;
  if(!safeRoute(path)||oldPath(path)){fail(path,'NONCANONICAL_ROUTE','Invalid canonical inventory path');continue;}
  const html=read(path);
  if(typeof html!=='string'||!html.length){fail(path,'MISSING_HTML','Route file absent');continue;}
  const markup=withoutScripts(html);
  const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]??'';
  const title=[...head.matchAll(/<title>([\s\S]*?)<\/title>/gi)].map(m=>norm(m[1]));
  const desc=meta(head,'name','description'),robot=meta(head,'name','robots'),canon=canonical(head);
  const h1=heading(markup);
  if(title.length!==1||!title[0])fail(path,'TITLE','Expected one nonempty title');
  if(desc.length!==1||!desc[0]?.trim())fail(path,'DESCRIPTION','Expected one nonempty meta description');
  if(h1.length!==1||!h1[0])fail(path,'H1','Expected one nonempty H1');
  if(robot.length!==1||(r.indexable?!/^index\s*,\s*follow$/i.test(robot[0]):!/\bnoindex\b/i.test(robot[0])))fail(path,'INDEXABILITY','Robots meta does not match route eligibility');
  if(r.indexable&&(canon.length!==1||canon[0]!==origin+path))fail(path,'CANONICAL','Canonical URL must match route exactly');
  if(!r.indexable&&canon.length)fail(path,'HELD_CANONICAL','Held route must not advertise a canonical URL');
  if(r.indexable){
   for(const [value,map,code] of [[title[0],titles,'DUPLICATE_TITLE'],[desc[0],descriptions,'DUPLICATE_DESCRIPTION']]){
    if(!value)continue;
    const key=value.trim().toLowerCase();
    if(map.has(key))fail(path,code,map.get(key));else map.set(key,path);
   }
   if(title[0]?.length>70)warn(path,'LONG_TITLE',String(title[0].length));
   if(desc[0]?.length>170)warn(path,'LONG_DESCRIPTION',String(desc[0].length));
   const ogUrl=meta(head,'property','og:url');
   if(ogUrl.length!==1||ogUrl[0]!==origin+path)fail(path,'OG_URL','Open Graph URL must equal canonical');
   for(const [property,value] of [['og:title',title[0]],['og:description',desc[0]]]){
    const actual=meta(head,'property',property);
    if(actual.length!==1||norm(actual[0])!==norm(value??''))warn(path,'OG_METADATA_DIFFERENCE',property);
   }
  }
  const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>attrs('<script '+m[1]+'>').type==='application/ld+json');
  let nodes=[];
  if(scripts.length!==(r.indexable?1:0))fail(path,'SCHEMA_COUNT','Unexpected JSON-LD script count');
  for(const script of scripts){
   try{
    const data=JSON.parse(script[2]);
    if(data['@context']!=='https://schema.org'||!Array.isArray(data['@graph']))throw Error('Expected schema.org graph');
    nodes.push(...data['@graph']);
   }catch(e){fail(path,'SCHEMA_PARSE',e.message);}
  }
  if(r.indexable){
   const nodeIds=nodes.map(n=>n['@id']).filter(Boolean);
   if(new Set(nodeIds).size!==nodeIds.length)fail(path,'DUPLICATE_SCHEMA_ID','Repeated top-level entity identifier');
   if(!nodes.some(n=>n['@type']==='WebPage'&&n.url===origin+path))fail(path,'SCHEMA_PAGE_URL','Missing canonical WebPage entity');
   if(path.startsWith(base)&&!nodes.some(n=>n['@id']===institutionId&&n['@type']==='EducationalOrganization'&&n.url===origin+base&&n.sameAs?.includes('https://sriraama.in/')))fail(path,'INSTITUTION_ENTITY','Missing canonical Sri Raama identity');
  }
  const idList=[...markup.matchAll(/\sid\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)].map(m=>decode(m[1]??m[2]));
  const idSet=new Set(idList);ids.set(path,idSet);
  for(const id of idSet)if(idList.filter(x=>x===id).length>1)warn(path,'DUPLICATE_HTML_ID',id);
  const targets=new Set();
  for(const {href} of tags(markup,'a')){
   if(!href||/^(?:mailto:|tel:|javascript:|data:)/i.test(href))continue;
   let url;try{url=new URL(href,origin+path);}catch{warn(path,'INVALID_LINK',href);continue;}
   if(url.origin!==origin)continue;
   if(oldPath(url.pathname)){fail(path,'LEGACY_INTERNAL_LINK',href);continue;}
   const target=normalizePath(url.pathname);
   if(known.has(target)){
    targets.add(target);
    if(url.hash){try{fragments.push({path,target,id:decodeURIComponent(url.hash.slice(1))});}catch{warn(path,'INVALID_FRAGMENT',href);}}
   }else if(!assetExists(url.pathname)){
    // Non-inventory destinations may be Firebase rewrites; record rather than guessing.
    if(url.pathname.startsWith(base))fail(path,'UNKNOWN_INSTITUTION_LINK',href);
    else warn(path,'UNVERIFIED_LOCAL_LINK',href);
   }
  }
  links.set(path,targets);
  for(const image of tags(markup,'img')){
   if(!Object.hasOwn(image,'alt'))warn(path,'MISSING_IMAGE_ALT',image.src??'');
   if(image.src?.startsWith('/')&&!image.src.startsWith('//')&&!assetExists(new URL(image.src,origin).pathname))warn(path,'MISSING_IMAGE_FILE',image.src);
  }
  rows.push({path,indexable:r.indexable,title:title[0]??null,description:desc[0]??null,h1:h1[0]??null,canonical:canon[0]??null,robots:robot[0]??null,schemaNodes:nodes.length,internalDestinations:targets.size,htmlBytes:Buffer.byteLength(html)});
 }
 for(const {path,target,id} of fragments)if(id&&!ids.get(target)?.has(id))warn(path,'UNRESOLVED_FRAGMENT',target+'#'+id);
 const visited=new Set(['/']),queue=['/'];
 for(let i=0;i<queue.length;i++)for(const target of links.get(queue[i])??[])if(!visited.has(target)){visited.add(target);queue.push(target);}
 for(const r of routes.filter(r=>r.indexable))if(!visited.has(r.path))fail(r.path,'ORPHAN_INDEXABLE_ROUTE','No static link path from admissions homepage');
 const unique=items=>[...new Map(items.map(x=>[JSON.stringify(x),x])).values()];
 return {mode:'STATIC_FINAL_CANDIDATE_ONLY',routeCount:routes.length,indexable:expected.length,held:routes.length-expected.length,sitemapUrls:locs.length,reachableIndexable:routes.filter(r=>r.indexable&&visited.has(r.path)).length,blocking:unique(blocking),advisory:unique(advisory),rows,limitations:['Generated HTML only, no production HTTP status/header checks or search-engine index coverage','No live external-link verification, ranking or Core Web Vitals measurement','Schema graph consistency checks are not full schema.org or Google rich-result validation','Static link and fragment inspection is limited to generated HTML, not runtime JavaScript navigation']};
}
export function auditFinalSearch(out,routes){
 const report=inspectFinalSearch({routes,sitemap:readFileSync(resolve(out,'sitemap.xml'),'utf8'),robots:readFileSync(resolve(out,'robots.txt'),'utf8'),read:path=>{if(!safeRoute(path))return null;const p=resolve(out,file(path));return existsSync(p)?readFileSync(p,'utf8'):null;},assetExists:path=>{const p=resolve(out,'.'+path);return p.startsWith(resolve(out)+'/')&&existsSync(p)&&statSync(p).isFile();}});
 writeFileSync(resolve(out,'../final-search-audit.json'),JSON.stringify(report,null,2)+'\n');
 console.log('Final search audit: '+report.indexable+' indexable routes, '+report.blocking.length+' blocking findings, '+report.advisory.length+' advisory findings');
 for(const finding of report.advisory)console.log('Final search advisory: '+JSON.stringify(finding));
 assert.equal(report.blocking.length,0,JSON.stringify(report.blocking));
 return {mode:report.mode,indexable:report.indexable,held:report.held,sitemapUrls:report.sitemapUrls,reachableIndexable:report.reachableIndexable,blocking:report.blocking.length,advisory:report.advisory.length};
}
