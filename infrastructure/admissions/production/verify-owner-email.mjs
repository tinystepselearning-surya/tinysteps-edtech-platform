// Operator-local owner email verification. Sends one verification email, never grants authority.
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {validateInput,safeApiFailure} from './preflight.mjs';
const projectId="tiny-steps-admissions",appId="1:528333125571:web:ab049091470bbdf383ef76";
const need=(x,m)=>{if(!x)throw Error(m);};
export async function verifyOwnerEmail({uid,email,password,getConfig,post,env=process.env}){
 validateInput(uid,email,env);
 need(typeof password==='string'&&password.length>0&&password.length<=4096,'Invalid password input');
 const config=await getConfig();
 need(config.projectId===projectId&&config.appId===appId&&typeof config.apiKey==='string'&&config.apiKey.length>0,'Firebase app configuration mismatch');
 const signed=await post('signInWithPassword',config.apiKey,{email,password,returnSecureToken:true});
 need(signed.localId===uid&&typeof signed.email==='string'&&signed.email.toLowerCase()===email.toLowerCase()&&typeof signed.idToken==='string','Owner login identity mismatch');
 const lookup=await post('lookup',config.apiKey,{idToken:signed.idToken});
 need(Array.isArray(lookup.users)&&lookup.users.length===1&&lookup.users[0].localId===uid&&lookup.users[0].email?.toLowerCase()===email.toLowerCase()&&lookup.users[0].disabled!==true,'Owner lookup mismatch');
 if(lookup.users[0].emailVerified===true)return {state:'already-verified',productionAuthorized:false};
 const sent=await post('sendOobCode',config.apiKey,{requestType:'VERIFY_EMAIL',idToken:signed.idToken});
 need(typeof sent.email==='string'&&sent.email.toLowerCase()===email.toLowerCase(),'Email dispatch response mismatch');
 return {state:'verification-email-requested',productionAuthorized:false};
}
async function request(url,options){
 const r=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!r.ok){let payload=null;try{payload=await r.json();}catch{}throw Error(safeApiFailure(r.status,new URL(url).hostname,payload));}
 return r.json();
}
async function main(){
 const uid=process.env.ADMISSIONS_OWNER_UID,email=process.env.ADMISSIONS_OWNER_EMAIL;
 validateInput(uid,email);
 need(!process.stdin.isTTY,'Provide password via a hidden local prompt piped into stdin');
 let password='',length=0;
 for await(const chunk of process.stdin){length+=chunk.length;need(length<=8192,'Password input too long');password+=chunk.toString('utf8');}
 password=password.replace(/\r?\n$/,'');
 const getConfig=async()=>{
  const token=execFileSync('gcloud',['auth','print-access-token','--quiet'],{encoding:'utf8',stdio:['ignore','pipe','ignore'],timeout:30000}).trim();
  need(token.length>0,'Google Cloud authentication unavailable');
  return request('https://firebase.googleapis.com/v1beta1/projects/'+projectId+'/webApps/'+appId+'/config',{headers:{Authorization:'Bearer '+token,'X-Goog-User-Project':projectId}});
 };
 const post=(action,key,body)=>{
  need(['signInWithPassword','lookup','sendOobCode'].includes(action),'Unknown operation');
  return request('https://identitytoolkit.googleapis.com/v1/accounts:'+action+'?key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 };
 const result=await verifyOwnerEmail({uid,email,password,getConfig,post});console.log(JSON.stringify(result,null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error('Verification stopped: '+(e instanceof Error?e.message:'Unknown error'));process.exitCode=1;});
