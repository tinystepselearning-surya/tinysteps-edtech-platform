import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {campusContacts,publicPartner,programmeCoverage,retiredCampusSlugs,pages} from './admissions-public-content.mjs';
import {campusPublicationEvidence,publicCampusAudit} from './admissions-campus-publication.mjs';
import {migrateUrl} from './admissions-sri-raama-public-migration.mjs';
export const campusSearchResearch=JSON.parse(readFileSync(new URL('./admissions-campus-search-priorities.json',import.meta.url),'utf8'));
export const campusSearchGroups=campusSearchResearch.groups;
const base='/sri-raama/',directory=base+'campuses/';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const active=publicPartner.campuses.map(c=>c.slug);
assert.deepEqual([...active].sort(),Object.keys(campusContacts).sort());
assert.deepEqual([...active].sort(),[...programmeCoverage.campuses].sort());
assert.deepEqual(campusSearchGroups.filter(g=>g.slug!=='directory').map(g=>g.slug).sort(),[...active].sort());
assert.equal(campusSearchGroups.filter(g=>g.slug==='directory').length,1);
const available=new Set(pages.map(p=>migrateUrl(p.path)));
for(const g of campusSearchGroups){
 assert.equal(g.path,g.slug==='directory'?directory:directory+g.slug+'/');assert.ok(available.has(g.path));
 assert.equal(g.rows.length,10);
 for(const r of g.rows){
  assert.ok(r.question&&r.answer&&r.label);
  assert.ok(r.href==='#admissions-enquiry'||available.has(r.href),'Unknown campus guide target '+r.href);
  assert.ok(!retiredCampusSlugs.some(slug=>r.href.includes('/'+slug+'/')));
 }
}
export function renderCampusSearchPriorities(group){
 assert.ok(campusSearchGroups.includes(group));
 return '<div class="wrap content" id="campus-search-priorities"><section class="content-section" data-r06-campus="'+esc(group.slug)+'" aria-labelledby="campus-search-heading"><div class="section-heading"><span class="section-marker" aria-hidden="true"></span><h2 id="campus-search-heading">'+esc(group.title)+': questions for students and parents</h2></div><p>Compare subject choices, study routines and current campus arrangements before making an admission decision.</p><div class="sr-parent-guidance">'+group.rows.map(r=>'<article data-r06-question="'+esc(r.id)+'"><h3>'+esc(r.question)+'</h3><p>'+esc(r.answer)+'</p><p><a href="'+esc(r.href)+'">'+esc(r.label)+'</a></p></article>').join('')+'</div><p><a href="#admissions-enquiry">Discuss admission and campus preferences</a></p></section></div>';
}
export function enrichCampusSearchPriorities(html,group){
 assert.ok(!html.includes('id="campus-search-priorities"'));assert.equal(html.split('</main>').length,2);
 assert.equal((html.match(/id="admissions-enquiry"/g)||[]).length,1);
 const result=html.replace('</main>',()=>renderCampusSearchPriorities(group)+'</main>');
 if(group.slug!=='directory')publicCampusAudit(group.path,result);
 return result;
}
export function publishCampusSearchPriorities(out,routes){
 const eligible=new Set(routes.filter(r=>r.indexable).map(r=>r.path));
 for(const g of campusSearchGroups){
  assert.ok(eligible.has(g.path),'Campus guide must already be indexable '+g.path);
  for(const r of g.rows)if(!r.href.startsWith('#'))assert.ok(eligible.has(r.href),'Target must already be indexable '+r.href);
  const path=resolve(out,g.path.slice(1)+'index.html'),html=readFileSync(path,'utf8');
  assert.ok(html.includes('<link rel="canonical" href="https://admissions.tinystepslearning.com'+g.path+'">'));
  writeFileSync(path,enrichCampusSearchPriorities(html,g));
 }
 return campusSearchSummary;
}
export const campusSearchSummary={version:'PROGRAMME-R06',activeCampusCount:active.length,entryPages:campusSearchGroups.length,questionAssociations:campusSearchGroups.reduce((n,g)=>n+g.rows.length,0),measuredSearchDemand:false,newCanonicalRoutes:0,contactHandoffChanged:false,mapPolicyChanged:false,sourceCoverageDate:programmeCoverage.confirmedOn,mapPinIndependentlyVerified:false,paths:campusSearchGroups.map(g=>g.path)};
