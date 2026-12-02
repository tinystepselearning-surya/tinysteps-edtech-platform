import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
export const programmeQuestions=JSON.parse(readFileSync(new URL('./programme-question-priorities.json',import.meta.url),'utf8'));
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
export function resourceHref(group,row){
 if(!row.resource)return null;
 if(row.resource.startsWith('/'))return row.resource;
 if(row.resource==='builder')return '/learning-lab/?lab=builder';
 assert.ok(group.pathway,'Exam lab requires a pathway');
 return '/learning-lab/?lab=exam&pathway='+encodeURIComponent(group.pathway)+'&concept='+encodeURIComponent(row.resource);
}
export const priorityCssPath='/learning-lab/assets/programme-question-priorities.css';
export const priorityCss='.academy-priority-questions{box-sizing:border-box;max-width:1140px;margin:2rem auto;padding:1rem clamp(16px,4vw,32px);color:#19334e;background:#f5f9fc;font:inherit}.academy-priority-questions h2{font-size:clamp(1.4rem,3vw,2rem);line-height:1.25}.academy-priority-questions .priority-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px}.academy-priority-questions article{min-width:0;background:white;border:1px solid #d5e1ec;border-radius:12px;padding:16px;overflow-wrap:anywhere}.academy-priority-questions h3{font-size:1.05rem;line-height:1.4;margin:.4rem 0}.academy-priority-questions p{line-height:1.6;margin:.5rem 0}.academy-priority-questions .priority-subject{font-size:.82rem;font-weight:650;color:#43627d}.academy-priority-questions a{display:inline-flex;align-items:center;min-height:44px;color:#18549b;font-weight:650;text-decoration:underline}.academy-priority-questions a:focus-visible{outline:2px solid #18549b;outline-offset:3px}';
export function renderProgrammeQuestions(group){
 const heading=group.programme+': 10 concept questions to practise';
 const description=group.pathway?'Explore these selected concepts through short explanations, worked examples and related practice. These are original study prompts, not official exam questions or a measured ranking.':'Explore five Class 6 and five Class 7 questions through examples and small investigations. Classes 8–10 are planned, not available in this release.';
 return '<section class="academy-priority-questions" aria-labelledby="academy-priority-heading"><h2 id="academy-priority-heading">'+escape(heading)+'</h2><p>'+escape(description)+'</p><div class="priority-grid">'+group.rows.map(row=>{
  const href=resourceHref(group,row),label=row.resource==='builder'?'Explore Block Builder':row.resource?.startsWith('/')?'Explore the related study guide':'Explore the interactive concept';
  return '<article data-priority-question="'+escape(row.id)+'"><p class="priority-subject">'+escape(row.subject)+'</p><h3>'+escape(row.question)+'</h3><p>'+escape(row.answer)+'</p>'+(href?'<a href="'+escape(href)+'">'+label+'</a>':'')+'</article>';
 }).join('')+'</div>'+(group.pathway?'<p><a href="/learning-lab/?lab=exam&amp;view=assessment&amp;pathway='+encodeURIComponent(group.pathway)+'">Explore available '+escape(group.pathway)+' practice questions</a></p>':'<p>Continue with the grade-specific study materials and activities on this page.</p>')+'</section>';
}
export function attachProgrammeQuestions(html,group){
 assert.ok(!html.includes('id="academy-priority-heading"'),'Duplicate priority section');
 assert.equal(html.split('</head>').length,2);
 assert.equal(html.split('</body>').length,2);
 return html.replace('</head>','<link rel="stylesheet" href="'+priorityCssPath+'"></head>').replace('</body>',renderProgrammeQuestions(group)+'</body>');
}
