import test from 'node:test';
import assert from 'node:assert/strict';
import {programmeRegistry,deploymentAuthorized,isReviewOnlyProgrammePath,verifyExistingPublicScope} from '../packages/academy/site/programme-registry.ts';
import {publicRoutes,publicMetadata,publicSitemap} from '../packages/academy/site/public-routes.ts';
test('six programme identities remain separate from publication and deployment authority',()=>{
 assert.equal(programmeRegistry.length,6);assert.equal(new Set(programmeRegistry.map(p=>p.id)).size,6);assert.equal(new Set(programmeRegistry.map(p=>p.namespace)).size,6);assert.equal(deploymentAuthorized,false);
 assert.deepEqual(verifyExistingPublicScope(publicRoutes),{routeCount:184,reviewOnlyProgrammes:5,deployAuthorized:false});
 assert.equal(publicRoutes.filter(r=>publicMetadata(r.id).indexable).length,177);
 for(const p of programmeRegistry.filter(p=>p.access==='review-only')){
  for(const path of [p.entry,p.entry.slice(0,-1),p.namespace+'chapter/'])assert.equal(isReviewOnlyProgrammePath(path),true);
  assert.throws(()=>verifyExistingPublicScope([...publicRoutes,{id:'unapproved-'+p.id,path:p.entry}]),/Review-only/);
  assert.ok(!publicSitemap().includes(p.namespace));
 }
 assert.equal(isReviewOnlyProgrammePath('/jee-main/physics/'),false);
 assert.throws(()=>verifyExistingPublicScope([...publicRoutes,{...publicRoutes[0],id:'duplicate'}]),/Duplicate/);
 assert.throws(()=>verifyExistingPublicScope([...publicRoutes,{id:publicRoutes[0].id,path:'/new/'}]),/Duplicate/);
 for(const path of ['/review/private/','/neet/../jee/','/jee-main//physics/','/jee-main/%2e%2e/','/jee-main/physics?x/'])assert.throws(()=>verifyExistingPublicScope([...publicRoutes,{id:'bad-route',path}]));
});
