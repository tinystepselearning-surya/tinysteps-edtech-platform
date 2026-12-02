// DAL-R05: strict candidate audit, reusing shared R12 search acceptance.
// Never writes or changes production artifacts, routes, crawler rules or permissions.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {checkHtml,checkPublicContent,summarizeContent,auditPublicLinks,sitemapUrls,checkRobots,publicationPolicy} from './search-release.mjs';
import {articlePattern,validateCatalogue} from './admissions-dal08-measurement.mjs';
import {sources} from './admissions-dal02-evidence.mjs';
import {origin,hub} from './admissions-dal06-release.mjs';
const route=/^\/sri-raama\/(?:insights\/(?:[a-z0-9-]+\/)*|leadership\/[a-z0-9-]+\/(?:media\/[a-z0-9-]+\/)?)$/;
const sha=s=>createHash('sha256').update(s).digest('hex');
const file=u=>new URL(u).pathname.slice(1)+'index.html';
const decode=s=>s.replace(/&(?:amp|lt|gt|quot|#39);/g,m=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'"})[m]);
const norm=s=>decode(s).normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();
const attrs=tag=>Object.fromEntries([...tag.matchAll(/([a-zA-Z][\w:-]*)\s*=\s*"([^"]*)"/g)].map(m=>[m[1].toLowerCase(),decode(m[2])]));
const meta=(h,key)=>[...h.matchAll(/<meta\b[^>]*>/g)].map(m=>attrs(m[0])).filter(x=>x.property===key||x.name===key).map(x=>x.content);
const tags=(h,rel)=>[...h.matchAll(/<link\b[^>]*>/g)].map(m=>attrs(m[0])).filter(x=>x.rel===rel);
const graph=h=>{const a=[...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];assert.equal(a.length,1,'Exactly one editorial schema graph');const g=JSON.parse(a[0][1]);assert.equal(g['@context'],'https://schema.org');assert.ok(Array.isArray(g['@graph']));return g['@graph'];};
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
function duplicates(rows,key,editorial){const groups=new Map();for(const [url,row] of Object.entries(rows)){const k=norm(row[key]);const a=groups.get(k)||[];a.push(url);groups.set(k,a);}return [...groups.values()].filter(a=>a.length>1&&a.some(u=>editorial.has(u)));}
export function auditEditorialSearch(plan,{baseHtml,baseSitemap,baseFiles,robots,asOf}){
 assert.equal(plan.mode,'LOCAL_CANDIDATE_ONLY');assert.ok(date(asOf),'Valid acceptance date');
 assert.ok(baseHtml&&typeof baseHtml==='object'&&Array.isArray(baseFiles)&&typeof robots==='string');
 const existing=sitemapUrls(baseSitemap,origin),existingSet=new Set(existing);
 assert.deepEqual(Object.keys(baseHtml).sort(),[...existing].sort(),'Base HTML must match existing sitemap');
 assert.ok(Array.isArray(plan.routes)&&Array.isArray(plan.files)&&Array.isArray(plan.sitemapUrls),'Candidate inventory missing');
 const paths=plan.routes.map(r=>{assert.ok(route.test(r.path)&&r.indexable===true&&r.hold===null,'Invalid editorial route');return r.path;});
 const urls=paths.map(p=>origin+p),candidate=new Set(urls);
 assert.equal(candidate.size,urls.length,'Duplicate editorial route');
 assert.deepEqual([...plan.sitemapUrls].sort(),[...urls].sort(),'Editorial sitemap mismatch');
 assert.equal(plan.files.length,urls.length,'Editorial artifact count mismatch');
 assert.equal(new Set(plan.files.map(f=>f.path)).size,urls.length,'Duplicate editorial file');
 assert.ok(urls.every(u=>!existingSet.has(u)&&!baseFiles.includes(file(u))),'Existing route or file collision');
 assert.ok(paths.length===0||paths.includes(hub),'Missing editorial hub');
 const catalogue=validateCatalogue(plan.measurementCatalogue),catalogueByPath=new Map(plan.measurementCatalogue.map(r=>[r.path,r]));
 assert.equal(catalogueByPath.size,plan.measurementCatalogue.length,'Duplicate measurement paths');
 const articleUrls=urls.filter(u=>articlePattern.test(new URL(u).pathname));assert.deepEqual([...catalogueByPath.keys()].sort(),articleUrls.map(u=>new URL(u).pathname).sort(),'Article catalogue mismatch');
 const combined={...baseHtml},rows={},alternateMap=new Map(),articleMap=new Map(),candidateHashes={};
 for(const f of plan.files){
  const u=origin+'/'+f.path.replace(/index\.html$/,'');assert.ok(candidate.has(u)&&f.path===file(u),'Unexpected candidate artifact');
  const h=f.html;assert.equal(typeof h,'string');checkHtml(h,u);rows[u]=checkPublicContent(h,u);assert.ok(rows[u].structuredData,'Missing editorial structured data');
  assert.equal(meta(h,'og:url')[0],u,'Open Graph canonical mismatch');assert.equal(meta(h,'og:url').length,1);
  const path=new URL(u).pathname,isArticle=articlePattern.test(path),language=path.startsWith(hub+'te/')?'te-IN':'en-IN';
  assert.ok(h.includes('<html lang="'+language+'">'),'Document language mismatch');
  assert.deepEqual(meta(h,'og:locale'),[language.replace('-','_')]);assert.deepEqual(meta(h,'og:type'),[isArticle?'article':'website']);
  assert.ok(meta(h,'og:title').length===1&&norm(meta(h,'og:title')[0])===norm(rows[u].h1),'Open Graph title mismatch');
  assert.deepEqual(meta(h,'og:description').map(norm),[norm(rows[u].description)],'Open Graph description mismatch');
  const g=graph(h),institution=g.filter(x=>x['@type']==='EducationalOrganization');
  assert.equal(institution.length,1,'Institution graph missing');assert.equal(institution[0]['@id'],origin+'/sri-raama/#institution');assert.equal(institution[0].url,origin+'/sri-raama/');
  const crumbs=g.filter(x=>x['@type']==='BreadcrumbList');assert.equal(crumbs.length,1,'Breadcrumb graph missing');
  const items=crumbs[0].itemListElement;assert.ok(Array.isArray(items)&&items.length>=3);
  for(let i=0;i<items.length;i++){const item=items[i];assert.ok(item.position===i+1&&typeof item.name==='string'&&(candidate.has(item.item)||existingSet.has(item.item)),'Unresolved breadcrumb');}
  assert.equal(items.at(-1).item,u,'Breadcrumb destination mismatch');
  const blogs=g.filter(x=>x['@type']==='BlogPosting');
  assert.equal(blogs.length,isArticle?1:0,'Unexpected article markup');
  if(isArticle){
   const a=blogs[0];assert.equal(a['@id'],u+'#article');assert.equal(a.mainEntityOfPage,u);assert.equal(a.inLanguage,language);assert.equal(norm(a.headline),norm(rows[u].h1));assert.equal(norm(a.description),norm(rows[u].description));
   assert.ok(date(a.datePublished)&&date(a.dateModified)&&a.datePublished<=a.dateModified&&a.dateModified<=asOf,'Invalid article dates');
   assert.equal(a.publisher?.['@id'],institution[0]['@id']);
   const people=g.filter(x=>x['@type']==='Person'&&x['@id']===a.author?.['@id']);assert.equal(people.length,1,'Unresolved author identity');const person=people[0];
   assert.ok(candidate.has(person.url)&&person.url.startsWith(origin+'/sri-raama/leadership/')&&person['@id']===person.url+'#person','Unresolved author profile');
   assert.ok(h.includes('href="'+new URL(person.url).pathname+'"'),'Visible author link missing');
   assert.ok(Array.isArray(a.citation)&&a.citation.length>0&&new Set(a.citation).size===a.citation.length,'Missing or duplicate citations');
   const sourceIds=catalogueByPath.get(path).sourceIds;
   for(const id of sourceIds){const s=sources[id];assert.ok(s&&a.citation.includes(s.url)&&h.includes('data-dal-source="'+id+'"'),'Registered citation missing');}
   for(const url of a.citation){assert.equal(new URL(url).protocol,'https:');assert.ok([...h.matchAll(/<a\b[^>]*>/g)].some(m=>attrs(m[0]).href===url),'Citation not visibly linked');}
   assert.ok(h.includes('data-dal-article="'+path+'"')&&h.includes('data-dal-action="admission-guidance"'),'Article markers missing');
   const main=h.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]??'';
   assert.ok(main.includes(language==='te-IN'?'సంక్షిప్తంగా':'In brief')&&main.includes(language==='te-IN'?'పరిశోధన పరిమితులు':'Evidence limitations'),'Answer-first or limitation section missing');
   articleMap.set(u,a);
  }else{
   assert.equal(tags(h,'alternate').length,0,'Unexpected non-article alternate');
   const types=g.filter(x=>['CollectionPage','ProfilePage','WebPage'].includes(x['@type']));assert.equal(types.length,1,'Page schema missing');assert.equal(types[0].url,u);
   if(types[0]['@type']==='ProfilePage'){const p=types[0].mainEntity;assert.ok(p?.['@type']==='Person'&&p.url===u&&p['@id']===u+'#person','Profile identity mismatch');}
  }
  const alts=tags(h,'alternate');if(alts.length){assert.equal(alts.length,3);assert.deepEqual(alts.map(x=>x.hreflang).sort(),['en-IN','te-IN','x-default']);const map=Object.fromEntries(alts.map(x=>[x.hreflang,x.href]));assert.ok(candidate.has(map['en-IN'])&&candidate.has(map['te-IN'])&&map['x-default']===map['en-IN']&&map[language]===u,'Incorrect language alternatives');alternateMap.set(u,map);}
  else assert.ok(language!=='te-IN','Missing Telugu alternate');
  combined[u]=h;candidateHashes[u]=sha(h);
 }
 for(const [url,map] of alternateMap){assert.deepEqual(alternateMap.get(map['en-IN']),map,'Non-reciprocal English alternate');assert.deepEqual(alternateMap.get(map['te-IN']),map,'Non-reciprocal Telugu alternate');assert.equal(articleMap.get(map['te-IN'])?.translationOfWork?.['@id'],map['en-IN']+'#article','Translation schema mismatch');}
 // Validate the prospective combined sitemap in memory via the shared sitemap and robots gates.
 const projected=baseSitemap.replace(/<\/urlset>\s*$/,urls.map(u=>'<url><loc>'+u+'</loc></url>').join('\n')+'\n</urlset>');
 assert.equal(sitemapUrls(projected,origin).length,existing.length+urls.length);checkRobots(robots,origin,[...existing,...urls]);
 const allRows=Object.fromEntries(Object.entries(combined).map(([u,h])=>[u,rows[u]||checkPublicContent(h,u)]));
 assert.deepEqual(duplicates(allRows,'title',candidate),[],'Editorial title collision');assert.deepEqual(duplicates(allRows,'description',candidate),[],'Editorial description collision');
 const links=auditPublicLinks(combined,[...baseFiles,...plan.files.map(x=>x.path),...(urls.length?['assets/dal-editorial.css']:[])],origin);
 for(const key of ['missingArtifactTargets','noncanonicalTargets','heldTargets','privateTargets','unresolvedStaticFragments','uncrawlableAnchors'])assert.deepEqual(links[key].filter(x=>candidate.has(x.source)),[],'Editorial link issue: '+key);
 for(const key of ['unreachable','noIncomingLinks','noContextualIncomingLinks'])assert.deepEqual(links[key].filter(u=>candidate.has(u)),[],'Editorial discovery issue: '+key);
 const content=summarizeContent(rows);assert.deepEqual(content.duplicateTitles,[]);assert.deepEqual(content.duplicateDescriptions,[]);assert.deepEqual(content.missingStructuredData,[]);
 return {mode:'LOCAL_SEARCH_ACCEPTANCE_ONLY',productionAuthorized:false,baselineIndexable:existing.length,editorialRoutes:urls.length,articleRoutes:articleUrls.length,projectedIndexable:existing.length+urls.length,languagePairs:alternateMap.size/2,policyVersion:publicationPolicy.version,crawlerCompatibilityChecked:true,actualCrawlerReachabilityVerified:false,semanticReviewRequired:true,content,artifactHashes:candidateHashes,prospectiveSitemapHash:sha(projected),editorialLinkIssues:0};
}
