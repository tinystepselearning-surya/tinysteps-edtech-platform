import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const root=new URL('../apps/admissions-review/',import.meta.url);
const {pages,render}=await import(new URL('.ssr/entry-server.js',root).href);
const template=readFileSync(new URL('dist/index.html',root),'utf8');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
for(const page of pages){
 assert.match(page.path,/^\/(?:[a-z0-9-]+\/)*$/);
 const markup=render(page.path);
 assert.equal((markup.match(/<h1(?:\s|>)/g)||[]).length,1);
 assert.match(template,/noindex,nofollow/);
 assert.equal(template.split('<div id="root"></div>').length,2);
 const html=template.replace(/<title>[^<]*<\/title>/,()=>'<title>'+escape(page.title)+' | Internal review</title>').replace(/<meta name="description" content="[^"]*">/,()=>'<meta name="description" content="'+escape(page.description)+'">').replace('<div id="root"></div>',()=>'<div id="root">'+markup+'</div>');
 const dir=new URL('dist/'+page.path.slice(1),root);mkdirSync(dir,{recursive:true});writeFileSync(new URL('index.html',dir),html);
}
console.log('Rendered '+pages.length+' noindex internal admissions review routes.');
