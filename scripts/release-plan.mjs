import {readFileSync, readdirSync, lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve,relative,sep} from 'node:path';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>JSON.parse(readFileSync(resolve(root,p),'utf8'));
const allowed=Object.freeze({academy:'tiny-steps-academy-7a886',admissions:'tiny-steps-admissions'});
export function validateTarget(name,projectId,siteId,manifest,config){
  assert.ok(Object.hasOwn(allowed,name),'Unknown division');
  const expected=allowed[name];
  assert.equal(projectId,expected,'Project mismatch');
  assert.equal(siteId,expected,'Site mismatch');
  assert.equal(manifest[name]?.projectId,expected,'Manifest project mismatch');
  assert.equal(manifest[name]?.siteId,expected,'Manifest site mismatch');
  assert.deepEqual(Object.keys(config),['hosting'],'Hosting-only configuration required');
  assert.equal(config.hosting.site,expected,'Hosting site mismatch');
  assert.equal(config.hosting.public,'apps/'+name+'/dist','Build path mismatch');
  assert.ok(!config.hosting.rewrites&&!config.hosting.redirects&&!config.hosting.predeploy&&!config.hosting.postdeploy,'Unexpected hosting behaviour');
  assert.ok(config.hosting.headers?.some(r=>r.source==='**'&&r.headers.some(h=>h.key==='X-Robots-Tag'&&h.value==='noindex, nofollow')),'Preview indexing guard missing');
}
const admissionsImages = new Set(['hero-master','hero-mobile','english','academy','admissions'].map(name=>'images/homepage/'+name+'.webp'));
export function isAllowedReleaseFile(name,rel){return /^(index\.html|404\.html|robots\.txt|assets\/[A-Za-z0-9_.-]+\.(js|css))$/.test(rel)||(name==='admissions'&&admissionsImages.has(rel));}
function hashFiles(dir,division){
  const entries=[];
  function visit(p){for(const name of readdirSync(p).sort()){const full=resolve(p,name);const stat=lstatSync(full);assert.ok(!stat.isSymbolicLink(),'Symlinks prohibited');if(stat.isDirectory())visit(full);else{assert.ok(stat.isFile(),'Unexpected file type');const rel=relative(dir,full).split(sep).join('/');assert.ok(isAllowedReleaseFile(division,rel),'Unexpected release file: '+rel);entries.push({path:rel,sha256:createHash('sha256').update(readFileSync(full)).digest('hex')});}}}
  visit(dir);return entries;
}
export function plan(name,projectId,siteId){
  assert.ok(Object.hasOwn(allowed,name),'Unknown division');
  const configPath='firebase.'+name+'.json';
  const config=read(configPath);
  validateTarget(name,projectId,siteId,read('infrastructure/targets.json'),config);
  const files=hashFiles(resolve(root,config.hosting.public),name);
  assert.ok(['index.html','404.html','robots.txt'].every(p=>files.some(f=>f.path===p)),'Incomplete build');
  return {mode:'PLAN_ONLY',division:name,projectId,siteId,configPath,public:config.hosting.public,files};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  assert.equal(process.argv.length,5,'Usage: npm run release:plan -- <division> <projectId> <siteId>');
  console.log(JSON.stringify(plan(...process.argv.slice(2)),null,2));
}
