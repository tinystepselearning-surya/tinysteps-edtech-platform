// Operator-local read-only inspection. Does not enumerate document data or grant access.
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {inspect,validateInput,safeApiFailure} from './preflight.mjs';
import {collections,assertProductionApplyBlocked} from './owner-bootstrap-plan.mjs';
const project='tiny-steps-admissions';
async function main(){
 if(process.argv.length!==2)assertProductionApplyBlocked();
 const uid=process.env.ADMISSIONS_OWNER_UID,email=process.env.ADMISSIONS_OWNER_EMAIL;validateInput(uid,email);
 const token=execFileSync('gcloud',['auth','print-access-token','--quiet'],{encoding:'utf8',stdio:['ignore','pipe','ignore'],timeout:30000}).trim();
 if(!token)throw Error('Google Cloud authentication unavailable');
 const request=async(url,body)=>{
  const r=await fetch(url,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'X-Goog-User-Project':project,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!r.ok){let e=null;try{e=await r.json();}catch{}throw Error(safeApiFailure(r.status,new URL(url).hostname,e));}return r.json();
 };
 const expectedRules=await readFile(new URL('../firestore.rules',import.meta.url),'utf8');
 const p=await inspect({uid,email,request,expectedRules});
 if(!p.projectActive||!p.billingEnabled||!p.owner.enabled||!p.owner.emailVerified||!p.owner.signInObserved||!p.rules.matchesRepositoryDenyAll)throw Error('Preflight prerequisites not met; do not provision');
 const inventory=await request('https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents:listCollectionIds',{pageSize:100});
 if(!Array.isArray(inventory.collectionIds??[])||!(inventory.collectionIds??[]).every(x=>typeof x==='string'))throw Error('Inventory response unavailable');
 const ids=inventory.collectionIds??[],complete=!inventory.nextPageToken;
 const conflicts=Object.values(collections).filter(x=>ids.includes(x));
 console.log(JSON.stringify({project,ownerVerified:true,billingEnabled:true,rulesMatch:true,rootCollectionCountOnPage:ids.length,inventoryComplete:complete,firstInstallEmpty:complete&&ids.length===0,candidateCollectionConflicts:conflicts,proposedRecordCount:9,productionAuthorized:false,blockers:[...(complete&&ids.length===0?[]:['nonempty-or-incomplete-inventory-review-required']),'storage-binding-and-IAM-approval-required','production-bootstrap-release-required']},null,2));
}
main().catch(e=>{console.error('Bootstrap inventory stopped: '+(e instanceof Error?e.message:'Unknown error'));process.exitCode=1;});
