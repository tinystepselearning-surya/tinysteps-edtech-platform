import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateRoutes,resolveCandidate,routeById,children,breadcrumbs,candidateMetadata,proposedBreadcrumbData,publicationReport} from '../packages/academy/advanced/programme-routes.ts';
import {publicRoutes,publicSitemap} from '../packages/academy/site/public-routes.ts';
import {readFileSync} from 'node:fs';
test('326 unique candidate paths, parent graph and historical objective count',()=>{
 assert.equal(candidateRoutes.length,326);assert.equal(new Set(candidateRoutes.map(r=>r.id)).size,326);assert.equal(new Set(candidateRoutes.map(r=>r.path)).size,326);
 const counts=Object.fromEntries(['programme','subject','chapter','concept','lab','practice'].map(k=>[k,candidateRoutes.filter(r=>r.kind===k).length]));assert.deepEqual(counts,{programme:1,subject:3,chapter:79,concept:241,lab:1,practice:1});
 for(const r of candidateRoutes){assert.match(r.path,/^\/jee-advanced\/(?:[a-z0-9-]+\/)*$/);assert.equal(resolveCandidate(r.path),r);assert.equal(resolveCandidate(r.path.slice(0,-1)),r);assert.equal(breadcrumbs(r.id)[0].id,'advanced-home');assert.equal(breadcrumbs(r.id).at(-1).id,r.id);if(r.parentId)assert.ok(children(r.parentId).includes(r));}
 assert.equal(resolveCandidate('/jee-advanced/not-real/'),undefined);assert.equal(resolveCandidate('/jee-advanced/../'),undefined);
});
test('no indexable Advanced routes, no canonical or schema public emission, unique prospective metadata',()=>{
 const meta=candidateRoutes.map(r=>candidateMetadata(r.id));assert.equal(new Set(meta.map(m=>m.proposedCanonical)).size,326);assert.ok(meta.every(m=>m.robots==='noindex,nofollow'&&!m.indexable&&!m.publicationReady));
 assert.ok(publicationReport().every(r=>!r.publicationReady&&!r.indexable&&r.blockers.includes('faculty-review')));
 assert.ok(publicRoutes.every(r=>!r.path.startsWith('/jee-advanced/')));assert.doesNotMatch(publicSitemap(),/\/jee-advanced\//);
 const c=candidateRoutes.find(r=>r.kind==='concept'),b=proposedBreadcrumbData(c.id);assert.equal(b.itemListElement.length,4);assert.equal(b.itemListElement.at(-1).item,meta[candidateRoutes.indexOf(c)].proposedCanonical);
});
test('development entry and build leak guard',()=>{
 const load=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const entry=load('apps/academy-public/src/main.tsx'),home=load('apps/academy-public/src/AcademyHome.tsx'),build=load('scripts/build-academy-public-routes.mjs');
 assert.match(entry,/import\.meta\.env\.DEV/);assert.match(entry,/await import\('\.\/AdvancedProgramme'\)/);assert.match(home,/import\.meta\.env\.DEV&&<p/);assert.match(build,/Advanced draft asset leaked into public JS/);
});
