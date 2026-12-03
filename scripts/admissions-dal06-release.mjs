// DAL06: isolated static release planning and fail-closed production integration.
// No production publication is authorized. A successful rehearsal is not author consent or authentication.
import assert from 'node:assert/strict';
import {readdirSync,readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {releaseCandidate} from './admissions-dal05-workflow.mjs';
import {publicationMetadata,sources} from './admissions-dal02-evidence.mjs';
import {usableFact} from './admissions-dal04-authorities.mjs';
import {checkedLeadershipProfile,checkedLeadershipMedia} from './admissions-dal09-leadership.mjs';
import {checkedTranslation,articleLanguagePaths,languageAlternates,sharingLinks,regionalRoot,translatedResourceRows,teluguResourceHeading,teluguResourceNotice} from './admissions-dal10-regional.mjs';
import {editorialShell,editorialCards} from './admissions-dal-r03-design.mjs';
import {validateEditorialResources,resourceStageLabels} from './admissions-dal-r10d-editorial-resources.mjs';
import {reconcileApprovedResources} from './admissions-dal-l1-resource-acceptance.mjs';
export const origin='https://admissions.tinystepslearning.com';
export const hub='/sri-raama/insights/';
const profileRoot='/sri-raama/leadership/';
const titles=Object.freeze({intermediate:'Intermediate education',jee:'JEE Main & Advanced',neet:'NEET UG',eapcet:'TG & AP EAPCET','career-guidance':'Career and admission pathways','parent-guidance':'Parent guidance'});
const topicDescriptions=Object.freeze({intermediate:'Build understanding across Intermediate subjects, practise written answers and plan cumulative revision alongside entrance preparation.',jee:'Explore independent mathematical reasoning, worked examples, targeted error correction and long-term preparation for JEE Main and Advanced.',neet:'Strengthen Biology recall, Physics reasoning and Chemistry revision through concept-first practice and feedback.',eapcet:'Plan topic practice, interpret mock-test feedback and develop accuracy for TG and AP EAPCET without relying on outdated exam requirements.','career-guidance':'Compare subject choices, engineering and medical learning pathways, official admission information and practical student preferences.','parent-guidance':'Support teenagers through constructive academic conversations, independent learning, teacher feedback and realistic educational decisions.'});
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const link=(path,label)=>'<a href="'+esc(path)+'">'+esc(label)+'</a>';
const p=x=>'<p>'+esc(x)+'</p>';
const json=x=>JSON.stringify(x).replaceAll('<','\\u003c');
const file=path=>path.slice(1)+'index.html';
function crumbs(path,items){return {'@type':'BreadcrumbList','@id':origin+path+'#breadcrumbs',itemListElement:items.map(([u,n],i)=>({'@type':'ListItem',position:i+1,name:n,item:origin+u}))};}
const institution={'@type':'EducationalOrganization','@id':origin+'/sri-raama/#institution',name:'Sri Raama Educational Institutions',url:origin+'/sri-raama/'};
function generic(path,title,description,kind,items,extra=[]){return {'@context':'https://schema.org','@graph':[institution,{'@type':kind,'@id':origin+path+'#page',url:origin+path,name:title,description,inLanguage:'en-IN',about:{'@id':institution['@id']}},crumbs(path,items),...extra]};}
const rootCrumbs=[['/','Admissions'],['/sri-raama/','Sri Raama'],[hub,'Academic Insights']];
function render({path,title,description,graph,body,crumbItems,type='website',language='en-IN',alternates=[]}){
 const url=origin+path;
 return '<!doctype html><html lang="'+esc(language)+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title+' | Sri Raama Academic Insights')+'</title><meta name="description" content="'+esc(description)+'"><meta name="robots" content="index,follow"><link rel="canonical" href="'+url+'">'+alternates.map(x=>'<link rel="alternate" hreflang="'+esc(x.lang)+'" href="'+esc(x.url)+'">').join('')+'<meta property="og:locale" content="'+language.replace('-','_')+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta property="og:url" content="'+url+'"><meta property="og:type" content="'+type+'"><script type="application/ld+json">'+json(graph)+'</script><link rel="stylesheet" href="/assets/site.css"><link rel="stylesheet" href="/assets/dal-editorial.css"></head>'+editorialShell({path,title,description,body,crumbItems,type,language})+'</html>';
}
export function planEditorialCandidate(records,{asOf,leadershipProfiles=[],leadershipMedia=[],translations=[],academyCandidate,requireAcademyEvidence=false}={}){
 assert.ok(Array.isArray(records),'Records required');
 assert.ok(typeof asOf==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(asOf)&&!Number.isNaN(Date.parse(asOf))&&new Date(asOf).toISOString().slice(0,10)===asOf,'Valid release date required');
 assert.ok(Array.isArray(leadershipProfiles)&&Array.isArray(leadershipMedia)&&Array.isArray(translations),'Invalid leadership or translation registry');
 if(!records.length){assert.ok(!leadershipProfiles.length&&!leadershipMedia.length&&!translations.length,'Leadership candidates require an approved author article');return {mode:'LOCAL_CANDIDATE_ONLY',routes:[],files:[],sitemapUrls:[],measurementCatalogue:[],resourceAcceptance:reconcileApprovedResources([],{academyCandidate,requireAcademyEvidence})};}
 const paths=new Set(),authors=new Map(),topics=new Map(),articles=[];
 for(const r of records){
  const release=releaseCandidate(r,asOf);
  assert.equal(release.mode,'LOCAL_CANDIDATE_ONLY');
  const a=r.article,author=r.author,e=r.evidence;
  assert.ok(Object.hasOwn(titles,a.topic),'Unknown topic');
  // Rebuild from reviewed fields rather than trusting metadata supplied in a saved record.
  const approved={...a,status:'published',authorId:author.id,reviewerId:r.review.actorId,approvedAt:r.approval.date,publishedAt:release.preparedAt,modifiedAt:release.preparedAt};
  const m=publicationMetadata(approved,author,e,asOf);
  const path=new URL(m.canonical).pathname,authorPath=profileRoot+author.slug+'/';
  assert.ok(!paths.has(path),'Duplicate article path');paths.add(path);
  if(authors.has(authorPath))assert.deepEqual(authors.get(authorPath),author,'Conflicting author profile');
  else authors.set(authorPath,author);
  const entries=topics.get(a.topic)||[];entries.push({path,title:a.title,description:a.summary,kicker:titles[a.topic]});topics.set(a.topic,entries);
  const facts=r.examScope.mode==='year-specific'?r.examScope.factIds.map(id=>{const f=usableFact(id,{year:r.examScope.year,asOf});assert.ok(f,'Expired exam fact');return f;}):[];
  articles.push({path,authorPath,a,author,e,m,facts,record:r,reviewedAt:r.review.date});
 }
 const resourceAcceptance=reconcileApprovedResources(records,{academyCandidate,requireAcademyEvidence});
 const profileRecords=new Map(),mediaRecords=new Map();
 for(const c of leadershipProfiles){
  const path=profileRoot+c?.record?.slug+'/',author=authors.get(path);
  assert.ok(author&&!profileRecords.has(path),'Unknown or duplicate profile author');
  profileRecords.set(path,{candidate:c,profile:checkedLeadershipProfile(c,author,asOf)});
 }
 for(const c of leadershipMedia){
  const path=[...authors.keys()].find(p=>authors.get(p).id===c?.record?.authorId),entry=profileRecords.get(path);
  assert.ok(entry,'Approved leadership profile required for media');
  const media=checkedLeadershipMedia(c,entry.candidate,authors.get(path),asOf);
  const mediaPath=path+'media/'+media.slug+'/';
  assert.ok(!mediaRecords.has(mediaPath),'Duplicate media route');
  mediaRecords.set(mediaPath,{path:mediaPath,authorPath:path,media});
 }
 const translated=new Map();
 for(const entry of translations){
  assert.ok(entry&&typeof entry.path==='string','Translation path required');
  const a=articles.find(x=>x.path===entry.path);
  assert.ok(a&&!translated.has(a.path),'Unknown or duplicate translation article');
  translated.set(a.path,checkedTranslation(a.record,entry.candidate,asOf));
 }
 const pages=[];
 function add(x){assert.ok(!pages.some(y=>y.path===x.path),'Duplicate route');pages.push({...x,html:render(x)});}
 const cards=editorialCards;
 const hubTitle='Academic Insights',hubDescription='Research-supported academic perspectives and guidance from Sri Raama.';
 add({path:hub,title:hubTitle,description:hubDescription,graph:generic(hub,hubTitle,hubDescription,'CollectionPage',rootCrumbs),crumbItems:rootCrumbs,body:p(hubDescription)+'<h2>Academic topics</h2>'+cards([...topics.keys()].map(t=>({path:hub+t+'/',title:titles[t],description:topics.get(t).length+' academic '+(topics.get(t).length===1?'article':'articles')})))+'<h2>Explore the article collection</h2>'+cards(articles.map(x=>({path:x.path,title:x.a.title,description:x.a.summary,kicker:titles[x.a.topic]})))+'<h2>Academic contributors</h2>'+cards([...authors].map(([path,a])=>({path,title:a.name,description:a.designation})))});
 for(const [topic,entries] of topics){
  const path=hub+topic+'/',title=titles[topic],description=topicDescriptions[topic],crumbItems=[...rootCrumbs,[path,title]];
  add({path,title,description,graph:generic(path,title,description,'CollectionPage',crumbItems),crumbItems,body:p(description)+cards(entries)});
 }
 for(const [path,author] of authors){
  const title=author.name+' — Academic leadership',description=author.designation+' · '+author.name,crumbItems=[...rootCrumbs,[path,author.name]];
  const graph=structuredClone(articles.find(x=>x.authorPath===path).m.authorProfileSchema);
  const extension=profileRecords.get(path)?.profile;
  if(extension){if(extension.areas.length)graph.mainEntity.knowsAbout=extension.areas;if(extension.socialProfiles.length)graph.mainEntity.sameAs=extension.socialProfiles.map(x=>x.url);}
  add({path,title,description,graph:{'@context':'https://schema.org','@graph':[{'@type':'ProfilePage','@id':origin+path+'#page',url:origin+path,mainEntity:graph.mainEntity},crumbs(path,crumbItems),institution]},crumbItems,body:p(author.designation)+p(author.bio)+(extension?'<h2>Academic interests</h2><ul>'+extension.areas.map(a=>'<li>'+esc(a)+'</li>').join('')+'</ul><h2>Institutional references</h2>'+extension.references.map(r=>'<p>'+link(r.url,r.url)+' · Checked '+esc(r.checkedOn)+'</p>').join('')+(extension.socialProfiles.length?'<h2>Professional profiles</h2>'+extension.socialProfiles.map(r=>'<p>'+link(r.url,r.url)+'</p>').join(''):''):'')+'<h2>Academic articles</h2>'+cards(articles.filter(x=>x.authorPath===path).map(x=>({path:x.path,title:x.a.title})))+(Array.from(mediaRecords.values()).some(x=>x.authorPath===path)?'<h2>Interviews, videos and seminars</h2>'+cards(Array.from(mediaRecords.values()).filter(x=>x.authorPath===path).map(x=>({path:x.path,title:x.media.title}))):'')});
 }
 for(const {path,authorPath,media} of mediaRecords.values()){
  const author=authors.get(authorPath),personId=origin+authorPath+'#person',crumbItems=[...rootCrumbs,[authorPath,author.name],[path,media.title]];
  const graph=generic(path,media.title,media.summary,'WebPage',crumbItems,[{'@type':'CreativeWork','@id':origin+path+'#transcript',name:media.title,description:media.summary,contributor:{'@id':personId},inLanguage:'en-IN',citation:media.references.map(r=>r.url)},{'@type':'Person','@id':personId,name:author.name,url:origin+authorPath}]);
  add({path,title:media.title,description:media.summary,graph,crumbItems,body:p(media.kind+' · Recorded '+media.recordedOn)+'<p>Academic contributor: '+link(authorPath,author.name)+'</p>'+p(media.summary)+(media.recording?'<p>'+link(media.recording.url,'Open approved recording')+'</p>':'')+'<h2>Transcript</h2>'+media.transcript.map(s=>'<p><strong>'+esc(s.speaker)+':</strong> '+esc(s.text)+'</p>').join('')+'<h2>Evidence references</h2>'+media.references.map(r=>'<p>'+link(r.url,r.url)+' · Checked '+esc(r.checkedOn)+'</p>').join('')});
 }
 const shareBlock=(path,title,te=false)=>{const links=sharingLinks(path,title);return '<h2>'+(te?'పంచుకోండి':'Share this article')+'</h2><p>'+link(links.linkedin,'LinkedIn')+' · '+link(links.whatsapp,'WhatsApp')+' · '+link(links.email,te?'ఈమెయిల్':'Email')+'</p>';};
 for(const {path,authorPath,a,author,e,m,facts,reviewedAt} of articles){
  const crumbItems=[...rootCrumbs,[hub+a.topic+'/',titles[a.topic]],[path,a.title]];
  const graph=structuredClone(m.schema);graph['@graph']=graph['@graph'].filter(x=>x['@type']!=='BreadcrumbList');graph['@graph'].push(crumbs(path,crumbItems),institution);
  const article=graph['@graph'].find(x=>x['@type']==='BlogPosting');article.publisher={'@id':institution['@id']};article.citation=[...new Set([...article.citation,...facts.map(f=>f.sourceUrl)])];
  const refs='<ul>'+e.sourceIds.map(id=>{const s=sources[id];return '<li><a href="'+esc(s.url)+'" data-dal-source="'+esc(id)+'">'+esc(s.title)+'</a>'+p(s.publisher+' · '+s.year+' · source checked '+s.checkedOn)+p(s.finding)+'</li>';}).join('')+'</ul>';
  const factBlock=facts.length?'<h2>Official examination evidence</h2>'+facts.map(f=>p(f.statement)+'<p>'+link(f.sourceUrl,f.sourceTitle)+'</p>'+p('Exam year '+f.year+' · verified '+f.verifiedAt+' · recheck by '+f.recheckBy)).join(''):'';
  const questions=Array.isArray(e.questions)?e.questions.map(q=>'<h3>'+esc(q.q)+'</h3>'+p(q.a)).join(''):'';
  const resources=validateEditorialResources(e.resources);
  const resourceBlock=resources.length?'<h2>Continue learning with Academy resources</h2><ul>'+resources.map(x=>'<li><strong>'+esc(resourceStageLabels[x.stage])+'</strong> · '+link(x.url,x.label)+p(x.reason)+'</li>').join('')+'</ul>':'';
  article.inLanguage='en-IN';
  const tr=translated.get(path),paths=articleLanguagePaths(a.topic,a.slug),alternates=tr?languageAlternates(paths):[];
  add({path,title:a.title,description:a.summary,type:'article',graph,crumbItems,alternates,body:'<p>By '+link(authorPath,author.name)+' · Reviewed '+esc(reviewedAt)+' · Publication date '+esc(article.datePublished)+'</p>'+p(a.summary)+'<h2>In brief</h2>'+p(e.answer)+a.sections.map(([h,t])=>'<section><h2>'+esc(h)+'</h2>'+p(t)+'</section>').join('')+'<h2>Research references</h2>'+refs+'<h2>Practical application</h2>'+p(e.application)+'<h2>Evidence limitations</h2>'+p(e.limitations) +factBlock+(questions?'<h2>Common questions</h2>'+questions:'')+resourceBlock+'<h2>Further guidance</h2><p>Explore the relevant academic and admission pathways.</p><a href="/sri-raama/apply/" data-dal-action="admission-guidance">Explore admission guidance</a>'+ (tr?'<p>'+link(paths.te,'తెలుగు')+'</p>':'')+shareBlock(path,a.title)+(articles.some(x=>x.path!==path&&x.a.topic===a.topic)?'<h2>Related academic articles</h2>'+cards(articles.filter(x=>x.path!==path&&x.a.topic===a.topic).slice(0,3).map(x=>({path:x.path,title:x.a.title,description:x.a.summary}))):'')});
  if(tr){
   const c=tr.content,tePath=paths.te,teCrumbs=[['/','Admissions'],['/sri-raama/','Sri Raama'],[hub,'Academic Insights'],[tePath,c.title]];
   const teGraph=structuredClone(graph),teArticle=teGraph['@graph'].find(x=>x['@type']==='BlogPosting');
   Object.assign(teArticle,{'@id':origin+tePath+'#article',mainEntityOfPage:origin+tePath,headline:c.title,description:c.summary,inLanguage:'te-IN',datePublished:tr.approvedAt,dateModified:tr.approvedAt,translationOfWork:{'@id':origin+path+'#article'}});
   teGraph['@graph']=teGraph['@graph'].filter(x=>x['@type']!=='BreadcrumbList');teGraph['@graph'].push(crumbs(tePath,teCrumbs));
   const teResources=translatedResourceRows(resources,c.resources);
   const teResourceBlock=teResources.length?'<h2>'+esc(teluguResourceHeading)+'</h2>'+p(teluguResourceNotice)+'<ul>'+teResources.map(x=>'<li><strong>'+esc(x.stageLabel)+'</strong> · '+link(x.url,x.label)+p(x.reason)+'</li>').join('')+'</ul>':'';
   const teRefs='<ul>'+e.sourceIds.map(id=>'<li><a href="'+esc(sources[id].url)+'" data-dal-source="'+esc(id)+'">'+esc(sources[id].title)+'</a></li>').join('')+'</ul>';
   add({path:tePath,title:c.title,description:c.summary,type:'article',language:'te-IN',alternates,graph:teGraph,crumbItems:teCrumbs,body:'<p>'+link(authorPath,author.name)+' · '+esc(tr.approvedAt)+'</p>'+p(c.summary)+'<h2>సంక్షిప్తంగా</h2>'+p(c.answer)+c.sections.map(([h,t])=>'<section><h2>'+esc(h)+'</h2>'+p(t)+'</section>').join('')+'<h2>పరిశోధన ఆధారాలు</h2>'+teRefs+'<h2>ఆచరణలో</h2>'+p(c.application)+'<h2>పరిశోధన పరిమితులు</h2>'+p(c.limitations)+ (c.questions.length?'<h2>సాధారణ ప్రశ్నలు</h2>'+c.questions.map(q=>'<h3>'+esc(q.q)+'</h3>'+p(q.a)).join(''):'')+teResourceBlock+'<p><a href="/sri-raama/apply/" data-dal-action="admission-guidance">ప్రవేశ మార్గదర్శకం</a></p><p>'+link(path,'English')+'</p>'+shareBlock(tePath,c.title,true)});
  }
 }
 const known=new Set(pages.map(x=>x.path));
 for(const x of pages){
  assert.equal((x.html.match(/<h1>/g)||[]).length,1);
  assert.ok(x.html.includes('rel="canonical" href="'+origin+x.path+'"'));
  assert.doesNotMatch(x.html,/<form\b|<script\b(?! type="application\/ld\+json">)/i);
  for(const [,href] of x.html.matchAll(/href="([^"]+)"/g))if(href.startsWith('/sri-raama/insights/')||href.startsWith(profileRoot))assert.ok(known.has(href),'Unresolved editorial link '+href);
 }
 return {mode:'LOCAL_CANDIDATE_ONLY',resourceAcceptance,routes:pages.map(({path})=>({path,indexable:true,hold:null})),files:pages.map(({path,html})=>({path:file(path),html})),sitemapUrls:pages.map(x=>origin+x.path),measurementCatalogue:articles.flatMap(x=>[x.path,...(translated.has(x.path)?[articleLanguagePaths(x.a.topic,x.a.slug).te]:[])].map(path=>({path,sourceIds:[...new Set(x.e.sourceIds)]})))};
}
// The production release builder calls this guard. No editorial material can be included until
// a future authenticated approval registry, route manifest and full release review are implemented.
export function assertEditorialHold(out,{routes,sitemap}){
 assert.ok(Array.isArray(routes)&&typeof sitemap==='string','Release evidence required');
 const forbidden=p=>typeof p==='string'&&(/^\/sri-raama\/(?:insights|leadership)(?:\/|$)/.test(p)||/^\/sri-rama\/(?:insights|leadership)(?:\/|$)/.test(p)||/^\/surya\/blogs(?:\/|$)/.test(p));
 assert.ok(!routes.some(r=>forbidden(r.path)),'Unapproved editorial route');
 for(const [,url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g))assert.ok(!forbidden(new URL(url).pathname),'Unapproved editorial sitemap entry');
 for(const prefix of ['sri-raama','sri-rama'])for(const dir of ['insights','leadership'])assert.ok(!existsSync(resolve(out,prefix,dir)),'Unapproved editorial artifact');
 assert.ok(!existsSync(resolve(out,'surya','blogs')),'Unapproved private editorial workspace artifact');
 const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(resolve(dir,e.name)):[resolve(dir,e.name)]);
 for(const f of walk(out).filter(f=>f.endsWith('.html'))){
  const html=readFileSync(f,'utf8');
  assert.doesNotMatch(html,/href=["'](?:https:\/\/admissions\.tinystepslearning\.com)?\/sri-raa?ma\/(?:insights|leadership)(?:\/|["'])/i,'Unapproved editorial inbound link');
  assert.doesNotMatch(html,/href=["'](?:https:\/\/admissions\.tinystepslearning\.com)?\/surya\/blogs(?:\/|["'])/i,'Unapproved private editorial inbound link');
  assert.doesNotMatch(html,/Synthetic author — rehearsal only|LOCAL REHEARSAL ONLY|Editorial draft · not approved|Local editorial preview — not published/i,'Editorial rehearsal leaked into Hosting');
 }
 return {mode:'HOLD_NO_APPROVED_EDITORIAL_REGISTRY',routes:0,files:0,sitemapUrls:0};
}
