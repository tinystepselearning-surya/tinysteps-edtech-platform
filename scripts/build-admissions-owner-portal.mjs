// Build separate candidate hosting artifact; existing public builder and policy untouched.
import {readFileSync,mkdirSync,cpSync,rmSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url),out=new URL('release-evidence/admissions-owner-portal/site/',root);
execFileSync(process.execPath,['scripts/build-admissions-public.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/verify-admissions-public.mjs'],{stdio:'inherit'});
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
cpSync(new URL('release-evidence/admissions-public/site/',root),out,{recursive:true});
const dir=new URL('surya/',out);mkdirSync(dir,{recursive:true});
for(const name of ['index.html','portal.js','portal.css'])cpSync(new URL('infrastructure/admissions/owner-portal/web/'+name,root),new URL(name,dir));
assert.doesNotMatch(readFileSync(new URL('sitemap.xml',out),'utf8'),/\/surya\//);
const old=JSON.parse(readFileSync(new URL('firebase.admissions-public.json',root),'utf8')),next=JSON.parse(readFileSync(new URL('firebase.admissions-owner-portal.json',root),'utf8'));
assert.deepEqual(next.hosting.headers[0],old.hosting.headers[0]);
assert.equal(next.hosting.site,'tiny-steps-admissions');assert.equal(next.functions[0].codebase,'admissions-owner');
console.log('Owner-login candidate assembled; no deployment or production release approval.');
