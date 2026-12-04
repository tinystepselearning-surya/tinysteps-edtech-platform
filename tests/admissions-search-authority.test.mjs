import test from 'node:test';
import assert from 'node:assert/strict';
import {pages} from '../scripts/admissions-public-content.mjs';
import {intentFor} from '../scripts/admissions-search-readiness.mjs';
import {guidanceFor} from '../scripts/admissions-parent-search-guidance.mjs';
import {discoveryRoutes} from '../scripts/admissions-college-discovery.mjs';

test('regional discovery routes keep their canonical paths and provide distinct academic evidence',()=>{
 const paths=['junior-colleges-in-hyderabad','junior-colleges-in-telangana','integrated-junior-colleges-in-hyderabad'];
 const routes=paths.map(slug=>discoveryRoutes.find(r=>r.path==='/sri-raama/'+slug+'/'));
 assert.ok(routes.every(Boolean));
 for(const route of routes){
  assert.ok(route.sections.length>=7,route.path);
  assert.ok(route.links.includes('/sri-raama/achievements/'),route.path);
  assert.equal(route.indexable,true);
 }
 assert.equal(new Set(routes.map(r=>r.h1)).size,routes.length);
 assert.match(routes[0].h1,/Intermediate college in Hyderabad/i);
 assert.match(routes[1].h1,/Intermediate college in Telangana/i);
 assert.match(routes[0].sections.flat().join(' '),/selected historical results/i);
 assert.match(routes[2].sections.flat().join(' '),/JEE Main and Advanced/);
 assert.match(routes[2].sections.flat().join(' '),/NEET UG/);
});

test('institution and entrance programme metadata express distinct search intent',()=>{
 const home=pages.find(p=>p.kind==='institution');
 assert.ok(home);
 assert.match(intentFor(home).title,/Intermediate Colleges in Hyderabad.*JEE.*NEET/i);
 for(const slug of ['jee','neet','tg-eapcet']){
  const page=pages.find(p=>p.programme?.slug===slug);
  assert.ok(page,slug);
  const intent=intentFor(page);
  assert.match(intent.description,/Hyderabad/);
  assert.ok(intent.description.length<=180,slug);
  assert.notEqual(intent.description,intent.answer);
 }
});

test('expanded admission answers retain distinct questions and internal legacy-preview destinations',()=>{
 const keys=['institution','jee','neet','tg-eapcet','mpc','bipc','mec','cec'];
 const counts={institution:3,jee:7,neet:7,'tg-eapcet':6,mpc:4,bipc:4,mec:4,cec:4};
 const seen=new Set();
 for(const key of keys){
  const page=pages.find(p=>key==='institution'?p.kind==='institution':p.programme?.slug===key);
  assert.ok(page,key);
  const items=guidanceFor(page);
  assert.ok(items.length>=counts[key],key);
  for(const item of items){
   assert.ok(!seen.has(item.question),item.question);
   seen.add(item.question);
   assert.ok(item.answer.trim().length>80,item.question);
   assert.ok(pages.some(p=>p.path===item.href),item.href);
  }
 }
});

test('all six existing campus routes have distinct local programme metadata and direct admission answers',async()=>{
 const {campusAcademicSearch,campusPublicationEvidence}=await import('../scripts/admissions-campus-publication.mjs');
 const {campusSearchGroups}=await import('../scripts/admissions-campus-search-priorities.mjs');
 const {neighbourhoodTargets}=await import('../scripts/admissions-regional-search-intents.mjs');
 const evidence=campusPublicationEvidence();
 assert.equal(evidence.length,6);
 assert.equal(Object.keys(campusAcademicSearch).length,6);
 assert.equal(new Set(Object.values(campusAcademicSearch).map(x=>x[0])).size,6);
 assert.equal(new Set(Object.values(campusAcademicSearch).map(x=>x[1])).size,6);
 for(const target of neighbourhoodTargets){
  const [title,description,context]=campusAcademicSearch[target.slug];
  assert.ok(title.includes(target.location));
  assert.match(title,/JEE/);
  assert.match(title,/NEET/);
  assert.match(description,/Hyderabad/);
  assert.ok(description.length<=180);
  assert.match(context,/JEE/);
  assert.match(context,/NEET/);
  assert.ok(target.queries.some(q=>q.includes('MPC college with IIT-JEE')));
  assert.ok(target.queries.some(q=>q.includes('BiPC college with NEET')));
  assert.ok(target.queries.some(q=>q.includes('EAPCET preparation')));
  const group=campusSearchGroups.find(g=>g.slug===target.slug);
  assert.equal(group.path,target.path);
  assert.equal(group.rows.length,10);
  assert.ok(group.rows.some(r=>r.href==='/sri-raama/programmes/jee/'&&/JEE/.test(r.question)));
  assert.ok(group.rows.some(r=>r.href==='/sri-raama/programmes/neet/'&&/NEET/.test(r.question)));
 }
 for(const slug of ['mehdipatnam','miyapur-ac','miyapur-girls']){
  const campus=evidence.find(r=>r.path.endsWith('/'+slug+'/'));
  assert.equal(campus.mapPolicy,'ADDRESS_SEARCH_ONLY');
  assert.equal(campus.structuredMapLinkIncluded,false);
 }
 assert.ok(evidence.every(r=>r.mapPinVerified===false&&r.indexable===true));
});

test('canonical entity enrichment links institutional sources without changing page body or campus map evidence',async()=>{
 const {enrichInstitutionalEntity}=await import('../scripts/admissions-institutional-search-entity.mjs');
 const origin='https://admissions.tinystepslearning.com',base='/sri-raama/',id=origin+base+'#institution';
 const make=(path,extra=[])=>'<html><head><script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':[{'@type':'EducationalOrganization','@id':id,name:'Sri Raama Educational Institutions',url:origin+base},{'@type':'WebPage','@id':origin+path+'#webpage',url:origin+path},...extra]})+'</script></head><body><h1>Existing page</h1></body></html>';
 const parse=html=>JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
 for(const path of [base,base+'about-us/',base+'programmes/jee/',base+'junior-colleges-in-hyderabad/']){
  const before=make(path),after=enrichInstitutionalEntity(path,before),nodes=parse(after);
  assert.equal(after.split('</head>')[1],before.split('</head>')[1]);
  assert.deepEqual(nodes.find(n=>n['@id']===id).sameAs,['https://sriraama.in/']);
  assert.equal(nodes.filter(n=>n['@type']==='Person').length,[base,base+'about-us/'].includes(path)?2:0);
  assert.equal(enrichInstitutionalEntity(path,after),after);
 }
 const leadership=parse(enrichInstitutionalEntity(base+'about-us/',make(base+'about-us/')));
 assert.deepEqual(leadership.filter(n=>n['@type']==='Person').map(n=>n.name),['V. Vijay Vardhan','K. Hari Prasad']);
 assert.ok(leadership.every(n=>!n.alumniOf&&!n.hasCredential&&!n.aggregateRating));
 const path=base+'campuses/miyapur-girls/';
 const campus={'@type':'EducationalOrganization','@id':origin+path+'#campus',parentOrganization:{'@id':id}};
 assert.deepEqual(parse(enrichInstitutionalEntity(path,make(path,[campus]))).find(n=>n['@id']===campus['@id']),campus);
 const jee=base+'programmes/jee/';
 assert.ok(parse(enrichInstitutionalEntity(jee,make(jee))).find(n=>n['@type']==='WebPage').citation.includes('https://sriraama.in/intermediate-mpc-with-jee-coaching-in-hyderabad/'));
});

test('previous metadata length advisories are corrected at the editorial source',()=>{
 const reviewed=pages.filter(p=>['mpc','bipc','mec','cec'].includes(p.programme?.slug)||p.path==='/sri-rama/campus-life/').map(p=>intentFor(p));
 assert.equal(reviewed.length,5);
 const guides=discoveryRoutes.filter(r=>['/sri-raama/junior-colleges-in-hyderabad/','/sri-raama/junior-colleges-in-telangana/','/sri-raama/integrated-junior-colleges-in-hyderabad/'].includes(r.path));
 assert.equal(guides.length,3);
 for(const row of [...reviewed,...guides]){
  assert.ok(row.title.length<=70,row.title);
  assert.ok(row.description.length<=170,row.description);
  assert.match(row.title,/Hyderabad|Telangana/);
 }
});
