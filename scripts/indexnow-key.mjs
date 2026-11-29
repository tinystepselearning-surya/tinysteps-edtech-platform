// Owner-operated local provisioning. Never stores actual keys in Git or GitHub CI.
import assert from 'node:assert/strict';
import {randomBytes,createHash} from 'node:crypto';
import {existsSync,lstatSync,mkdirSync,readFileSync,writeFileSync,chmodSync} from 'node:fs';
import {homedir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const sites=['academy','admissions'];
export function writeIndexNowKey(site,dir,env=process.env){
 assert.ok(sites.includes(site));
 const key=env.EDX_INDEXNOW_KEY;
 if(!key){assert.ok(!env.EDX_INDEXNOW_KEY_SITE,'Missing IndexNow key');return null;}
 assert.equal(env.EDX_INDEXNOW_KEY_SITE,site,'Wrong host key');
 assert.match(key,/^[a-f0-9]{64}$/,'Invalid owner-generated IndexNow key');
 const path=key+'.txt';
 writeFileSync(join(dir,path),key,{encoding:'utf8',flag:'wx'});
 return {path,sha256:createHash('sha256').update(key).digest('hex')};
}
export function provision(dir){
 mkdirSync(dir,{recursive:true,mode:0o700});
 const stat=lstatSync(dir);assert.ok(stat.isDirectory()&&!stat.isSymbolicLink(),'Invalid key directory');
 chmodSync(dir,0o700);
 const file=join(dir,'keys.json');
 if(!existsSync(file)){
  const keys=Object.fromEntries(sites.map(site=>[site,randomBytes(32).toString('hex')]));
  writeFileSync(file,JSON.stringify(keys)+'\n',{mode:0o600,flag:'wx'});
 }
 const info=lstatSync(file);assert.ok(info.isFile()&&!info.isSymbolicLink(),'Invalid key file');chmodSync(file,0o600);
 const keys=JSON.parse(readFileSync(file,'utf8'));
 assert.deepEqual(Object.keys(keys).sort(),[...sites].sort());
 for(const key of Object.values(keys))assert.match(key,/^[a-f0-9]{64}$/);
 assert.notEqual(keys.academy,keys.admissions,'Host keys must be distinct');
 return keys;
}
function cli(){
 assert.ok(!process.env.CI&&!process.env.GITHUB_ACTIONS,'Production key provisioning is owner-local only');
 const [mode,site,...args]=process.argv.slice(2);
 const dir=join(homedir(),'.config','tinysteps-edx','indexnow');
 assert.ok(mode==='provision'||mode==='build','Use provision or build academy|admissions');
 const keys=provision(dir);
 if(mode==='provision'){assert.ok(!site);console.log('Two independent local host keys provisioned; no key printed.');return;}
 assert.ok(sites.includes(site)&&args.length<=1,'Use build academy|admissions [Academy output directory]');
 const script=site==='academy'?'scripts/build-academy-unified-public.mjs':'scripts/build-admissions-hosting-release.mjs';
 assert.ok(site==='academy'||args.length===0,'Admissions uses its existing release path');
 const child=spawnSync(process.execPath,[script,...args],{stdio:'inherit',env:{...process.env,EDX_INDEXNOW_KEY_SITE:site,EDX_INDEXNOW_KEY:keys[site]}});
 if(child.error)throw child.error;
 assert.equal(child.status,0,'Candidate build failed');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)cli();
