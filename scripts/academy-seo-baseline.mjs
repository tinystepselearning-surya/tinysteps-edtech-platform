import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {reviewRoutes,reviewRouteFile} from '../packages/academy/site/review-routes.ts';
import {isStaticReviewRoute} from '../packages/academy/site/static-review.ts';
import {academyOrigin,reviewMetadata} from '../packages/academy/site/metadata.ts';
import {academicStructuredData} from '../packages/academy/site/structured-data.ts';
// Classification is planning only. Every route remains non-indexable in review.
const learning=new Set(['home','jee','blog','about','resources','exam-guide','revision','question-bank','daily-practice','test-centre','concepts']);
const planned=new Set(['live','neet','foundation','results','counselling']);
export function pageClass(id){
 if(id.startsWith('concept-'))return 'concept';
 if(id.startsWith('solved-'))return 'solved-problem';
 if(id.startsWith('chapter-'))return 'chapter';
 if(id.startsWith('subject-'))return 'subject';
 if(learning.has(id))return 'public-candidate';
 if(planned.has(id))return 'pending-programme-or-evidence';
 if(['learn','practice','performance','academic','content','site-plan','coverage'].includes(id))return 'session-or-internal';
 throw Error('Unclassified Academy route: '+id);
}
function duplicates(rows,key){
 const groups=new Map();
 for(const row of rows){const value=row[key]?.trim().replace(/\s+/g,' ').toLowerCase();if(!value)continue;const paths=groups.get(value)||[];paths.push(row.path);groups.set(value,paths);}
 return [...groups.values()].filter(paths=>paths.length>1);
}
function attribute(tag,name){return tag.match(new RegExp('\\b'+name+'="([^"]*)"','i'))?.[1]??tag.match(new RegExp("\\b"+name+"='([^']*)'",'i'))?.[1]??'';}
export function inspectPage(route,html){
 const meta=[...html.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]),links=[...html.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]);
 const title=html.match(/<title>([^<]*)<\/title>/i)?.[1]||'';
 const description=meta.find(t=>attribute(t,'name').toLowerCase()==='description');
 const robots=meta.find(t=>attribute(t,'name').toLowerCase()==='robots');
 const canonicals=links.filter(t=>attribute(t,'rel').toLowerCase()==='canonical'),canonical=canonicals[0];
 // Exclude noscript fallback. This records markup, not semantic quality or a browser crawl.
 const visible=html.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi,'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
 const jsonLd=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(m=>JSON.parse(m[1]));
 const internalLinks=[...new Set([...visible.matchAll(/<a\b[^>]*>/gi)].map(m=>attribute(m[0],'href')).filter(h=>h.startsWith('/')&&!h.startsWith('//')).map(h=>new URL(h,academyOrigin).pathname))].sort();
 return {jsonLd,academicAnswer:/data-academic-answer="true"/.test(visible),academicEvidence:/data-academic-evidence="true"/.test(visible),internalLinks,canonicalCount:canonicals.length,id:route.id,path:route.path,category:pageClass(route.id),staticExpected:isStaticReviewRoute(route.id),title,description:description?attribute(description,'content'):'',canonical:canonical?attribute(canonical,'href'):'',noindex:!!robots&&attribute(robots,'content').split(',').some(x=>x.trim().toLowerCase()==='noindex'),initialH1Count:[...visible.matchAll(/<h1\b[^>]*>/gi)].length,emptyRoot:/<div\b[^>]*\bid="root"[^>]*>\s*<\/div>/.test(visible),initialAnchorCount:[...visible.matchAll(/<a\b[^>]*href=/gi)].length,jsonLdCount:[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["']/gi)].length};
}
export function linkGraph(rows){
 const byPath=new Map(rows.map(r=>[r.path,r])),incoming=new Map(rows.map(r=>[r.path,new Set()]));
 const broken=[];
 for(const row of rows)for(const path of row.internalLinks){if(!byPath.has(path))broken.push({from:row.path,to:path});else if(path!==row.path)incoming.get(path).add(row.path);}
 const reached=new Set(),queue=['/'];
 while(queue.length){const path=queue.shift();if(reached.has(path)||!byPath.has(path))continue;reached.add(path);for(const dest of byPath.get(path).internalLinks)if(!reached.has(dest))queue.push(dest);}
 return {broken,staticUnreachable:rows.filter(r=>r.staticExpected&&!reached.has(r.path)).map(r=>r.path),orphanRoutes:rows.filter(r=>r.path!=='/'&&!incoming.get(r.path).size).map(r=>r.path),reachableCount:reached.size};
}
export function auditAcademy(read,exists){
 const rows=reviewRoutes.map(r=>inspectPage(r,read(reviewRouteFile(r.path))));
 const robots=read('robots.txt');
 const duplicateTitles=duplicates(rows,'title'),duplicateDescriptions=duplicates(rows,'description'),graph=linkGraph(rows);
 return {mode:'review-baseline',scope:'Generated HTML only; not live crawl, keyword research or search visibility',total:rows.length,categories:Object.fromEntries([...new Set(rows.map(r=>r.category))].map(k=>[k,rows.filter(r=>r.category===k).length])),summary:{graph,withAcademicAnswer:rows.filter(r=>r.academicAnswer).length,withAcademicEvidence:rows.filter(r=>r.academicEvidence).length,withTitle:rows.filter(r=>r.title).length,withDescription:rows.filter(r=>r.description).length,duplicateTitles,duplicateDescriptions,withCanonical:rows.filter(r=>r.canonical).length,withInitialH1:rows.filter(r=>r.initialH1Count>0).length,emptyRoot:rows.filter(r=>r.emptyRoot).length,withInitialLinks:rows.filter(r=>r.initialAnchorCount>0).length,withJsonLd:rows.filter(r=>r.jsonLdCount>0).length,noindex:rows.filter(r=>r.noindex).length,robotsDisallowAll:/^Disallow:\s*\/\s*$/m.test(robots),sitemapExists:exists('sitemap.xml')},rows};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const dist=resolve('apps/master-data-lab/dist'),read=p=>readFileSync(resolve(dist,p),'utf8');
 const {existsSync}=await import('node:fs');
 const report=auditAcademy(read,p=>existsSync(resolve(dist,p)));
 assert.equal(report.summary.noindex,report.total,'Review must retain noindex');
 assert.ok(report.summary.robotsDisallowAll,'Review must retain crawler block');
 assert.equal(report.summary.withTitle,report.total,'Missing page title');
 assert.equal(report.summary.withDescription,report.total,'Missing page description');
 assert.equal(report.summary.duplicateTitles.length,0,'Duplicate page titles');
 assert.equal(report.summary.duplicateDescriptions.length,0,'Duplicate page descriptions');
 assert.equal(report.summary.graph.broken.length,0,'Broken initial HTML internal links');
 assert.equal(report.summary.graph.staticUnreachable.length,0,'Static page not reachable from homepage');
 for(const row of report.rows){const expected=reviewMetadata(row.id);assert.equal(row.canonicalCount,1,'Expected single canonical: '+row.path);assert.equal(row.canonical,expected.canonical,'Incorrect canonical: '+row.path);const schema=academicStructuredData(row.id);assert.deepEqual(row.jsonLd,schema?[schema]:[],'Incorrect schema: '+row.path);}
 for(const row of report.rows.filter(r=>['chapter','concept','solved-problem'].includes(r.category))){assert.ok(row.academicAnswer,'Missing direct academic answer: '+row.path);assert.ok(row.academicEvidence,'Missing source evidence: '+row.path);}
 assert.equal(report.summary.sitemapExists,false,'Review must not expose an indexable sitemap');
 for(const row of report.rows.filter(r=>r.staticExpected)){assert.equal(row.emptyRoot,false,'Empty static root: '+row.path);assert.equal(row.initialH1Count,1,'Expected one initial H1: '+row.path);assert.ok(row.initialAnchorCount>0,'Missing initial links: '+row.path);}

 const output=resolve(process.argv[2]||'release-evidence/academy-seo-baseline.json');mkdirSync(dirname(output),{recursive:true});writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({total:report.total,categories:report.categories,...report.summary},null,2));
}
