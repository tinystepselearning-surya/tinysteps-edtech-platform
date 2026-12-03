// DAL-R10C: read-only exact-source check of the full-learning candidate, not live verification.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyIndexablePage} from './academy-public-indexing.mjs';
import {academyOrigin,mappedArticleSlugs,resourcesForArticle} from './admissions-dal-r10c-resources.mjs';
import {drafts} from './admissions-dal01-preview.mjs';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export function auditAcademicResources({manifest,expectedHead,readArtifact}){
 assert.match(expectedHead,/^[a-f0-9]{40}$/,'Expected exact source head');
 assert.equal(manifest.mode,'UNIFIED_FULL_LEARNING_PUBLIC_CANDIDATE_NO_DEPLOYMENT','Full-learning candidate required');
 assert.equal(manifest.sourceHead,expectedHead,'Candidate source mismatch');
 assert.equal(manifest.deployAuthorized,false);assert.equal(manifest.held,0);
 assert.ok(Number.isInteger(manifest.routes)&&manifest.routes>0&&manifest.routes===manifest.indexable,'Candidate routes are not all indexable');
 assert.ok(Array.isArray(manifest.files));const files=new Map(manifest.files.map(f=>[f.path,f.sha256]));
 assert.equal(files.size,manifest.files.length,'Duplicate candidate file');
 const checkedFile=path=>{
  const hash=files.get(path);assert.match(hash??'',/^[a-f0-9]{64}$/,'Missing manifest file: '+path);
  const bytes=readArtifact(path);assert.equal(sha(bytes),hash,'Resource digest mismatch: '+path);return bytes.toString('utf8');
 };
 const xml=checkedFile('sitemap.xml'),locs=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]),sitemap=new Set(locs);
 assert.equal(sitemap.size,locs.length,'Duplicate sitemap URL');
 assert.equal(sitemap.size,manifest.indexable,'Candidate sitemap inventory mismatch');
 assert.deepEqual([...mappedArticleSlugs].sort(),drafts.map(d=>d.slug).sort(),'Article mappings are incomplete');
 const rows=[],checkedPaths=new Set(),programmes=new Set();
 for(const d of drafts){
  const resources=resourcesForArticle(d.slug);assert.ok(resources.length,d.slug+' missing resources');
  for(const resource of resources){
   const {path,url,programme,id,kind,stage}=resource,u=new URL(url);
   assert.equal(u.origin,academyOrigin);assert.equal(u.pathname,path);assert.equal(u.hash,'');
   assert.ok(sitemap.has(academyOrigin+path),'Resource missing from sitemap: '+path);
   if(!checkedPaths.has(path)){const html=checkedFile(path.slice(1)+'index.html');verifyIndexablePage(html,path);checkedPaths.add(path);}
   if(kind==='priority-lab'){
    const priorityPath=resource.priorityPath;
    assert.ok(sitemap.has(academyOrigin+priorityPath),'Priority programme missing from sitemap: '+priorityPath);
    const page=checkedFile(priorityPath.slice(1)+'index.html');verifyIndexablePage(page,priorityPath);
    assert.ok(page.includes('data-priority-question="'+resource.priorityQuestion+'"'),'Priority question not present in candidate: '+id);
    const href=u.pathname+u.search,escaped=href.replaceAll('&','&amp;');
    assert.ok(page.includes('href="'+escaped+'"'),'Priority deep link not present in candidate: '+id);
   }else assert.equal(u.search,'','Unexpected query on canonical resource');
   rows.push({article:d.slug,id,programme,path,url,kind,stage});programmes.add(programme);
  }
 }
 assert.deepEqual([...programmes].sort(),['ap-eapcet','jee-advanced','jee-main','neet','school-stem','tg-eapcet']);
 return {mode:'DAL_R10C_CANDIDATE_LINK_ACCEPTANCE_ONLY',sourceHead:expectedHead,articles:drafts.length,mappings:rows.length,distinctCanonicalTargets:checkedPaths.size,programmeCount:programmes.size,programmes:[...programmes].sort(),actualLiveReachabilityVerified:false,facultyApproved:false,publicationAuthorized:false,productionAuthorized:false,deployAuthorized:false,rows};
}
