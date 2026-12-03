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
 return '<section class="academy-priority-questions" id="academy-programme-priority-start" tabindex="-1" data-priority-path="'+escape(group.path)+'" aria-labelledby="academy-priority-heading"><h2 id="academy-priority-heading">'+escape(heading)+'</h2><p>'+escape(description)+'</p><div class="priority-grid">'+group.rows.map(row=>{
  const href=resourceHref(group,row),label=row.resource==='builder'?'Explore Block Builder':row.resource?.startsWith('/')?'Explore the related study guide':'Explore the interactive concept';
  return '<article data-priority-question="'+escape(row.id)+'"><p class="priority-subject">'+escape(row.subject)+'</p><h3>'+escape(row.question)+'</h3><p>'+escape(row.answer)+'</p>'+(href?'<a href="'+escape(href)+'">'+label+'</a>':row.stemLesson?'<p>In the Class '+escape(row.subject.slice(6,7))+' workspace, choose All chapters and search for “'+escape(row.stemLesson)+'”.</p>':'<p>Try the example above; a direct lesson mapping is pending.</p>')+'</article>';
 }).join('')+'</div>'+(group.pathway?'<p><a href="/learning-lab/?lab=exam&amp;view=assessment&amp;pathway='+encodeURIComponent(group.pathway)+'">Explore available '+escape(group.pathway)+' practice questions</a></p>':'<p>Continue with the grade-specific study materials and activities on this page.</p>')+'</section>';
}
export function attachProgrammeQuestions(html,group){
 assert.ok(!html.includes('id="academy-priority-heading"'),'Duplicate priority section');
 assert.equal(html.split('</head>').length,2);
 assert.equal(html.split('</body>').length,2);
 return withPriorityStyles(html).replace('</body>',renderProgrammeQuestions(group)+'</body>');
}

export function withPriorityStyles(html){
 if(html.includes('href="'+priorityCssPath+'"'))return html;
 assert.equal(html.split('</head>').length,2);
 return html.replace('</head>','<link rel="stylesheet" href="'+priorityCssPath+'"></head>');
}
export function enrichProgrammePayload(source,group){
 assert.ok(source.startsWith('export default ')&&source.endsWith(';\n'),'Invalid shell payload');
 const payload=JSON.parse(source.slice('export default '.length,-2));
 assert.equal(payload.path,group.path);
 assert.ok(!payload.body.includes('data-priority-path='));
 payload.body+=renderProgrammeQuestions(group);
 return 'export default '+JSON.stringify(payload)+';\n';
}
// Derived-release-only adaptation: preserve original JEE router and programme mount lifecycle.
export function enrichPriorityRouter(source){
 const replace=(a,b)=>{assert.equal(source.split(a).length,2,'Shell router drift: '+a);source=source.replace(a,b);};
 replace("return path===sharedStyle?null:groupFor(path);","return path===sharedStyle||path==='"+priorityCssPath+"'?null:groupFor(path);");
 replace("  function syncCourseView(path){",`  function clearPriorityFailure(kind){document.querySelector('[data-priority-failure="'+kind+'"]')?.remove();}
  function showPriorityFailure(kind,path){
    if(location.pathname!==path)return;
    clearPriorityFailure(kind);
    const notice=document.createElement('p');notice.dataset.priorityFailure=kind;notice.className='academy-priority-recovery';notice.setAttribute('role','status');notice.append('Learning guidance could not load. ');
    const link=document.createElement('a');link.href=path;link.textContent='Open the full page to retry';notice.append(link);document.body.append(notice);
  }
  function syncPriorityView(path){
    clearPriorityFailure('programme');
    const section=document.querySelector('.academy-priority-questions');
    if(section?.dataset.priorityPath===path)return;
    section?.remove();
    // JEE Main uses its own same-document router, including home/chapter/back transitions.
    // Other programme roots receive the section inside their existing shell payload.
    if(path!=='/jee/')return;
    void loadPayload(path).then(payload=>{
      if(location.pathname!==path||document.querySelector('.academy-priority-questions'))return;
      const template=document.createElement('template');template.innerHTML=payload.body;
      const next=template.content.querySelector('.academy-priority-questions');
      if(!next)throw new Error('Missing JEE priority section');
      document.body.append(next);
    }).catch(()=>showPriorityFailure('programme',path));
  }
  function syncCourseView(path){
    syncPriorityView(path);`);
 return source;
}
