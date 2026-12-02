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
 const idTokenService=make(token=>auth.verifyIdToken(token,true)),sessionService=make(token=>auth.verifySessionCookie(token,true));
 const csrfSecret=createHmac('sha256',rateSecret).update('tiny-steps-admissions/crm-csrf/key/v1').digest('hex');
 return createProductionCrmHandler({enabled:true,auth,idTokenService,sessionService,csrfSecret});
}
