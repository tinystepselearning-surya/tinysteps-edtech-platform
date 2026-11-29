// W07.8D: public editorial pages. Preserve historical source distinctions and original body evidence.
import assert from 'node:assert/strict';
import {resultPanels,panelNote} from './admissions-result-panels.mjs';
import {authoritySources} from './admissions-leadership-content.mjs';
import {ipeResults,brochureCoverage} from './admissions-brochure-content.mjs';
const base='/sri-rama/';
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const a=(url,label,cls='')=>'<a href="'+esc(url)+'"'+(cls?' class="'+cls+'"':'')+'>'+esc(label)+'</a>';
const p=x=>'<p>'+esc(x)+'</p>';
const art={
 achievements:'<path d="M30 176H290M50 187V26M80 175v-43h42v43M140 175V87h42v88M200 175V43h42v132" stroke="#b8dfff"/><path d="M75 100L140 53L190 66L265 17M245 17h20v20" stroke="#f5d497" stroke-width="3"/><circle cx="265" cy="17" r="5" fill="#f5d497"/>',
 methodology:'<circle cx="160" cy="104" r="45" stroke="#f5d497"/><path d="M160 59V27M205 104h48M160 149v34M115 104H67" stroke="#b8dfff"/><circle cx="160" cy="19" r="10"/><circle cx="263" cy="104" r="10"/><circle cx="160" cy="193" r="10"/><circle cx="57" cy="104" r="10"/><path d="m140 105 15 15 28-34" stroke="#f5d497" stroke-width="3"/>',
 'digital-learning':'<rect x="53" y="16" width="214" height="178" rx="13"/><rect x="67" y="32" width="186" height="140" rx="6" stroke="#92c7ea"/><path d="M87 55h60M87 72h45M87 93h65M87 110h35M87 132h60"/><path d="M170 142V60M166 142h65M174 121l17-21 15 9 23-36" stroke="#f5d497"/><circle cx="160" cy="183" r="3" fill="currentColor"/>',
 'campus-life':'<path d="M30 180H290M60 180V72l60-44 60 44v108M180 180V95h80v85M87 180v-42h36v42M86 88h35v30H86ZM142 88h20v30h-20ZM202 114h38v25h-38Z"/><path d="M36 71v109M36 71c-23 0-26-33 0-38 26 5 23 38 0 38Z" stroke="#f5d497"/>',
 brochures:'<path d="M160 43C110 13 65 17 31 35v130c42-20 89-15 129 9 40-24 87-29 129-9V35c-34-18-79-22-129 8Zm0 0v131"/><path d="M50 60c30-10 62-6 92 8M50 84c30-10 62-6 92 8M50 108c30-10 62-6 92 8M178 68c30-14 62-18 92-8M178 92c30-14 62-18 92-8M178 116c30-14 62-18 92-8" stroke="#f5d497"/>',
 'special-programmes':'<path d="M160 34v42M160 76H53v57M160 76h107v57M160 76h-36v57M160 76h36v57"/><rect x="125" y="12" width="70" height="29" rx="7" stroke="#f5d497"/><rect x="26" y="133" width="54" height="42" rx="7"/><rect x="97" y="133" width="54" height="42" rx="7"/><rect x="169" y="133" width="54" height="42" rx="7"/><rect x="240" y="133" width="54" height="42" rx="7"/>',
 guidance:'<rect x="83" y="21" width="156" height="170" rx="12"/><path d="M121 15h80v20h-80Z" fill="#1b4269"/><path d="M102 66l8 8 15-18M102 105l8 8 15-18M102 144l8 8 15-18" stroke="#f5d497" stroke-width="3"/><path d="M140 65h75M140 104h75M140 143h75"/>'
};
const narratives={
 achievements:['ACADEMIC RECORD','Every outcome has a story. Read the published evidence.','Explore historical results, not predictions of future performance.',[['#section-3','Published result panels'],['#section-5','Intermediate examination marks']]],
 methodology:['TEACHING & PRACTICE','Understanding first. Progress through practice.','Explore the published approach and a suggested study progression.',[['#section-2','Academic approach'],['#section-6','Suggested learning progression']]],
 'digital-learning':['LEARNING WITH TECHNOLOGY','Connect classroom explanations with purposeful digital practice.','Historical brochure descriptions of subject resources and online assessments.',[['#section-2','Tablet-based academic system'],['#section-4','Assessment rhythm']]],
 'campus-life':['STUDY & WELLBEING','Choose a routine that supports focused learning.','Compare published residential features and study formats.',[['#section-2','Residential features'],['#section-3','Compare campus formats']]],
 brochures:['INSTITUTIONAL ARCHIVE','Explore the original academic prospectuses.','Read the 2023 and 2025 publications in context.',[['#section-2','2023 brochure'],['#section-3','2025 brochure']]],
 'special-programmes':['INTEGRATED PATHWAYS','Plan intermediate studies alongside entrance preparation.','Compare the published pathways and historical specialist formats.',[['#section-1','Integrated pathways'],['#section-2','Historical batch formats']]],
 guidance:['ADMISSION GUIDANCE','Make an informed college decision.','Prepare for counselling, campus visits and a written fee quotation.',[['#admission-checklist','Admission checklist'],[base+'fees/','Fee guidance']]]
};
const hero=(kind)=>{const [k,t,d,links]=narratives[kind];return '<aside class="sr-editorial-panel" data-editorial="'+kind+'" aria-label="'+esc(k)+'"><p class="sr-kicker">'+esc(k)+'</p><svg class="sr-editorial-art" viewBox="0 0 320 210" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+art[kind]+'</svg><strong>'+esc(t)+'</strong>'+p(d)+'<div class="sr-editorial-panel-links">'+links.map(([u,l])=>a(u,l)).join('')+'</div></aside>';};
// Section numbers come from the existing public builder; assert exact headings before replacing.
function sectionBody(html,title,fn){
 const marker='<h2>'+esc(title)+'</h2></div>';
 assert.equal(html.split(marker).length,2,'Missing or duplicate editorial section '+title);
 const start=html.indexOf(marker)+marker.length,end=html.indexOf('</section>',start);
 assert.ok(end>start);
 return html.slice(0,start)+fn(html.slice(start,end))+html.slice(end);
}
const brochureUrl=e=>authoritySources[e===2023?'brochure2023':'brochure2025'];
function resultChart(){
 const max=Math.max(...resultPanels.flatMap(r=>[r.engineering,r.medicalRelated,r.ipe]));
 const keys=[['Engineering','engineering'],['Medical and related','medicalRelated'],['Intermediate marks','ipe']];
 return '<div class="sr-evidence-chart" aria-label="Historical displayed result entries by brochure edition">'+resultPanels.map(r=>'<article><span class="sr-kicker">'+r.edition+' BROCHURE</span><h3>Displayed result entries</h3><div class="sr-chart-rows">'+keys.map(([label,key])=>'<div class="sr-chart-row"><div><span>'+label+'</span><strong>'+r[key]+'</strong></div><svg viewBox="0 0 '+max+' 5" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect width="'+max+'" height="5" rx="1" fill="#e4edf6"/><rect width="'+r[key]+'" height="5" rx="1" class="sr-bar sr-bar-'+key+'"/></svg></div>').join('')+'</div>'+a(brochureUrl(r.edition),'Read original '+r.edition+' brochure (PDF)','sr-text-link')+'</article>').join('')+'</div>';
}
function markShowcase(){
 return '<div class="sr-marks-grid">'+ipeResults.map(r=>'<article><p class="sr-kicker">'+esc(r.year)+'</p><h3>Selected highest displayed marks</h3><div class="sr-mark-list">'+r.rows.map(([stream,marks,maximum])=>'<div><span>'+esc(stream)+'</span><strong>'+marks+'<small> / '+maximum+'</small></strong></div>').join('')+'</div>'+a(brochureUrl(r.edition),'Source brochure (PDF)','sr-text-link')+'</article>').join('')+'</div>';
}
function cardClass(body,cls){assert.ok(body.includes('<div class="cards">'));return body.replace('<div class="cards">','<div class="cards '+cls+'">');}
function journey(items,cls='sr-editorial-journey'){return '<ol class="'+cls+'">'+items.map((x,i)=>'<li><span aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><div><h3>'+esc(x.title)+'</h3>'+p(x.text)+'</div></li>').join('')+'</ol>';}
export function refineEditorialPage(html,page,{campusDirectory,programmes}){
 const kind=page.kind;if(!Object.hasOwn(narratives,kind))return html;
 const panel=/<aside class="hero-visual[^"]*"[^>]*>[\s\S]*?<\/aside>/;
 assert.match(html,panel,'Missing original editorial panel '+page.path);
 html=html.replace(panel,()=>hero(kind)).replace('sr-inner-'+kind+'"','sr-inner-'+kind+' sr-editorial-page"');
 if(kind==='achievements'){
  html=sectionBody(html,'Academic results documented in our brochures',body=>{
   const re=/<div class="result-evidence">[\s\S]*?<\/article><\/div>/;assert.match(body,re);
   return body.replace(re,()=>resultChart());
  });
  html=sectionBody(html,'Intermediate examination marks',body=>markShowcase()+body);
  html=sectionBody(html,'Historical student outcomes',body=>body.replace('class="milestones"','class="milestones sr-milestone-timeline"'));
  // Original data tables and the complete panel note remain present.
  assert.ok(html.includes(esc(panelNote)));
 }else if(kind==='methodology'){
  html=sectionBody(html,'Our academic approach',b=>cardClass(b,'sr-practice-grid'));
  html=sectionBody(html,'A structured learning routine',b=>cardClass(b,'sr-rhythm-grid'));
  html=sectionBody(html,'A suggested learning progression',b=>{
   const re=/<ol class="learning-steps">([\s\S]*?)<\/ol>/;assert.match(b,re);
   const list=[...b.match(re)[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(x=>x[1]);assert.equal(list.length,5);
   return '<ol class="sr-editorial-journey">'+list.map((x,i)=>'<li><span aria-hidden="true">0'+(i+1)+'</span><div><h3>'+['Understand','Apply','Resolve','Build fluency','Reflect'][i]+'</h3><p>'+x+'</p></div></li>').join('')+'</ol>';
  });
  html=sectionBody(html,'Explore academic pathways',()=>p('Choose the intermediate subjects and entrance preparation that match your goals.')+a(base+'programmes/','Compare academic programmes','sr-text-link'));
 }else if(kind==='digital-learning'){
  html=sectionBody(html,'The tablet-based academic system',b=>cardClass(b,'sr-digital-library'));
  html=sectionBody(html,'A regular assessment rhythm',b=>cardClass(b,'sr-rhythm-grid'));
  html=sectionBody(html,'Explore our academic programmes',()=>p('Ask how digital resources complement your chosen course.')+a(base+'programmes/','Compare academic programmes','sr-text-link'));
 }else if(kind==='campus-life'){
  html=sectionBody(html,'Residential features described in the 2023 brochure',b=>cardClass(b,'sr-residential-grid'));
  html=sectionBody(html,'Compare day and residential formats',()=>'<div class="cards sr-residential-grid"><article><h3>Day study</h3>'+p('Students commute between home and college. Ask about daily timings and the travel distance.')+'</article><article><h3>Semi-residential study</h3>'+p('Ask how the extended study routine, meals and return-home arrangements work at the selected campus.')+'</article><article><h3>Residential study</h3>'+p('Students live at the campus. Discuss room type, meals, supervision, health support and family contact.')+'</article></div><p>'+a(base+'campuses/','Compare all nine campus profiles','sr-text-link')+'</p>');
  html=sectionBody(html,'Explore student support',()=>p('For academic support and study routines, explore our teaching approach.')+a(base+'learning-methodology/','Learning methodology','sr-text-link'));
 }else if(kind==='brochures'){
  for(const r of brochureCoverage)html=sectionBody(html,r.edition+' brochure',b=>'<div class="sr-brochure-edition"><div class="sr-brochure-cover" aria-hidden="true"><span>SRI RAAMA</span><strong>'+r.edition+'</strong><span>ACADEMIC PROSPECTUS</span></div><div>'+b+'</div></div>');
 }else if(kind==='special-programmes'){
  html=sectionBody(html,'Four integrated academic pathways',b=>cardClass(b,'sr-integrated-grid'));
 }else if(kind==='guidance'){
  // This appended checklist is intentionally not an application form.
  const re=/(<section id="admission-checklist"[^>]*>[\s\S]*?)<ol class="learning-steps">([\s\S]*?)<\/ol>/;assert.match(html,re);
  html=html.replace(re,(_,head,items)=>head+'<ol class="sr-editorial-journey">'+[...items.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m,i)=>'<li><span aria-hidden="true">0'+(i+1)+'</span><div><h3>'+['Programme and year','Eligibility and location','Campus visit','Written quotation','Application instructions'][i]+'</h3><p>'+m[1]+'</p></div></li>').join('')+'</ol>');
  html=sectionBody(html,'Corporate and admissions office',b=>'<div class="sr-editorial-contact">'+b+'</div>');
 }
 return html;
}
