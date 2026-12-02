import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {campusContacts} from './admissions-public-content.mjs';
import {publicCampusAudit} from './admissions-campus-publication.mjs';
import {contactContext,contactEmail} from './admissions-enquiry-handoff.mjs';
const dir=resolve('release-evidence/admissions-hosting-release'),read=p=>readFileSync(resolve(dir,'site',p),'utf8');
const manifest=JSON.parse(readFileSync(resolve(dir,'manifest.json'),'utf8'));
assert.equal(manifest.indexable,33);assert.equal(manifest.held,1);
assert.equal(manifest.routes.filter(r=>!r.indexable)[0].path,'/sri-raama/fees/');
const campusRows=manifest.campusReadiness;
assert.equal(campusRows.length,6);
assert.equal(new Set(campusRows.map(r=>r.name)).size,6);
assert.equal(new Set(campusRows.map(r=>r.searchIntent)).size,6);
const xml=read('sitemap.xml'),origin='https://admissions.tinystepslearning.com';
const ids=new Set(),addresses=new Set(),titles=new Set();
for(const row of campusRows){
 const path=row.path,slug=path.split('/').filter(Boolean).at(-1),html=read(path.slice(1)+'index.html'),url=origin+path;
 assert.ok(xml.includes('<loc>'+url+'</loc>'),path);
 assert.match(html,/<meta name="robots" content="index,follow">/);
 assert.ok(html.includes('<link rel="canonical" href="'+url+'">'));
 assert.equal((html.match(/<h1\b/g)||[]).length,1);
 // The public candidate must route to genuine contacts, not the isolated sample modal.
 assert.equal((html.match(/id="admissions-enquiry"/g)||[]).length,1);
 assert.doesNotMatch(html,/sr-smart-admission-demo|data-sr-demo-open|<(?:form|input|textarea)\b/i);
 const context=contactContext(path.replace('/sri-raama/','/sri-rama/'));
 const email=contactEmail(context).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'","&#39;");
 assert.ok(html.includes('href="tel:'+context.phone+'"'),path+' published contact route');
 assert.ok(html.includes('href="'+email+'"'),path+' contextual contact draft');
 publicCampusAudit(path.replace('/sri-raama/','/sri-rama/'),html);
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
 const campus=graph.find(n=>n['@id']===url+'#campus'),web=graph.find(n=>n['@type']==='WebPage');
 assert.equal(campus.address.streetAddress,campusContacts[slug].address);
 assert.equal(campus.telephone,campusContacts[slug].phones[0]);
 assert.equal(web.mainEntity['@id'],campus['@id']);
 assert.ok(!ids.has(campus['@id'])&&!addresses.has(campus.address.streetAddress)&&!titles.has(web.name));
 ids.add(campus['@id']);addresses.add(campus.address.streetAddress);titles.add(web.name);
 assert.equal(Boolean(campus.hasMap),row.structuredMapLinkIncluded);
 if(!row.structuredMapLinkIncluded)assert.ok(html.includes('https://www.google.com/maps/search/?api=1&amp;query='+encodeURIComponent(campusContacts[slug].address)));
 for(const p of ['mpc','bipc','mec','cec','jee','neet','eapcet'])assert.ok(html.includes('href="/sri-raama/programmes/'+p+'/"'),path+' '+p);
 if(slug.startsWith('miyapur-'))assert.doesNotMatch(html,/Wq2xB8zwn8rXJ5yM6/);
}
for(const p of ['mpc','bipc','mec','cec','jee','neet','eapcet']){
 const html=read('sri-raama/programmes/'+p+'/index.html');
 for(const s of ['miyapur-ac','miyapur-girls'])assert.ok(html.includes('href="/sri-raama/campuses/'+s+'/"'));
}
console.log('PASS six unique indexable campus pages, visitor copy, distinct addresses, map safeguards, structured data, sitemap, programme links and native contact handoffs. Fee route remains held.');
