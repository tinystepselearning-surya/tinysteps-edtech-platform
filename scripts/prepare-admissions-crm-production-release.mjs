// Production-target candidate. Offline assembly only; does not authorize or deploy.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,cpSync,mkdirSync,rmSync,readdirSync,lstatSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {validateArtifact} from './search-release.mjs';
import {productionCrmRoutes} from '../infrastructure/admissions/owner-portal/functions/crm-production-http.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),base=resolve(root,'release-evidence/admissions-hosting-release'),out=resolve(root,'release-evidence/admissions-crm-production'),site=resolve(out,'site');
const json=p=>JSON.parse(readFileSync(p,'utf8')),write=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const prior=json(resolve(base,'manifest.json')),runtime=json(resolve(out,'runtime-manifest.json'));
const original=json(resolve(root,'firebase.admissions-multibrand-public.json')),owner=json(resolve(root,'firebase.admissions-owner-portal.json'));
assert.equal(prior.sourceHead,head);assert.equal(runtime.sourceHead,head);assert.equal(runtime.cloudDeploymentAuthorized,false);
assert.equal(original.hosting.site,'tiny-steps-admissions');assert.deepEqual(original.hosting.rewrites,owner.hosting.rewrites);
assert.equal(runtime.functionId,'admissionsCrm');assert.equal(runtime.project,'tiny-steps-admissions');
for(const f of runtime.files)assert.equal(sha(resolve(out,'functions',f.path)),f.sha256);
const previous=validateArtifact('admissions',resolve(base,'site'),prior,original);
rmSync(site,{recursive:true,force:true});cpSync(resolve(base,'site'),site,{recursive:true});
const crm=resolve(site,'surya/crm');mkdirSync(crm,{recursive:true});
for(const name of ['index.html','crm.css','crm.js'])cpSync(resolve(root,'infrastructure/admissions/owner-portal/crm',name),resolve(crm,name),{errorOnExist:true,force:false});
execFileSync(process.execPath,['--check',resolve(crm,'crm.js')],{stdio:'inherit'});
const portalPath=resolve(site,'surya/index.html'),portal=readFileSync(portalPath,'utf8'),anchor='<h2>Admissions enquiries</h2><p>Not yet available in this release.</p>';
assert.equal(portal.split(anchor).length,2);writeFileSync(portalPath,portal.replace(anchor,'<h2>Admissions enquiries</h2><p><a href="/surya/crm/">Open admissions CRM</a></p>'));
assert.match(readFileSync(resolve(crm,'index.html'),'utf8'),/noindex,nofollow,noarchive/);
function walk(dir){return readdirSync(dir).flatMap(n=>{const p=resolve(dir,n),s=lstatSync(p);assert.ok(!s.isSymbolicLink());return s.isDirectory()?walk(p):[relative(site,p)];});}
const files=walk(site).sort().map(path=>({path,sha256:sha(resolve(site,path))}));
const additions=['surya/crm/index.html','surya/crm/crm.css','surya/crm/crm.js'];
assert.deepEqual(files.map(x=>x.path),[...prior.files.map(x=>x.path),...additions].sort());
for(const f of prior.files)if(f.path!=='surya/index.html')assert.equal(sha(resolve(site,f.path)),f.sha256,'Existing Hosting bytes changed: '+f.path);
const config={hosting:{...original.hosting,public:'site',rewrites:[...original.hosting.rewrites,...productionCrmRoutes.map(source=>({source,function:{functionId:'admissionsCrm',region:'asia-south1'}}))]},functions:owner.functions.map(f=>({...f,source:'functions'}))};
assert.equal(config.functions.length,1);assert.equal(config.functions[0].codebase,'admissions-owner');
assert.equal(config.hosting.rewrites.length,1+productionCrmRoutes.length);
const manifest={...prior,mode:'PRODUCTION_CRM_CANDIDATE_ONLY',adminFiles:[...prior.adminFiles,...additions],existingRewrite:config.hosting.rewrites,files,productionAuthorized:false,enterprisePublicationAuthorized:false,deployAuthorized:false,cloudDeploymentAuthorized:false};
const search=validateArtifact('admissions',site,manifest,config);
assert.deepEqual(search.urls,previous.urls);assert.equal(search.sitemapHash,previous.sitemapHash);assert.equal(search.robotsHash,previous.robotsHash);
write(resolve(out,'hosting-manifest.json'),manifest);
write(resolve(out,'search-report.json'),search);
// Proposal is intentionally not firebase.json and contains no activation settings.
// No automatic index changes; these shapes require approval against live indexes.
const idx=(collectionGroup,fields)=>({collectionGroup,queryScope:'COLLECTION',fields:fields.map(([fieldPath,order])=>({fieldPath,order}))});
const asc='ASCENDING',desc='DESCENDING';
write(resolve(out,'index-proposal.json'),{status:'PROPOSED_NOT_DEPLOYABLE',indexes:[
 idx('leads',[['scopeKey',asc],['lastInquiryAt',desc]]),
 idx('leads',[['scopeKey',asc],['status',asc],['lastInquiryAt',desc]]),
 idx('leads',[['scopeKey',asc],['workflow.bucket',asc],['workflow.nextFollowUpAt',asc]]),
 idx('publicEnquiries',[['origin',asc],['version',asc],['state',asc],['receivedAt',desc]]),
 idx('auditLogs',[['tenantId',asc],['entityReference',asc],['occurredAt',desc]])
],fieldOverrides:[]});
// TTL is eventual; source and every CRM descendant have independent expiry.
 // Use a CRM-specific field on shared auditLogs so existing audit events are unaffected.
 write(resolve(out,'retention-proposal.json'),{status:'PROPOSED_NOT_DEPLOYABLE',policies:[
 ...['publicEnquiries','publicEnquiryRateLimits','leads','inquiries','admissionCases'].map(collectionGroup=>({collectionGroup,field:'expiresAt'})),
 {collectionGroup:'auditLogs',field:'crmExpiresAt'}
 ],sourceExpiryInherited:true,sharedAuditEventsWithoutCrmExpiryUnaffected:true,requiresCollectionGroupImpactReview:true});
 write(resolve(out,'firebase-config-proposal.json'),config);
write(resolve(out,'release-review.json'),{mode:'BUILD_ONLY',sourceHead:head,targetProject:'tiny-steps-admissions',targetUrl:'https://admissions.tinystepslearning.com/surya/crm/',productionAuthorized:false,deployAuthorized:false,publicSearchPreserved:true,functionsPackaged:true,hostingPackaged:true,existingOwnerFunctionPreserved:true,adminOnly:true,physicalAdminIntakeCandidate:true,physicalPublicWebSubmission:false,required:['exact-head CI acceptance','approved canonical registry and current scope binding','approved contact access and retention','provisioned runtime identity and secret access','live index and TTL verification','explicit activation and live acceptance']});
console.log('Production-target CRM Hosting and Functions candidate assembled; public search bytes preserved. No deployment or live authority.');
