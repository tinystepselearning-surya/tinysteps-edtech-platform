import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {canonicalEnquiryEntries,renderCanonicalCourses} from './canonical-enquiry-experience.mjs';
import {academyCourseCatalogue,coachingRoutes} from './online-coaching-routes.mjs';
export const commercialResearch=JSON.parse(readFileSync(new URL('./commercial-question-priorities.json',import.meta.url),'utf8'));
export const commercialGroups=commercialResearch.groups;
export const commercialPaths=[...canonicalEnquiryEntries];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
assert.deepEqual(new Set(commercialGroups.map(g=>g.path)),new Set(commercialPaths));
for(const g of commercialGroups){
 assert.equal(g.view,g.path==='/'?'home':coachingRoutes.find(r=>r.entry===g.path&&r.id!=='bitsat-preparation')?.id);
 assert.equal(g.rows.length,10);
 for(const r of g.rows)assert.ok(r.question&&r.answer&&r.label&&/^(?:#|\/(?!\/))/.test(r.href),'Invalid commercial study link');
}
export function commercialPanels(path){
 const groups=path==='/'||path==='/jee/'?commercialGroups.filter(g=>g.view==='home'||g.view==='jee-main'):commercialGroups.filter(g=>g.path===path);
 assert.ok(groups.length);
 return groups.map(g=>'<section class="academy-subject-priorities" data-r05-view="'+esc(g.view)+'" data-course-view="'+esc(g.view)+'"'+(path===g.path?'':' hidden')+' aria-labelledby="commercial-priorities-'+esc(g.view)+'"><h2 id="commercial-priorities-'+esc(g.view)+'">'+esc(g.title)+': questions to ask before choosing a course</h2><p>Use these questions to identify your learning needs. Explore related free resources and contact the team through the course catalogue when you need guided support.</p><div class="subject-grid">'+g.rows.map(r=>'<article data-r05-question="'+esc(r.id)+'"><h3>'+esc(r.question)+'</h3><p>'+esc(r.answer)+'</p><a href="'+esc(r.href)+'">'+esc(r.label)+'</a></article>').join('')+'</div></section>').join('');
}
export function enrichCommercialCatalogue(source,path){
 const old=renderCanonicalCourses(path);
 assert.equal(source.split(old).length,2,'Canonical course catalogue drift '+path);
 assert.ok(old.endsWith('</section>')&&!source.includes('data-r05-view='));
 const enriched=old.slice(0,-'</section>'.length)+commercialPanels(path)+'</section>';
 return source.replace(old,()=>enriched);
}
export function enrichCommercialPayload(source,path){
 assert.ok(source.startsWith('export default ')&&source.endsWith(';\n'));
 const payload=JSON.parse(source.slice('export default '.length,-2));assert.equal(payload.path,path);
 payload.body=enrichCommercialCatalogue(payload.body,path);
 return 'export default '+JSON.stringify(payload)+';\n';
}
export const commercialPrioritySummary={version:'R05',entryPages:commercialPaths.length,questionAssociations:commercialGroups.reduce((n,g)=>n+g.rows.length,0),cataloguePathways:academyCourseCatalogue.length,approvedOffers:academyCourseCatalogue.filter(c=>c.offer).length,measuredSearchDemand:false,enquiryFlowChanged:false};
