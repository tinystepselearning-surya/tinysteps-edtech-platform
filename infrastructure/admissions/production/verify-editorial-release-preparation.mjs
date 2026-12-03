// DAL L1-06: production integration preparation, NOT a live authority or deployment permit.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const json=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const manifest=json('./editorial-release-preparation.json');
const proposal=json('./editorial-indexes.proposed.json');
const readiness=json('../production-readiness.json');
const crosswalk=json('../../../docs/architecture/EDX_ADMISSIONS_A05_G1_OS_RECORD_CROSSWALK.json');
const institution=json('./institution-binding.proposed.json');
const publicHosting=json('../../../firebase.admissions-multibrand-public.json');
const ownerHosting=json('../../../firebase.admissions-owner-portal.json');
const rules=read('../firestore.rules'),session=read('../owner-portal/functions/owner-session.mjs'),ownerEntry=read('../owner-portal/functions/index.mjs');
const runtime=read('./editorial-firebase-runtime.mjs'),activation=read('./editorial-activation-contract.mjs'),contract=read('./editorial-production-contract.mjs'),browser=read('./editorial-browser-signin.mjs');
const editorial=read('../emulator/editorial-founder-service.mjs'),hold=read('../../../scripts/admissions-dal06-release.mjs'),builder=read('../../../scripts/build-admissions-hosting-release.mjs');
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const ids=['identity-scope','registry-binding','account-grants','runtime-iam','indexes','runtime-security','operations','hosting','approval-registry','explicit-release'];
const names={grants:'admissionsEditorialGrants',articles:'admissionsEditorialArticles',audit:'admissionsEditorialAudit',profiles:'admissionsEditorialFounderProfiles',slugs:'admissionsEditorialSlugs',revisions:'admissionsEditorialRevisions'};
const signatures=[
 [names.articles,['tenantId:ASCENDING','organisationId:ASCENDING','status:ASCENDING','articleId:ASCENDING']],
 [names.articles,['tenantId:ASCENDING','organisationId:ASCENDING','status:ASCENDING','assignedFounderId:ASCENDING','articleId:ASCENDING']],
 [names.audit,['tenantId:ASCENDING','organisationId:ASCENDING','articleId:ASCENDING','version:DESCENDING']],
 [names.profiles,['tenantId:ASCENDING','organisationId:ASCENDING','status:ASCENDING']]
];
export function evaluateEditorialRelease(m=manifest,indexes=proposal){
 assert.equal(m.version,1);assert.equal(m.status,'BLOCKED');assert.equal(m.productionAuthorized,false);assert.equal(m.automaticPromotion,false);
 assert.deepEqual(m.target,{...readiness.target,origin:'https://admissions.tinystepslearning.com'});
 assert.deepEqual(m.routes,{workspace:'/surya/blogs/',apiPrefix:'/surya/blogs/api/',existingOwnerSession:'/surya/api/session',active:false});
 assert.deepEqual(m.canonicalIdentity,{families:['TEN','ORG','PER','AUT','MEM','TMB','BPT'],ownerSessionConfersEditorialAuthority:false,institutionDelegationRequired:true});
 assert.ok(m.canonicalIdentity.families.every(code=>crosswalk.records.some(r=>r.code===code)));
 assert.deepEqual(m.proposedCollections,names);
 assert.deepEqual(m.proposedRuntime,{serviceAccount:'admissions-editorial@tiny-steps-admissions.iam.gserviceaccount.com',maxInstances:2,minInstances:0,timeoutSeconds:30,publicPublicationEnabled:false,provisioned:false});
 assert.deepEqual(m.gates.map(g=>g.id),ids);
 assert.ok(m.gates.every(g=>g.status==='held'&&g.evidenceRef===null&&typeof g.requiredEvidence==='string'&&g.requiredEvidence.length>0));
 assert.deepEqual(m.publication,{mode:'HOLD_NO_APPROVED_EDITORIAL_REGISTRY',liveWrites:false,liveArticleRoutes:false});
 assert.deepEqual(indexes.indexes.map(i=>{assert.equal(i.queryScope,'COLLECTION');return [i.collectionGroup,i.fields.map(f=>f.fieldPath+':'+f.order)];}),signatures);
 assert.deepEqual(indexes.fieldOverrides,[{collectionGroup:names.articles,fieldPath:'recordJson',indexes:[]},{collectionGroup:names.revisions,fieldPath:'contentJson',indexes:[]}]);
 const expectedRewrite={source:'/surya/api/session',function:{functionId:'admissionsOwnerSession',region:'asia-south1'}};
 for(const cfg of [publicHosting,ownerHosting]){
  assert.equal(cfg.hosting.site,'tiny-steps-admissions');
  assert.deepEqual(cfg.hosting.rewrites,[expectedRewrite],'Unexpected live rewrite: review separately');
  for(const source of ['/surya','/surya/**']){
   const headers=cfg.hosting.headers.find(h=>h.source===source)?.headers??[];
   assert.ok(headers.some(h=>h.key==='X-Robots-Tag'&&h.value.includes('noindex')));
   assert.ok(headers.some(h=>h.key==='Cache-Control'&&h.value==='no-store'));
  }
 }
 assert.match(rules,/allow read, write: if false;/);
 assert.match(session,/capabilities:\['owner-session'\],staffManagementEnabled:false/);
 assert.match(ownerEntry,/\{readOnly:true\}/);
 assert.match(editorial,/reviewProject='demo-edx-admissions-dal'/);
 assert.match(editorial,/projectId===reviewProject/);
 assert.match(runtime,/db\?\.projectId===reviewProject/);assert.match(runtime,/FIRESTORE_EMULATOR_HOST==='127\.0\.0\.1:8080'/);
 assert.match(contract,/verifyEditorialActivation\(activation,marker,now\)/);assert.match(contract,/minimumAuthTime/);assert.match(editorial,/credential\.sessionKey!==sessionKey/);
 assert.match(activation,/record\.publicPublicationEnabled===false/);assert.match(browser,/editorialWorkspaceEnabled=false/);
 assert.match(hold,/HOLD_NO_APPROVED_EDITORIAL_REGISTRY/);assert.match(builder,/assertEditorialHold\(out,/);
 // Preserve uncertainty, do not infer delegated authority from owner identity or source-only proposals.
 return {mode:'OFFLINE_EDITORIAL_PRODUCTION_PREPARATION',status:'BLOCKED',productionAuthorized:false,deployAuthorized:false,target:m.target,heldGates:ids,proposedIndexCount:indexes.indexes.length,proposedFieldExclusionCount:indexes.fieldOverrides.length,contractDigest:sha(m),indexProposalDigest:sha(indexes),academicAcceptance:{status:'BLOCKED_INDEPENDENT_FACULTY_REVIEW_REQUIRED',reviewerRegistryVerified:false,productionAuthorized:false},observedSource:{clientFirestoreDenied:true,ownerSessionReadOnly:true,editorialRuntimeEmulatorOnly:true,productionEditorialRewrite:false,publicationHold:true,institutionIdBound:typeof institution.institution.canonicalOrganisationId==='string',partnershipDelegationRecorded:institution.partnership.delegationApproved===true},liveCloudVerified:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const report=evaluateEditorialRelease();report.checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();report.tree=execFileSync('git',['rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim();
 mkdirSync('release-evidence',{recursive:true});writeFileSync('release-evidence/admissions-dal-production-preparation.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}
