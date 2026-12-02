// Owner-run staging tool. No Firebase mutation, no real contacts, no token acquisition.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {validateArtifact} from './search-release.mjs';
import {stageDisabledEnquiryRouting} from '../packages/academy/site/online-enquiry-release-plan.mjs';
import {renderCanonicalEnquiryReview,canonicalEnquiryEntries} from '../packages/academy/site/canonical-enquiry-experience.mjs';
const project='tiny-steps-admissions',region='asia-south1',host='https://admissions.tinystepslearning.com',origin='https://academy.tinystepslearning.com',endpoint=host+'/api/public-enquiry';
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const gcloud=args=>JSON.parse(execFileSync('gcloud',[...args,'--project='+project,'--billing-project='+project,'--format=json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:45000}));
export function disabledProduction(){
 const f=gcloud(['functions','describe','admissionsPublicEnquiry','--gen2','--region='+region]);
 assert.equal(f.name,'projects/'+project+'/locations/'+region+'/functions/admissionsPublicEnquiry');assert.equal(f.state,'ACTIVE');assert.equal(f.serviceConfig.serviceAccountEmail,'admissions-public-enquiry@tiny-steps-admissions.iam.gserviceaccount.com');
 const env=f.serviceConfig.environmentVariables;assert.equal(env.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED,'false');assert.equal(env.ADMISSIONS_PUBLIC_ENQUIRY_INGRESS_VERIFIED,'false');
 const owner=gcloud(['functions','describe','admissionsOwnerSession','--gen2','--region='+region]);assert.equal(owner.state,'ACTIVE');assert.equal(owner.serviceConfig.serviceAccountEmail,'admissions-owner-session@tiny-steps-admissions.iam.gserviceaccount.com');
}
export function checkRoutingResponse(response,{status,error=null,allow=false,preflight=false}){
 assert.equal(response.status,status);assert.equal(response.redirected,false);assert.equal(response.headers.get('location'),null);
 assert.match(response.headers.get('cache-control')??'',/\bno-store\b/i);
 assert.match(response.headers.get('x-robots-tag')??'',/\bnoindex\b/i);
 assert.match(response.headers.get('vary')??'',/\borigin\b/i);
 assert.equal(response.headers.get('access-control-allow-origin'),allow?origin:null);
 if(preflight){assert.match(response.headers.get('access-control-allow-methods')??'',/\bPOST\b/i);assert.match(response.headers.get('access-control-allow-headers')??'',/\bx-firebase-appcheck\b/i);}
 if(error!==null)assert.deepEqual(response.body,{error});
}
export async function verifyDisabledLiveRouting(){
 disabledProduction();
 const checks=[
  {method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,x-firebase-appcheck'},status:204,allow:true,preflight:true},
  {method:'OPTIONS',headers:{Origin:'https://invalid.example','Access-Control-Request-Method':'POST'},status:403,error:'ORIGIN_DENIED'},
  {method:'GET',headers:{Origin:origin},status:405,error:'METHOD_DENIED',allow:true},
  {method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}',status:503,error:'INTAKE_UNAVAILABLE',allow:true},
  {method:'POST',headers:{'Content-Type':'application/json'},body:'{}',status:403,error:'ORIGIN_DENIED'}
 ];
 for(const c of checks){
  const r=await fetch(endpoint,{method:c.method,headers:c.headers,body:c.body,redirect:'manual',signal:AbortSignal.timeout(20000)});const body=c.error===undefined?null:await r.json();checkRoutingResponse({status:r.status,headers:r.headers,redirected:r.redirected,body},c);console.log(c.method+' '+c.status+' verified');
 }
 const alias=await fetch(endpoint+'/',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}',redirect:'manual',signal:AbortSignal.timeout(20000)});
 assert.equal(alias.status,404,'Unexpected slash alias behavior; stop, do not enable intake');
 assert.equal(alias.redirected,false);assert.equal(alias.headers.get('location'),null);assert.equal(alias.headers.get('access-control-allow-origin'),null);
 console.log('Trailing slash 404 verified');
 const near=await fetch(endpoint+'-other',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}',redirect:'manual',signal:AbortSignal.timeout(20000)});assert.equal(near.status,404,'Unexpected neighbouring route');assert.equal(near.redirected,false);assert.equal(near.headers.get('location'),null);assert.equal(near.headers.get('access-control-allow-origin'),null);
 console.log('Neighbouring path 404 verified');
 const query=await fetch(endpoint+'?routingProbe=1',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}',redirect:'manual',signal:AbortSignal.timeout(20000)});
 checkRoutingResponse({status:query.status,headers:query.headers,redirected:query.redirected,body:await query.json()},{status:404,error:'PATH_DENIED'});
 console.log('Query-bearing target 404 verified');
 disabledProduction();
 const evidence={mode:'OWNER_RUN_DISABLED_ROUTING_VERIFICATION',exactRewriteVerified:true,corsVerified:true,slashAliasDenied:true,nearPathDenied:true,queryTargetDenied:true,publicIntakeEnabled:false,customerRecordsCreated:0,providerCspVerified:false,trustedIngressVerified:false};console.log(JSON.stringify(evidence));return evidence;
}
function stage(){
 const dir='release-evidence/admissions-hosting-release',a='release-evidence/academy-unified-public',admissions=json('firebase.admissions-multibrand-public.json'),academy=json(a+'/firebase.unified-public.json');
 const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const manifest=json(dir+'/manifest.json'),am=json(a+'/manifest.json');assert.equal(manifest.sourceHead,head);assert.equal(am.sourceHead,head);
 validateArtifact('admissions',dir+'/site',manifest,admissions);validateArtifact('academy',a+'/site',am,academy);
 const result=stageDisabledEnquiryRouting(academy,admissions,manifest.files);
 const config='firebase.admissions-enquiry-routing.stage.json',out='release-evidence/academy-enquiry-held-review';
 assert.ok(!existsSync(config)&&!existsSync(out),'Fresh staging output required');
 mkdirSync(out,{recursive:true});
 writeFileSync(join(out,'review.css'),readFileSync('packages/design-system/academy-programme-navigation.css','utf8'));
 for(const path of canonicalEnquiryEntries){
  const source=join(a,'site',path.slice(1),'index.html');assert.ok(readFileSync(source,'utf8').includes('id="academy-enquiry-dialog"'),'Missing canonical entry enquiry');
  const target=join(out,(path==='/'?'home':path.slice(1,-1))+'.html');writeFileSync(target,renderCanonicalEnquiryReview(path));
 }
 writeFileSync(config,JSON.stringify(result.config,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({mode:result.mode,sourceHead:head,config,academyReviewDirectory:out,academyForms:canonicalEnquiryEntries.length,publicIntakeEnabled:false,productionAuthorized:false,deployAuthorized:false,staticCollisionCheck:true,formBindingEnabled:false}));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{if(process.argv.length!==3)throw Error('Specify --stage or --verify-disabled-live');if(process.argv[2]==='--stage')stage();else if(process.argv[2]==='--verify-disabled-live'){if(process.env.CI||process.env.GITHUB_ACTIONS)throw Error('Owner workstation only');await verifyDisabledLiveRouting();}else throw Error('Unknown mode');}catch(e){console.error('Routing stage stopped:',e.message);process.exitCode=1;}
}
