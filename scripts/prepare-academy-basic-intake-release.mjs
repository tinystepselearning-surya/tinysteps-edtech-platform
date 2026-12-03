// CF-R30: separate no-App-Check release, based on verified full-learning artifact.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,cpSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {canonicalEnquiryEntries} from '../packages/academy/site/canonical-enquiry-experience.mjs';
import {overlayFamilyIntakeDialog,planOnlineEnquiryRouting} from '../packages/academy/site/online-enquiry-release-plan.mjs';
import {validateArtifact} from './search-release.mjs';
const base=resolve('release-evidence/academy-full-learning-public'),out=resolve('release-evidence/academy-basic-intake-review'),site=join(out,'site');
const json=p=>JSON.parse(readFileSync(p,'utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
assert.ok(!existsSync(out),'Fresh review output required');
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),manifest=json(join(base,'manifest.json')),config=json(join(base,'firebase.unified-public.json')),browser=json(join(base,'full-learning-hosting-verification.json'));
assert.equal(manifest.sourceHead,head);assert.equal(manifest.mode,'UNIFIED_FULL_LEARNING_PUBLIC_CANDIDATE_NO_DEPLOYMENT');assert.equal(manifest.routes,787);assert.equal(manifest.indexable,787);assert.equal(manifest.deployAuthorized,false);
assert.equal(browser.sourceHead,head);assert.equal(browser.rows.length,4);assert.ok(browser.rows.every(r=>r.status==='passed'));
const before=validateArtifact('academy',join(base,'site'),manifest,config);
const routing=planOnlineEnquiryRouting(config,json('firebase.admissions-multibrand-public.json'));
const csp=config.hosting.headers[0].headers.find(h=>h.key.toLowerCase()==='content-security-policy');
assert.equal(csp.value,routing.academy.baselineCsp);csp.value=csp.value.replace("connect-src 'none'","connect-src https://admissions.tinystepslearning.com/api/public-enquiry");
mkdirSync(out,{recursive:true});cpSync(join(base,'site'),site,{recursive:true});
const files=new Map(manifest.files.map(f=>[f.path,{...f}])),changed=[];
for(const route of canonicalEnquiryEntries)for(const [p,payload] of [[route==='/'?'index.html':route.slice(1)+'index.html',false],['academy-shell-routes/'+(route==='/'?'home':route.slice(1,-1))+'.js',true]]){
 const file=join(site,p),old=readFileSync(file,'utf8'),next=overlayFamilyIntakeDialog(route,old,{payload});
 // Keep an independent generic WhatsApp route in the online panel before any receipt.
 const anchor='<div data-enquiry-whatsapp-slot hidden></div>';
 const fallback='<div data-enquiry-whatsapp-slot hidden></div><p><a class="academy-enquire-chat" href="https://wa.me/919618398383" referrerpolicy="no-referrer">Prefer WhatsApp? Contact our team</a></p>';
 let final;
 if(payload){const data=JSON.parse(next.slice('export default '.length,-2));assert.equal(data.body.split(anchor).length,2);data.body=data.body.replace(anchor,fallback);final='export default '+JSON.stringify(data)+';\n';}
 else{assert.equal(next.split(anchor).length,2);final=next.replace(anchor,fallback);}
 assert.notEqual(old,final);writeFileSync(file,final);files.set(p,{path:p,sha256:sha(final)});changed.push(p);
}
assert.equal(new Set(changed).size,14);
const dir=join(site,'academy-enquiry');assert.ok(!existsSync(dir));mkdirSync(dir);
for(const [from,name] of [['online-enquiry-basic-entry.mjs','online-enquiry-firebase.mjs'],['online-enquiry-form.mjs','online-enquiry-form.mjs'],['online-coaching-routes.mjs','online-coaching-routes.mjs']]){
 const bytes=readFileSync(join('packages/academy/site',from)),path='academy-enquiry/'+name;writeFileSync(join(site,path),bytes);files.set(path,{path,sha256:sha(bytes)});
}
const candidate={...manifest,mode:'FULL_LEARNING_BASIC_INTAKE_REVIEW_NO_DEPLOYMENT',onlineEnquiryCta:{mode:'CANONICAL_FAMILY_BASIC_FORM',routes:canonicalEnquiryEntries,contactInputsEnabled:false,networkSubmission:false,productionAuthorized:false,appCheckRequired:false},files:[...files.values()].sort((a,b)=>a.path.localeCompare(b.path)),deployAuthorized:false,productionAuthorized:false};
for(const f of manifest.files)if(!changed.includes(f.path))assert.equal(files.get(f.path).sha256,f.sha256);
const report=validateArtifact('academy',site,candidate,config);
assert.deepEqual(Object.keys(report.urls),Object.keys(before.urls));assert.equal(report.sitemapHash,before.sitemapHash);assert.equal(report.robotsHash,before.robotsHash);
for(const [name,data] of Object.entries({'manifest.json':candidate,'firebase.basic-intake.review.json':config,'search-report.json':report,'release-review.json':{sourceHead:head,mode:candidate.mode,changedCanonicalFiles:14,addedLocalModules:3,indexableRoutes:787,appCheckRequired:false,whatsappFallbackPreserved:true,productionAuthorized:false,deployAuthorized:false,required:['owner privacy and family consent approval','approved retention and active TTL','authorized owner access','explicit activation','one controlled live receipt and CRM acceptance']}}))writeFileSync(join(out,name),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
console.log('Basic lead collection review: 787 routes, direct JSON intake, no Firebase browser SDK; no deployment.');
