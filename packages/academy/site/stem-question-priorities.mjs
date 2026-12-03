import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lessonsFor,pathways} from '../content/school-stem.ts';
import {stemLessonHref,stemLessonFromHash} from '../content/school-stem-student-navigation.ts';
import {priorityCssPath} from './programme-question-priorities.mjs';
export const stemResearch=JSON.parse(readFileSync(new URL('./stem-question-priorities.json',import.meta.url),'utf8'));
export const stemPath='/classes-6-10/';
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
export const stemGroups=stemResearch.groups.map(g=>{
 assert.ok(g.grade===6||g.grade===7);
 assert.equal(g.rows.length,10);
 const rows=g.rows.map(r=>{
  const lesson=lessonsFor(g.grade).find(l=>l.id===r.lessonId);
  assert.ok(lesson,'Unknown STEM lesson '+r.lessonId);
  const strand=pathways.find(p=>p.id===lesson.pathwayId);
  assert.equal(strand?.grade,g.grade);
  const question=lesson.questions.find(q=>q.level===r.level);
  assert.ok(question&&question.choices[question.correct]&&question.explanation,'Missing application item '+lesson.id);
  const href=stemLessonHref(lesson.id);
  assert.deepEqual(stemLessonFromHash(href),{grade:g.grade,lessonId:lesson.id});
  return {...r,id:question.id,title:lesson.title,subject:strand.subject,question:question.prompt,choices:question.choices,answer:question.choices[question.correct],explanation:question.explanation,example:lesson.example,href,model:lesson.model??null};
 });
 return {...g,rows};
});
export function renderStemPriorities(){
 return '<section class="academy-subject-priorities" id="academy-stem-priority-start" tabindex="-1" data-r04-path="'+stemPath+'" aria-labelledby="stem-priority-heading"><h2 id="stem-priority-heading">Class 6 and Class 7: explore and apply STEM concepts</h2><p>Start with a question, explain your reasoning before revealing the answer, and open the related lesson to explore examples and untimed practice. These are selected Academy-authored resources, not a complete textbook syllabus or ranked search list.</p><nav class="subject-nav" aria-label="Grade-wise STEM priorities">'+stemGroups.map(g=>'<a href="#stem-priority-grade-'+g.grade+'">Class '+g.grade+' — 10 questions</a>').join('')+'</nav>'+stemGroups.map(g=>'<section id="stem-priority-grade-'+g.grade+'" aria-labelledby="stem-priority-grade-'+g.grade+'-heading"><h2 id="stem-priority-grade-'+g.grade+'-heading">Class '+g.grade+' STEM concept practice</h2><div class="subject-grid">'+g.rows.map(r=>'<article data-r04-question="'+escape(r.id)+'"><p>'+escape(r.subject)+'</p><h3>'+escape(r.title)+'</h3><p><strong>Think:</strong> '+escape(r.question)+'</p><ul>'+r.choices.map(c=>'<li>'+escape(c)+'</li>').join('')+'</ul><details><summary>Reveal answer and explanation</summary><p><strong>Answer:</strong> '+escape(r.answer)+'</p><p>'+escape(r.explanation)+'</p><p><strong>Related example:</strong> '+escape(r.example)+'</p></details><a href="'+escape(r.href)+'">Open Class '+g.grade+' lesson: '+escape(r.title)+'</a></article>').join('')+'</div></section>').join('')+'<p>Classes 8–10 are planned; lessons and assessments for those classes are not available yet. Independent faculty review remains pending.</p></section>';
}
export function attachStemPriorities(html){
 assert.ok(!html.includes('data-r04-path=')&&html.includes('href="'+priorityCssPath+'"'));
 assert.equal(html.split('</body>').length,2);
 return html.replace('</body>',renderStemPriorities()+'</body>');
}
export function enrichStemPayload(source){
 assert.ok(source.startsWith('export default ')&&source.endsWith(';\n'));
 const payload=JSON.parse(source.slice('export default '.length,-2));
 assert.equal(payload.path,stemPath);assert.ok(!payload.body.includes('data-r04-path='));
 payload.body+=renderStemPriorities();
 return 'export default '+JSON.stringify(payload)+';\n';
}
export const stemPrioritySummary={version:'R04',availableGrades:[6,7],plannedGrades:[8,9,10],gradeGroups:2,questionAssociations:20,canonicalAnswerPages:1,measuredSearchDemand:false,independentFacultyApproved:false};
