// Build-only production-target CRM function package. No Firebase CLI, cloud calls or deployment config.
import assert from 'node:assert/strict';
import {cpSync,existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(root,'release-evidence/admissions-crm-production'),target=resolve(out,'functions');
const owner=resolve(root,'infrastructure/admissions/owner-portal/functions'),intake=resolve(root,'infrastructure/admissions/public-enquiry/functions');
const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();assert.match(head,/^[a-f0-9]{40}$/);
assert.equal(JSON.parse(readFileSync(resolve(owner,'package.json'),'utf8')).main,'index.mjs');
rmSync(out,{recursive:true,force:true});mkdirSync(target,{recursive:true});
const files=[];
const digest=b=>createHash('sha256').update(b).digest('hex');
function copy(source,destination){
 const dest=resolve(target,destination);mkdirSync(dirname(dest),{recursive:true});cpSync(source,dest,{errorOnExist:true,force:false});
 const bytes=readFileSync(dest);assert.equal(digest(bytes),digest(readFileSync(source)));
 files.push({path:destination,sha256:digest(bytes),bytes:bytes.length});
}
for(const name of ['package.json','package-lock.json','owner-session.mjs','crm-production-http.mjs','crm-production-runtime.mjs'])copy(resolve(owner,name),name);
copy(resolve(owner,'index.mjs'),'owner-index.mjs');
for(const name of ['crm-production-intake.mjs','crm-source.mjs','crm-physical-source.mjs','firestore-store.mjs','contract.mjs','lifecycle.mjs'])copy(resolve(intake,name),'intake/'+name);
const entry=`// Generated, production-target candidate. Existing owner endpoint retained.
export {admissionsOwnerSession} from './owner-index.mjs';
import {initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {onRequest} from 'firebase-functions/v2/https';
import {defineSecret} from 'firebase-functions/params';
import {project} from './owner-session.mjs';
import {createCrmRuntime} from './crm-production-runtime.mjs';
import {createProductionCrmIntake} from './intake/crm-production-intake.mjs';
const rateSecret=defineSecret('ADMISSIONS_PUBLIC_ENQUIRY_RATE_SECRET');
const app=initializeApp({projectId:project},'admissions-crm');
export const admissionsCrm=onRequest({
 region:'asia-south1',serviceAccount:'admissions-crm@tiny-steps-admissions.iam.gserviceaccount.com',
 maxInstances:2,minInstances:0,timeoutSeconds:30,memory:'256MiB',cors:false,invoker:'public',secrets:[rateSecret]
},async(req,res)=>{
 let secret;
 try{if(process.env.ADMISSIONS_CRM_ENABLED==='true')secret=rateSecret.value();}catch{}
 return createCrmRuntime({auth:getAuth(app),db:getFirestore(app),createIntake:createProductionCrmIntake,rateSecret:secret})(req,res);
});
`;
writeFileSync(resolve(target,'index.mjs'),entry);files.push({path:'index.mjs',sha256:digest(Buffer.from(entry)),bytes:Buffer.byteLength(entry)});
for(const f of files.filter(x=>x.path.endsWith('.mjs'))){
 const path=resolve(target,f.path),source=readFileSync(path,'utf8');
 execFileSync(process.execPath,['--check',path],{stdio:'inherit'});
 for(const m of source.matchAll(/(?:from\s+|import\s*)['"](\.\.?\/[^'"]+)['"]/g)){
  const imported=resolve(dirname(path),m[1]);assert.ok(imported.startsWith(target+'/')&&existsSync(imported),'Unpackaged dependency: '+m[1]+' in '+f.path);
 }
}
// Preserve the public enquiry codebase separately: deploying it under the owner
// codebase would change Firebase function ownership and risk deleting endpoints.
const publicTarget=resolve(out,'public-enquiry-functions');
mkdirSync(publicTarget,{recursive:true});
const publicFiles=[];
for(const name of ['package.json','package-lock.json','index.mjs','contract.mjs','lifecycle.mjs','firestore-store.mjs','handler.mjs','app-check-boundary.mjs','production-diagnostic.mjs']){
 const source=resolve(intake,name),destination=resolve(publicTarget,name);
 cpSync(source,destination,{errorOnExist:true,force:false});
 const bytes=readFileSync(destination);assert.equal(digest(bytes),digest(readFileSync(source)));
 publicFiles.push({path:name,sha256:digest(bytes),bytes:bytes.length});
 if(name.endsWith('.mjs')){
  execFileSync(process.execPath,['--check',destination],{stdio:'inherit'});
  for(const m of bytes.toString('utf8').matchAll(/(?:from\s+|import\s*)['"](\.\.?\/[^'"]+)['"]/g)){
   const imported=resolve(publicTarget,m[1]);assert.ok(imported.startsWith(publicTarget+'/')&&existsSync(resolve(intake,m[1])),'Unexpected public intake import');
  }
 }
}
for(const f of publicFiles.filter(x=>x.path.endsWith('.mjs'))){
 const source=readFileSync(resolve(publicTarget,f.path),'utf8');
 for(const m of source.matchAll(/(?:from\s+|import\s*)['"](\.\.?\/[^'"]+)['"]/g))assert.ok(existsSync(resolve(publicTarget,m[1])),'Unpackaged public intake dependency');
}
const publicEnquiry={codebase:'admissions-public-enquiry',source:'public-enquiry-functions',functionIds:['admissionsPublicEnquiry','admissionsCampusEnquiry','admissionsEnquiryDiagnostic'],files:publicFiles.sort((a,b)=>a.path.localeCompare(b.path)),activationAuthorized:false};
const manifest={publicEnquiry,mode:'PRODUCTION_TARGET_BUILD_ONLY',sourceHead:head,project:'tiny-steps-admissions',site:'tiny-steps-admissions',region:'asia-south1',functionId:'admissionsCrm',existingFunctionPreserved:'admissionsOwnerSession',proposedRuntimeIdentity:'admissions-crm@tiny-steps-admissions.iam.gserviceaccount.com',runtimeIdentityProvisioned:false,hostingIncluded:false,productionAuthorized:false,cloudDeploymentAuthorized:false,registryAndBindingRequired:true,files:files.sort((a,b)=>a.path.localeCompare(b.path))};
assert.deepEqual(readdirSync(target).sort(),['crm-production-http.mjs','crm-production-runtime.mjs','index.mjs','intake','owner-index.mjs','owner-session.mjs','package-lock.json','package.json'].sort());
writeFileSync(resolve(out,'runtime-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('Production CRM runtime package verified for existing Admissions project; no Hosting configuration or deployment authorization generated.');
