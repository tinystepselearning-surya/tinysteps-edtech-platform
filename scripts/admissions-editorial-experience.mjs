// W07.8D: public editorial pages. Preserve historical source distinctions and original body evidence.
import assert from 'node:assert/strict';
import {historicalMarksHighlights,published2024Highlights} from './admissions-academic-comparison.mjs';
import {resultPanels,panelNote,iitDestinations,nitDestinations} from './admissions-result-panels.mjs';
import {authoritySources} from './admissions-leadership-content.mjs';
import {ipeResults,brochureCoverage,displayedScores,destinationExamples} from './admissions-brochure-content.mjs';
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
 'digital-learning':['LEARNING WITH TECHNOLOGY','Digitally equipped classrooms. Concept-led teaching.','Digital teaching materials in live lessons, supported by subject resources, independent practice and online assessments.',[['#section-2','Tablet-based academic system'],['#section-4','Assessment rhythm']]],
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
// Calculate from the existing public score groups, cross-checked against
// the private JSON offline. Never import raw student records into a public build.
function scoreGroups(){
 return displayedScores.map(g=>{
  const source=ipeResults.find(x=>x.edition===g.edition);
  const rows=g.rows.map(([stream,values])=>{
   const reference=source.rows.find(x=>x[0]===stream);assert.ok(reference);
   const scores=values.split('; ').flatMap(v=>{const m=v.match(/^(\d+)(?: × (\d+))?$/);assert.ok(m);return Array(Number(m[2]||1)).fill(Number(m[1]));});
   const max=reference[2];assert.ok(scores.every(x=>x>=0&&x<=max));assert.equal(Math.max(...scores),reference[1]);
   return {stream,scores,max,high:Math.max(...scores),low:Math.min(...scores),above95:scores.filter(x=>100*x>=95*max).length,above98:scores.filter(x=>100*x>=98*max).length};
  });
  const count=rows.reduce((n,r)=>n+r.scores.length,0);assert.equal(count,resultPanels.find(p=>p.edition===g.edition).ipe);
  return {year:g.year,edition:g.edition,rows,count,above95:rows.reduce((n,r)=>n+r.above95,0),above98:rows.reduce((n,r)=>n+r.above98,0)};
 });
}
const resultSection=(id,title,body)=>'<section class="content-section sr-results-section" id="'+id+'"><div class="section-heading"><span class="section-marker" aria-hidden="true"></span><h2>'+esc(title)+'</h2></div>'+body+'</section>';
const percent=(score,max)=>(100*score/max).toFixed(2).replace(/\.?0+$/,'')+'%';
const metric=(value,label,detail,scorePercent)=>'<article><strong>'+esc(value)+'</strong><h3>'+esc(label)+'</h3>'+(detail?p(detail):'')+(scorePercent===undefined?'':'<svg class="sr-score-meter" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="sr-score-track" width="100" height="4" rx="2"/><rect class="sr-score-fill" width="'+scorePercent.toFixed(3)+'" height="4" rx="2"/></svg>')+'</article>';
const list=items=>'<ul>'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
function resultHero(){
 const g=scoreGroups().find(x=>x.edition===2025),senior=g.rows.find(r=>r.stream==='Senior MPC'),junior=g.rows.find(r=>r.stream==='Junior MPC');
 return '<aside class="sr-editorial-panel sr-results-hero" data-editorial="achievements" aria-label="2024 intermediate examination highlights"><p class="sr-kicker">2024 IPE · SELECTED TOP SCORES</p><div class="sr-results-hero-number"><strong>'+senior.high+'<small> / '+senior.max+'</small></strong><span>Senior MPC · '+percent(senior.high,senior.max)+'</span></div><div class="sr-results-hero-number"><strong>'+junior.high+'<small> / '+junior.max+'</small></strong><span>Junior MPC · '+percent(junior.high,junior.max)+'</span></div><div class="sr-editorial-panel-links">'+a('#section-1','Explore academic results ↓')+a('#section-3','College destinations ↓')+'</div></aside>';
}
function resultsFirst(html){
 const groups=scoreGroups(),g=groups.find(x=>x.edition===2025);
 const highlights=published2024Highlights();
 assert.equal(highlights.count,g.count);assert.equal(highlights.above95,g.above95);assert.equal(highlights.above98,g.above98);
 const destinations=[...new Set(destinationExamples.flatMap(x=>x.engineering))].filter(x=>!/^IIT |^NIT /.test(x)&&x!=='JNTU'&&x!=='JNTU Sultanpur');
 const medical=[...new Set(destinationExamples.flatMap(x=>x.medical))];
 const table=(group)=>'<div class="table-scroll"><table><caption>'+esc(group.year)+' · selected score entries</caption><thead><tr><th scope="col">Stream</th><th scope="col">Highest shown</th><th scope="col">Score range</th><th scope="col">Entries</th><th scope="col">95% or above</th></tr></thead><tbody>'+group.rows.map(r=>'<tr><th scope="row">'+esc(r.stream)+'</th><td>'+r.high+'/'+r.max+'</td><td>'+r.low+'–'+r.high+'</td><td>'+r.scores.length+'</td><td>'+r.above95+'</td></tr>').join('')+'</tbody></table></div>';
 const sections=[
 ['section-1','Academic excellence in numbers','<p>Highlights from '+highlights.count+' individual exam score records published in Sri Raama’s 2024 Intermediate Public Examination (IPE) results.</p><div class="sr-result-metrics">'+metric(highlights.count,'Published exam scores','2024 IPE')+metric(highlights.above95,'Scores of 95% or higher','')+metric(highlights.above98,'Scores of 98% or higher','')+metric(highlights.above99,'Scores of 99% or higher','')+'</div><p class="source-note">Source: 2025 institutional prospectus (2024 IPE results). These are selected published scores, not all students’ results. Higher-score groups are included in the lower thresholds.</p>'],
 ['section-2','Top marks across intermediate streams','<div class="sr-result-metrics sr-result-streams">'+g.rows.map(r=>metric(r.high+'/'+r.max,r.stream,percent(r.high,r.max)+' · 2024 IPE',100*r.high/r.max)).join('')+'</div>'+ '<details><summary>Explore the published score distribution</summary>'+table(g)+'</details>'],
 ['section-3','From Sri Raama to leading colleges','<p>Reported student destinations in engineering and medicine, including IITs, NIT and government medical colleges.</p><div class="cards sr-result-destinations"><article><h3>IITs &amp; NIT</h3>'+list([...iitDestinations,...nitDestinations])+'</article><article><h3>Engineering &amp; university destinations</h3>'+list(destinations)+'</article><article><h3>Medical college destinations</h3>'+list(medical)+'</article></div><p class="source-note">Selected reported destinations from the 2023 and 2025 institutional publications; not verified unique admission totals or an exhaustive list.</p>'],
 ['section-4','Earlier academic achievements',historicalMarksHighlights()+'<details><summary>Explore earlier published score entries</summary>'+table(groups.find(x=>x.edition===2023))+'</details>'],
 ['section-5','Sources and result definitions','<details><summary>View original sources and how the results are counted</summary>'+p(panelNote)+'<p>'+a(brochureUrl(2023),'2023 academic prospectus (PDF)')+' · '+a(brochureUrl(2025),'2025 academic prospectus (PDF)')+'</p><p>Historical results do not guarantee future performance. These are Sri Raama institutional outcomes, not Tiny Steps Academy online course results.</p></details>'],
 ['section-6','Plan your academic journey','<p>Explore the preparation pathways that match your goals.</p><div class="w77-actions">'+a(base+'programmes/jee/','JEE preparation','action')+a(base+'programmes/neet/','NEET preparation','action secondary')+a(base+'programmes/','All programmes')+a(base+'apply/','Admission guidance')+'</div>']
 ];
 // Replace exact original numbered sections; preserve other enrichment.
 const blocks=[...html.matchAll(/<section class="content-section" id="section-\d+">[\s\S]*?<\/section>/g)];assert.equal(blocks.length,10,'Expected ten original achievement sections');
 const first=blocks[0].index,last=blocks.at(-1).index+blocks.at(-1)[0].length;
 assert.ok(blocks.every((b,i)=>i===0||html.slice(blocks[i-1].index+blocks[i-1][0].length,b.index).trim()===''),'Unexpected content between achievement sections');
 html=html.slice(0,first)+sections.map(([id,title,body])=>resultSection(id,title,body)).join('')+html.slice(last);
 const nav=/<div class="section-links">[\s\S]*?<\/div>/;assert.match(html,nav);
 return html.replace(nav,()=>'<div class="section-links">'+sections.map(([id,title])=>a('#'+id,title)).join('')+'</div>');
}
function cardClass(body,cls){assert.ok(body.includes('<div class="cards">'));return body.replace('<div class="cards">','<div class="cards '+cls+'">');}
function journey(items,cls='sr-editorial-journey'){return '<ol class="'+cls+'">'+items.map((x,i)=>'<li><span aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><div><h3>'+esc(x.title)+'</h3>'+p(x.text)+'</div></li>').join('')+'</ol>';}
export function refineEditorialPage(html,page,{campusDirectory,programmes}){
 const kind=page.kind;if(!Object.hasOwn(narratives,kind))return html;
 const panel=/<aside class="hero-visual[^"]*"[^>]*>[\s\S]*?<\/aside>/;
 assert.match(html,panel,'Missing original editorial panel '+page.path);
 html=html.replace(panel,()=>kind==='achievements'?resultHero():hero(kind)).replace('sr-inner-'+kind+'"','sr-inner-'+kind+' sr-editorial-page"');
 if(kind==='achievements'){
  html=resultsFirst(html);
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
  html=sectionBody(html,'Compare day and residential formats',()=>'<div class="cards sr-residential-grid"><article><h3>Day study</h3>'+p('Students commute between home and college. Ask about daily timings and the travel distance.')+'</article><article><h3>Semi-residential study</h3>'+p('Ask how the extended study routine, meals and return-home arrangements work at the selected campus.')+'</article><article><h3>Residential study</h3>'+p('Students live at the campus. Discuss room type, meals, supervision, health support and family contact.')+'</article></div><p>'+a(base+'campuses/','Compare all six campus profiles','sr-text-link')+'</p>');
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
