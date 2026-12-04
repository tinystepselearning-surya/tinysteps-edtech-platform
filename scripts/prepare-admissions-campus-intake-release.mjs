// Held campus intake artifact, derived from the exact CRM release candidate.
 // No Firebase CLI, network calls or activation flags. Registration is supplied
 // by the owner only after verifying a separate Firebase App Check web app.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,cpSync,mkdirSync,existsSync,readdirSync,lstatSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {renderCampusEnquiryCandidate} from '../packages/admissions/campus-enquiry-form.mjs';
import {validateCampusRegistration} from '../packages/admissions/campus-enquiry-firebase-bootstrap.mjs';
import {familyProviderSources} from '../packages/academy/site/online-enquiry-release-plan.mjs';
import {validateArtifact,verifyManifestFiles} from './search-release.mjs';
const args=process.argv.slice(2);
assert.ok(args.length===0||args.length===2&&args[0]==='--registration','Usage: no arguments for held review; --registration /private/path/to/public-web-config.json for provider candidate');
const registration=args.length?validateCampusRegistration(JSON.parse(readFileSync(resolve(args[1]),'utf8'))):null;
assert.ok(!registration||!process.env.CI&&!process.env.GITHUB_ACTIONS,'Real registration is owner-local only');
const base=resolve('release-evidence/admissions-crm-production'),out=resolve('release-evidence/admissions-campus-intake-release-review'),site=join(out,'site');
const json=p=>JSON.parse(readFileSync(p,'utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.ok(!existsSync(out),'Fresh held output required');
const previous=json(join(base,'hosting-manifest.json')),runtime=json(join(base,'runtime-manifest.json')),config=json(join(base,'firebase-config-proposal.json'));
assert.equal(previous.sourceHead,head);assert.equal(runtime.sourceHead,head);assert.equal(previous.mode,'PRODUCTION_CRM_CANDIDATE_ONLY');assert.equal(previous.deployAuthorized,false);assert.equal(runtime.cloudDeploymentAuthorized,false);
assert.equal(config.hosting.site,'tiny-steps-admissions');
assert.deepEqual(config.hosting.rewrites.find(r=>r.source==='/api/campus-enquiry'),{source:'/api/campus-enquiry',function:{functionId:'admissionsCampusEnquiry',region:'asia-south1'}});
assert.deepEqual(config.functions.map(f=>f.codebase),['admissions-owner','admissions-public-enquiry']);
const before=validateArtifact('admissions',join(base,'site'),previous,config);
for(const [dir,files] of [['functions',runtime.files],['public-enquiry-functions',runtime.publicEnquiry.files]])verifyManifestFiles(join(base,dir),files);
mkdirSync(out,{recursive:true});cpSync(join(base,'site'),site,{recursive:true});
for(const dir of ['functions','public-enquiry-functions'])cpSync(join(base,dir),join(out,dir),{recursive:true});
const route='/sri-raama/apply/',page='sri-raama/apply/index.html',assetDir='sri-raama/apply/callback-assets',assetUrl='/'+assetDir+'/';
const files=new Map(previous.files.map(f=>[f.path,{...f}]));
assert.ok(files.has(page));assert.ok(!existsSync(join(site,assetDir)));
mkdirSync(join(site,assetDir),{recursive:true});
function add(path,bytes){
 assert.ok(!files.has(path)&&!existsSync(join(site,path)),'Asset collision');
 writeFileSync(join(site,path),bytes,{flag:'wx'});files.set(path,{path,sha256:sha(bytes)});
}
const css='#campus-enquiry-candidate{max-width:720px;margin:2rem auto;padding:1.5rem;background:#fff;border:1px solid #d9e2ef;border-radius:12px;color:#172b4d}#campus-enquiry-candidate fieldset{border:0;margin:0;padding:0;display:grid;gap:1rem}#campus-enquiry-candidate label{display:block;font-weight:600}#campus-enquiry-candidate input:not([type=checkbox]),#campus-enquiry-candidate select{display:block;width:100%;max-width:100%;box-sizing:border-box;margin-top:.35rem;padding:.7rem;border:1px solid #a9b8cc;border-radius:6px;font:inherit;color:inherit;background:#fff}#campus-enquiry-candidate button{margin-top:1rem;padding:.8rem 1.4rem;border:0;border-radius:6px;background:#173c76;color:white;font:inherit;font-weight:600}#campus-enquiry-candidate button:disabled{opacity:.55}#campus-enquiry-candidate p[role=status]{min-height:1.5em}';
add(assetDir+'/form.css',css);
let moduleTag='';
if(registration){
 const pkg=json(resolve('node_modules/firebase/package.json'));assert.equal(pkg.version,'13.4.0','Install pinned Firebase SDK before building provider candidate');
 const {build}=await import('vite');
 const analytics=id=>/(?:^|\/)(?:@firebase\/analytics(?:-compat)?|firebase\/analytics(?:-compat)?)(?:\/|$|\?)/i.test(String(id).replaceAll('\\','/'));
 let verified=false;
 await build({configFile:false,plugins:[{name:'campus-no-analytics',enforce:'pre',transform(_code,id){if(analytics(id))this.error('Analytics forbidden');},generateBundle(){for(const id of this.getModuleIds())if(analytics(id))this.error('Analytics forbidden');verified=true;}}],logLevel:'warn',build:{outDir:join(site,assetDir),emptyOutDir:false,target:'es2022',sourcemap:false,reportCompressedSize:false,lib:{entry:resolve('packages/admissions/campus-enquiry-firebase-entry.mjs'),formats:['es'],fileName:()=> 'campus-enquiry-firebase.mjs'},rollupOptions:{output:{chunkFileNames:'sdk-[hash].mjs'}}}});
 assert.equal(verified,true);
 const chunks=readdirSync(join(site,assetDir)).filter(x=>x!=='form.css').sort();
 assert.ok(chunks.length>1&&chunks.includes('campus-enquiry-firebase.mjs'));
 for(const name of chunks){assert.match(name,/^(?:campus-enquiry-firebase|sdk-[A-Za-z0-9_-]+)\.mjs$/);const path=assetDir+'/'+name;const st=lstatSync(join(site,path));assert.ok(st.isFile()&&!st.isSymbolicLink());files.set(path,{path,sha256:sha(readFileSync(join(site,path)))});}
 // Configuration contains only public Firebase browser identifiers; no passwords,
 // tokens, service credentials or deployment switches. Never use synthetic values.
 const entry="import {bindConfiguredCampusForm} from './campus-enquiry-firebase.mjs';\nconst form=document.getElementById('campus-enquiry-form');\ntry{const dispose=bindConfiguredCampusForm(form,"+JSON.stringify(registration)+");window.addEventListener('pagehide',dispose,{once:true});}catch{form.querySelector('[role=status]').textContent='Online callback unavailable. Please contact admissions directly.';}\n";
 add(assetDir+'/entry.mjs',entry);moduleTag='<script type="module" src="'+assetUrl+'entry.mjs"></script>';
 // Only the apply document needs the provider policy. Exact and subtree rules
 // follow the unchanged baseline rule. Actual emitted headers and live provider
 // must be tested on the production-origin candidate before activation.
 const baseline=config.hosting.headers.find(h=>h.source==='/sri-raama/**');assert.ok(baseline);
 const policy=baseline.headers.find(h=>h.key==='Content-Security-Policy');assert.match(policy.value,/connect-src 'none'/);assert.match(policy.value,/script-src 'sha256-/);
 const csp=policy.value.replace('script-src ','script-src \'self\' '+familyProviderSources.script.join(' ')+' ').replace("connect-src 'none'","connect-src 'self' "+familyProviderSources.connect.join(' '))+'; frame-src '+familyProviderSources.frame.join(' ');
 for(const source of ['/sri-raama/apply','/sri-raama/apply/**']){
  assert.ok(!config.hosting.headers.some(h=>h.source===source),'Apply policy changed; review required');
  config.hosting.headers.push({source,headers:baseline.headers.map(h=>h.key==='Content-Security-Policy'?{...h,value:csp}:{...h})});
 }
}
const original=readFileSync(join(site,page),'utf8');
assert.equal(original.split('</main>').length,2);assert.equal(original.split('</head>').length,2);assert.ok(!original.includes('id="campus-enquiry-form"'));
const form=renderCampusEnquiryCandidate({landingPath:route,releaseCopy:true});
const status=registration?'':'<p>Online callback submission is not yet available. Please use the contact options on this page.</p>';
const modified=original.replace('</main>','<div class="wrap">'+status+form+'</div></main>').replace('</head>','<link rel="stylesheet" href="'+assetUrl+'form.css">'+moduleTag+'</head>');
writeFileSync(join(site,page),modified);files.set(page,{path:page,sha256:sha(modified)});
for(const f of previous.files)if(f.path!==page)assert.equal(files.get(f.path).sha256,f.sha256,'Unrelated release file changed');
const manifest={...previous,mode:'CAMPUS_ENQUIRY_RELEASE_REVIEW_NO_DEPLOYMENT',files:[...files.values()].sort((a,b)=>a.path.localeCompare(b.path)),campusIntake:{route,endpoint:'/api/campus-enquiry',formPackaged:true,controlsInitiallyDisabled:true,providerBundleIncluded:!!registration,providerCspVerified:false,productionAuthorized:false,networkSubmissionAuthorized:false},productionAuthorized:false,deployAuthorized:false};
const after=validateArtifact('admissions',site,manifest,config);
assert.deepEqual(Object.keys(after.urls).sort(),Object.keys(before.urls).sort());assert.equal(after.sitemapHash,before.sitemapHash);assert.equal(after.robotsHash,before.robotsHash);
verifyManifestFiles(join(base,'site'),previous.files);
for(const [name,value] of Object.entries({'manifest.json':manifest,'firebase-config-proposal.json':config,'search-report.json':after,'runtime-manifest.json':runtime,'release-review.json':{mode:manifest.mode,sourceHead:head,formPage:page,providerBundleIncluded:!!registration,appId:registration?.appId??null,liveProviderVerified:false,productionAuthorized:false,deployAuthorized:false,required:['adopted registry and approved CRM publication','verified campus app registration and provider CSP/ingress','privacy and TTL acceptance','live Hosting inventory/rewrites reconciliation','explicit deployment and acceptance']}}))writeFileSync(join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
console.log('Campus form release review assembled; native contact handoff and unrelated public/admin bytes preserved. No deployment.');
