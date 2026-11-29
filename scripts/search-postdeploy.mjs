// Owner-local post-deployment audit and notification. Never deploys or modifies Hosting.
import assert from 'node:assert/strict';
import {mkdirSync,existsSync,lstatSync,readFileSync,renameSync,rmSync,mkdtempSync,chmodSync,rmdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {homedir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {origins} from './search-release.mjs';

export function planPostDeploy(site,artifact,manifest,config,state,flags,hasBaseline){
 assert.ok(Object.hasOwn(origins,site),'Unknown site');
 assert.ok(flags.every(x=>['--submit','--bootstrap'].includes(x))&&new Set(flags).size===flags.length,'Unknown or repeated flag');
 const bootstrap=flags.includes('--bootstrap'),submit=flags.includes('--submit');
 assert.equal(bootstrap,!hasBaseline,hasBaseline?'Existing accepted baseline: do not bootstrap again':'No accepted baseline: explicitly choose --bootstrap');
 const common=[site,resolve(artifact),resolve(manifest),resolve(config)];
 const previous=join(state,'accepted.json');
 const baseline=bootstrap?'--bootstrap':previous;
 return {submit,previous,baseline,common};
}
function cli(){
 assert.ok(!process.env.CI&&!process.env.GITHUB_ACTIONS,'Production operation must be owner-local');
 const [site,artifact,manifest,config,...flags]=process.argv.slice(2);
 assert.ok(Object.hasOwn(origins,site)&&artifact&&manifest&&config,'Usage: node scripts/search-postdeploy.mjs SITE SITE_DIR MANIFEST CONFIG [--bootstrap] [--submit]');
 const root=join(homedir(),'.config','tinysteps-edx','search-state',site);
 mkdirSync(root,{recursive:true,mode:0o700});
 const stat=lstatSync(root);assert.ok(stat.isDirectory()&&!stat.isSymbolicLink(),'Unsafe state directory');chmodSync(root,0o700);
 const lock=join(root,'operation.lock');mkdirSync(lock,{mode:0o700});
 let scratch;
 try{
  const previous=join(root,'accepted.json'),hasBaseline=existsSync(previous);
  if(hasBaseline){const s=lstatSync(previous);assert.ok(s.isFile()&&!s.isSymbolicLink(),'Unsafe accepted baseline');}
  const plan=planPostDeploy(site,artifact,manifest,config,root,flags,hasBaseline);
  scratch=mkdtempSync(join(root,'operation-'));
  const live=join(scratch,'live.json'),next=join(scratch,'accepted.json');
  const script=fileURLToPath(new URL('./search-release.mjs',import.meta.url));
  function run(args){const r=spawnSync(process.execPath,[script,...args],{stdio:'inherit'});if(r.error)throw r.error;assert.equal(r.status,0,'Search release acceptance failed');}
  // Always audit the actual production artifact. This does not change the notification baseline.
  run(['live',...plan.common,live]);
  const report=JSON.parse(readFileSync(live,'utf8'));
  assert.equal(report.site,site);
  renameSync(live,join(root,'last-live-verified.json'));
  run(['indexnow',...plan.common,next,plan.baseline]);
  if(!plan.submit){console.log('Audit only: no search-engine notifications or baseline changes.');return;}
  // The submit command rechecks the live site before notifying and only writes a receipt on success.
  run(['indexnow',...plan.common,next,plan.baseline,'--submit']);
  if(existsSync(next)){
   const result=JSON.parse(readFileSync(next,'utf8'));
   assert.equal(result.site,site);assert.equal(result.sourceHead,report.sourceHead);
   chmodSync(next,0o600);renameSync(next,plan.previous);
  }else assert.ok(hasBaseline,'First notification did not produce an accepted baseline');
  console.log('Post-deployment search operation completed for '+site);
 }finally{if(scratch)rmSync(scratch,{recursive:true,force:true});rmdirSync(lock);}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)cli();
