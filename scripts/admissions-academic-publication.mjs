// AR09–AR11: non-identifying, versioned academic evidence; no database or private source.
import assert from 'node:assert/strict';
import {brochureFacts,publicBrochureDataset,readApprovedCatalogue} from './admissions-academic-catalogue.mjs';
export const origin='https://admissions.tinystepslearning.com';
export const primary='/sri-rama/achievements/';
export const datasetPath=primary+'academic-results.v1.json';
const historical='Historical outcomes reported in Sri Raama institutional brochures, not results of Tiny Steps Academy online courses or guarantees of future performance.';
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const link=(href,label)=>'<a href="'+esc(href)+'">'+esc(label)+'</a>';
const sources=edition=>brochureFacts.sources.find(s=>s.edition===edition).url;
const streamFor=Object.freeze({'/sri-rama/programmes/mpc/':'MPC','/sri-rama/programmes/bipc/':'BiPC','/sri-rama/programmes/mec/':'MEC','/sri-rama/programmes/cec/':'CEC'});
const isOwn=(o,k)=>Object.hasOwn(o,k);
function scoreCards(stream){
 const group=brochureFacts.ipeResults.find(g=>g.edition===2025);
 return group.rows.filter(r=>r[0].endsWith(' '+stream)).map(([name,score,max])=>({label:name,value:score+'/'+max,detail:group.year+' · selected highest displayed marks',edition:group.edition}));
}
export function insightCards(path){
 if(isOwn(streamFor,path))return scoreCards(streamFor[path]);
 if(path==='/sri-rama/programmes/jee/')return [...brochureFacts.iitDestinations,...brochureFacts.nitDestinations].map(name=>({label:'Reported institution destination',value:name,detail:'Selected historical brochure example; no rank or admission count inferred',edition:2025}));
 if(path==='/sri-rama/programmes/neet/')return brochureFacts.destinationExamples.find(g=>g.edition===2025).medical.slice(0,3).map(name=>({label:'Reported medical institution destination',value:name,detail:'Selected historical brochure example; no NEET score or MBBS seat count inferred',edition:2025}));
 if(path==='/sri-rama/')return [{label:'Intermediate MPC',value:scoreCards('MPC').find(c=>c.label==='Senior MPC').value,detail:'2024 IPE · Senior MPC · selected highest displayed marks',edition:2025},{label:'Intermediate BiPC',value:scoreCards('BiPC').find(c=>c.label==='Senior BiPC').value,detail:'2024 IPE · Senior BiPC · selected highest displayed marks',edition:2025}];
 return [];
}
function cards(path){return '<div class="cards academic-insight-cards">'+insightCards(path).map(c=>'<article><p class="eyebrow">'+esc(c.label)+'</p><h3>'+esc(c.value)+'</h3><p>'+esc(c.detail)+'</p><p class="source-note">'+link(sources(c.edition),c.edition+' brochure (PDF)')+'</p></article>').join('')+'</div>';}
function section(id,title,body){return '<section class="content-section" id="'+id+'"><div class="section-heading"><span class="section-marker" aria-hidden="true"></span><h2>'+esc(title)+'</h2></div>'+body+'</section>';}
function append(html,id,title,body){
 const marker='<div class="wrap content">',nav='<div class="section-links">';
 assert.equal(html.split(marker).length,2);assert.equal(html.split(nav).length,2);assert.ok(!html.includes('id="'+id+'"'));
 return html.replace(marker,()=>marker+section(id,title,body)).replace(nav,()=>nav+'<a href="#'+id+'">'+esc(title)+'</a>');
}
// R02 combined release uses different wrappers from the original institutional site.
function appendR02(html,id,title,body){
 assert.equal(html.split('</main>').length,2,'Missing or repeated R02 main');
 assert.ok(!html.includes('id="'+id+'"'),'Academic section already present');
 return html.replace('</main>',()=>'<div class="wrap content w77-extra">'+section(id,title,body)+'</div></main>');
}
export const datasetName='Sri Raama historical academic brochure facts';
export const datasetDescription='Historical brochure panel counts, selected displayed marks and institution destination examples; not unique student totals, success rates or online course results.';
export function datasetSchema(){return {'@type':'Dataset','@id':origin+primary+'#academic-dataset',name:datasetName,description:datasetDescription,url:origin+primary,creator:{'@type':'Organization',name:'Sri Raama Educational Institutions'},citation:brochureFacts.sources.map(s=>s.url),distribution:{'@type':'DataDownload',encodingFormat:'application/json',contentUrl:origin+datasetPath}};}
export function enrichAggregate(path,html,layout='baseline'){
 assert.ok(['baseline','r02'].includes(layout));
 const insert=layout==='r02'?appendR02:append;
 if(path===primary){
  const title='Academic results: source and data access';
  // Results-first R02 already has the single provenance section. Reuse it
  // instead of appending another brochure-first section after counselling.
  const existing=/<section class="content-section sr-results-section" id="section-5">[\s\S]*?<\/section>/;
  const hasResults=layout==='r02'&&html.includes('class="sr-result-metrics"');
  if(hasResults){assert.match(html,existing);assert.ok(!html.includes('id="academic-data-access"'));}
  const result=hasResults?html.replace(existing,block=>'<div id="academic-data-access">'+block+'</div>'):insert(html,'academic-data-access',title,'<p><strong>'+esc(datasetName)+'</strong></p><p>'+esc(datasetDescription)+'</p><p>'+esc(historical)+'</p><p>Source: '+brochureFacts.sources.map(s=>link(s.url,s.edition+' brochure (PDF)')).join(' · ')+'</p>');
  const pattern=/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;const matches=[...result.matchAll(pattern)];assert.equal(matches.length,1);
  return result.replace(pattern,(_,raw)=>{const graph=JSON.parse(raw);assert.ok(Array.isArray(graph['@graph']));graph['@graph'].push(datasetSchema());return '<script type="application/ld+json">'+JSON.stringify(graph).replaceAll('<','\\u003c')+'</script>';});
 }
 if(insightCards(path).length){
  const body='<p>'+esc(historical)+'</p>'+cards(path)+'<p>'+link(primary,'Explore the complete historical achievements')+'</p>';
  // The public institutional homepage already has an achievements anchor.
  // Replace its duplicated teaser with the sourced results, keeping the journey navigation.
  if(layout==='r02'&&path==='/sri-rama/'){
   const previous=/<section id="achievements" class="content-section sr-editorial-section [^"]*">[\s\S]*?<\/section>/g;
   assert.equal([...html.matchAll(previous)].length,1,'Expected one original homepage achievements section');
   return html.replace(previous,()=>'<div id="achievements">'+section('academic-insights','Historical academic achievements',body)+'</div>');
  }
  return insert(html,'academic-insights','Historical academic achievements',body);
 }
 return html;
}
export function aggregateRelease(){
 // Named results remain held; this release deliberately does not silently omit a new named catalogue.
 assert.equal(readApprovedCatalogue().records.length,0,'Named catalogue requires separately accepted publication integration');
 return publicBrochureDataset();
}
