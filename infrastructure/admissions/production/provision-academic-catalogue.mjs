// Owner workstation entry point. ADC authorizes Cloud SDK operations; a separately
// obtained Firebase owner ID token proves the current application owner identity.
// No token/password in arguments, output, repository, or persisted evidence.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {inspect,safeApiFailure} from './preflight.mjs';
import {previewInitialCatalogueAtomicTransaction,applyInitialCatalogueAtomicTransaction} from './academic-catalogue-atomic-provisioning.mjs';
import {previewCrmPublication,applyCrmPublication} from './academic-catalogue-crm-publication.mjs';
const project='tiny-steps-admissions';
const release=JSON.parse(readFileSync(new URL('./academic-catalogue-provisioning-release.json',import.meta.url),'utf8'));
const requireSdk=createRequire(new URL('../owner-portal/functions/package.json',import.meta.url));
const need=(ok,code)=>{if(!ok)throw Error('CATALOGUE_OPERATOR_'+code);};
export function validateOperatorInvocation({args,env,isTTY,manifest=release}){
 need(Array.isArray(args)&&args.length===2&&['--preview','--apply','--preview-publication','--apply-publication'].includes(args[0])&&/^[a-f0-9]{40}$/.test(args[1]),'USAGE');
 need(!env.CI&&!env.GITHUB_ACTIONS&&!env.FIRESTORE_EMULATOR_HOST&&!env.FIREBASE_AUTH_EMULATOR_HOST&&!env.FUNCTIONS_EMULATOR,'LOCAL_ONLY');
 for(const k of ['GCLOUD_PROJECT','GOOGLE_CLOUD_PROJECT','GCP_PROJECT'])need(!env[k]||env[k]===project,'PROJECT_ENV');
 const publication=args[0].endsWith('-publication'),apply=args[0].startsWith('--apply');
 if(apply){
  need(manifest.status==='APPROVED_INITIAL_CATALOGUE_ONLY'&&manifest.productionAuthorized===true&&manifest.registryAdopted===true,'RELEASE_HOLD');
  if(publication){
   const a=manifest.crmPublicationApproval;
   need(a?.productionWrite===true&&a.storageApproved===true&&a.privacyApproved===true&&a.retentionVerified===true&&a.contactAccessApproved===true&&a.campusWebApproved===true&&a.runtimeIamVerified===true&&a.exactHeadAccepted===true&&a.exclusiveWriter===true&&/^[a-f0-9]{64}$/.test(a.approvedPlanSha256??'')&&Number.isSafeInteger(a.ownerGrantRevision)&&a.ownerGrantRevision>0,'PUBLICATION_HOLD');
   need(env.ADMISSIONS_CRM_PUBLICATION_CONFIRM==='PUBLISH CRM PROGRAMME MAPPINGS ONLY IN tiny-steps-admissions','CONFIRMATION');
  }else need(env.ADMISSIONS_CATALOGUE_CONFIRM==='CREATE INITIAL CATALOGUE ONLY IN tiny-steps-admissions; NO COMPETING WRITES','CONFIRMATION');
 }
 need(!isTTY,'TOKEN_VIA_PRIVATE_STDIN_REQUIRED');
 return {apply,expectedHead:args[1],...(publication?{publication:true}:{})};
}
export function parseOwnerToken(value){
 const token=value.trim();
 need(token.length<=8192&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token),'INVALID_TOKEN_INPUT');
 return token;
}
async function main(){
 const {apply,publication,expectedHead}=validateOperatorInvocation({args:process.argv.slice(2),env:process.env,isTTY:process.stdin.isTTY});
 const git=args=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','ignore'],timeout:15000}).trim();
 const head=git(['rev-parse','HEAD']);
 need(head===expectedHead&&git(['status','--porcelain','--untracked-files=no'])==='','EXACT_CLEAN_HEAD');
 const token=parseOwnerToken(readFileSync(0,'utf8'));
 const {initializeApp,applicationDefault,deleteApp}=requireSdk('firebase-admin/app');
 const {getAuth}=requireSdk('firebase-admin/auth');
 const {getFirestore}=requireSdk('firebase-admin/firestore');
 const credential=applicationDefault();
 const app=initializeApp({projectId:project,credential},'catalogue-owner-local');
 try{
  const auth=getAuth(app),db=getFirestore(app,'(default)');
  const claims=await auth.verifyIdToken(token,true);
  need(claims.aud===project&&claims.email_verified===true&&claims.firebase?.sign_in_provider==='password'&&typeof claims.uid==='string','OWNER_SIGN_IN');
  const owner=await auth.getUser(claims.uid);
  need(owner.uid===claims.uid&&owner.disabled===false&&owner.emailVerified===true&&typeof owner.email==='string','OWNER_ACCOUNT');
  const request=async(url,body)=>{
   const u=new URL(url);
   need(u.protocol==='https:'&&['cloudresourcemanager.googleapis.com','firestore.googleapis.com','cloudbilling.googleapis.com','identitytoolkit.googleapis.com','firebaserules.googleapis.com'].includes(u.hostname),'API_HOST');
   const access=await credential.getAccessToken();
   const resp=await fetch(u,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+access.access_token,'X-Goog-User-Project':project,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(20000)});
   if(!resp.ok){let error=null;try{error=await resp.json();}catch{}throw Error(safeApiFailure(resp.status,u.hostname,error));}
   return resp.json();
  };
  const expectedRules=readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
  const preflight=await inspect({uid:owner.uid,email:owner.email,request,expectedRules});
  need(preflight.projectActive&&preflight.billingEnabled&&preflight.owner.enabled&&preflight.owner.emailVerified&&preflight.owner.signInObserved,'INFRASTRUCTURE');
  const required=['datastore.entities.get','datastore.entities.list','datastore.entities.create',...(publication?['datastore.entities.update']:[])];
  const perms=await request('https://cloudresourcemanager.googleapis.com/v1/projects/'+project+':testIamPermissions',{permissions:required});
  const missing=required.filter(p=>!(perms.permissions??[]).includes(p));
  if(apply)need(preflight.rules.matchesRepositoryDenyAll&&missing.length===0,'LIVE_PREFLIGHT_HOLD');
  const result=publication?(apply?await applyCrmPublication({db,auth,token,confirmation:process.env.ADMISSIONS_CRM_PUBLICATION_CONFIRM}):await previewCrmPublication({db,auth,token})):(apply?await applyInitialCatalogueAtomicTransaction({db,auth,token,confirmation:process.env.ADMISSIONS_CATALOGUE_CONFIRM}):await previewInitialCatalogueAtomicTransaction({db,auth,token}));
  console.log(JSON.stringify({sourceHead:head,target:preflight.target,rulesExactMatch:preflight.rules.matchesRepositoryDenyAll,missingOperatorPermissions:missing,...result},null,2));
 }finally{await deleteApp(app);}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main().catch(e=>{
 // Only allow known bounded codes. SDK/REST exceptions may include personal data.
 const msg=typeof e?.message==='string'&&/^CATALOGUE_[A-Z_]+$/.test(e.message)?e.message:'CATALOGUE_OPERATOR_VERIFICATION_FAILED';
 console.error(msg);process.exitCode=1;
});
