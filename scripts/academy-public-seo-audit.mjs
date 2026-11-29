import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {publicRoutes,publicMetadata,publicStructuredData,publicSitemap,publicRobots} from '../packages/academy/site/public-routes.ts';
import {reviewRouteFile} from '../packages/academy/site/review-routes.ts';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference,conceptPages,solvedPages} from '../packages/academy/site/academic-pages.ts';
import {inspectPage,linkGraph} from './academy-seo-baseline.mjs';
import {sizeMetrics,textFingerprint,exactDuplicates,similarPairs} from './academy-seo-metrics.mjs';
const dist=resolve('apps/academy-public/dist'),read=p=>readFileSync(resolve(dist,p),'utf8');
const errors=[],advisories=[],rows=[],texts=[];
const error=(path,check,detail)=>errors.push({path,check,detail});
const note=(path,check,detail)=>advisories.push({path,check,detail});
const decode=s=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#x27;|&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const groups=(rows,key)=>{const by=new Map();for(const row of rows){const val=row[key]?.trim().toLowerCase();if(!val)continue;by.set(val,[...(by.get(val)||[]),row.path]);}return [...by.values()].filter(paths=>paths.length>1);};
for(const r of publicRoutes){
 const html=read(reviewRouteFile(r.path)),m=publicMetadata(r.id),row=inspectPage(r,html),schema=publicStructuredData(r.id);
 const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]||'';
 const text=decode(main.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim());
 if(decode(row.title)!==m.title)error(r.path,'title','Title does not match public metadata');
 if(decode(row.description)!==m.description)error(r.path,'description','Description does not match public metadata');
 if(row.canonicalCount!==1||row.canonical!==m.canonical)error(r.path,'canonical','Incorrect or duplicate canonical');
 if(row.noindex===m.indexable)error(r.path,'indexability','Robots metadata disagrees with public route policy');
 if(JSON.stringify(row.jsonLd)!==JSON.stringify(schema?[JSON.parse(schema)]:[]))error(r.path,'schema','Schema differs from public source');
 if(m.indexable&&row.jsonLdCount!==1)error(r.path,'entity-graph','Indexable page must expose one entity graph');
 if(!m.indexable&&row.jsonLdCount)error(r.path,'entity-graph','Session page must not expose an indexable entity graph');
 if(m.indexable&&(row.initialH1Count!==1||row.emptyRoot||!text))error(r.path,'initial-html','Indexable page must have one H1 and meaningful initial content');
 if(r.id.startsWith('subject-')&&!row.academicAnswer)error(r.path,'subject-answer','Missing subject-specific study answer');
 if(m.indexable&&(r.id.startsWith('chapter-')||r.id.startsWith('concept-')||r.id.startsWith('solved-'))&&(!row.academicAnswer||!row.academicEvidence))error(r.path,'answer-evidence','Missing direct answer or historical reference disclosure');
 if(m.indexable&&text.split(/\s+/).length<100)note(r.path,'short-main-content','Inspect intent satisfaction; word count is an advisory, not a ranking rule');
 if(m.indexable&&m.title.length>65)note(r.path,'title-display','Title longer than 65 characters; inspect search snippet display, not a ranking penalty');
 if(m.indexable&&(m.description.length<70||m.description.length>165))note(r.path,'description-display','Description outside advisory 70–165 character range');
 if(m.indexable)texts.push({path:r.path,text,fingerprint:textFingerprint(text)});
 rows.push({...row,indexable:m.indexable,mainWords:text?text.split(/\s+/).length:0,html:sizeMetrics(html)});
}
const graph=linkGraph(rows),duplicates={titles:groups(rows,'title'),descriptions:groups(rows,'description'),mainText:exactDuplicates(texts),nearMainText:similarPairs(texts,.8)};
for(const item of graph.broken)error(item.from,'broken-internal-link',item.to);
for(const path of graph.staticUnreachable)error(path,'unreachable-static-route','No initial HTML link path from homepage');
for(const key of ['titles','descriptions','mainText'])for(const paths of duplicates[key])error(paths[0],'duplicate-'+key,paths.join(' | '));
for(const pair of duplicates.nearMainText)note(pair.a,'similar-main-text',pair.b+' '+pair.similarity);
if(read('robots.txt')!==publicRobots)error('/robots.txt','crawler-policy','Generated robots differs from policy');
if(read('sitemap.xml')!==publicSitemap())error('/sitemap.xml','sitemap','Generated sitemap differs from indexable route set');
// Crawl paths computed from actual initial anchors, not inferred from URL nesting.
const depth=new Map([['/',0]]),byPath=new Map(rows.map(r=>[r.path,r])),queue=['/'];
while(queue.length){const path=queue.shift();for(const to of byPath.get(path)?.internalLinks||[]){if(byPath.has(to)&&!depth.has(to)){depth.set(to,depth.get(path)+1);queue.push(to);}}}
for(const row of rows){row.clickDepth=depth.get(row.path)??null;if(row.indexable&&row.clickDepth===null)error(row.path,'crawl-depth','Indexable route unreachable');if(row.indexable&&row.clickDepth>4)note(row.path,'crawl-depth','More than four initial-link hops from home');}
const dedicated=new Set(conceptPages.map(p=>p.concept.id));
const inventory={indexedConcepts:academicReference.concepts.length,dedicatedConceptPages:dedicated.size,conceptsWithoutDedicatedPages:academicReference.concepts.filter(c=>!dedicated.has(c.id)).map(c=>({id:c.id,title:c.title,subject:c.subject,mappedUnitIds:academicReference.mappings.filter(m=>m.conceptId===c.id).map(m=>m.unitId),linkedLessonCount:allDrafts.filter(d=>d.body.kind==='lesson'&&d.conceptIds.includes(c.id)).length,linkedQuestionCount:allDrafts.filter(d=>d.body.kind==='question'&&d.conceptIds.includes(c.id)).length,reason:'No dedicated eligible lesson-backed page',indexingAction:'hold until original dedicated learning material is developed'})),solvedProblemPages:solvedPages.length};
const assets=readdirSync(resolve(dist,'assets')).filter(name=>/\.(js|css)$/.test(name)).sort().map(name=>({name,...sizeMetrics(readFileSync(resolve(dist,'assets',name)))}));
const searchArchitecture={indexableByType:Object.fromEntries([...new Set(rows.filter(r=>r.indexable).map(r=>r.category))].map(k=>[k,rows.filter(r=>r.indexable&&r.category===k).length])),clickDepthDistribution:Object.fromEntries([...new Set(rows.filter(r=>r.indexable).map(r=>r.clickDepth))].sort((a,b)=>a-b).map(d=>[d,rows.filter(r=>r.indexable&&r.clickDepth===d).length])),maxClickDepth:Math.max(...rows.filter(r=>r.indexable).map(r=>r.clickDepth??0)),searchCrawlerExplicitlyAllowed:/User-agent: OAI-SearchBot\nAllow: \/\nDisallow: \/review\//.test(publicRobots),reviewRoutesExcluded:true,trainingCrawlerPolicy:'unchanged wildcard default',fieldPerformanceVerified:false,liveIndexingVerified:false};
const report={searchArchitecture,mode:'PUBLIC_BUILD_AUDIT_NOT_LIVE',scope:'Generated public HTML and asset sizes. No live crawl, Search Console, keyword demand, field Core Web Vitals, AI citation or ranking claims.',summary:{total:rows.length,indexable:rows.filter(r=>r.indexable).length,withAcademicAnswer:rows.filter(r=>r.academicAnswer).length,withAcademicEvidence:rows.filter(r=>r.academicEvidence).length,withJsonLd:rows.filter(r=>r.jsonLdCount>0).length,errors:errors.length,advisories:advisories.length,reachable:graph.reachableCount},graph,duplicates,inventory,assets,errors,advisories,rows};
mkdirSync('release-evidence',{recursive:true});writeFileSync('release-evidence/academy-public-seo-audit.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({summary:report.summary,searchArchitecture,duplicates,inventory:{indexedConcepts:inventory.indexedConcepts,dedicatedConceptPages:inventory.dedicatedConceptPages,conceptsWithoutDedicatedPages:inventory.conceptsWithoutDedicatedPages.length,solvedProblemPages:inventory.solvedProblemPages},assets,errors},null,2));
assert.equal(errors.length,0,'Public SEO technical audit failed; inspect evidence');
