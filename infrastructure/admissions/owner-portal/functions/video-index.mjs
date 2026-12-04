import {initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {onRequest} from 'firebase-functions/v2/https';
import {authorizeOwner,handleOwnerSession,project} from './owner-session.mjs';
const app=initializeApp({projectId:project});
import {createVideoService,handleVideoAdmin,createPublicVideoHandler} from './video-library.mjs';
const videoRuntime=()=>process.env.FUNCTIONS_EMULATOR!=='true'&&!process.env.FIRESTORE_EMULATOR_HOST&&!process.env.FIREBASE_AUTH_EMULATOR_HOST&&(process.env.GCLOUD_PROJECT??process.env.GOOGLE_CLOUD_PROJECT)===project;
export const admissionsVideoAdmin=onRequest({region:'asia-south1',serviceAccount:'admissions-video-admin@tiny-steps-admissions.iam.gserviceaccount.com',maxInstances:2,minInstances:0,timeoutSeconds:20,memory:'256MiB',cors:false,invoker:'public'},async(req,res)=>{
 if(!videoRuntime()||process.env.ADMISSIONS_VIDEO_ADMIN_ENABLED!=='true')return res.set('Cache-Control','no-store').status(503).json({error:'Video library unavailable'});
 return handleVideoAdmin(req,res,createVideoService({auth:getAuth(app),db:getFirestore(app),publicationEnabled:process.env.ADMISSIONS_VIDEO_PUBLICATION_ENABLED==='true'}));
});
export const admissionsPublicVideos=onRequest({region:'asia-south1',serviceAccount:'admissions-video-public@tiny-steps-admissions.iam.gserviceaccount.com',maxInstances:3,minInstances:0,timeoutSeconds:15,memory:'256MiB',cors:false,invoker:'public'},async(req,res)=>{
 return createPublicVideoHandler({db:getFirestore(app),enabled:videoRuntime()&&process.env.ADMISSIONS_VIDEO_PUBLICATION_ENABLED==='true'})(req,res);
});
