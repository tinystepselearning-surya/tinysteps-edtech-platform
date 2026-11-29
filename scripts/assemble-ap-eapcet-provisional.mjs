// Compose with the latest independently built full public Academy site. Never deploy.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync,lstatSync,existsSync,mkdirSync,cpSync} from 'node:fs';
import {resolve,relative,sep,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
function inventory(root){
 const files=[];function walk(dir){for(const name of readdirSync(dir).sort()){const p=resolve(dir,name),s=lstatSync(p);assert.ok(!s.isSymbolicLink(),'Symlink prohibited');if(s.isDirectory())walk(p);else{assert.ok(s.isFile());files.push({path:relative(root,p).split(sep).join('/'),sha256:hash(p)});}}}walk(root);return files;
}
export function assembleApProvisional(base,artifact,out){
 base=resolve(base);artifact=resolve(artifact);out=resolve(out);
 assert.ok(base!==artifact&&base!==out&&artifact!==out&&!out.startsWith(base+sep)&&!out.startsWith(artifact+sep),'Distinct paths required');
 assert.ok(!existsSync(out),'New output directory required');
 const original=inventory(base),byPath=new Map(original.map(f=>[f.path,f.sha256]));
 for(const f of ['index.html','404.html','robots.txt','sitemap.xml'])assert.ok(byPath.has(f),'Full Academy candidate missing '+f);
 assert.ok(!existsSync(resolve(base,'ap-eapcet')),'Existing AP subtree must be reconciled, not overwritten');
 const manifest=JSON.parse(readFileSync(resolve(artifact,'ap-provisional-manifest.json'),'utf8'));
 assert.equal(manifest.mode,'PROVISIONAL_AP_STUDENT_SUBTREE');assert.equal(manifest.deployAuthorized,false);
 assert.equal(manifest.questionCount,545);assert.equal(manifest.routeCount,137);assert.equal(manifest.indexable.length,8);
 assert.ok(manifest.indexable.every(u=>/^https:\/\/academy\.tinystepslearning\.com\/ap-eapcet\/(?:[a-z-]+\/)?$/.test(u))&&new Set(manifest.indexable).size===8);
 const actual=inventory(resolve(artifact,'ap-eapcet')).map(f=>({...f,path:'ap-eapcet/'+f.path}));
 assert.deepEqual(actual,manifest.files,'AP artifact does not match recorded file digests');
 assert.ok(actual.every(f=>/^ap-eapcet\/(?:[a-z0-9-]+\/)*index\.html$|^ap-eapcet\/guide\.css$|^ap-eapcet\/practice\/assets\/[A-Za-z0-9_.-]+\.(js|css)$/.test(f.path)),'Unexpected AP artifact file');
 const home=readFileSync(resolve(base,'index.html'),'utf8'),sitemap=readFileSync(resolve(base,'sitemap.xml'),'utf8'),robots=readFileSync(resolve(base,'robots.txt'),'utf8');
 assert.ok(home.includes('</body>')&&!home.includes('href="/ap-eapcet/"'),'Unexpected homepage');
 assert.ok(sitemap.includes('</urlset>')&&!sitemap.includes('/ap-eapcet/'),'Existing AP sitemap entry');
 assert.ok(!/^Disallow:\s*\/$/m.test(robots)&&!/^Disallow:\s*\/ap-eapcet/m.test(robots),'Base robots blocks release');
 cpSync(base,out,{recursive:true,errorOnExist:true,force:false});
 cpSync(resolve(artifact,'ap-eapcet'),resolve(out,'ap-eapcet'),{recursive:true,errorOnExist:true,force:false});
 // Separate from the React hydration root; does not mutate existing application routes.
 writeFileSync(resolve(out,'index.html'),home.replace('</body>','<nav aria-label="Additional Academy programmes"><a href="/ap-eapcet/">AP EAPCET preparation and free practice</a></nav></body>'));
 writeFileSync(resolve(out,'sitemap.xml'),sitemap.replace('</urlset>',manifest.indexable.map(u=>'  <url><loc>'+u+'</loc></url>').join('\n')+'\n</urlset>'));
 const files=inventory(out),finalMap=new Map(files.map(f=>[f.path,f.sha256]));
 assert.ok(original.every(f=>['index.html','sitemap.xml'].includes(f.path)||finalMap.get(f.path)===f.sha256),'Non-AP existing file changed');
 assert.ok(actual.every(f=>finalMap.get(f.path)===f.sha256));
 return {mode:'ASSEMBLED_CANDIDATE_NO_DEPLOYMENT',baseFiles:original.length,addedFiles:actual.length,totalFiles:files.length,indexableAdded:manifest.indexable.length,files,deployAuthorized:false};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){if(process.argv.length!==5)throw Error('Usage: node scripts/assemble-ap-eapcet-provisional.mjs FULL_PUBLIC_DIST AP_ARTIFACT NEW_OUTPUT');const m=assembleApProvisional(...process.argv.slice(2));console.log(JSON.stringify(m,null,2));}
