import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {reviewRoutes} from '../packages/academy/site/review-routes.ts';
import {isStaticReviewRoute} from '../packages/academy/site/static-review.ts';
import {reviewMetadata} from '../packages/academy/site/metadata.ts';
import {academicStructuredData} from '../packages/academy/site/structured-data.ts';
import {isPublicationCandidate} from '../packages/academy/site/publication.ts';
// Derive inventory expectations from the registry, not a fixed historical page count.
// Findings are errors by default. No allowlist of suppressed page failures.
export function evaluateSeoRegression({html,routeAudit,publication}){
 const errors=[];
 const require=(condition,message)=>{if(!condition)errors.push(message);};
 const expected=reviewRoutes.map(r=>({id:r.id,path:r.path,static:isStaticReviewRoute(r.id),meta:reviewMetadata(r.id),schema:academicStructuredData(r.id),candidate:isPublicationCandidate(r.id)}));
 const staticCount=expected.filter(r=>r.static).length;
 const byPath=(report,label)=>{
  require(Array.isArray(report?.rows),label+': missing rows');
  const rows=Array.isArray(report?.rows)?report.rows:[];
  const map=new Map(rows.map(r=>[r.path,r]));
  require(rows.length===expected.length&&map.size===expected.length,label+': missing, extra or duplicate route rows');
  return map;
 };
 const initial=byPath(html,'HTML audit'),browser=byPath(routeAudit,'Browser audit'),pub=byPath(publication,'Publication plan');
 require(html?.total===expected.length,'Incorrect HTML route count');
 require(routeAudit?.routes===expected.length&&routeAudit?.staticRoutes===staticCount,'Incorrect Hosting route count');
 require(routeAudit?.desktopNoJsChecked===staticCount&&routeAudit?.mobileChecked===expected.length,'Incomplete browser coverage');
 require(html?.summary?.robotsDisallowAll===true&&html?.summary?.sitemapExists===false,'Review crawler protections changed');
 for(const k of ['duplicateTitles','duplicateDescriptions'])require(Array.isArray(html?.summary?.[k])&&html.summary[k].length===0,'HTML audit: '+k);
 for(const k of ['broken','staticUnreachable'])require(Array.isArray(html?.summary?.graph?.[k])&&html.summary.graph[k].length===0,'Link graph: '+k);
 require(Array.isArray(routeAudit?.findings),'Missing route audit findings');
 for(const f of routeAudit?.findings||[])require(f.severity==='warning','Route audit '+f.path+' '+f.check+': '+f.detail);
 require(Array.isArray(routeAudit?.exactDuplicateGroups)&&routeAudit.exactDuplicateGroups.length===0,'Exact duplicate main content');
 require(Array.isArray(routeAudit?.nearDuplicates),'Missing near-duplicate screening');
 require(publication?.mode==='OFFLINE_PLAN_ONLY'&&publication?.reviewIndexable===false&&publication?.deployAuthorized===false,'Publication planner must not authorize a release');
 require(publication?.approvedCount===0&&Array.isArray(publication?.urls)&&publication.urls.length===0&&publication?.sitemapPreview===null,'Unexpected publication approval; separate reviewed release required');
 for(const r of expected){
  const h=initial.get(r.path),b=browser.get(r.path),p=pub.get(r.path);
  if(!h||!b||!p){errors.push('Missing evidence: '+r.path);continue;}
  require(h.id===r.id&&b.id===r.id&&p.id===r.id&&h.staticExpected===r.static&&b.static===r.static,'Route identity mismatch: '+r.path);
  require(h.noindex===true&&h.canonicalCount===1&&h.canonical===r.meta.canonical&&!!h.title&&!!h.description,'Missing protected metadata: '+r.path);
  require(h.jsonLdCount===(r.schema?1:0)&&JSON.stringify(h.jsonLd)===JSON.stringify(r.schema?[r.schema]:[]),'Structured data mismatch: '+r.path);
  if(r.schema)require(h.academicAnswer===true&&h.academicEvidence===true,'Missing academic content or source: '+r.path);
  if(r.static)require(h.initialH1Count===1&&!h.emptyRoot&&h.initialAnchorCount>0,'Missing static content: '+r.path);
  require(b.http===200&&Number.isInteger(b.html?.bytes)&&b.html.bytes>0&&Number.isInteger(b.html?.gzipBytes)&&b.html.gzipBytes>0,'Hosting response evidence invalid: '+r.path);
  require(p.canonical===r.meta.canonical&&p.candidate===r.candidate&&p.approvedInPlan===false,'Publication classification mismatch: '+r.path);
  for(const [name,record] of [['mobile',b.mobile],...(r.static?[['desktopNoJs',b.desktopNoJs]]:[])]){
   require(!!record,name+' evidence missing: '+r.path);if(!record)continue;
   require(record.title===r.meta.title&&record.canonical===r.meta.canonical,name+' metadata mismatch: '+r.path);
   require(Array.isArray(record.visibleH1)&&record.visibleH1.length===1,name+' heading mismatch: '+r.path);
   require(record.lang==='en'&&record.viewport===true&&record.overflow===false,name+' document/mobile defect: '+r.path);
   require(record.imagesMissingAlt===0&&record.unlabelledSvg===0,name+' image accessibility defect: '+r.path);
   for(const k of ['errors','failed','external'])require(Array.isArray(record[k])&&record[k].length===0,name+' '+k+': '+r.path);
  }
 }
 return {mode:'SEO_REVIEW_REGRESSION',pass:errors.length===0,expectedRoutes:expected.length,expectedStatic:staticCount,expectedAcademic:expected.filter(r=>r.schema).length,errors,advisory:{nearDuplicatePairs:routeAudit?.nearDuplicates||[],assets:routeAudit?.assets||[],note:'Local timing and similarity are diagnostic, not field Core Web Vitals or academic approval.'},publicReleaseAuthorized:false};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const read=p=>JSON.parse(readFileSync(resolve('release-evidence',p),'utf8'));
 const result=evaluateSeoRegression({html:read('academy-seo-baseline.json'),routeAudit:read('browser/academy-seo-route-audit.json'),publication:read('academy-publication-plan.json')});
 const out=resolve('release-evidence/academy-seo-regression.json');mkdirSync(dirname(out),{recursive:true});writeFileSync(out,JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({pass:result.pass,expectedRoutes:result.expectedRoutes,expectedStatic:result.expectedStatic,expectedAcademic:result.expectedAcademic,errors:result.errors,advisoryNearDuplicates:result.advisory.nearDuplicatePairs.length},null,2));
 assert.equal(result.pass,true,'SEO regression gate failed; inspect report');
}
