import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {verifyAcademyIsolation,canonicalEntries,reviewTextForAnalytics} from '../scripts/ga01-academy-isolation.mjs';
const readBaseline=()=>JSON.parse(readFileSync(new URL('../firebase.academy-public.json',import.meta.url),'utf8'));
const origin='https://academy.tinystepslearning.com';
function fixture(fn,family=false){
 const root=mkdtempSync(join(tmpdir(),'ga01-academy-isolation-'));
 try{
  const paths=[...canonicalEntries,'/jee/learning/'],entries=Object.fromEntries(paths.map(p=>[p.slice(1)+'index.html','<html><body>Learning</body></html>']));
  entries['sitemap.xml']='<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+origin+p+'</loc></url>').join('')+'</urlset>';
  entries['academy-shell-routes/home.js']='export default {};';
  if(family)entries['academy-enquiry/online-enquiry-firebase.mjs']='export const adapter=1;';
  const config=family?null:readBaseline('academy');
  const redirects=[{source:'/online-coaching/',destination:'/',type:301}];
  if(config)config.hosting.redirects=redirects;
  const manifest={mode:family?'FAMILY_INTAKE_REHEARSAL_NO_DEPLOYMENT':'UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT',sourceHead:'a'.repeat(40),deployAuthorized:false,routes:paths.length,indexable:paths.length,coachingRedirects:redirects,onlineEnquiryCta:{mode:family?'CANONICAL_FAMILY_FORM_REHEARSAL':'CANONICAL_WHATSAPP_SINGLE_SCREEN',routes:[...canonicalEntries],contactInputsEnabled:false,networkSubmission:false,...(family?{secureAdapterIncluded:true,productionAuthorized:false}:{})}};
  const write=()=>{for(const [path,body] of Object.entries(entries)){mkdirSync(dirname(join(root,path)),{recursive:true});writeFileSync(join(root,path),body);}manifest.files=Object.entries(entries).map(([path,body])=>({path,sha256:createHash('sha256').update(body).digest('hex')}));};
  write();fn(root,manifest,config,entries,write);
 }finally{rmSync(root,{recursive:true,force:true});}
}
test('both Academy artifacts have zero analytics routes; no new public pages',()=>{
 for(const family of [false,true])fixture((root,m,c)=>{const r=verifyAcademyIsolation(root,m,c);assert.equal(r.eligibleGoogleAnalyticsRoutes,0);assert.equal(r.indexableRoutes,8);assert.equal(r.familyIntakeCandidate,family);assert.equal(r.deployAuthorized,false);},family);
});
test('even hashed shell payloads and held family adapters cannot introduce Google tags',()=>{
 for(const family of [false,true])fixture((root,m,c,e,write)=>{e[family?'academy-enquiry/online-enquiry-firebase.mjs':'academy-shell-routes/home.js']='const x="https://www.googletagmanager.com/gtm.js";';write();assert.throws(()=>verifyAcademyIsolation(root,m,c),/Analytics reference/);},family);
});
test('reject widened CSP, a missing canonical entry, and a family deploy configuration',()=>{
 fixture((root,m,c)=>{const original=structuredClone(c);c.hosting.headers[0].headers.find(x=>x.key==='Content-Security-Policy').value+="; script-src-elem https:";assert.throws(()=>verifyAcademyIsolation(root,m,c));m.onlineEnquiryCta.routes.pop();assert.throws(()=>verifyAcademyIsolation(root,m,original));});
 fixture((root,m)=>assert.throws(()=>verifyAcademyIsolation(root,m,readBaseline('academy'))),true);
});

test('the reviewed SDK exception cannot be reused by another chunk, wrong digest or altered content',()=>{
 const text='const H = "firebase-js-sdk-policy", Kt = [\n  "https://www.googletagmanager.com/gtag/js",\n  "https://apis.google.com/js/api.js",\n  "https://www.google.com/recaptcha/api.js",\n  "https://www.google.com/recaptcha/enterprise.js"\n];';
 const path='academy-enquiry/sdk-PK64E0uq.mjs',sha='02cf43917cc4e65bbfca5857213226bf10640ba6c5cd578301f61f8b4f1158a1';
 assert.throws(()=>reviewTextForAnalytics(path,text,true,sha),/Analytics reference/);
 assert.throws(()=>reviewTextForAnalytics(path,text,false,sha),/Analytics reference/);
 assert.throws(()=>reviewTextForAnalytics('academy-shell-routes/home.js',text,true,sha),/Analytics reference/);
 assert.equal(reviewTextForAnalytics(path,'export const app=1;',true,sha),false);
});

test('full-learning public bundle is scanned without SDK exceptions',()=>{
 fixture((root,m,c,e,write)=>{
  m.mode='UNIFIED_FULL_LEARNING_PUBLIC_CANDIDATE_NO_DEPLOYMENT';
  m.ilpPublicRelease={path:'/learning-lab/',persistentStudentRecords:false};
  e['learning-lab/index.html']='<html><body>Learning lab</body></html>';
  e['learning-lab/assets/lab.js']='export const learning=true;';
  e['sitemap.xml']=e['sitemap.xml'].replace('</urlset>','<url><loc>'+origin+'/learning-lab/</loc></url></urlset>');
  m.routes++;m.indexable++;write();
  const report=verifyAcademyIsolation(root,m,c);
  assert.equal(report.fullLearningCandidate,true);assert.equal(report.eligibleGoogleAnalyticsRoutes,0);
  e['learning-lab/assets/lab.js']='window.dataLayer=[];';write();
  assert.throws(()=>verifyAcademyIsolation(root,m,c),/Analytics invocation/);
 });
});
