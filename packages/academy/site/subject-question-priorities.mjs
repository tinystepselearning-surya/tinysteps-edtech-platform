import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildAssessmentBank} from '../../interactive-learning/assessment/bank.ts';
import {syllabusSources} from '../../interactive-learning/activities/syllabus-mapping.ts';
import {programmeQuestions,priorityCssPath} from './programme-question-priorities.mjs';
export const research=JSON.parse(readFileSync(new URL('./subject-question-priorities.json',import.meta.url),'utf8'));
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const programmes=new Map(programmeQuestions.filter(g=>g.pathway).map(g=>[g.pathway,g.path]));
const banks=new Map([...programmes.keys()].map(p=>[p,new Map(buildAssessmentBank(p).map(x=>[x.id,x]))]));
const slug=s=>s.toLowerCase().replaceAll(' ','-');
export const subjectGroups=research.groups.map(g=>{
 assert.equal(g.root,programmes.get(g.programme),'Unknown programme root');
 assert.equal(g.rows.length,10);
 const source=syllabusSources[g.programme];
 const rows=g.rows.map(r=>{
  const bank=banks.get(g.programme).get(r.bankId);
  assert.ok(bank,'Missing source question '+r.bankId);
  assert.equal(bank.lab,r.lab);assert.equal(bank.subject,g.subject);
  assert.equal(bank.item.kind,'single');assert.equal(bank.mapping,'topic-linked','Supplementary item requires separate disposition '+r.bankId);
  assert.equal(bank.review,'pending');assert.ok(bank.item.options[bank.item.answer]);
  return {...r,prompt:bank.item.prompt,choices:bank.item.options,answer:bank.item.options[bank.item.answer],explanation:bank.item.explanation,referenceYear:bank.sourceYear,review:bank.review,mapping:bank.mapping,href:'/learning-lab/?lab=exam&pathway='+encodeURIComponent(g.programme)+'&concept='+encodeURIComponent(r.lab)};
 });
 return {...g,anchor:'subject-priorities-'+slug(g.subject),source:{year:source.year,authority:source.authority,url:source.url,status:source.status,note:source.note},rows};
});
export const subjectRoots=[...new Set(subjectGroups.map(g=>g.root))];
export const subjectAnswerPaths=[...new Set(subjectGroups.map(g=>g.path))];
export const subjectMarkupPaths=[...new Set([...subjectRoots,...subjectAnswerPaths])];
export const subjectFragmentPath='/learning-lab/assets/subject-priority-fragments.js';
export const subjectCss='.academy-subject-priorities{box-sizing:border-box;max-width:1140px;margin:2rem auto;padding:clamp(12px,3vw,24px);background:#f5f9fc;color:#19334e;overflow-wrap:anywhere}.academy-subject-priorities h2{font-size:clamp(1.35rem,3vw,1.8rem);line-height:1.35}.academy-subject-priorities h3{font-size:1.08rem;line-height:1.45;margin:.3rem 0}.academy-subject-priorities .subject-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px}.academy-subject-priorities article{background:white;color:#19334e;min-width:0;padding:16px;border:1px solid #d5e1ec;border-radius:12px}.academy-subject-priorities p,.academy-subject-priorities li{line-height:1.6}.academy-subject-priorities summary{cursor:pointer;min-height:44px;display:list-item;align-content:center;color:#18549b;font-weight:650}.academy-subject-priorities summary:focus-visible{outline:2px solid #18549b;outline-offset:3px}.academy-subject-priorities a{display:inline-flex;align-items:center;min-height:44px;color:#18549b;font-weight:650;text-decoration:underline}.academy-subject-priorities a:focus-visible{outline:2px solid #18549b;outline-offset:3px}.academy-subject-priorities section[id]{scroll-margin-top:220px}.academy-subject-priorities .subject-nav{display:flex;flex-wrap:wrap;gap:8px 20px}.academy-subject-priorities .subject-nav a{white-space:normal}';
function renderGroup(g){
 return '<section id="'+g.anchor+'" aria-labelledby="'+g.anchor+'-heading"><h2 id="'+g.anchor+'-heading">'+escape(g.programme+' '+g.subject+': 10 concepts with solved practice questions')+'</h2><p>Selected study priorities from our existing '+escape(g.source.year)+' reference mapping. Original practice, academic review pending; not an official examination paper or ranked search list.</p><div class="subject-grid">'+g.rows.map(r=>'<article data-r02-question="'+escape(r.bankId)+'"><h3>'+escape(r.title)+'</h3><p><strong>Question:</strong> '+escape(r.prompt)+'</p><ul>'+r.choices.map(c=>'<li>'+escape(c)+'</li>').join('')+'</ul><p><strong>Answer:</strong> '+escape(r.answer)+'</p><p>'+escape(r.explanation)+'</p><a href="'+escape(r.href)+'">Explore '+escape(r.title)+'</a></article>').join('')+'</div><p><a href="/learning-lab/?lab=exam&amp;view=assessment&amp;pathway='+encodeURIComponent(g.programme)+'">Practise more '+escape(g.programme)+' questions</a></p></section>';
}
export function renderSubjectPriorities(path){
 const rootGroups=subjectGroups.filter(g=>g.root===path),answerGroups=subjectGroups.filter(g=>g.path===path);
 if(!rootGroups.length&&!answerGroups.length)return '';
 const nav=rootGroups.length?'<nav class="subject-nav" aria-label="Subject practice priorities">'+rootGroups.map(g=>'<a href="'+escape(g.path===path?'#'+g.anchor:g.path+'#'+g.anchor)+'">'+escape(g.subject)+' — 10 concept questions</a>').join('')+'</nav>':'';
 return '<section class="academy-subject-priorities" id="academy-subject-priority-start" tabindex="-1" data-r02-path="'+escape(path)+'" aria-label="Subject learning priorities">'+(nav?'<h2>Explore subject-wise concept practice</h2>'+nav:'')+answerGroups.map(renderGroup).join('')+'</section>';
}
export function attachSubjectPriorities(html,path){
 assert.ok(!html.includes('data-r02-path='));assert.equal(html.split('</body>').length,2);assert.ok(html.includes('href="'+priorityCssPath+'"'));
 const markup=renderSubjectPriorities(path);assert.ok(markup);
 return html.replace('</body>',markup+'</body>');
}
export function enrichSubjectPayload(source,path){
 assert.ok(source.startsWith('export default ')&&source.endsWith(';\n'));
 const payload=JSON.parse(source.slice('export default '.length,-2));assert.equal(payload.path,path);assert.ok(!payload.body.includes('data-r02-path='));
 payload.body+=renderSubjectPriorities(path);
 return 'export default '+JSON.stringify(payload)+';\n';
}
const jeePaths=subjectMarkupPaths.filter(p=>p==='/jee/'||p.startsWith('/jee-main/'));
export function subjectFragmentModule(){
 return 'export default '+JSON.stringify(Object.fromEntries(jeePaths.map(p=>[p,renderSubjectPriorities(p)]))).replaceAll('<','\\u003c')+';\n';
}
// Only the derived candidate router is adapted; preserve legacy release and React route lifecycle.
export function enrichSubjectRouter(source){
 const anchor='    syncPriorityView(path);';
 assert.equal(source.split(anchor).length,2,'R01 router anchor drift');
 const paths=JSON.stringify(jeePaths);
 const sync=`  const subjectPriorityPaths=new Set(${paths});
  function syncSubjectView(path){
    clearPriorityFailure('subject');
    const existing=document.querySelector('[data-r02-path]');
    if(existing?.dataset.r02Path===path)return;
    existing?.remove();
    if(!subjectPriorityPaths.has(path))return;
    void import('${subjectFragmentPath}').then(({default:fragments})=>{
      if(location.pathname!==path||document.querySelector('[data-r02-path]'))return;
      if(!fragments[path])throw new Error('Missing subject fragment');
      const template=document.createElement('template');template.innerHTML=fragments[path];
      document.body.append(template.content);
    }).catch(()=>showPriorityFailure('subject',path));
  }
`;
 const before='  function syncCourseView(path){';
 assert.equal(source.split(before).length,2);
 return source.replace(before,sync+before).replace(anchor,anchor+'\n    syncSubjectView(path);');
}
export const subjectPrioritySummary={version:'R02',programmeCount:subjectRoots.length,subjectGroups:subjectGroups.length,questionAssociations:subjectGroups.reduce((n,g)=>n+g.rows.length,0),answerPaths:subjectAnswerPaths.length,measuredSearchDemand:false,independentFacultyApproved:false};
