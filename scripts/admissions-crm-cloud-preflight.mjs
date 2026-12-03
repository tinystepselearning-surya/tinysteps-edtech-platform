// Cloud-only read-only production preflight. No IAM, TTL, catalogue or deployment mutations.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
export const project='tiny-steps-admissions',number='528333125571',database='(default)',region='asia-south1';
export const serviceAccount='admissions-crm-preflight@'+project+'.iam.gserviceaccount.com';
const runtime='admissions-crm@'+project+'.iam.gserviceaccount.com',secret='ADMISSIONS_PUBLIC_ENQUIRY_RATE_SECRET';
const base='projects/'+project+'/databases/'+database,root='https://firestore.googleapis.com/v1/'+base+'/documents';
export const policies=['publicEnquiries','publicEnquiryRateLimits','leads','inquiries','admissionCases'].map(group=>({group,field:'expiresAt'})).concat({group:'auditLogs',field:'crmExpiresAt'});
export function aggregateBody(p,ordered=true){
 return {structuredAggregationQuery:{structuredQuery:{from:[{collectionId:p.group,allDescendants:true}],...(ordered?{orderBy:[{field:{fieldPath:p.field},direction:'ASCENDING'}]}:{})},aggregations:[{alias:'affected',count:{}}]}};
}
export function countResult(rows){
 const values=rows.filter(x=>x.result).map(x=>x.result.aggregateFields?.affected?.integerValue);
 assert.equal(values.length,1,'Missing or ambiguous aggregation count');
 assert.match(String(values[0]),/^(0|[1-9][0-9]*)$/);
 const n=Number(values[0]);assert.ok(Number.isSafeInteger(n));return n;
}
export function ttlState(p,rows){
 assert.ok(Array.isArray(rows));const matches=rows.filter(x=>x.name===base+'/collectionGroups/'+p.group+'/fields/'+p.field);
 assert.ok(matches.length<=1,'Ambiguous TTL state');
 if(!matches.length)return 'NOT_FOUND';
 return matches[0].ttlConfig?.state==='ACTIVE'&&(!matches[0].ttlConfig.expirationOffset||matches[0].ttlConfig.expirationOffset==='0s')?'ACTIVE':'NOT_ACTIVE';
}
export async function ttlImpact(p,request){
 try{return {method:'expiry-field-count',count:countResult(await request(aggregateBody(p))),error:null};}
 catch(e){
  // Missing collection-group field index is a plausible cause, not a proven diagnosis.
  // Whole-group count is a conservative fallback: only zero proves no TTL impact.
  if(![400,412].includes(e.httpStatus))throw e;
  const first={httpStatus:e.httpStatus,status:e.apiStatus??'UNKNOWN',indexHint:e.indexHint===true};
  try{return {method:'whole-group-count',count:countResult(await request(aggregateBody(p,false))),error:first};}
  catch(second){return {method:'unverified',count:null,error:first,fallbackError:{httpStatus:second.httpStatus??null,status:second.apiStatus??'UNKNOWN',indexHint:second.indexHint===true}};}
 }
}
function cloud(args){const out=execFileSync('gcloud',[...args,'--project='+project,'--billing-project='+project,'--format=json','--quiet'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:90000});return JSON.parse(out);}
function hasRole(policy,role){return policy?.bindings?.some(b=>b.role===role&&!b.condition&&b.members?.includes('serviceAccount:'+runtime))===true;}
function string(d,k){return d?.fields?.[k]?.stringValue;}
function integer(d,k){return Number(d?.fields?.[k]?.integerValue);}
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
async function main(){
 assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.GITHUB_EVENT_NAME,'workflow_dispatch');assert.equal(process.env.GITHUB_REPOSITORY_ID,'1475540162');assert.equal(process.env.GITHUB_REF,'refs/heads/main');
 assert.ok(!['FIRESTORE_EMULATOR_HOST','FIREBASE_AUTH_EMULATOR_HOST','FUNCTIONS_EMULATOR','CLOUDSDK_API_ENDPOINT_OVERRIDES_FIRESTORE'].some(k=>process.env[k]));
 assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),process.env.GITHUB_SHA);
 assert.match(process.env.GITHUB_SHA,/^[a-f0-9]{40}$/);
 const p=cloud(['projects','describe',project]);assert.ok(p.projectId===project&&String(p.projectNumber)===number&&p.lifecycleState==='ACTIVE','Project identity mismatch');
 const db=cloud(['firestore','databases','describe','--database='+database]);assert.ok(db.name===base&&db.locationId===region&&db.type==='FIRESTORE_NATIVE'&&db.deleteProtectionState==='DELETE_PROTECTION_ENABLED','Database identity/protection mismatch');
 const account=execFileSync('gcloud',['auth','list','--filter=status:ACTIVE','--format=value(account)'],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();assert.equal(account,serviceAccount,'Unexpected authenticated principal');
 const token=execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:45000}).trim();assert.ok(token);
 async function request(url,body,missing=false){
  const r=await fetch(url,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:'error',signal:AbortSignal.timeout(90000)});
  if(missing&&r.status===404)return null;
  if(!r.ok){let detail={};try{detail=(await r.json()).error??{};}catch{}const e=new Error('Firestore request failed: '+r.status);e.httpStatus=r.status;e.apiStatus=/^[A-Z_]+$/.test(detail.status??'')?detail.status:'UNKNOWN';e.indexHint=/index/i.test(detail.message??'');throw e;}
  return r.json();
 }
 async function point(path,mask){const u=new URL(root+'/'+path);for(const k of mask)u.searchParams.append('mask.fieldPaths',k);return request(u,undefined,true);}
 const marker=await point('config/admissions-owner-bootstrap-v1',['configurationEntryId','configurationKey','scopeType','revision','value.tenantId','value.organisationId','value.personId','value.authIdentityId','value.grantId']);
 const v=marker?.fields?.value?.mapValue,keys=['tenantId','organisationId','personId','authIdentityId','grantId'];
 assert.ok(string(marker,'configurationEntryId')==='admissions-owner-bootstrap-v1'&&string(marker,'configurationKey')==='admissions-owner-bootstrap-v1'&&string(marker,'scopeType')==='platform'&&integer(marker,'revision')===1&&keys.every(k=>uuid(string(v,k))),'Owner marker not verified');
 const g=await point('admissionsAdministrationGrants/'+string(v,'grantId'),[...keys,'kind','permission','status','revision']);
 assert.ok(keys.every(k=>string(g,k)===string(v,k))&&string(g,'kind')==='owner'&&string(g,'permission')==='staff-administration'&&string(g,'status')==='active'&&Number.isSafeInteger(integer(g,'revision'))&&integer(g,'revision')>=1,'Owner grant not verified');
 const o=await point('organisations/'+string(v,'organisationId'),['organisationId','tenantId','status','type']);
 assert.ok(string(o,'organisationId')===string(v,'organisationId')&&string(o,'tenantId')===string(v,'tenantId')&&string(o,'status')==='active'&&string(o,'type')==='company','Owner organisation not verified');
 const catalogue={};
 for(const [collection,field] of [['organisations','tenantId'],['programmes','ownerTenantId']]){
  const body={structuredAggregationQuery:{structuredQuery:{from:[{collectionId:collection}],where:{fieldFilter:{field:{fieldPath:field},op:'EQUAL',value:{stringValue:string(v,'tenantId')}}}},aggregations:[{alias:'affected',count:{}}]}};
  catalogue[collection]=countResult(await request(root+':runAggregationQuery',body));
 }
 const bindings={};
 for(const channel of ['online','physical'])bindings[channel]=!!await point('config/admissions-crm-'+channel+'-acquisition-v1',['configurationEntryId']);
 const identity=await request('https://iam.googleapis.com/v1/projects/'+project+'/serviceAccounts/'+runtime,undefined,true);
 const runtimeIdentity={exists:!!identity,enabled:identity?.email===runtime&&identity.disabled!==true};
 if(identity)assert.equal(identity.email,runtime,'Runtime identity mismatch');
 const s=cloud(['secrets','describe',secret]);assert.ok(s.name?.endsWith('/secrets/'+secret),'Secret metadata unavailable');
 const pp=cloud(['projects','get-iam-policy',project]),sp=cloud(['secrets','get-iam-policy',secret]);
 const runtimeRoles=['roles/datastore.user','roles/firebaseauth.viewer'].map(role=>({role,present:hasRole(pp,role)}));
 const checks=[];
 for(const policy of policies){
  const state=ttlState(policy,cloud(['firestore','fields','ttls','list','--database='+database,'--collection-group='+policy.group]));
  const impact=state==='NOT_FOUND'?await ttlImpact(policy,body=>request(root+':runAggregationQuery',body)):null;
  checks.push({...policy,state,impact,clearForProposedPolicy:state==='ACTIVE'||(state==='NOT_FOUND'&&impact?.count===0)});
 }
 const report={mode:'CLOUD_READ_ONLY_PREFLIGHT',project,sourceHead:process.env.GITHUB_SHA,database,region,projectAndDatabaseVerified:true,ownerGrantVerified:true,catalogue,bindings,runtimeIdentity,runtimeRoles,secretAccessBinding:hasRole(sp,'roles/secretmanager.secretAccessor'),ttl:checks,ttlImpactClear:checks.every(x=>x.clearForProposedPolicy),writes:0,secretValuesRead:0,customerDocumentsReturned:0,provisioningAuthorized:false,deploymentAuthorized:false};
 console.log(JSON.stringify(report,null,2));
 assert.ok(report.ttlImpactClear,'TTL impact unresolved; no configuration changes made');
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{await main();}catch(e){console.error('Read-only preflight stopped: '+(e.httpStatus?'Firestore HTTP '+e.httpStatus:e.code==='ERR_ASSERTION'?'A required verification failed':'Cloud command or verification failed')+'. No production changes made.');process.exitCode=1;}
}
