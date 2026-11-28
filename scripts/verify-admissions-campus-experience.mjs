import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pages} from '../apps/admissions-review/src/catalogue.ts';
const root=new URL('../apps/admissions-review/dist/',import.meta.url);
const read=path=>readFileSync(new URL(path.slice(1)+'index.html',root),'utf8');
const institution=read('/sri-rama/'),directory=read('/sri-rama/campuses/');
for(const html of [institution,directory]){assert.match(html,/Find the study format that fits/);assert.match(html,/Shared-address records/);for(const p of pages.filter(p=>p.kind==='campus'))assert.ok(html.includes('href="'+p.path+'"'));}
for(const p of pages.filter(p=>p.kind==='campus')){const html=read(p.path);for(const title of ['Campus overview','What to confirm before you decide','Explore your academic pathway','Prepare for a campus conversation','Internal campus evidence and local SEO review','Internal inquiry and counsellor CRM simulation','Internal technical SEO plan'])assert.ok(html.includes(title),p.path+' missing '+title);assert.match(html,/Awaiting a verified campus-specific answer/);assert.match(html,/noindex,nofollow/);assert.doesNotMatch(html,/<details[^>]*\bopen(?:=|\s|>)/);if(p.campus.slug.startsWith('gokul-'))assert.match(html,/not as verified separate physical locations/);}
console.log('Campus experience: institution, directory and nine profiles verified in prerendered review output.');
