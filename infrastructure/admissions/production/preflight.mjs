// Read-only production preflight. Never grants access, enables providers or deploys.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const target=Object.freeze({projectId:'tiny-steps-admissions',projectNumber:'528333125571',databaseId:'(default)',region:'asia-south1'});
const hash=x=>createHash('sha256').update(x).digest('hex');
const check=(ok,message)=>{if(!ok)throw Error(message);};
const cleanRules=s=>s.replace(/\r\n/g,'\n').trim();
export function validateInput(uid,email,env=process.env){
 check(!env.FIRESTORE_EMULATOR_HOST&&!env.FIREBASE_AUTH_EMULATOR_HOST,'Unset emulator variables for read-only production preflight');
 check(typeof uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(uid),'Invalid owner UID');
 check(typeof email==='string'&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Invalid owner email');
}
export async function inspect({uid,email,request,expectedRules,env=process.env}){
 validateInput(uid,email,env);
 const p=target.projectId;
 const project=await request('https://cloudresourcemanager.googleapis.com/v1/projects/'+p);
 check(project.projectId===p&&String(project.projectNumber)===target.projectNumber&&project.lifecycleState==='ACTIVE','Project identity mismatch');
 const db=await request('https://firestore.googleapis.com/v1/projects/'+p+'/databases/(default)');
 check(db.name==='projects/'+p+'/databases/(default)'&&db.locationId===target.region&&db.type==='FIRESTORE_NATIVE','Database identity, location or mode mismatch');
 const billing=await request('https://cloudbilling.googleapis.com/v1/projects/'+p+'/billingInfo');
 check(billing.name==='projects/'+p+'/billingInfo','Billing identity mismatch');
 const lookup=await request('https://identitytoolkit.googleapis.com/v1/projects/'+p+'/accounts:lookup',{localId:[uid]});
 check(Array.isArray(lookup.users)&&lookup.users.length===1,'Owner account not found');
 const u=lookup.users[0];
 check(u.localId===uid&&typeof u.email==='string'&&u.email.toLowerCase()===email.toLowerCase(),'Owner identity mismatch');
 const release=await request('https://firebaserules.googleapis.com/v1/projects/'+p+'/releases/cloud.firestore');
 check(['projects/'+p+'/releases/cloud.firestore','projects/'+p+'/releases/cloud.firestore/(default)'].includes(release.name)&&typeof release.rulesetName==='string'&&new RegExp('^projects/'+p+'/rulesets/[A-Za-z0-9_-]+$').test(release.rulesetName),'Rules release mismatch');
 const rules=await request('https://firebaserules.googleapis.com/v1/'+release.rulesetName);
 check(rules.name===release.rulesetName&&Array.isArray(rules.source?.files)&&rules.source.files.length>0,'Rules source unavailable');
 const files=rules.source.files;
 check(files.every(f=>typeof f.content==='string'),'Rules source unavailable');
 const match=files.length===1&&cleanRules(files[0].content)===cleanRules(expectedRules);
 const result={target,projectActive:true,billingEnabled:billing.billingEnabled===true,database:{mode:db.type,location:db.locationId,deleteProtection:db.deleteProtectionState??'unknown',pointInTimeRecovery:db.pointInTimeRecoveryEnablement??'unknown'},owner:{uidMatches:true,emailMatches:true,enabled:u.disabled!==true,emailVerified:u.emailVerified===true,signInObserved:Number(u.lastLoginAt??0)>0,providerIds:[...new Set((u.providerUserInfo??[]).map(x=>x.providerId).filter(x=>typeof x==='string'))]},rules:{matchesRepositoryDenyAll:match,repositoryHash:hash(cleanRules(expectedRules)),liveSourceHash:hash(files.length===1?cleanRules(files[0].content):JSON.stringify(files.map(x=>({name:x.name,content:x.content})))),fileCount:files.length},productionAuthorized:false};
 result.blockers=[...(!result.billingEnabled?['billing-not-enabled']:[]),...(!result.owner.enabled?['owner-disabled']:[]),...(!result.owner.emailVerified?['owner-email-not-verified']:[]),...(!result.rules.matchesRepositoryDenyAll?['live-rules-differ-review-required']:[]),'production-registry-IAM-and-release-gates-pending'];
 return result;
}
// ErrorInfo reasons only. Never log raw Google response, credentials, or account data.
export function safeApiFailure(status,host,payload){
 const known=new Set(['SERVICE_DISABLED','ACCESS_TOKEN_SCOPE_INSUFFICIENT','USER_PROJECT_DENIED','CONSUMER_INVALID','IAM_PERMISSION_DENIED','PERMISSION_DENIED','BILLING_DISABLED','API_KEY_SERVICE_BLOCKED','QUOTA_EXCEEDED','RATE_LIMIT_EXCEEDED','ACCESS_DENIED','UNAUTHENTICATED','NOT_FOUND','INVALID_ARGUMENT','SERVICE_USAGE_DENIED','PROJECT_DENIED','forbidden','insufficientPermissions','accessNotConfigured']);
 const e=payload?.error;
 const reasons=[e?.status,...(Array.isArray(e?.details)?e.details.map(x=>x?.reason):[]),...(Array.isArray(e?.errors)?e.errors.map(x=>x?.reason):[])].filter(x=>known.has(x));
 return 'Read-only API request failed (HTTP '+status+', '+host+'; reason: '+([...new Set(reasons)].join(', ')||'unavailable')+')';
}
async function main(){
 const uid=process.env.ADMISSIONS_OWNER_UID,email=process.env.ADMISSIONS_OWNER_EMAIL;
 validateInput(uid,email);
 // gcloud user credential stays in this process, never in argv, stdout or files.
 const token=execFileSync('gcloud',['auth','print-access-token','--quiet'],{encoding:'utf8',stdio:['ignore','pipe','ignore'],timeout:30000}).trim();
 check(token.length>0,'Google Cloud authentication unavailable');
 const request=async(url,body)=>{
  const r=await fetch(url,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'X-Goog-User-Project':target.projectId,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!r.ok){let payload=null;try{payload=await r.json();}catch{}throw Error(safeApiFailure(r.status,new URL(url).hostname,payload));}
  return r.json();
 };
 const expectedRules=await readFile(new URL('../firestore.rules',import.meta.url),'utf8');
 const result=await inspect({uid,email,request,expectedRules});
 console.log(JSON.stringify(result,null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error('Preflight stopped: '+(e instanceof Error?e.message:'Unknown error'));process.exitCode=1;});
