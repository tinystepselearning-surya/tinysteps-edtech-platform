import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {verifyAcademyIsolation,canonicalEntries} from '../scripts/ga01-academy-isolation.mjs';
import {readBaseline} from '../scripts/ga01-csp-review.mjs';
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
