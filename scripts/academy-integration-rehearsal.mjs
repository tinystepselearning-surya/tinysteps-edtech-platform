import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const manifest=JSON.parse(readFileSync(new URL('../docs/architecture/evidence/EDX_18_11_ACADEMY_INTEGRATION_INPUTS.json',import.meta.url),'utf8'));
const sha=/^[0-9a-f]{40}$/;
function git(args){const r=spawnSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024});if(r.error)throw r.error;return r;}
function checked(args){const r=git(args);assert.equal(r.status,0,r.stderr||r.stdout);return r.stdout.trim();}
assert.equal(manifest.releaseAuthorized,false);assert.equal(manifest.deployAuthorized,false);
assert.equal(manifest.programmes.length,6);assert.equal(new Set(manifest.programmes.map(p=>p.id)).size,6);
assert.ok(sha.test(manifest.commonAncestor));assert.equal(checked(['cat-file','-t',manifest.commonAncestor]),'commit');
const sets=new Map();
for(const p of manifest.programmes){
 assert.ok(sha.test(p.sha));assert.equal(checked(['cat-file','-t',p.sha]),'commit',p.id);
 checked(['merge-base','--is-ancestor',manifest.commonAncestor,p.sha]);
 const result=git(['diff','--name-only','-z',manifest.commonAncestor,p.sha]);
 assert.equal(result.status,0,result.stderr);sets.set(p.id,new Set(result.stdout.split('\0').filter(Boolean)));
}
const paths=new Map();
for(const [id,files] of sets)for(const path of files){const owners=paths.get(path)||[];owners.push(id);paths.set(path,owners);}
const overlap=[...paths].filter(([,owners])=>owners.length>1).map(([path,programmes])=>({path,programmes})).sort((a,b)=>a.path.localeCompare(b.path));
const pairs=[];
for(let i=0;i<manifest.programmes.length;i++)for(let j=i+1;j<manifest.programmes.length;j++){
 const a=manifest.programmes[i],b=manifest.programmes[j];
 const base=checked(['merge-base',a.sha,b.sha]);assert.equal(base,manifest.commonAncestor,'unexpected merge base '+a.id+' / '+b.id);
 // merge-tree writes only unreachable Git objects, never changes refs, index or worktree.
 const result=git(['merge-tree','--write-tree','--name-only',a.sha,b.sha]);
 assert.ok(result.status===0||result.status===1,result.stderr||result.stdout);
 pairs.push({left:a.id,right:b.id,base,clean:result.status===0,details:result.status===0?null:result.stdout.trim()});
}
const report={mode:'PINNED_PAIRWISE_REHEARSAL_NO_BRANCH_MERGE',commonAncestor:manifest.commonAncestor,inputs:manifest.programmes.map(p=>({id:p.id,sha:p.sha,changedFiles:sets.get(p.id).size})),distinctChangedPaths:paths.size,overlap,pairs,cleanPairs:pairs.filter(p=>p.clean).length,conflictedPairs:pairs.filter(p=>!p.clean).length,allPairsClean:pairs.every(p=>p.clean),combinedBuildVerified:false,publicationAuthorized:false,deployAuthorized:false,limitations:['Pairwise success is not a six-way merge, compile, test, route or release guarantee.','Candidate CI and academic approval are programme-specific and not granted here.','All public route, sitemap, hosting, data and security boundaries remain unchanged.']};
mkdirSync('release-evidence',{recursive:true});writeFileSync('release-evidence/academy-integration-rehearsal.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
