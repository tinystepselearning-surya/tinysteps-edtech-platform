// Separate owner-review artifact. No deployment or live contacts.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,cpSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {validateArtifact} from './search-release.mjs';
import {campusChoices,programmeChoices,streamChoices,levelChoices,physicalPublicNotice} from '../infrastructure/admissions/public-enquiry/functions/physical-public-source.mjs';
const base=resolve('release-evidence/admissions-crm-production'),out=resolve('release-evidence/admissions-campus-intake-review'),site=join(out,'site');
const json=p=>JSON.parse(readFileSync(p,'utf8')),sha=b=>createHash('sha256').update(b).digest('hex'),head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const original=json(join(base,'hosting-manifest.json')),config={hosting:json(join(base,'firebase-config-proposal.json')).hosting};
assert.equal(original.sourceHead,head);assert.equal(original.mode,'PRODUCTION_CRM_CANDIDATE_ONLY');assert.equal(original.deployAuthorized,false);
const before=validateArtifact('admissions',join(base,'site'),original,config);assert.ok(!existsSync(out));mkdirSync(out,{recursive:true});cpSync(join(base,'site'),site,{recursive:true});
const client=readFileSync('scripts/sri-raama-public-intake-client.js'),css=readFileSync('scripts/sri-raama-public-intake.css'),integrity='sha256-'+createHash('sha256').update(client).digest('base64');
const files=new Map(original.files.map(f=>[f.path,{...f}])),changed=[];
for(const [path,bytes] of [['assets/sr-public-intake.js',client],['assets/sr-public-intake.css',css]]){assert.ok(!files.has(path));writeFileSync(join(site,path),bytes,{flag:'wx'});files.set(path,{path,sha256:sha(bytes)});}
const labels={jee:'JEE Main & Advanced',neet:'NEET UG',eapcet:'EAPCET (TG & AP)',mpc:'MPC',bipc:'BiPC',mec:'MEC',cec:'CEC',undecided:'Help me choose','class-10':'Class 10','class-11':'Class 11','class-12':'Class 12','completed-class-12':'Completed Class 12',other:'Other',kukatpally:'Kukatpally',nizampet:'Nizampet',mehdipatnam:'Mehdipatnam','miyapur-ac':'Miyapur AC Boys','miyapur-girls':'Miyapur Girls',gudimalkapur:'Gudimalkapur'};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const options=(list,chosen)=>list.map(k=>'<option value="'+esc(k)+'"'+(k===chosen?' selected':'')+'>'+esc(labels[k]??k)+'</option>').join('');
const select=(name,label,list,chosen)=>'<label>'+label+'<select name="'+name+'" required>'+options(list,chosen)+'</select></label>';
const button='<button type="button" class="sr-public-enquire" data-sr-public-enquire>Enquire Now</button>';
for(const route of original.routes.filter(r=>r.indexable&&r.path.startsWith('/sri-raama/'))){
 const p=route.path.slice(1)+'index.html',old=readFileSync(join(site,p),'utf8');
 const programme=route.path.match(/^\/sri-raama\/programmes\/([^/]+)\/$/)?.[1],campus=route.path.match(/^\/sri-raama\/campuses\/([^/]+)\/$/)?.[1];
 const selected=['tg-eapcet','ap-eapcet'].includes(programme)?'eapcet':programmeChoices.includes(programme)?programme:'jee',preferred=campusChoices.includes(campus)?campus:'';
 const dialog='<dialog id="sr-public-intake" aria-labelledby="sr-public-intake-title"><div class="sr-public-intake-inner"><button type="button" data-sr-public-close class="sr-public-close" aria-label="Close enquiry">×</button><p class="sr-public-kicker">SRI RAAMA · ADMISSIONS</p><h2 id="sr-public-intake-title">Admission enquiry</h2><p>Share your preferences and our admissions team will contact you.</p><form id="sr-public-form" method="post" data-notice="'+physicalPublicNotice+'" data-path="'+esc(route.path)+'"><fieldset disabled><div class="sr-public-name-row"><label>Parent / guardian name<input name="adultName" autocomplete="section-parent name" required minlength="2" maxlength="80"></label><label>Student name<input name="studentName" autocomplete="section-student name" required minlength="2" maxlength="80"></label></div><label>Parent mobile / WhatsApp number<input name="mobile" type="tel" autocomplete="section-parent tel" inputmode="tel" required maxlength="32"></label>'+select('programme','Programme',programmeChoices,selected)+select('stream','Stream',streamChoices,['mpc','bipc','mec','cec'].includes(selected)?selected:'undecided')+select('level','Current class',levelChoices,'class-10')+'<label>Preferred campus<select name="campusPreference"><option value=""'+(!preferred?' selected':'')+'>Help me choose</option>'+options(campusChoices,preferred)+'</select></label><label class="sr-public-consent"><input type="checkbox" name="callbackRequested" required> I am the parent/guardian or an adult applicant and agree to be contacted about this enquiry.</label><p class="sr-public-note">We use these details to respond to your enquiry, not for marketing. Adult applicants may enter their own name in both fields.</p><button type="submit" class="sr-public-enquire">Submit enquiry</button></fieldset><p role="status" aria-live="polite"></p></form><p><a href="https://wa.me/919618398383" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Prefer WhatsApp? Contact Tiny Steps admissions</a></p></div></dialog>';
 assert.equal(old.split('</head>').length,2);assert.equal(old.split('</body>').length,2);assert.ok(!old.includes('sr-public-intake'));
 let next=old.replace('</head>','<link rel="stylesheet" href="/assets/sr-public-intake.css"></head>');
 if(next.includes('<div class="sr-enquiry-actions">'))next=next.replace('<div class="sr-enquiry-actions">','<div class="sr-enquiry-actions">'+button);
 else if(next.includes('<div class="hero-actions">'))next=next.replace('<div class="hero-actions">','<div class="hero-actions">'+button);
 else{assert.equal(next.split('</main>').length,2);next=next.replace('</main>','<div class="wrap sr-enquiry-wrap">'+button+'</div></main>');}
 // Existing anchors remain useful without JS. The client enhances only labelled enquiry/apply CTA links.
 next=next.replace('</body>',dialog+'<script defer src="/assets/sr-public-intake.js" integrity="'+integrity+'"></script></body>');
 writeFileSync(join(site,p),next);files.set(p,{path:p,sha256:sha(next)});changed.push(route.path);
}
assert.ok(changed.includes('/sri-raama/')&&changed.includes('/sri-raama/apply/')&&changed.length>=20);
for(const rule of config.hosting.headers.filter(r=>['/sri-raama','/sri-raama/**'].includes(r.source))){
 const csp=rule.headers.find(h=>h.key==='Content-Security-Policy');assert.ok(csp.value.includes("connect-src 'none'")&&csp.value.includes('script-src '));
 csp.value=csp.value.replace(/script-src ([^;]+)/,'script-src $1 '+ "'"+integrity+"'").replace("connect-src 'none'","connect-src https://admissions.tinystepslearning.com/api/public-enquiry");
}
assert.equal(config.hosting.rewrites.filter(r=>r.source==='/api/public-enquiry').length,1);
const manifest={...original,mode:'CAMPUS_PUBLIC_INTAKE_REVIEW_NO_DEPLOYMENT',files:[...files.values()].sort((a,b)=>a.path.localeCompare(b.path)),publicEnquiry:{mode:'CAMPUS_FAMILY_FORM_REVIEW',routes:changed,networkSubmission:false,firestoreWrites:false,whatsappDelivery:false},productionAuthorized:false,deployAuthorized:false};
const report=validateArtifact('admissions',site,manifest,config);assert.deepEqual(Object.keys(report.urls),Object.keys(before.urls));assert.equal(report.sitemapHash,before.sitemapHash);assert.equal(report.robotsHash,before.robotsHash);
for(const [name,data] of Object.entries({'manifest.json':manifest,'firebase.campus-intake.review.json':config,'search-report.json':report}))writeFileSync(join(out,name),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
console.log('Campus intake candidate: '+changed.length+' indexed Sri Raama routes; preserved CRM and public API; no deployment.');
