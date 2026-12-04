// Production CRM composition. Uses the existing Firebase Auth identity and one Firestore.
// The caller supplies the packaged intake module and Firebase SDK adapters.
import {createHmac} from 'node:crypto';
import {project,withVerifiedOwnerRead} from './owner-session.mjs';
import {createProductionCrmHandler} from './crm-production-http.mjs';
export function createCrmRuntime({env=process.env,auth,db,createIntake,rateSecret}={}){
 const registryCommit=env.ADMISSIONS_CRM_APPROVED_REGISTRY_COMMIT;
 const production=env.FUNCTIONS_EMULATOR!=='true'&&!env.FIRESTORE_EMULATOR_HOST&&!env.FIREBASE_AUTH_EMULATOR_HOST&&(env.GCLOUD_PROJECT??env.GOOGLE_CLOUD_PROJECT)===project;
 const enabled=production&&env.ADMISSIONS_CRM_ENABLED==='true'&&env.ADMISSIONS_CRM_RUNTIME_VERIFIED==='true'&&env.ADMISSIONS_CRM_BINDING_VERIFIED==='true'&&env.ADMISSIONS_CRM_PRIVACY_APPROVED==='true'&&env.ADMISSIONS_CRM_RETENTION_VERIFIED==='true'&&/^[a-f0-9]{40}$/.test(registryCommit??'')&&auth?.app?.options?.projectId===project&&db?.projectId===project&&typeof createIntake==='function'&&typeof rateSecret==='string'&&rateSecret.length>=32;
 if(!enabled)return createProductionCrmHandler();
 const currentOwner=verify=>({token,read})=>withVerifiedOwnerRead({token,verify,readTransaction:fn=>fn(read)},principal=>principal);
 const make=verify=>createIntake({db,authorize:currentOwner(verify),rateSecret,registryCommit,enabled:true});
 const physicalEnabled=env.ADMISSIONS_CRM_PHYSICAL_ENABLED==='true'&&env.ADMISSIONS_CRM_PHYSICAL_PRIVACY_APPROVED==='true';
 const createPhysical=verify=>physicalEnabled?createIntake({db,authorize:currentOwner(verify),rateSecret,registryCommit,enabled:true,channel:'physical',physicalRetentionDays:Number(env.ADMISSIONS_CRM_PHYSICAL_RETENTION_DAYS)}):null;
 const idVerify=token=>auth.verifyIdToken(token,true),sessionVerify=token=>auth.verifySessionCookie(token,true);
 const physicalSessionService=createPhysical(sessionVerify);
 const combine=(online,physical)=>({...online,async context(token,input){
  // Each scope is independently checked against the same current verified admin.
  const scopes=[];for(const svc of [online,physical])if(svc)try{scopes.push(await svc.context(token,input));}catch{}
  if(!scopes.length||scopes.some(s=>typeof s.owner?.displayName!=='string'||!s.owner.displayName.trim()||s.owner.displayName!==scopes[0].owner?.displayName))throw Error('CRM unavailable');
  return {...scopes[0],availableScopes:scopes};
 }});
 const idTokenService=combine(make(idVerify),createPhysical(idVerify)),sessionService=combine(make(sessionVerify),physicalSessionService);
 const csrfSecret=createHmac('sha256',rateSecret).update('tiny-steps-admissions/crm-csrf/key/v1').digest('hex');
 return createProductionCrmHandler({enabled:true,auth,idTokenService,sessionService,physicalSessionService,csrfSecret,renewalEnabled:env.ADMISSIONS_CRM_PERSISTENT_SESSION_ENABLED==='true'});
}
