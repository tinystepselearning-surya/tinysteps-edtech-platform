import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {searchRoutes,chapterSearchReference} from '../tg-eapcet/search-architecture.ts';
import {apSearchRoutes} from './ap-eapcet-search.mjs';
import {priorityCssPath} from './programme-question-priorities.mjs';
export const agricultureResearch=JSON.parse(readFileSync(new URL('./agriculture-question-priorities.json',import.meta.url),'utf8'));
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const tg=new Map(searchRoutes().map(r=>[r.id,r]));
const ap=new Map(apSearchRoutes.map(r=>[r.id,r]));
export const agricultureGroups=agricultureResearch.groups.map(g=>{
 assert.ok(['TG EAPCET','AP EAPCET'].includes(g.programme)&&['botany','zoology'].includes(g.subject));
 assert.equal(g.rows.length,10);
 const isTg=g.programme==='TG EAPCET',root=isTg?'/tg-eapcet/':'/ap-eapcet/',path=root+g.subject+'/',stream=root+'agriculture-pharmacy/';
 const rows=g.rows.map(r=>{
  const route=isTg?tg.get(r.chapterId):ap.get('ap-chapter-'+r.chapterId);
  assert.ok(route&&route.kind==='chapter'&&route.subject===g.subject,'Invalid chapter '+r.chapterId);
  if(isTg)assert.equal(route.status,'editorial-draft');
  else assert.ok(route.streams.includes('agriculture-pharmacy'));
  assert.ok(route.path.startsWith(path)&&r.question&&r.answer&&r.explanation);
  return {...r,id:g.programme+':'+r.chapterId,href:route.path,chapterTitle:isTg?route.heading:route.h1};
 });
 return {...g,root,path,stream,rows};
});
export const agricultureRoots=[...new Set(agricultureGroups.map(g=>g.root))];
export const agricultureStreams=[...new Set(agricultureGroups.map(g=>g.stream))];
export const agriculturePaths=[...new Set([...agricultureRoots,...agricultureStreams,...agricultureGroups.map(g=>g.path)])];
const label=s=>s[0].toUpperCase()+s.slice(1);
export function renderAgriculturePriorities(path){
 const g=agricultureGroups.find(x=>x.path===path),nav=agricultureGroups.filter(x=>x.root===path||x.stream===path);
 if(!g&&!nav.length)return '';
 const body=g?'<h2 id="agriculture-priority-heading">'+escape(g.programme+' '+label(g.subject)+': 10 concept questions with answers')+'</h2><p>Selected original self-study questions using historical 2026 Agriculture and Pharmacy chapter references. Faculty review and current-cycle reconciliation remain pending. These are not official questions or ranked search results.</p><div class="subject-grid">'+g.rows.map(r=>'<article data-r03-question="'+escape(r.id)+'"><h3>'+escape(r.concept)+'</h3><p><strong>Question:</strong> '+escape(r.question)+'</p><p><strong>Answer:</strong> '+escape(r.answer)+'</p><p>'+escape(r.explanation)+'</p><a href="'+escape(r.href)+'">Read the chapter study guide</a></article>').join('')+'</div><p><a href="'+escape(g.stream)+'">Agriculture and Pharmacy study pathway</a></p>':'<h2 id="agriculture-priority-heading">Agriculture and Pharmacy concept practice</h2><nav class="subject-nav" aria-label="Agriculture and Pharmacy priorities">'+nav.map(x=>'<a href="'+escape(x.path)+'#agriculture-priority-heading">'+label(x.subject)+' — 10 concept questions</a>').join('')+(path===nav[0].root?'<a href="'+escape(nav[0].stream)+'">Explore Agriculture and Pharmacy</a>':'<a href="'+escape(nav[0].root+'physics/')+'">Physics study guide</a><a href="'+escape(nav[0].root+'chemistry/')+'">Chemistry study guide</a>')+'</nav>'+(path===nav[0].stream?'<p>Use the shared subject guides for Physics and Chemistry; verify the applicable Agriculture and Pharmacy syllabus before choosing engineering-specific practice.</p>':'');
 return '<section class="academy-subject-priorities" id="academy-agriculture-priority-start" tabindex="-1" data-r03-path="'+escape(path)+'" aria-labelledby="agriculture-priority-heading">'+body+'</section>';
}
export function attachAgriculturePriorities(html,path){
 assert.ok(!html.includes('data-r03-path=')&&html.includes('href="'+priorityCssPath+'"'));assert.equal(html.split('</body>').length,2);
 const markup=renderAgriculturePriorities(path);assert.ok(markup);return html.replace('</body>',markup+'</body>');
}
export function enrichAgriculturePayload(source,path){
 assert.ok(source.startsWith('export default ')&&source.endsWith(';\n'));
 const payload=JSON.parse(source.slice('export default '.length,-2));assert.equal(payload.path,path);assert.ok(!payload.body.includes('data-r03-path='));
 payload.body+=renderAgriculturePriorities(path);
 return 'export default '+JSON.stringify(payload)+';\n';
}
export const agricultureSummary={version:'R03',programmeCount:2,subjectGroups:4,questionAssociations:40,answerPaths:4,streamPaths:2,measuredSearchDemand:false,independentFacultyApproved:false};
