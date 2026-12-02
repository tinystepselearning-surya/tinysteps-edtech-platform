import {initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {getAppCheck} from 'firebase-admin/app-check';
import {onRequest} from 'firebase-functions/v2/https';
import {defineSecret} from 'firebase-functions/params';
import {project,createEnquiryService} from './contract.mjs';
import {createFirestoreEnquiryStore} from './firestore-store.mjs';
import {createEnquiryHandler} from './handler.mjs';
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
 const enabled=production&&process.env.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED==='true'&&typeof allowedAppId==='string'&&/^1:\d+:web:[a-f0-9]+$/.test(allowedAppId)&&Number.isInteger(retentionDays)&&retentionDays>=1&&retentionDays<=365;
 // The flag remains unset; no contact collection until IAM, notice, TTL, App Check and deployment are approved.
 if(!enabled)return createEnquiryHandler()(req,res);
 const submit=createEnquiryService({enabled:true,store:createFirestoreEnquiryStore(getFirestore(app)),retentionDays,rateSecret:rateSecret.value()});
 const verifyClient=async(token,request)=>{
  const result=await getAppCheck(app).verifyToken(token);
  if(result.appId!==allowedAppId||typeof request.ip!=='string'||!request.ip)return null;
  return {verified:true,appId:result.appId,rateSubject:request.ip};
 };
 return createEnquiryHandler({enabled:true,submit,verifyClient})(req,res);
});
