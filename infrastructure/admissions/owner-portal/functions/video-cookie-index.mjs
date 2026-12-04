// Held candidate only: independent video service account and dedicated CSRF secret.
import {initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {onRequest} from 'firebase-functions/v2/https';
import {defineSecret} from 'firebase-functions/params';
import {project} from './owner-session.mjs';
import {createVideoCookieHandler} from './video-cookie-session.mjs';
const app=initializeApp({projectId:project});
const csrfKey=defineSecret('ADMISSIONS_VIDEO_SESSION_CSRF_KEY');
export const admissionsVideoSessionAdmin=onRequest({region:'asia-south1',serviceAccount:'admissions-video-admin@tiny-steps-admissions.iam.gserviceaccount.com',secrets:[csrfKey],maxInstances:2,minInstances:0,timeoutSeconds:20,memory:'256MiB',cors:false,invoker:'public'},async(req,res)=>{
 const production=process.env.FUNCTIONS_EMULATOR!=='true'&&!process.env.FIRESTORE_EMULATOR_HOST&&!process.env.FIREBASE_AUTH_EMULATOR_HOST&&(process.env.GCLOUD_PROJECT??process.env.GOOGLE_CLOUD_PROJECT)===project;
 const enabled=production&&process.env.ADMISSIONS_VIDEO_ADMIN_ENABLED==='true'&&process.env.ADMISSIONS_VIDEO_COOKIE_SESSION_ENABLED==='true';
 return createVideoCookieHandler({enabled,auth:getAuth(app),db:getFirestore(app),csrfSecret:enabled?csrfKey.value():undefined})(req,res);
});
