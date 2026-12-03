// Build the private overlay only. No public Hosting mutation, Firebase config or deployable bundle.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,rmSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(resolve(root,p),'utf8');
const digest=x=>createHash('sha256').update(x).digest('hex');
function once(s,a,b){assert.equal(s.split(a).length,2,'Unexpected shared workspace source');return s.replace(a,b);}
export function privateEditorialOverlay(){
 const dir='infrastructure/admissions/emulator/';
 let html=read(dir+'editorial-portal.html'),js=read(dir+'editorial-portal.js');
 html=once(html,'Academic Publishing Studio · local review','Academic Publishing Studio · activation held');
 html=once(html,'Isolated Firebase rehearsal · synthetic accounts · no live publication','Private editorial workspace candidate · activation pending · no live publication');
 html=once(html,'<script src="/surya/blogs/portal.js" defer></script>','<script type="module" src="/surya/blogs/portal.js"></script>');
 html=once(html,'<button id="signin" class="primary">Sign in</button>','<button id="signin" class="primary" disabled>Sign in (activation pending)</button>');
 html=once(html,'<button id="readershipReview">Preview readership report</button>','<button id="readershipReview" hidden>Readership reporting unavailable</button>');
 js=once(js,"const r=await api('login',{email:$('email').value.trim().toLowerCase(),password:$('password').value});","if(!editorialWorkspaceEnabled)throw Error('Editorial workspace activation pending');\n  const r=await requestEditorialSession({email:$('email').value.trim().toLowerCase(),password:$('password').value});");
 js=once(js,"cache:'no-store'});","cache:'no-store',redirect:'error'});");
 js=once(js,"{Authorization:'Bearer '+token}","{Authorization:'Bearer '+token,'X-Editorial-Session':session.sessionKey}");
 // Existing event handlers and DOM remain shared. Ensure task cleanup cannot re-enable held sign-in.
 js=once(js,"for(const b of document.querySelectorAll('button'))b.disabled=false;","for(const b of document.querySelectorAll('button'))b.disabled=b.id==='signin'&&!editorialWorkspaceEnabled;");
 js="import {editorialWorkspaceEnabled,requestEditorialSession} from './signin.js';\n"+js;
 const files={'surya/blogs/index.html':html,'surya/blogs/portal.js':js,'surya/blogs/portal.css':read(dir+'editorial-portal.css'),'surya/blogs/signin.js':read('infrastructure/admissions/production/editorial-browser-signin.mjs')};
 assert.match(html,/noindex,nofollow,noarchive/);assert.doesNotMatch(js,/api\('login'/);assert.match(files['surya/blogs/signin.js'],/editorialWorkspaceEnabled=false/);
 return files;
}
export function buildHeldEditorialOverlay(){
 const base=resolve(root,'release-evidence/admissions-hosting-release'),publicManifest=readFileSync(join(base,'manifest.json')),manifest=JSON.parse(publicManifest);
 const cfg=JSON.parse(read('firebase.admissions-multibrand-public.json'));
 assert.equal(manifest.productionAuthorized,false);assert.equal(manifest.deployAuthorized,false);
 const liveFiles=manifest.files;assert.ok(Array.isArray(liveFiles));
 // No writing to the public candidate tree. The overlay is not a Hosting release config.
 const files=privateEditorialOverlay(),out=resolve(root,'release-evidence/admissions-dal-private-overlay');
 assert.ok(liveFiles.every(x=>!String(x.path??x.file??'').startsWith('surya/blogs/')));
 const headers=cfg.hosting.headers.find(h=>h.source==='/surya/**').headers;
 assert.ok(headers.some(x=>x.key==='Cache-Control'&&x.value==='no-store'));
 assert.ok(headers.some(x=>x.key==='X-Robots-Tag'&&x.value.includes('noindex')));
 assert.ok(headers.some(x=>x.key==='Content-Security-Policy'&&x.value.includes('https://identitytoolkit.googleapis.com')));
 rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
 for(const [path,body] of Object.entries(files)){const p=join(out,'overlay',path);mkdirSync(resolve(p,'..'),{recursive:true});writeFileSync(p,body);}
 const report={mode:'HELD_PRIVATE_OVERLAY_ONLY',sourceHead:manifest.sourceHead,publicManifestDigest:digest(publicManifest),files:Object.entries(files).map(([path,body])=>({path,sha256:digest(body)})),headers,proposedApiPrefix:'/surya/blogs/api/',activationEnabled:false,liveRewriteAdded:false,productionAuthorized:false,deployAuthorized:false};
 assert.equal(digest(readFileSync(join(base,'manifest.json'))),report.publicManifestDigest);
 writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(buildHeldEditorialOverlay(),null,2));
