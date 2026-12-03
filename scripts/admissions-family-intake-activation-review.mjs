// CF-R26 — read-only owner release preflight. Never changes Cloud Functions,
// IAM, TTL, Hosting, Firestore records, or activation flags. Evidence is not consent.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {familyNoticeVersion} from '../infrastructure/admissions/public-enquiry/functions/contract.mjs';
import {registeredAcademyEnquiryAppId,validRetentionDays,familyIntakeActivationApproved} from '../infrastructure/admissions/public-enquiry/functions/lifecycle.mjs';
import {verifyDisabledLiveRouting,disabledProduction} from './admissions-enquiry-routing-stage.mjs';
import {validateArtifact} from './search-release.mjs';
import {planFamilyIntakeBrowserPolicy} from '../packages/academy/site/online-enquiry-release-plan.mjs';
import {verifyFullFamilyReview,verifyProviderStage,validateLiveProviderEvidence} from './full-family-intake-readiness.mjs';
const project='tiny-steps-admissions',region='asia-south1',maxAgeMs=24*3600000;
const sha=x=>createHash('sha256').update(x).digest('hex');
const exact=(o,keys)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
export function validateFamilyReleaseApprovals(approval,sourceHead){
 const keys=['sourceHead','noticeVersion','retentionDays','privacyApprovalReference','familyConsentVerificationReference','trustedIngressReviewReference','operatorAccessReviewReference','rollbackReviewReference'];
 assert.ok(exact(approval,keys),'Exact owner review required');assert.match(sourceHead,/^[0-9a-f]{40}$/);assert.equal(approval.sourceHead,sourceHead);assert.equal(approval.noticeVersion,familyNoticeVersion);assert.ok(validRetentionDays(approval.retentionDays));
 for(const k of keys.slice(3)){assert.equal(typeof approval[k],'string');assert.match(approval[k],/^[A-Za-z0-9][A-Za-z0-9 ._:/-]{5,159}$/);assert.doesNotMatch(approval[k],/^(?:pending|todo|none|unknown|placeholder|sample|test|synthetic|not approved)(?:\b|$)/i,'Unresolved owner review: '+k);}
 return {noticeVersion:approval.noticeVersion,retentionDays:approval.retentionDays,ownerReviewReferencesPresent:true};
}
export function verifyFamilyTtlPolicies(fields){
 assert.ok(Array.isArray(fields),'Firestore TTL fields required');
 for(const group of ['publicEnquiryRateLimits','publicEnquiries']){
  const name='projects/'+project+'/databases/(default)/collectionGroups/'+group+'/fields/expiresAt',matches=fields.filter(f=>f.name===name);assert.equal(matches.length,1,'Exact TTL field missing: '+group);
  assert.equal(matches[0].ttlConfig?.state,'ACTIVE','TTL not ACTIVE: '+group);assert.ok(matches[0].ttlConfig.expirationOffset===undefined||matches[0].ttlConfig.expirationOffset==='0s','Unexpected TTL offset');
 }
 return true;
}
export function validateProviderProbe(probe,{sourceHead,providerCsp,now}){
 assert.ok(Number.isSafeInteger(now));assert.equal(probe?.mode,'OWNER_LOCAL_PROVIDER_CSP_PROBE');assert.equal(probe.sourceHead,sourceHead);assert.equal(probe.providerCspSha256,sha(providerCsp));
 const verified=Date.parse(probe.verifiedAt);assert.ok(Number.isFinite(verified)&&verified<=now&&now-verified<=maxAgeMs,'Fresh CSP probe required');
 for(const key of ['realLimitedUseTokenAcquired','browserCorsVerified','localEnforcedCspVerified'])assert.equal(probe[key],true,key);
 for(const key of ['liveHostingCspVerified','publicIntakeEnabled','trustedIngressVerified'])assert.equal(probe[key],false,key);
 assert.equal(probe.customerRecordsCreated,0);return true;
}
export function assertDisabledFamilyFunction(f){
 assert.equal(f?.name,'projects/'+project+'/locations/'+region+'/functions/admissionsPublicEnquiry');assert.equal(f.state,'ACTIVE');assert.equal(f.environment,'GEN_2');assert.equal(f.serviceConfig?.serviceAccountEmail,'admissions-public-enquiry@tiny-steps-admissions.iam.gserviceaccount.com');
 const env=f.serviceConfig.environmentVariables;
 assert.equal(env?.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED,'false');assert.equal(env.ADMISSIONS_PUBLIC_ENQUIRY_INGRESS_VERIFIED,'false');assert.equal(env.ADMISSIONS_ACADEMY_APP_CHECK_APP_ID,registeredAcademyEnquiryAppId);
 assert.ok(f.serviceConfig.secretEnvironmentVariables?.some(s=>s.key==='ADMISSIONS_PUBLIC_ENQUIRY_RATE_SECRET'&&s.secret==='ADMISSIONS_PUBLIC_ENQUIRY_RATE_SECRET'),'Rate secret binding unavailable');
 assert.ok(f.serviceConfig.revision&&typeof f.serviceConfig.revision==='string','Cloud Function revision unavailable');
 return {revision:f.serviceConfig.revision,uri:f.serviceConfig.uri};
}
export function planFamilyActivation({approval,sourceHead,providerCsp,probe,fields,functionDescription,routing,now,fullStage=null}){
 const policy=validateFamilyReleaseApprovals(approval,sourceHead);verifyFamilyTtlPolicies(fields);const deployment=assertDisabledFamilyFunction(functionDescription);
 if(fullStage)validateLiveProviderEvidence(probe,{...fullStage,sourceHead,providerCsp,now,functionRevision:deployment.revision});
 else validateProviderProbe(probe,{sourceHead,providerCsp,now});
 assert.equal(routing?.mode,'OWNER_RUN_DISABLED_ROUTING_VERIFICATION');
 for(const key of ['exactRewriteVerified','corsVerified','slashAliasDenied','nearPathDenied','queryTargetDenied'])assert.equal(routing[key],true,key);
 assert.equal(routing.publicIntakeEnabled,false);assert.equal(routing.customerRecordsCreated,0);
 // This is an expected configuration for a later explicit activation decision,
 // not a command or approval. Default and staging must remain disabled.
 const expectedActivationEnvironment={ADMISSIONS_PUBLIC_ENQUIRY_ENABLED:'true',ADMISSIONS_PUBLIC_ENQUIRY_INGRESS_VERIFIED:'true',ADMISSIONS_ACADEMY_APP_CHECK_APP_ID:registeredAcademyEnquiryAppId,ADMISSIONS_PUBLIC_ENQUIRY_FAMILY_CONSENT_VERIFIED:'true',ADMISSIONS_PUBLIC_ENQUIRY_PRIVACY_APPROVED:'true',ADMISSIONS_PUBLIC_ENQUIRY_CUSTOMER_TTL_VERIFIED:'true',ADMISSIONS_PUBLIC_ENQUIRY_APPROVED_NOTICE_VERSION:policy.noticeVersion,ADMISSIONS_PUBLIC_ENQUIRY_RETENTION_DAYS:String(policy.retentionDays)};
 const stagingEnvironment={...expectedActivationEnvironment,ADMISSIONS_PUBLIC_ENQUIRY_ENABLED:'false',ADMISSIONS_PUBLIC_ENQUIRY_INGRESS_VERIFIED:'false',ADMISSIONS_PUBLIC_ENQUIRY_FAMILY_CONSENT_VERIFIED:'false'};
 assert.equal(familyIntakeActivationApproved(stagingEnvironment,{noticeVersion:policy.noticeVersion,retentionDays:policy.retentionDays,production:true}),false);
 return {mode:'OWNER_FAMILY_ACTIVATION_PREFLIGHT_ONLY',sourceHead,verifiedAt:new Date(now).toISOString(),functionRevision:deployment.revision,providerCspSha256:sha(providerCsp),retentionDays:policy.retentionDays,noticeVersion:policy.noticeVersion,ownerReviewReferencesPresent:true,ownerReviewsIndependentlyVerified:false,localProviderCspVerified:!fullStage,liveExactRoutingVerified:true,customerTtlActive:true,rateTtlActive:true,publicIntakeEnabled:false,liveHostingCspVerified:!!fullStage,trustedIngressIndependentlyVerified:false,deployAuthorized:false,activationAuthorized:false,customerRecordsCreated:0,stagingEnvironment,expectedActivationEnvironment,rollbackEnvironment:{ADMISSIONS_PUBLIC_ENQUIRY_ENABLED:'false',ADMISSIONS_PUBLIC_ENQUIRY_INGRESS_VERIFIED:'false'},remaining:['independently validate referenced family consent, privacy, effective ingress and operator access reviews',...(fullStage?['publish exact full-learning family form only after explicit approval and verify combined browser journey']:['verify staged Academy Hosting CSP using real browser and exact artifact']),'explicit owner activation decision and controlled production acceptance','rollback on any failed acceptance check']};
}
const json=p=>JSON.parse(readFileSync(p,'utf8'));
function cloud(args){return JSON.parse(execFileSync('gcloud',[...args,'--project='+project,'--billing-project='+project,'--format=json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:45000}));}
async function main(){
 assert.equal(process.argv.length,4);assert.ok(['--review-disabled-release','--review-full-disabled-release'].includes(process.argv[2]));const full=process.argv[2]==='--review-full-disabled-release';assert.ok(!process.env.CI&&!process.env.GITHUB_ACTIONS&&!process.env.FIRESTORE_EMULATOR_HOST&&!process.env.FUNCTIONS_EMULATOR,'Owner workstation only');
 const approval=json(resolve(process.argv[3])),head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();validateFamilyReleaseApprovals(approval,head);
 const out=resolve(full?'release-evidence/academy-full-family-intake-release-review':'release-evidence/academy-family-intake-release-review');
 let config,providerCsp,fullStage=null,probe;
 if(full){
  const reviewed=verifyFullFamilyReview({head});
  ({config,providerCsp}=reviewed);
  const stage=verifyProviderStage(reviewed);
  fullStage={stageManifestSha256:stage.manifestSha256,familyManifestSha256:reviewed.familyManifestSha256};
  probe=json(join(stage.dir,'live-provider-csp.json'));
 }else{
  const normal=json('release-evidence/academy-unified-public/firebase.unified-public.json'),admissions=json('firebase.admissions-multibrand-public.json');
  ({config,providerCsp}=planFamilyIntakeBrowserPolicy(normal,admissions));const manifest=json(join(out,'manifest.json'));
  assert.equal(manifest.sourceHead,head);assert.equal(manifest.mode,'FAMILY_INTAKE_RELEASE_REVIEW_NO_DEPLOYMENT');assert.deepEqual(json(join(out,'firebase.family-intake.review.json')),config);validateArtifact('academy',join(out,'site'),manifest,config);
  probe=json(join(out,'local-provider-csp.json'));validateProviderProbe(probe,{sourceHead:head,providerCsp,now:Date.now()});
 }
 disabledProduction();const f=cloud(['functions','describe','admissionsPublicEnquiry','--gen2','--region='+region]);assertDisabledFamilyFunction(f);
 const fields=['publicEnquiryRateLimits','publicEnquiries'].flatMap(group=>cloud(['firestore','fields','ttls','list','--collection-group='+group,'--database=(default)']));verifyFamilyTtlPolicies(fields);
 const routing=await verifyDisabledLiveRouting();const after=cloud(['functions','describe','admissionsPublicEnquiry','--gen2','--region='+region]);assert.deepEqual(assertDisabledFamilyFunction(after),assertDisabledFamilyFunction(f));
 const report=planFamilyActivation({approval,sourceHead:head,providerCsp,probe,fields,functionDescription:after,routing,now:Date.now(),fullStage});
 writeFileSync(join(out,'activation-preflight.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({mode:report.mode,sourceHead:head,localProviderCspVerified:report.localProviderCspVerified,liveHostingCspVerified:report.liveHostingCspVerified,liveExactRoutingVerified:true,customerTtlActive:true,rateTtlActive:true,publicIntakeEnabled:false,activationAuthorized:false}));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){try{await main();}catch{console.error('Activation preflight stopped. No cloud mutation or intake activation performed. Check review references, exact artifacts, CSP probe, disabled function, TTL and routing.');process.exitCode=1;}}
