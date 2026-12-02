import test from 'node:test';
import assert from 'node:assert/strict';
import {discoveryRoutes,renderDiscovery,base,origin,publishDiscovery,discoveryContact} from '../scripts/admissions-college-discovery.mjs';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,dirname} from 'node:path';
import {checkHtml,checkPublicContent,sitemapUrls} from '../scripts/search-release.mjs';
test('eight unique search intents and self-canonical static pages',()=>{
 assert.equal(discoveryRoutes.length,8);
 for(const key of ['path','title','description','h1','answer'])assert.equal(new Set(discoveryRoutes.map(r=>r[key])).size,8,key);
 for(const r of discoveryRoutes){
  assert.ok(r.indexable&&r.hold===null&&r.path.startsWith(base));
  assert.ok(r.sections.length>=4&&r.questions.length>=2&&r.links.length>=4);
  const html=renderDiscovery(r,'<header>Test</header>','<footer>Test</footer>');
  checkHtml(html,origin+r.path);const row=checkPublicContent(html,origin+r.path);
  assert.ok(row.structuredData);assert.doesNotMatch(html,/<(?:form|input|iframe)\b|<script\b(?! type="application\/ld\+json")/i);
  assert.ok(html.includes('href="'+base+'apply/"'));
  assert.ok(html.includes('href="'+base+'campuses/"'));
  const contact=discoveryContact(r),email=new URL(contact.email);assert.match(contact.phone,/^tel:\+91\d{10}$/);assert.equal(email.pathname,'admissions@sriraama.in');assert.ok(email.searchParams.get('body').includes(r.h1));assert.ok(html.includes('href="'+contact.phone+'"'));assert.match(html,/Nothing is sent by this website/);
  const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const page=graph.find(x=>x['@type']==='WebPage');
  assert.equal(page.about['@id'],origin+base+'#institution');assert.equal(page.isPartOf['@id'],origin+'/#website');
  for(const key of ['about','publisher','isPartOf','breadcrumb'])assert.ok(graph.some(x=>x['@id']===page[key]['@id']),key);
 }
});
test('integrated publication links all new pages and refuses collisions',()=>{
 const out=mkdtempSync(resolve(tmpdir(),'discovery-'));
 try{
  const shell='<header>Header</header><main>Existing</main><footer>Footer</footer>';
  const newPaths=new Set(discoveryRoutes.map(r=>r.path));
  const paths=new Set(['/',base,base+'apply/',...discoveryRoutes.flatMap(r=>r.links).filter(p=>!newPaths.has(p))]);
  for(const path of paths){const dest=resolve(out,path.slice(1)+'index.html');mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,shell);}
  const xml='<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...paths].map(p=>'<url><loc>'+origin+p+'</loc></url>').join('')+'</urlset>';
  const routes=[...paths].map(path=>({path,indexable:true}));
  const result=publishDiscovery(out,routes,xml);
  assert.equal(result.files.length,8);assert.equal(sitemapUrls(result.sitemap,origin).length,paths.size+8);
  for(const r of discoveryRoutes){assert.ok([...paths].some(p=>readFileSync(resolve(out,p.slice(1)+'index.html'),'utf8').includes('href="'+r.path+'"')),r.path);}
  for(const slug of ['miyapur-ac','miyapur-girls']){const campus=base+'campuses/'+slug+'/';assert.ok(readFileSync(resolve(out,campus.slice(1)+'index.html'),'utf8').includes('href="'+base+'residential-junior-colleges-in-hyderabad/"'));}
  for(const slug of ['jee','neet','eapcet'])assert.ok(readFileSync(resolve(out,base.slice(1)+'programmes/'+slug+'/index.html'),'utf8').includes('href="'+base+'integrated-junior-colleges-in-hyderabad/"'));
  assert.throws(()=>publishDiscovery(out,routes,xml));
 }finally{rmSync(out,{recursive:true,force:true});}
});
