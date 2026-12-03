import {initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {getAppCheck} from 'firebase-admin/app-check';
import {onRequest} from 'firebase-functions/v2/https';
import {defineSecret} from 'firebase-functions/params';
import {project,createEnquiryService,familyNoticeVersion,EnquiryError} from './contract.mjs';
import {familyIntakeActivationApproved,basicFamilyIntakeActivationApproved} from './lifecycle.mjs';
import {createFirestoreEnquiryStore} from './firestore-store.mjs';
import {createEnquiryHandler} from './handler.mjs';
import {physicalPublicOrigin,physicalPublicActivationApproved,createPublicPhysicalService} from './physical-public-source.mjs';
import {createAppCheckVerifier,validWebAppId} from './app-check-boundary.mjs';
import {createDiagnosticStore,createProductionDiagnosticHandler} from './production-diagnostic.mjs';
// Separate codebase from owner session; no production activation in this candidate.
const rateSecret=defineSecret('ADMISSIONS_PUBLIC_ENQUIRY_RATE_SECRET');
const app=initializeApp({projectId:project});
export const admissionsPublicEnquiry=onRequest({
 region:'asia-south1',serviceAccount:'admissions-public-enquiry@tiny-steps-admissions.iam.gserviceaccount.com',
 maxInstances:2,minInstances:0,timeoutSeconds:15,memory:'256MiB',cors:false,invoker:'public',secrets:[rateSecret]
},async(req,res)=>{
 const production=process.env.FUNCTIONS_EMULATOR!=='true'&&!process.env.FIRESTORE_EMULATOR_HOST&&!process.env.FIREBASE_AUTH_EMULATOR_HOST&&(process.env.GCLOUD_PROJECT??process.env.GOOGLE_CLOUD_PROJECT)===project;
 const allowedAppId=process.env.ADMISSIONS_ACADEMY_APP_CHECK_APP_ID;
 const retentionDays=Number(process.env.ADMISSIONS_PUBLIC_ENQUIRY_RETENTION_DAYS);
 if(req.get('Origin')===physicalPublicOrigin){
  if(!physicalPublicActivationApproved(process.env,{production,retentionDays}))return createEnquiryHandler({allowedOrigin:physicalPublicOrigin})(req,res);
  const submit=createPublicPhysicalService({enabled:true,store:createFirestoreEnquiryStore(getFirestore(app)),retentionDays,rateSecret:rateSecret.value()});
  return createEnquiryHandler({enabled:true,mode:'basic',allowedOrigin:physicalPublicOrigin,submit})(req,res);
 }
 const policy={noticeVersion:familyNoticeVersion,retentionDays,production};
 const basic=basicFamilyIntakeActivationApproved(process.env,policy);
 const enabled=basic||familyIntakeActivationApproved(process.env,policy);
 // The flag remains unset; no contact collection until IAM, notice, TTL, App Check and deployment are approved.
 if(!enabled)return createEnquiryHandler()(req,res);
 const submit=createEnquiryService({enabled:true,store:createFirestoreEnquiryStore(getFirestore(app)),retentionDays,rateSecret:rateSecret.value(),mode:basic?'basic':'app-check'});
 const verifyClient=basic?undefined:createAppCheckVerifier({appCheck:getAppCheck(app),allowedAppId,resolveRateSubject:request=>request.ip});
 // Only the approved family notice is accepted on future live intake. The self-declared parent/guardian or adult consent is not proof of verified authority.
 return createEnquiryHandler({enabled:true,mode:basic?'basic':'app-check',submit:async(data,client)=>{if(data?.version!==3)throw new EnquiryError(400,'INVALID_ENQUIRY');return submit(data,client);},verifyClient})(req,res);
});

// A separate private diagnostic function, not a public intake path. Disabled unless explicitly staged.
export const admissionsEnquiryDiagnostic=onRequest({
 region:'asia-south1',serviceAccount:'admissions-public-enquiry@tiny-steps-admissions.iam.gserviceaccount.com',
 maxInstances:1,minInstances:0,timeoutSeconds:30,memory:'256MiB',cors:false,invoker:'private'
},async(req,res)=>{
 const production=process.env.FUNCTIONS_EMULATOR!=='true'&&!process.env.FIRESTORE_EMULATOR_HOST&&!process.env.FIREBASE_AUTH_EMULATOR_HOST&&(process.env.GCLOUD_PROJECT??process.env.GOOGLE_CLOUD_PROJECT)===project;
 const allowedAppId=process.env.ADMISSIONS_ACADEMY_APP_CHECK_APP_ID;
 const enabled=production&&process.env.ADMISSIONS_PUBLIC_ENQUIRY_DIAGNOSTIC_ENABLED==='true'&&process.env.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED==='false'&&process.env.ADMISSIONS_PUBLIC_ENQUIRY_INGRESS_VERIFIED==='false'&&validWebAppId(allowedAppId);
 if(!enabled)return createProductionDiagnosticHandler()(req,res);
 return createProductionDiagnosticHandler({enabled:true,allowedAppId,appCheck:getAppCheck(app),probe:createDiagnosticStore(getFirestore(app))})(req,res);
});
