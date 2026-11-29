// Local operator. No password or token in args/logs. Preview default; apply requires approved committed manifests.
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {inspect,validateInput,safeApiFailure} from './preflight.mjs';
import {runBootstrap,requireApplyApproval} from './owner-bootstrap-operator.mjs';
const project='tiny-steps-admissions';
async function main(){
 const args=process.argv.slice(2);
 if(args.length>1||args.length===1&&!['--preview','--apply'].includes(args[0]))throw Error('Use --preview or --apply');
 const apply=args[0]==='--apply';
 const binding=JSON.parse(await readFile(new URL('./owner-bootstrap-binding.proposed.json',import.meta.url),'utf8'));
 const release=JSON.parse(await readFile(new URL('./owner-bootstrap-release.json',import.meta.url),'utf8'));
 if(apply){
  requireApplyApproval(binding,release);
  if(process.env.ADMISSIONS_BOOTSTRAP_CONFIRM!=='CREATE NINE OWNER RECORDS IN tiny-steps-admissions; NO COMPETING WRITES')throw Error('Explicit local apply and no-competing-writes confirmation required');
 }
 const uid=process.env.ADMISSIONS_OWNER_UID,email=process.env.ADMISSIONS_OWNER_EMAIL,displayName=process.env.ADMISSIONS_OWNER_DISPLAY_NAME;
 validateInput(uid,email);
 const token=execFileSync('gcloud',['auth','print-access-token','--quiet'],{encoding:'utf8',stdio:['ignore','pipe','ignore'],timeout:30000}).trim();
 if(!token)throw Error('Google Cloud authentication unavailable');
 const request=async(url,body,options={})=>{
  const r=await fetch(url,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'X-Goog-User-Project':project,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(20000)});
  if(options.allow404&&r.status===404)return null;
  if(!r.ok){let e=null;try{e=await r.json();}catch{}throw Error(safeApiFailure(r.status,new URL(url).hostname,e));}
  return r.json();
 };
 const expectedRules=await readFile(new URL('../firestore.rules',import.meta.url),'utf8');
 const result=await runBootstrap({request,uid,displayName,apply,binding,release,preflight:()=>inspect({uid,email,request,expectedRules})});
 console.log(JSON.stringify(result,null,2));
}
main().catch(e=>{console.error('Owner bootstrap stopped: '+(e instanceof Error?e.message:'Unknown error'));process.exitCode=1;});
