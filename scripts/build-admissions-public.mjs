// Owner-authorized admissions website for the confirmed Sri Raama partnership. Separate from both existing preview targets.
// No review UI, synthetic CRM, database, client JS, credentials or unapproved entity schema.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {partners} from '../apps/admissions-review/src/catalogue.ts';
import {pages,pathways,campusContacts,heldLocations,admissionsEmail,guide,programmeSource,integratedOverview} from './admissions-public-content.mjs';
import {campusBrief,campusGroups} from '../apps/admissions-review/src/campus-content.ts';
import {studyFormatGuide,decisionTopics} from '../apps/admissions-review/src/academic-guidance.ts';
import {breadcrumbs,ORIGIN} from '../apps/admissions-review/src/seo.ts';
const root=new URL('../',import.meta.url),out=new URL('release-evidence/admissions-public/site/',root);
const research=JSON.parse(readFileSync(new URL('docs/architecture/EDX_ADMISSIONS_W02_LOCAL_RESEARCH.json',root),'utf8'));
const partner=partners[0],base='/sri-rama/',source='https://sriraama.in/contact-us/';
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const a=(path,label,cls='')=>'<a'+(cls?' class="'+esc(cls)+'"':'')+' href="'+esc(path)+'">'+esc(label)+'</a>';
const p=t=>'<p>'+esc(t)+'</p>';
const list=items=>'<ul>'+items.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>';
const section=(title,body)=>'<section><h2>'+esc(title)+'</h2>'+body+'</section>';
const cards=items=>'<div class="cards">'+items.map(([title,body])=>'<article><h3>'+esc(title)+'</h3>'+body+'</article>').join('')+'</div>';
const byMode=c=>studyFormatGuide(c.mode);
const pathFor=c=>base+'campuses/'+c.slug+'/';
const disputed=new Set(heldLocations);
const indexable=page=>!page.campus||!disputed.has(page.campus.slug);
const partnershipLine='Sri Raama Educational Institutions in partnership with Tiny Steps Learning';
const decisions=()=>cards(decisionTopics.map(t=>[t.title,p(t.text)]));
const phoneLinks=c=>c.phones.map(n=>a('tel:'+n,n.slice(0,3)+' '+n.slice(3))).join(' · ');
const programmes=()=>cards(pathways.map(x=>[x.name,p(x.description)+a(base+'programmes/'+x.slug+'/','Explore '+x.name)]));
const directory=()=>cards(campusGroups(partner).map(g=>g.sharedAddress?['Gokul residential formats',p('Compare A/C, semi-A/C and non-A/C residential study options.')+'<ul>'+g.campuses.map(c=>'<li>'+a(pathFor(c),c.name)+'</li>').join('')+'</ul>']:[g.campuses[0].name,p(g.campuses[0].area)+p(campusBrief(partner,g.campuses[0]).focus)+a(pathFor(g.campuses[0]),'Explore campus')]));
function meta(page){
 const c=page.campus;
 if(c)return {title:c.name+' | Sri Raama Admissions',description:'Explore '+c.name+' in '+c.area+'. Compare study arrangements and questions to confirm before choosing a college.'};
 if(page.kind==='home')return {title:'Tiny Steps Admissions | Campus and academic pathways',description:'Discover Sri Raama campus options, academic pathways and admission guidance in partnership with Tiny Steps Learning.'};
 if(page.kind==='institution')return {title:'Sri Raama Educational Institutions | Admissions and Campus Options',description:'Explore Sri Raama campus options, day and residential study formats, and intermediate and entrance examination pathways.'};
 if(page.kind==='directory')return {title:'Sri Raama Campuses | Hyderabad Study Locations',description:'Compare Sri Raama campus and accommodation options in Kukatpally, Nizampet, Mehdipatnam, Miyapur and Gudimalkapur.'};
 if(page.kind==='programme')return {title:page.programme.name+' | Sri Raama Admissions',description:page.programme.description+' Learn subject foundations and questions to confirm before choosing a course.'};
 if(page.kind==='programmes')return {title:'Intermediate and entrance examination pathways | Tiny Steps',description:'Compare MPC, BiPC, MEC, CEC, JEE, NEET-UG and TG EAPCET academic pathways before selecting a course.'};
 return {title:'College admission guidance | Tiny Steps',description:'Prepare questions about eligibility, fees, teaching, campus visits and study formats before contacting a college.'};
}
function body(page){
 if(page.kind==='home')return section('Discover Sri Raama Educational Institutions',p('Choose an academic pathway, campus and study format that match your educational goals.')+a(base,'Explore Sri Raama Admissions','action'))+section('Before selecting a college',decisions());
 if(page.kind==='institution')return section('Explore our campus and study options',directory())+section('Academic pathways to explore',programmes())+section('What matters when choosing a college',decisions());
 if(page.kind==='directory')return section('Compare study locations',directory())+section('Before travelling',p('Planning a campus visit? Contact the admissions team for current visitor timings and directions.')+a(source,'Contact admissions'));
 if(page.kind==='campus'){
  const c=page.campus,b=campusBrief(partner,c),f=byMode(c),contact=campusContacts[c.slug];assert.ok(b&&contact);
  const issue=c.slug.startsWith('gokul-')?'Explore the different Gokul accommodation formats and speak with admissions about room allocation and availability.':c.slug.startsWith('miyapur-')?'Contact the admissions team for the correct residential campus entrance, accommodation eligibility and visitor arrangements.':null;
  return section('Campus and locality',p(b.intro)+p(b.focus)+p('Locality: '+c.area)+p((disputed.has(c.slug)?'Published address: ':'Campus address: ')+contact.address)+p('Study format: '+c.mode)+(issue?'<p class="warning">'+esc(issue)+'</p>':''))+section('Campus admissions contact','<p class="contact-links">'+phoneLinks(contact)+'</p><p>'+a('mailto:'+admissionsEmail,admissionsEmail)+'</p>'+(contact.map?'<p>'+a(contact.map,'Get directions on Google Maps','action')+'</p>':p('Contact the campus team for the correct entrance and directions.'))+'<p>'+a(source,'Campus contact details on the institution website')+'</p>')+section(f.title,p(f.text))+section('Questions to ask the admissions team',list(b.questions))+section('Academic pathway choices',p('Explore the academic pathways and speak with admissions about the options available at this campus.')+a(base+'programmes/','Compare academic pathways'))+section('Other study options', '<ul>'+partner.campuses.filter(x=>x.id!==c.id).map(x=>'<li>'+a(pathFor(x),x.name)+'</li>').join('')+'</ul>')+section('Prepare for counselling',a(base+'apply/','Review admission guidance','action'));
 }
 if(page.kind==='programmes')return section('Explore the pathways',programmes())+section('Choose with clarity',decisions());
 if(page.kind==='programme'){
  const g=guide(page.programme.slug),official=programmeSource(page.programme.slug),integrated=integratedOverview(page.programme.slug);assert.ok(g);
  return section('About '+page.programme.name,p(g.summary)+(integrated?p(integrated):'')+(official?'<p>'+a(official,'Programme information on the Sri Raama website')+'</p>':''))+section('Subject foundations',list(g.subjects))+section('Suggested study approach','<ol>'+g.approach.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>')+section('Questions to confirm before enrolment',list(g.questions))+section('Related pathways','<ul>'+g.related.map(s=>'<li>'+a(base+'programmes/'+s+'/',pathways.find(x=>x.slug===s).name)+'</li>').join('')+'</ul>')+section('Compare study locations',p('Speak with admissions about the current course options, examination preparation and eligibility.')+a(base+'campuses/','Compare campus options','action'));
 }
 return section('Prepare for an admission conversation',p('Confirm academic year, board affiliation, course availability and eligibility before applying.')+decisions())+section('Contact and campus visits',p('Connect with the admissions team for current course options, eligibility, campus visits and application guidance.')+a(source,'Contact admissions')+'<p>'+a('mailto:'+admissionsEmail,admissionsEmail)+'</p>'+p('For application documents and fee payments, follow the instructions provided by the admissions team.'));
}
function render(page){
 const m=meta(page),eligible=indexable(page),url=ORIGIN+page.path,trail=breadcrumbs(page,pages);
 const graph=[{'@type':'WebPage',name:m.title,description:m.description,url,inLanguage:'en-IN'},...(trail.length>1?[{'@type':'BreadcrumbList',itemListElement:trail.map((c,i)=>({'@type':'ListItem',position:i+1,name:c.name,item:ORIGIN+c.path}))}]:[])];
 const json=JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c');
 const head='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(m.title)+'</title><meta name="description" content="'+esc(m.description)+'"><meta name="robots" content="'+(eligible?'index,follow':'noindex,follow')+'">'+(eligible?'<link rel="canonical" href="'+esc(url)+'"><meta property="og:title" content="'+esc(m.title)+'"><meta property="og:description" content="'+esc(m.description)+'"><meta property="og:url" content="'+esc(url)+'"><meta property="og:type" content="website"><script type="application/ld+json">'+json+'</script>':'')+'<link rel="stylesheet" href="/assets/site.css">';
 const crumb=trail.length>1?'<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>'+trail.map((c,i)=>'<li>'+(i===trail.length-1?'<span aria-current="page">'+esc(c.name)+'</span>':a(c.path,c.name))+'</li>').join('')+'</ol></nav>':'';
 return '<!doctype html><html lang="en-IN"><head>'+head+'</head><body><a class="skip" href="#content">Skip to content</a><header class="top">'+a('/','Tiny Steps Admissions','brand')+'<nav aria-label="Main navigation">'+a(base,'Sri Raama Admissions')+a(base+'campuses/','Campuses')+a(base+'programmes/','Programmes')+a(base+'apply/','Admission guidance')+'</nav></header>'+crumb+'<main id="content"><div class="hero"><div class="wrap"><p class="eyebrow">'+esc(page.kind==='home'?'Institutional admissions':'Sri Raama Educational Institutions · Admissions')+'</p><h1>'+esc(page.kind==='home'?'Find the right academic pathway':page.kind==='campus'?page.campus.name:page.kind==='programme'?page.programme.name:page.kind==='institution'?'Sri Raama Educational Institutions':page.kind==='directory'?'Explore Sri Raama campus options':page.kind==='programmes'?'Explore academic pathways':'Prepare for college admissions')+'</h1>'+p(m.description)+(page.kind==='institution'||page.kind==='home'?'<p class="partnership">In partnership with Tiny Steps Learning</p>':'')+'</div></div><div class="wrap content">'+body(page)+'</div></main><footer><div class="wrap">'+esc(partnershipLine)+'. '+a(source,'Contact admissions')+'<p>Programme availability, eligibility and fees vary by campus and academic year. Contact admissions for current details.</p></div></footer></body></html>';
}
const css=readFileSync(new URL('apps/admissions-review/src/review.css',root),'utf8').split('\n\n.evidence-metrics')[0]+'\n.top{padding:16px 24px}.top nav{padding:0;gap:12px 20px}.top a{font-weight:650}.skip{position:absolute;top:-100px;left:12px;padding:12px;background:white}.skip:focus{top:10px;z-index:10}.notice{display:block;line-height:1.6;font-size:14px;margin:0 0 30px;padding:12px 16px}.breadcrumbs{background:#f4f0eb}.breadcrumbs ol{display:flex;gap:8px 16px;flex-wrap:wrap;list-style:none;margin:0;padding:0}.breadcrumbs li{margin:0}.breadcrumbs li+li:before{content:"/";margin-right:10px}.cards article{min-width:0}.cards article a{font-weight:650}footer a{color:#fff}.contact-links{display:flex;flex-wrap:wrap;gap:12px;align-items:center}.contact-links a{font-weight:700}.partnership{font-size:14px;font-weight:650;letter-spacing:.025em}footer p{font-size:13px;line-height:1.6;margin:8px 0 0}.hero{padding:clamp(40px,6vw,76px) 0}@media(max-width:540px){.top{padding:16px 18px}.top nav{gap:8px 14px}.top nav a{padding-block:6px}}';
assert.equal(pages.length,21);assert.equal(partner.campuses.length,9);assert.equal(research.publicIndexing,false);
rmSync(out,{recursive:true,force:true});mkdirSync(new URL('assets/',out),{recursive:true});writeFileSync(new URL('assets/site.css',out),css);
for(const page of pages){const dir=new URL(page.path.slice(1),out);mkdirSync(dir,{recursive:true});writeFileSync(new URL('index.html',dir),render(page));}
const urls=pages.filter(indexable).map(x=>ORIGIN+x.path);
writeFileSync(new URL('sitemap.xml',out),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+esc(u)+'</loc></url>').join('')+'</urlset>\n');
writeFileSync(new URL('robots.txt',out),'User-agent: *\nAllow: /\nSitemap: '+ORIGIN+'/sitemap.xml\n');
writeFileSync(new URL('404.html',out),'<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><title>Page not found | Tiny Steps Admissions</title><link rel="stylesheet" href="/assets/site.css"></head><body><main class="wrap"><h1>Page not found</h1>'+a('/','Return to admissions home')+'</main></body></html>');
console.log('Admissions site: 21 routes, '+urls.length+' index-eligible, '+(pages.length-urls.length)+' disputed routes noindex, no client JS.');
