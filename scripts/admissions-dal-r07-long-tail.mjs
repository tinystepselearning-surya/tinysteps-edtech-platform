import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {publicRoutes} from '../packages/academy/site/public-routes.ts';
import {programmeRegistry} from '../packages/academy/site/programme-registry.ts';
import {pages} from './admissions-public-content.mjs';
import {discoveryRoutes} from './admissions-college-discovery.mjs';
import {migrateUrl} from './admissions-sri-raama-public-migration.mjs';
export const longTailResearch=JSON.parse(readFileSync(new URL('./admissions-dal-r07-long-tail.json',import.meta.url),'utf8'));
const roots={academy:'https://academy.tinystepslearning.com',admissions:'https://admissions.tinystepslearning.com'};
const academyPaths=new Set(publicRoutes.map(r=>r.path));
const programmeEntries=new Set(programmeRegistry.map(r=>r.entry));
const admissionsPaths=new Set([...pages.map(p=>migrateUrl(p.path)),...discoveryRoutes.map(r=>r.path)]);
const entries=longTailResearch.entries;
const broad=new Set(['best intermediate colleges in hyderabad','best junior colleges in hyderabad','best intermediate colleges in telangana','best junior colleges in telangana']);
assert.equal(entries.length,20);assert.equal(new Set(entries.map(e=>e.slug)).size,20);
const queries=entries.flatMap(e=>e.queries.map(q=>q.toLowerCase().trim()));
assert.equal(queries.length,60);assert.equal(new Set(queries).size,60);assert.ok(queries.every(q=>!broad.has(q)));
export function longTailForDraft(d){
 const e=entries.find(x=>x.slug===d.slug&&x.topic===d.topic);if(!e)return null;
 const resources=e.resources.map(r=>{
  assert.ok(Object.hasOwn(roots,r.site)&&/^\/(?:[a-z0-9-]+\/)*$/.test(r.path));
  assert.ok(r.label&&r.reason&&!r.path.startsWith('/surya/')&&!r.path.includes('/review/')&&!r.path.endsWith('/fees/'));
  const known=r.site==='academy'?(academyPaths.has(r.path)||programmeEntries.has(r.path)):admissionsPaths.has(r.path);
  assert.ok(known,'Unknown editorial destination '+r.path);
  const sourceScope=r.site==='academy'&&!academyPaths.has(r.path)?'unified-programme-candidate':'registered-route-candidate';
  return {...r,url:roots[r.site]+r.path,sourceScope,releaseArtifactVerified:false,publicationApproved:false};
 });
 assert.equal(new Set(resources.map(r=>r.url)).size,resources.length);
 return {...e,resources,articlePath:'/sri-raama/insights/'+e.topic+'/'+e.slug+'/',measuredSearchDemand:false,publicationApproved:false};
}
export const longTailSummary={version:'PROGRAMME-R07',draftArticles:entries.length,queryHypotheses:queries.length,resourceAssociations:entries.reduce((n,e)=>n+e.resources.length,0),measuredSearchDemand:false,releaseArtifactVerified:false,publicationApproved:false};
