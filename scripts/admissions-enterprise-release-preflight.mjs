// W07.9C.6 — offline release preflight. No Firebase CLI, network, deployment or credential access.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,writeFileSync,lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const root=new URL('../',import.meta.url);
const digest=b=>createHash('sha256').update(b).digest('hex');
const json=u=>JSON.parse(readFileSync(u,'utf8'));
const equal=(x,y,label)=>assert.deepEqual(x,y,label);
export function verifyReleasePolicy(p,review,owner,readiness){
 equal(p.status,'BLOCKED');equal(p.productionAuthorized,false);equal(p.cloudDeploymentAuthorized,false);
 equal(p.production.project,readiness.target.projectId);equal(p.production.region,readiness.target.region);equal(readiness.productionAuthorized,false);equal(readiness.status,'BLOCKED');
 equal(p.production.site,'tiny-steps-admissions');equal(p.production.runtimeIdentityVerified,false);
 equal(Object.keys(review),['hosting']);
 const h=review.hosting;equal(h.site,'tiny-steps-admissions-preview');equal(h.site,p.publicReview.site);
 equal(p.publicReview.project,p.production.project);equal(p.publicReview.origin,'https://'+h.site+'.web.app');
 equal(h.public,'release-evidence/admissions-multibrand/review-site');equal(h.trailingSlash,true);
 equal(Object.keys(h).sort(),['headers','ignore','public','site','trailingSlash'].sort());
 equal(h.headers.length,1);equal(h.headers[0].source,'**');
 const headers=Object.fromEntries(h.headers[0].headers.map(x=>[x.key,x.value]));
 equal(Object.keys(headers).length,h.headers[0].headers.length);
 equal(headers['Cache-Control'],'no-store');assert.match(headers['X-Robots-Tag'],/noindex/);
 const csp=headers['Content-Security-Policy'];assert.match(csp,/connect-src 'none'(?:;|$)/);assert.match(csp,/form-action 'none'(?:;|$)/);assert.match(csp,/script-src 'self'(?:;|$)/);assert.match(csp,/frame-ancestors 'none'(?:;|$)/);
 equal(owner.hosting.site,p.production.site);assert.notEqual(h.site,owner.hosting.site);
 equal(owner.hosting.rewrites,[{source:'/surya/api/session',function:{functionId:p.production.existingOwnerFunction,region:p.production.region}}]);
 equal(owner.functions.length,1);equal(owner.functions[0].source,'infrastructure/admissions/owner-portal/functions');equal(owner.functions[0].codebase,'admissions-owner');
 const oldRoot=owner.hosting.headers.find(x=>x.source==='/').headers.find(x=>x.key==='Content-Security-Policy').value;
 assert.match(oldRoot,/script-src 'none'/,'Owner configuration drift; review architecture again');
 equal(p.publicReview.deploymentAuthorized,false);equal(p.publicReview.adminIncluded,false);equal(p.publicReview.searchIndexing,false);
 for(const key of ['project','site','origin'])equal(p.enterpriseReview[key],null);
 equal(p.enterpriseReview.deploymentAuthorized,false);equal(p.enterpriseReview.emulatorCodeDeployable,false);equal(p.enterpriseReview.productionDataAllowed,false);
 equal(p.session.localStoreDeployable,false);equal(p.session.productionImplementationApproved,false);equal(p.session.hostingForwardedCookie,'__session');equal(p.session.secureCookieRequired,true);equal(p.session.csrfProtectionRequired,true);equal(p.session.distributedRevocationRequired,true);
 equal(p.credentials.prCiCloudAccess,false);equal(p.credentials.identityProvisioningAuthorized,false);equal(p.credentials.keylessPreferred,true);equal(p.credentials.githubActionsEnvironmentApprovalRequired,true);equal(p.credentials.runtimeAndDeployerSeparate,true);
 assert.ok(p.gates.length>=9);
}
export function verifyIntegrationEvidence({manifest,integration,security,configuration,proposal,crm,pin,head}){
 for(const x of [manifest,integration,security,configuration,proposal,crm])equal(x.productionAuthorized,false);
 equal(manifest.commit,head);equal(manifest.mode,'PERMANENT_PUBLIC_REVIEW_ONLY');equal(manifest.project,'tiny-steps-admissions');equal(manifest.site,'tiny-steps-admissions-preview');equal(manifest.adminIncluded,false);equal(manifest.searchIndexing,false);equal(manifest.routes.length,pin.publicRoutes);equal(manifest.entries.length,44);
 for(const x of [integration,security]){equal(x.publicCommit,head);equal(x.adminCommit,pin.adminRef);equal(x.mode,'EMULATOR_ONLY');equal(x.publicationEnabled,false);}
 const central=crm.centralOnlineIntakeReview;equal(central.mode,'EMULATOR_ONLY');equal(central.channel,'online');for(const k of ['academyOriginFixture','centralAdmissionsCrmVerified','operatorAuthorityRequired','exactRetryVerified','physicalScopeDenied','unmappedPreferencesHeld'])equal(central[k],true);for(const k of ['contactVerified','consentVerified','marketingAuthorized','publicIntakeEnabled','productionAuthorized'])equal(central[k],false);
 const persisted=crm.persistedOnlineIntakeReview;equal(persisted.mode,'EMULATOR_ONLY');equal(persisted.productionIntakeTransactionVerified,true);equal(persisted.productionQualificationTransactionVerified,true);equal(persisted.productionCaseTransactionVerified,true);equal(persisted.adminWorkflowTransactionVerified,true);equal(persisted.adminDashboardQueriesVerified,true);equal(persisted.physicalProductionTransactionVerified,true);equal(persisted.transactionLocalReadReuseVerified,true);for(const k of ['persistedSourceRead','sourceFingerprintVerified','alteredSourceDenied','exactSelectedProgrammePreserved','sourceReplayRebuilt','duplicateSubmissionDenied','conflictingReplayDenied','expiredAndUnmappedHeld','operatorAuthorityRequired','foreignRecordReadDenied'])equal(persisted[k],true);for(const k of ['rawContactCopied','sourceMarkedDelivered','productionAuthorized'])equal(persisted[k],false);
 equal(crm.mode,'EMULATOR_ONLY');equal(crm.publicCommit,head);equal(crm.adminCommit,pin.adminRef);equal(crm.protectedOperations,26);equal(crm.publicIntakeEnabled,false);equal(crm.realContactData,false);equal(crm.communicationsEnabled,false);equal(crm.intakeReview.mode,'EMULATOR_ONLY');for(const k of ['reviewQueueVerified','operatorAuthorityRequired','exactRetryVerified','duplicateRequiresExplicitLink','unmappedPreferencesHeld'])equal(crm.intakeReview[k],true);for(const k of ['contactVerified','consentVerified','marketingAuthorized','publicIntakeEnabled','productionAuthorized'])equal(crm.intakeReview[k],false);equal(crm.lifecycle.map(x=>x.channel).sort(),['online','physical']);for(const c of crm.lifecycle){equal(c.readiness,'review-held');equal(c.applicationSubmitted,false);equal(c.seatsReserved,false);equal(c.crossScopeDenied,true);equal(c.recordDetailVerified,true);equal(c.existingCaseLookupVerified,true);equal(c.eligibilityRevisionFenceVerified,true);equal(c.taskCursorBindingVerified,true);equal(c.leadQueueFilterVerified,true);equal(c.leadInterestFilterVerified,true);equal(c.repeatInquiryCountVerified,true);equal(c.scopedFollowupQueueVerified,true);equal(c.counsellorAllocationFilterVerified,true);equal(c.heldApplicationDraftVerified,true);equal(c.applicationInformationReviewVerified,true);equal(c.applicationRevisionHistoryVerified,true);equal(c.applicationWithdrawalVerified,true);for(const k of ['taskRescheduleVerified','staleTaskRevisionDenied','openTaskTransitionGuards','pageTaskProjectionVerified'])equal(c[k],true);}
 for(const k of ['pageOnly','leadAgeOrdering','caseWorkload','taskDueBuckets'])equal(crm.operationsInsights[k],true);equal(crm.operationsInsights.additionalUiApiRequests,0);equal(crm.operationsInsights.realCounsellorDelegation,false);assert.ok(integration.observations.every(x=>x.operationsInsights===true&&x.operationsCentre===true&&x.operationsFloor===true&&x.recordActivity===true&&x.founderComparison===true&&x.scopedReviewReport===true&&x.crmTabs===9));equal(crm.operationsCentre.pageOnly,true);equal(crm.operationsCentre.boundedSnapshotReads,3);equal(crm.operationsCentre.backgroundPolling,false);equal(crm.operationsCentre.illustrativeMotion,true);equal(crm.operationsCentre.communicationFeedConnected,false);equal(crm.operationsCentre.operationsFloor,true);equal(crm.operationsCentre.recordActivity,true);equal(crm.operationsCentre.activityFilterAdditionalRequests,0);equal(crm.operationsCentre.onDemandComparisonReads,3);equal(crm.operationsCentre.founderSignalsPageOnly,true);equal(crm.operationsCentre.autonomousAgentsConnected,false);equal(crm.operationsCentre.confirmedAdmissionMetrics,false);equal(crm.operationsCentre.scopedReviewReport,true);equal(crm.operationsCentre.reportPageCapPerFamily,3);equal(crm.operationsCentre.reportAtomicSnapshot,false);equal(crm.operationsCentre.reportCoverageVerified,false);equal(crm.operationsCentre.reportProductionAuthorized,false);
 equal(integration.publicRoutes,pin.publicRoutes);equal(integration.adminPages,pin.adminPages);
 for(const k of ['actualDemoAuthentication','unifiedLocalSession','canonicalRevocationDenied','scopedRevocationVerified','configurationConnectivity','intakeConnectivity','crossChannelDependenciesDenied','unauthenticatedAndCrossOriginDenied','publicPostDenied','protectedCrmIntegrated','syntheticIntakeReviewVerified','publicCrmIntakeAbsent','productionSessionAbsent'])equal(integration[k],true,k);
 equal(security.publicFilesVerified,manifest.entries.length);equal(security.probes.length,integration.routeSecurityProbes);assert.ok(security.probes.length>=39);equal(security.scopedRevocationVerified,true);
 assert.equal(new Set(security.probes.map(x=>x.name)).size,security.probes.length);
 equal(configuration.publicationEnabled,false);equal(configuration.financialWrites,false);
 equal(configuration.combinations.length,42);assert.ok(configuration.combinations.every(c=>c.publication==='BLOCKED'&&c.offeringId===null));
 equal(configuration.fees.approved,false);equal(configuration.intake.admissionsOpen,false);
 equal(configuration.scopedInspection.map(x=>x.channel).sort(),['online','physical']);
 for(const s of configuration.scopedInspection){equal(s.unresolvedReferences,[]);equal(s.canonicalPublicationAuthorized,false);equal(s.linkedOfferingsInWindow,1);equal(s.counts.intake.returned,1);equal(s.counts.offer.returned,1);}
 equal(proposal.environment,'OFFLINE_REVIEW_ONLY');equal(proposal.publicCommit,head);equal(proposal.adminCommit,pin.adminRef);equal(proposal.snapshotHash,configuration.contentHash);equal(proposal.evidenceHash,digest(JSON.stringify(configuration)));
 // Recompute snapshot digest rather than accept its self-reported hash.
 const {contentHash,scopedInspection,financialWrites,...snapshot}=configuration;
 equal(digest(JSON.stringify(snapshot)),contentHash);
}
export function assertNoCredentialMaterial(path,bytes){
 if(!/\.(?:html|js|css|svg|json|txt|mjs|ya?ml)$/i.test(path))return;
 const t=bytes.toString('utf8');
 // Narrow high-confidence patterns only. Never print matching secret values.
 assert.ok(!/-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----|"type"\s*:\s*"service_account"|github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{30,}/.test(t),'Credential material suspected in '+path);
}
export function inspectPublicPackage(dir,manifest){
 function walk(base,prefix=''){
  return readdirSync(base,{withFileTypes:true}).flatMap(e=>{
   const path=prefix+e.name;assert.ok(!e.isSymbolicLink(),'Symlink: '+path);
   if(e.isDirectory())return walk(new URL(e.name+'/',base),path+'/');
   assert.ok(e.isFile(),'Not a regular file: '+path);return [path];
  });
 }
 const actual=walk(dir).sort(),expected=manifest.entries.map(x=>x.path).sort();
 equal(actual,expected,'Public file inventory mismatch');assert.equal(new Set(expected).size,expected.length);
 const routes=new Set(manifest.routes.map(p=>p.slice(1)+'index.html'));
 const allow=p=>routes.has(p)||['robots.txt','404.html','assets/tiny-steps-icon.svg','assets/sri-raama-logo.jpg','assets/founder-vijay-vardhan.webp','assets/academic-director-hari-prasad.webp','assets/founder-vijay-vardhan.jpeg','assets/space-grotesk.ttf','assets/manrope.ttf','assets/space-grotesk-OFL.txt','assets/manrope-OFL.txt','assets/site.css'].includes(p)||/^assets\/index-[A-Za-z0-9_-]+\.(css|js)$/.test(p)||/^images\/homepage\/(?:academy|admissions|english|hero-master|hero-mobile)\.webp$/.test(p);
 for(const f of manifest.entries){
  assert.ok(allow(f.path),'Non-public file: '+f.path);assert.ok(!f.path.includes('..')&&!f.path.startsWith('/'));
  const u=new URL(f.path,dir);assert.ok(lstatSync(u).isFile());const b=readFileSync(u);equal(b.length,f.bytes);equal(digest(b),f.sha256);assertNoCredentialMaterial(f.path,b);
  if(routes.has(f.path)){assert.match(b.toString('utf8'),/name="robots" content="noindex,/);assert.doesNotMatch(b.toString('utf8'),/rel="canonical"|application\/ld\+json/);}
 }
 equal(manifest.totalBytes,manifest.entries.reduce((sum,x)=>sum+x.bytes,0));
 return {files:actual.length,bytes:manifest.totalBytes,credentialPatternScan:'PASS_NARROW_ARTIFACT_ONLY'};
}
export function assertDeployAllowed(){throw Error('Cloud deployment not authorised; offline preflight only');}
export function runPreflight(){
 const policy=json(new URL('infrastructure/admissions/w079c-release-policy.json',root));
 const read=p=>json(new URL(p,root));
 const review=read(policy.publicReview.config),owner=read('firebase.admissions-owner-portal.json'),readiness=read('infrastructure/admissions/production-readiness.json');
 verifyReleasePolicy(policy,review,owner,readiness);
 const evidence=new URL('release-evidence/admissions-multibrand/',root),e=p=>json(new URL(p,evidence));
 const manifest=e('permanent-review-manifest.json'),integration=e('enterprise-integration.json'),security=e('enterprise-security-acceptance.json'),configuration=e('configuration-reconciliation.json'),proposal=e('publication-review-proposal.json'),crm=e('crm-integration.json'),pin=read('infrastructure/admissions/w079c-integration-pin.json');
 const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 verifyIntegrationEvidence({manifest,integration,security,configuration,proposal,crm,pin,head});
 const packageResult=inspectPublicPackage(new URL('review-site/',evidence),manifest);
 const sourcePaths=['firebase.admissions.json','firebase.admissions-public.json','firebase.admissions-multibrand-preview.json','firebase.admissions-permanent-review.json','firebase.admissions-owner-portal.json','firebase.admissions-security-review.json','firebase.admissions-emulator-review.json','infrastructure/admissions/production-readiness.json','infrastructure/admissions/firestore.rules','infrastructure/admissions/w079c-release-policy.json',...['index.mjs','owner-session.mjs','package.json','package-lock.json'].map(x=>'infrastructure/admissions/owner-portal/functions/'+x),...['index.html','portal.css','portal.js'].map(x=>'infrastructure/admissions/owner-portal/web/'+x)];
 const sources=sourcePaths.map(path=>{const b=readFileSync(new URL(path,root));assertNoCredentialMaterial(path,b);return {path,sha256:digest(b)};});
 const entry=readFileSync(new URL('infrastructure/admissions/owner-portal/functions/index.mjs',root),'utf8');
 assert.ok(entry.includes("serviceAccount:'"+policy.production.proposedRuntimeIdentity+"'"));
 assert.match(entry,/maxInstances:2,minInstances:0,timeoutSeconds:15/);
 assert.match(entry,/verifyIdToken\(t,true\)/);
 assert.match(entry,/readOnly:true/);
 const report={mode:'OFFLINE_RELEASE_PREFLIGHT',publicCommit:head,adminCommit:pin.adminRef,productionAuthorized:false,cloudDeploymentAuthorized:false,publicReviewPackage:packageResult,securityProbes:security.probes.length,sourceFingerprints:sources,policy,ciConclusion:'NOT_ATTESTED_BY_LOCAL_PREFLIGHT',rollback:{hostingPreviousVersion:null,backendPreviousRevision:null,rehearsed:false},limitations:['No cloud project/site inventory or live IAM verification','No repository-wide or history secret scan','No production session adapter, CRM or publication authority','No deployed HTTPS verification or rollback rehearsal']};
 writeFileSync(new URL('enterprise-release-preflight.json',evidence),JSON.stringify(report,null,2)+'\n');
 console.log('W07.9C.6 preflight '+JSON.stringify({publicFiles:packageResult.files,bytes:packageResult.bytes,securityProbes:security.probes.length,sourceFingerprints:sources.length,cloudDeploymentAuthorized:false}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)runPreflight();
