// Explicit candidate scope; does not relax the default public registry.
import assert from 'node:assert/strict';
import {programmeRegistry} from './programme-registry.ts';
export function provisionalApInputs(base,overlay){
 assert.equal(base.schemaVersion,1);assert.equal(overlay.schemaVersion,1);
 assert.equal(base.publicationAuthorized,false);assert.equal(base.deployAuthorized,false);
 assert.equal(overlay.publicationAuthorized,false);assert.equal(overlay.deployAuthorized,false);
 assert.equal(overlay.scope,'UNIFIED_PROVISIONAL_RELEASE_REHEARSAL');
 assert.equal(overlay.programmeOverrides.length,1);
 const p=overlay.programmeOverrides[0];
 assert.equal(p.id,'ap-eapcet');assert.equal(p.access,'provisional-self-study-candidate');
 assert.equal(p.historicalCycle,2026);assert.equal(p.currentCycleVerified,false);assert.equal(p.facultyApproved,false);
 for(const sha of [p.sha,p.acceptedPredecessor,overlay.foundation])assert.match(sha,/^[a-f0-9]{40}$/);
 const original=base.programmes.find(r=>r.id===p.id);
 assert.ok(original);assert.equal(original.sha,p.acceptedPredecessor);
 assert.ok(original.ci.some(c=>c.run===p.acceptedPredecessorCI&&c.status==='success'));
 assert.ok(p.latestCI.length&&p.latestCI.every(c=>c.status==='failure'&&c.diagnostics==='unavailable'));
 assert.deepEqual(overlay.expected,{baseRoutes:184,baseIndexable:177,apRoutes:137,apIndexable:8,combinedRoutes:321,combinedIndexable:185});
 assert.deepEqual(base.programmes.map(r=>r.id).sort(),programmeRegistry.map(r=>r.id).sort());
 return {...base,programmes:base.programmes.map(r=>r.id===p.id?{...r,sha:p.sha,ci:p.latestCI,acceptedPredecessor:p.acceptedPredecessor}:r)};
}
export function verifyProvisionalScope(result,overlay){
 const e=overlay.expected,p=overlay.programmeOverrides[0];
 assert.equal(result.mode,'INTEGRATED_CANDIDATE_NO_DEPLOYMENT');
 assert.equal(result.deployAuthorized,false);assert.equal(result.productionBaselineVerified,false);
 assert.deepEqual(result.programmes,['jee-main','ap-eapcet']);
 assert.equal(result.apSha,p.sha);
 for(const [key,want] of [['routes',e.combinedRoutes],['indexable',e.combinedIndexable],['apRoutes',e.apRoutes],['apIndexable',e.apIndexable]])assert.equal(result[key],want,key);
 assert.equal(result.rows.length,e.apRoutes);
 const paths=new Set(result.rows.map(r=>r.path));
 assert.equal(paths.size,e.apRoutes);assert.ok(paths.has('/ap-eapcet/')&&paths.has('/ap-eapcet/practice/'));
 for(const path of paths)assert.match(path,/^\/ap-eapcet\/(?:[a-z0-9-]+\/)*$/);
 assert.equal(result.rows.filter(r=>r.indexable).length,e.apIndexable);
 assert.equal(result.rows.find(r=>r.path==='/ap-eapcet/practice/').indexable,false);
 assert.equal(result.sitemapUrls.length,e.combinedIndexable);
 assert.equal(new Set(result.sitemapUrls).size,e.combinedIndexable);
 for(const programme of programmeRegistry.filter(r=>!result.programmes.includes(r.id))){
  assert.ok(!result.files.some(f=>f.path.startsWith(programme.namespace.slice(1))),'Review-only namespace exposed: '+programme.id);
  assert.ok(!result.sitemapUrls.some(u=>new URL(u).pathname.startsWith(programme.namespace)),'Review-only sitemap exposure: '+programme.id);
 }
 assert.ok(!result.files.some(f=>/faculty-workbench|quality-review|release-evidence|(?:^|\/)review\//i.test(f.path)));
 return {publicCandidateProgrammes:result.programmes,reviewOnlyProgrammes:programmeRegistry.filter(r=>!result.programmes.includes(r.id)).map(r=>r.id),publicationAuthorized:false,deployAuthorized:false};
}
