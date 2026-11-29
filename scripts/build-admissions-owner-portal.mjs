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
const original=old.hosting.headers[0].headers,common=next.hosting.headers[0].headers;
for(const path of ['/','/sri-rama','/sri-rama/**','/assets/**','/robots.txt','/sitemap.xml','/404.html']){
 const specific=next.hosting.headers.find(x=>x.source===path);
 assert.deepEqual([...common,...specific.headers].sort((a,b)=>a.key.localeCompare(b.key)),[...original].sort((a,b)=>a.key.localeCompare(b.key)));
}
assert.ok(!common.some(x=>x.key==='Content-Security-Policy'));
for(const path of ['/surya','/surya/**']){const h=next.hosting.headers.find(x=>x.source===path).headers;assert.equal(h.filter(x=>x.key==='Content-Security-Policy').length,1);assert.ok(h.some(x=>x.key==='X-Robots-Tag'&&x.value.includes('noindex')));assert.ok(h.some(x=>x.key==='Cache-Control'&&x.value==='no-store'));}

assert.equal(next.hosting.site,'tiny-steps-admissions');assert.equal(next.functions[0].codebase,'admissions-owner');
console.log('Owner-login candidate assembled; no deployment or production release approval.');
