import test from 'node:test';import assert from 'node:assert/strict';
import {reviewRoutes} from '../packages/academy/site/review-routes.ts';
import {isStaticReviewRoute} from '../packages/academy/site/static-review.ts';
import {reviewMetadata} from '../packages/academy/site/metadata.ts';
import {academicStructuredData} from '../packages/academy/site/structured-data.ts';
import {publicationPlan} from '../packages/academy/site/publication.ts';
import {evaluateSeoRegression} from '../scripts/academy-seo-regression.mjs';
function fixture(){
 const n=reviewRoutes.length,s=reviewRoutes.filter(r=>isStaticReviewRoute(r.id)).length;
 const html={total:n,summary:{robotsDisallowAll:true,sitemapExists:false,duplicateTitles:[],duplicateDescriptions:[],graph:{broken:[],staticUnreachable:[]}},rows:reviewRoutes.map(r=>{const m=reviewMetadata(r.id),schema=academicStructuredData(r.id);return {id:r.id,path:r.path,staticExpected:isStaticReviewRoute(r.id),noindex:true,canonicalCount:1,canonical:m.canonical,title:m.title,description:m.description,jsonLdCount:schema?1:0,jsonLd:schema?[schema]:[],academicAnswer:!!schema,academicEvidence:!!schema,initialH1Count:1,emptyRoot:false,initialAnchorCount:3};})};
 const routeAudit={routes:n,staticRoutes:s,desktopNoJsChecked:s,mobileChecked:n,findings:[],exactDuplicateGroups:[],nearDuplicates:[],assets:[],rows:reviewRoutes.map(r=>{const m=reviewMetadata(r.id),record={title:m.title,canonical:m.canonical,visibleH1:['Heading'],lang:'en',viewport:true,overflow:false,imagesMissingAlt:0,unlabelledSvg:0,errors:[],failed:[],external:[]};return {id:r.id,path:r.path,static:isStaticReviewRoute(r.id),http:200,html:{bytes:100,gzipBytes:80},mobile:structuredClone(record),...(isStaticReviewRoute(r.id)?{desktopNoJs:structuredClone(record)}:{})};})};
 return {html,routeAudit,publication:{...publicationPlan([]),sitemapPreview:null}};
}
test('SEO regression gate accepts complete synthetic passing evidence; never authorizes release',()=>{const report=evaluateSeoRegression(fixture());assert.equal(report.pass,true);assert.equal(report.publicReleaseAuthorized,false);});
test('SEO regression gate fails closed for missing coverage, indexing changes, runtime failure, metadata and schema drift',()=>{for(const mutate of [f=>f.routeAudit.rows.pop(),f=>{f.html.rows[0].noindex=false;},f=>{f.routeAudit.rows[0].mobile.errors=['hydrate failed'];},f=>{f.routeAudit.rows[0].mobile.overflow=true;},f=>{f.routeAudit.rows[0].mobile.canonical='https://example.com/';},f=>{f.html.rows.find(r=>r.jsonLdCount===1).jsonLd=[];},f=>{f.publication.approvedCount=1;},f=>{f.routeAudit.findings.push({path:'/',check:'http',detail:'500',severity:'error'});},f=>{f.routeAudit.exactDuplicateGroups=[['/','/jee/']];}]){const f=fixture();mutate(f);assert.equal(evaluateSeoRegression(f).pass,false);}});
test('Near-duplicate matches are advisory for editorial review, not suppressed objective errors',()=>{const f=fixture();f.routeAudit.nearDuplicates=[{a:'/a/',b:'/b/',similarity:.85}];assert.equal(evaluateSeoRegression(f).pass,true);assert.equal(evaluateSeoRegression(f).advisory.nearDuplicatePairs.length,1);});
