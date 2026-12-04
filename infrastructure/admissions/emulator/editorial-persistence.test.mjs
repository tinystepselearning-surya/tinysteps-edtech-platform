import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {verifyEditorialBrowser} from './editorial-portal-browser.mjs';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {collections,founderGrantKey,reviewProject,createEmulatorFounderQueueService} from './editorial-founder-service.mjs';
import {drafts} from '../../../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../../../scripts/admissions-dal02-evidence.mjs';
test('actual Firebase Auth and Firestore: two roles, direct and delegated approvals, revision conflicts, deletion and deny-all clients',{timeout:180000},async()=>{
 assert.equal(process.env.GCLOUD_PROJECT,reviewProject);
 assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,'127.0.0.1:9099');assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8080');assert.ok(!process.env.GOOGLE_APPLICATION_CREDENTIALS);
 const app=initializeApp({projectId:reviewProject},'dal-review-'+randomUUID()),auth=getAuth(app),db=getFirestore(app);
 const start='2020-01-01T00:00:00.000Z';
 async function institution(){const tenantId=randomUUID(),organisationId=randomUUID();await db.doc('tenants/'+tenantId).create({tenantId,status:'active'});await db.doc('organisations/'+organisationId).create({tenantId,organisationId,status:'active'});return {tenantId,organisationId};}
 async function login(scope,role){
  const personId=randomUUID(),authIdentityId=randomUUID(),organisationMembershipId=randomUUID(),tenantMembershipId=randomUUID(),email='sample-'+randomUUID()+'@example.invalid',password=randomUUID();
  const u=await auth.createUser({email,password,emailVerified:true});
  const g={...scope,role,personId,authIdentityId,organisationMembershipId,tenantMembershipId,status:'active',revision:1,effectiveStartAt:start,effectiveEndAt:null};
  const batch=db.batch();
  batch.create(db.doc('people/'+personId),{personId,kind:'adult',status:'active'});
  batch.create(db.doc('authIdentities/'+authIdentityId),{authIdentityId,personId,provider:'firebase',providerSubject:u.uid,status:'active'});
  batch.create(db.doc('organisationMemberships/'+organisationMembershipId),{organisationMembershipId,personId,organisationId:scope.organisationId,role:'member',status:'active',effectiveStartAt:start,effectiveEndAt:null});
  batch.create(db.doc('tenantMemberships/'+tenantMembershipId),{tenantMembershipId,personId,tenantId:scope.tenantId,status:'active',effectiveStartAt:start,effectiveEndAt:null});
  batch.create(db.doc(collections.grants+'/'+founderGrantKey(u.uid)),g);
  if(role==='founder')batch.create(db.doc(collections.profiles+'/'+personId),{...scope,personId,status:'active',organisationMembershipId,tenantMembershipId,author:{id:personId,name:'Synthetic Founder',designation:'Synthetic designation',bio:'Fixture biography, not a real person',slug:'synthetic-'+personId,approved:true,approvedAt:start.slice(0,10)}});
  await batch.commit();
  const r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});assert.equal(r.status,200);
  return {personId,uid:u.uid,token:(await r.json()).idToken,email,password};
 }
 try{
  const scope=await institution(),otherScope=await institution();
  const admin=await login(scope,'platform-admin'),founder=await login(scope,'founder'),other=await login(otherScope,'founder'),outside=await login(otherScope,'platform-admin'),peer=await login(scope,'founder');
  let service=createEmulatorFounderQueueService({db,auth});
  const d=drafts[0],e=evidenceByArticle[d.slug],fields={title:d.title,slug:'fixture-'+randomUUID(),topic:d.topic,founderId:founder.personId};
  await assert.rejects(service.adminCreate(founder.token,fields));await assert.rejects(service.adminCreate(admin.token,{...fields,founderId:other.personId}));
  const created=await service.adminCreate(admin.token,fields);assert.equal(created.status,'draft');assert.equal(created.version,2);
  await assert.rejects(service.adminCreate(admin.token,fields));await assert.rejects(service.adminDetail(outside.token,created.articleId));await assert.rejects(service.detail(founder.token,created.articleId));
  // New service instance must read persisted state, not a local map.
  service=createEmulatorFounderQueueService({db,auth});
  const list=await service.adminList(admin.token,{status:'draft'});assert.equal(list.items.length,1);assert.equal(list.items[0].articleId,created.articleId);
  const edit={action:'edit',patch:{title:d.title,summary:d.summary,sections:d.sections},evidence:e,examScope:{mode:'evergreen',year:null,factIds:[]}};
  const command=(r,c,t=admin.token)=>service.adminCommand(t,{articleId:r.articleId,expectedVersion:r.version,...c});
  const partial=await command(created,{action:'save-draft',patch:{title:'Work in progress',summary:'',sections:[['','']]},evidence:{answer:'',application:'',limitations:'',sourceIds:[],questions:[{q:'',a:''}]},examScope:{mode:'evergreen',year:null,factIds:[]}});
  assert.equal(partial.status,'draft');await assert.rejects(command(partial,{action:'submit',confirmEvidence:true}));
  await assert.rejects(command(partial,{action:'assign-author',founderId:other.personId}));
  const reassigned=await command(partial,{action:'assign-author',founderId:peer.personId});
  assert.equal((await service.adminDetail(admin.token,reassigned.articleId)).author.id,peer.personId);
  const restored=await command(reassigned,{action:'assign-author',founderId:founder.personId});
  const edited=await command(restored,edit);assert.equal(edited.status,'draft');
  const raw=(await db.doc(collections.articles+'/'+created.articleId).get()).data();assert.equal(typeof raw.recordJson,'string');assert.ok(!Object.hasOwn(raw,'record'));
  assert.deepEqual((await service.adminDetail(admin.token,created.articleId)).sections,d.sections);
  const submitted=await command(edited,{action:'submit',confirmEvidence:true});assert.equal(submitted.status,'reviewed');
  assert.equal((await service.list(founder.token)).items.length,1);assert.equal((await service.list(peer.token)).items.length,0);assert.equal((await service.list(other.token)).items.length,0);
  await assert.rejects(service.detail(peer.token,created.articleId));await assert.rejects(command(submitted,{action:'delete',confirmDelete:true},founder.token));
  const profileRef=db.doc(collections.profiles+'/'+founder.personId);
  await profileRef.update({status:'revoked'});await assert.rejects(service.decide(founder.token,{articleId:created.articleId,expectedVersion:submitted.version,decision:'approve',confirmAttribution:true}));
  await profileRef.update({status:'active'});
  const direct=await service.decide(founder.token,{articleId:created.articleId,expectedVersion:submitted.version,decision:'approve',confirmAttribution:true});assert.equal(direct.status,'approved');
  assert.equal((await service.adminDetail(admin.token,created.articleId)).approval.mode,'founder-direct');
  await assert.rejects(command(submitted,{action:'delete',confirmDelete:true}));
  const ready=await command(direct,{action:'prepare-release'});assert.equal(ready.status,'release-ready');
  const revised=await command(ready,{...edit,patch:{...edit.patch,title:'Revised fixture'}});assert.equal(revised.status,'draft');
  await assert.rejects(command(revised,{action:'prepare-release'}));
  await assert.rejects(command(revised,{action:'approve-on-behalf',confirmFounderConsent:false,confirmEvidence:true,note:''}));
  const proxy=await command(revised,{action:'approve-on-behalf',confirmFounderConsent:true,confirmEvidence:true,note:'Synthetic in-person approval'});
  const approval=(await service.adminDetail(admin.token,created.articleId)).approval;assert.equal(approval.mode,'admin-on-behalf');assert.equal(approval.actorId,admin.personId);assert.equal(approval.founderId,founder.personId);
  const proxyReady=await command(proxy,{action:'prepare-release'});
  const deleted=await command(proxyReady,{action:'delete',confirmDelete:true});assert.equal(deleted.status,'deleted');
  assert.equal((await service.adminList(admin.token,{status:'release-ready'})).items.length,0);assert.equal((await service.list(founder.token)).items.length,0);
  await assert.rejects(command(deleted,edit));await assert.rejects(service.adminCreate(admin.token,fields));
  const audit=await db.collection(collections.audit).where('articleId','==',created.articleId).get();
  assert.equal(audit.size,deleted.version);assert.ok(audit.docs.some(x=>x.data().approvalMode==='admin-on-behalf'&&x.data().actorPersonId===admin.personId));assert.ok(audit.docs.every(x=>!Object.hasOwn(x.data(),'recordJson')&&typeof x.data().snapshotDigest==='string'&&typeof x.data().stateDigest==='string'));
  const revisions=await db.collection(collections.revisions).where('articleId','==',created.articleId).get();
  assert.ok(revisions.size<audit.size);assert.ok(revisions.docs.every(x=>typeof x.data().contentJson==='string'));
  const history=await service.adminHistory(admin.token,{articleId:created.articleId,limit:3,before:null});
  assert.equal(history.items.length,3);assert.equal(history.items[0].version,deleted.version);assert.ok(history.nextBefore);
  const older=await service.adminHistory(admin.token,{articleId:created.articleId,limit:3,before:history.nextBefore});
  assert.ok(older.items[0].version<history.items.at(-1).version);
  await assert.rejects(service.adminHistory(founder.token,{articleId:created.articleId,limit:3,before:null}));
  await assert.rejects(service.adminHistory(outside.token,{articleId:created.articleId,limit:3,before:null}));
  const second=await service.adminCreate(admin.token,{...fields,slug:'second-'+randomUUID()});
  const secondEdit=await command(second,edit),secondSubmit=await command(secondEdit,{action:'submit',confirmEvidence:true});
  const returned=await service.decide(founder.token,{articleId:second.articleId,expectedVersion:secondSubmit.version,decision:'return',note:'Revise examples'});assert.equal(returned.status,'changes-requested');
  assert.equal((await service.adminDetail(admin.token,second.articleId)).audit.at(-1).note,'Revise examples');
  // REST calls as authenticated clients must still be denied by existing Firestore rules.
  const url='http://127.0.0.1:8080/v1/projects/'+reviewProject+'/databases/(default)/documents/'+collections.articles+'/'+created.articleId;
  for(const principal of [admin,founder]){
   const headers={Authorization:'Bearer '+principal.token,'Content-Type':'application/json'};
   assert.equal((await fetch(url,{headers})).status,403);
   assert.equal((await fetch(url,{method:'PATCH',headers,body:JSON.stringify({fields:{status:{stringValue:'approved'}}})})).status,403);
  }
  if(process.env.EDX_BROWSER_TOOL_DIR)await verifyEditorialBrowser({service,admin,founder,d,e});
  await assert.rejects(service.importFoundationalDrafts(founder.token,{founderId:founder.personId,confirmImport:true}));
  await assert.rejects(service.importFoundationalDrafts(admin.token,{founderId:other.personId,confirmImport:true}));
  const imported=await service.importFoundationalDrafts(admin.token,{founderId:founder.personId,confirmImport:true});assert.equal(imported.imported,20);assert.equal(imported.skipped,0);
  const repeat=await service.importFoundationalDrafts(admin.token,{founderId:founder.personId,confirmImport:true});assert.equal(repeat.imported,0);assert.equal(repeat.skipped,20);
  assert.equal((await service.list(founder.token)).items.length,0);
  const all=await service.adminList(admin.token,{status:'draft',limit:20});assert.equal(all.items.length,20);
  const chosen=all.items[0],submittedDraft=await command(chosen,{action:'submit',confirmEvidence:true});assert.equal((await service.list(founder.token)).items.length,1);
  const approvedDraft=await service.decide(founder.token,{articleId:chosen.articleId,expectedVersion:submittedDraft.version,decision:'approve',confirmAttribution:true});
  const readyDraft=await command(approvedDraft,{action:'prepare-release'});const review=await service.publicationReview(admin.token);assert.equal(review.articleCount,1);assert.equal(review.routeCount,4);assert.equal(review.productionAuthorized,false);assert.equal(review.articles[0].articleId,chosen.articleId);
  await assert.rejects(service.publicationReview(founder.token));const readership=await service.readershipRehearsal(admin.token);assert.equal(readership.classification,'SYNTHETIC_REHEARSAL_ONLY');assert.equal(readership.rows.length,1);assert.equal(readership.rows[0].events.referenceOpenEvents,150);assert.equal(readership.rows[0].events.guidanceClickEvents,null);await assert.rejects(service.readershipRehearsal(founder.token));await command(readyDraft,{action:'delete',confirmDelete:true});assert.equal((await service.publicationReview(admin.token)).articleCount,0);
  await db.doc(collections.grants+'/'+founderGrantKey(admin.uid)).update({status:'revoked'});
  await assert.rejects(service.adminList(admin.token));await assert.rejects(command(returned,{action:'delete',confirmDelete:true}));
 }finally{await db.terminate();await deleteApp(app);}
});
