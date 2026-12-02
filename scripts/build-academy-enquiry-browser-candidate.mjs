// Produce a separate, non-Hosting SDK candidate. Requires the explicitly pinned Firebase web SDK.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'vite';
import {enquiryWebConfig} from '../packages/academy/site/online-enquiry-firebase-config.mjs';
const expected='13.4.0',pkg=JSON.parse(readFileSync('node_modules/firebase/package.json','utf8'));
assert.equal(pkg.version,expected,'Wrong isolated Firebase Web SDK version');
const out=resolve('release-evidence/admissions-multibrand/online-enquiry-browser-candidate');
assert.ok(!existsSync(out),'Use fresh candidate output');mkdirSync(out,{recursive:true});
await build({configFile:false,logLevel:'warn',build:{outDir:out,emptyOutDir:false,target:'es2022',sourcemap:false,reportCompressedSize:false,lib:{entry:resolve('packages/academy/site/online-enquiry-firebase-entry.mjs'),formats:['es'],fileName:()=> 'online-enquiry-firebase.mjs'},rollupOptions:{output:{chunkFileNames:'sdk-[hash].mjs'}}}});
const files=readdirSync(out).sort().map(path=>{assert.match(path,/\.mjs$/);const bytes=readFileSync(resolve(out,path));return {path,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};});
assert.ok(files.some(f=>f.path==='online-enquiry-firebase.mjs'));assert.ok(files.length>1,'SDK must remain lazily split');
const module=await import(new URL('../release-evidence/admissions-multibrand/online-enquiry-browser-candidate/online-enquiry-firebase.mjs',import.meta.url));
assert.equal(typeof module.bindConfiguredEnquiryForm,'function');
assert.deepEqual(module.enquiryRegistration,{projectId:enquiryWebConfig.projectId,appId:enquiryWebConfig.appId});
writeFileSync(resolve(out,'manifest.json'),JSON.stringify({mode:'ISOLATED_BROWSER_SDK_CANDIDATE',firebaseVersion:expected,enquiryRegistration:module.enquiryRegistration,liveAppCheckVerified:false,productionAuthorized:false,publicHosting:false,files},null,2)+'\n');
console.log('Online enquiry Firebase SDK candidate compiled; no initialization, public publication or live token request.');
