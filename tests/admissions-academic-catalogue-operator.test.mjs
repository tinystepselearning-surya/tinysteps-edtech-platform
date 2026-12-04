import test from 'node:test';
import assert from 'node:assert/strict';
import {validateOperatorInvocation,parseOwnerToken} from '../infrastructure/admissions/production/provision-academic-catalogue.mjs';
const head='a'.repeat(40);
const input={args:['--preview',head],env:{},isTTY:false};
test('owner-local operator requires explicit exact head and private token input',()=>{
 assert.deepEqual(validateOperatorInvocation(input),{apply:false,expectedHead:head});
 for(const args of [[],['--preview'],['--preview','main'],['--other',head],['--preview',head,'extra']]){
  assert.throws(()=>validateOperatorInvocation({...input,args}),/CATALOGUE_OPERATOR_USAGE/);
 }
 assert.throws(()=>validateOperatorInvocation({...input,isTTY:true}),/CATALOGUE_OPERATOR_TOKEN_VIA_PRIVATE_STDIN_REQUIRED/);
});
test('operator cannot run from CI, an emulator, or a conflicting project',()=>{
 for(const key of ['CI','GITHUB_ACTIONS','FIRESTORE_EMULATOR_HOST','FIREBASE_AUTH_EMULATOR_HOST','FUNCTIONS_EMULATOR']){
  assert.throws(()=>validateOperatorInvocation({...input,env:{[key]:'true'}}),/CATALOGUE_OPERATOR_LOCAL_ONLY/);
 }
 assert.throws(()=>validateOperatorInvocation({...input,env:{GOOGLE_CLOUD_PROJECT:'other'}}),/CATALOGUE_OPERATOR_PROJECT_ENV/);
});
test('committed hold rejects apply before SDK initialization and confirmation alone cannot override it',()=>{
 assert.throws(()=>validateOperatorInvocation({...input,args:['--apply',head],env:{ADMISSIONS_CATALOGUE_CONFIRM:'CREATE INITIAL CATALOGUE ONLY IN tiny-steps-admissions; NO COMPETING WRITES'}}),/CATALOGUE_OPERATOR_RELEASE_HOLD/);
});
test('token input is bounded and rejects malformed input without echoing it',()=>{
 assert.equal(parseOwnerToken('abc.def.ghi\n'),'abc.def.ghi');
 for(const value of ['', 'abc def ghi','abc.def','a'.repeat(8193)+'.b.c','abc.def.ghi\nother']){
  assert.throws(()=>parseOwnerToken(value),/^Error: CATALOGUE_OPERATOR_INVALID_TOKEN_INPUT$/);
 }
});

test('publication operator uses separate preview and cannot reuse catalogue creation approval',()=>{
 assert.deepEqual(validateOperatorInvocation({...input,args:['--preview-publication',head]}),{apply:false,expectedHead:head,publication:true});
 const manifest={status:'APPROVED_INITIAL_CATALOGUE_ONLY',productionAuthorized:true,registryAdopted:true};
 const request={...input,args:['--apply-publication',head],manifest,env:{ADMISSIONS_CRM_PUBLICATION_CONFIRM:'PUBLISH CRM PROGRAMME MAPPINGS ONLY IN tiny-steps-admissions'}};
 assert.throws(()=>validateOperatorInvocation(request),/CATALOGUE_OPERATOR_PUBLICATION_HOLD/);
 const approved={...manifest,crmPublicationApproval:{productionWrite:true,storageApproved:true,privacyApproved:true,retentionVerified:true,contactAccessApproved:true,campusWebApproved:true,runtimeIamVerified:true,exactHeadAccepted:true,exclusiveWriter:true,approvedPlanSha256:'a'.repeat(64),ownerGrantRevision:1}};
 assert.throws(()=>validateOperatorInvocation({...request,manifest:approved,env:{ADMISSIONS_CATALOGUE_CONFIRM:'CREATE INITIAL CATALOGUE ONLY IN tiny-steps-admissions; NO COMPETING WRITES'}}),/CATALOGUE_OPERATOR_CONFIRMATION/);
 assert.deepEqual(validateOperatorInvocation({...request,manifest:approved}),{apply:true,expectedHead:head,publication:true});
});
