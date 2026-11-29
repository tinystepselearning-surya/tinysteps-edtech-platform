import registry from '../../packages/academy/neet/registry.json';
import {newDepthQuestions,newDepthFeedback,mockReadinessAudit} from '../../packages/academy/neet/mock-readiness.mjs';
const root=document.querySelector('#neet-depth');
const e=(tag,text,attrs={})=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n};
const button=(label,fn)=>{const n=e('button',label,{type:'button'});n.addEventListener('click',fn);return n};
function select(parent,label,id,options){const l=e('label',label,{class:'field',for:id}),s=e('select',undefined,{id});for(const [v,t] of options)s.append(e('option',t,{value:v}));l.append(s);parent.append(l);return s}
root.append(e('h2','Academic depth and mock readiness',{id:'neet-depth-title'}),e('p','112 additional original draft MCQs · all 50 historical syllabus units represented by the new batches · independent review pending',{class:'notice'}));
const subject=select(root,'Subject','depth-subject',[['physics','Physics'],['chemistry','Chemistry'],['biology','Biology']]);
const filters=e('div'),question=e('div');root.append(filters,question);
function showSubject(){
 filters.replaceChildren();question.replaceChildren();
 const units=registry.units.filter(u=>u.subject===subject.value);
 const unit=select(filters,'Unit','depth-unit',units.map(u=>[u.id,u.title]));
 const chapterBox=e('div'),questionBox=e('div');filters.append(chapterBox,questionBox);
 function showUnit(){
  chapterBox.replaceChildren();questionBox.replaceChildren();question.replaceChildren();
  if(subject.value==='biology'){
   const chapter=select(chapterBox,'Chapter','depth-chapter-19-7',registry.chapters.filter(c=>c.unitId===unit.value).map(c=>[c.id,c.title]));
   chapter.addEventListener('change',()=>showQuestions(chapter.value));showQuestions(chapter.value)
  }else showQuestions()
 }
 function showQuestions(chapterId){
  questionBox.replaceChildren();question.replaceChildren();
  const qs=newDepthQuestions(subject.value,unit.value,chapterId);
  if(!qs.length){question.append(e('p','No new question for this selection.'));return}
  const qselect=select(questionBox,'Question','depth-question-19-7',qs.map((q,i)=>[q.id,'Question '+(i+1)]));
  function render(){
   question.replaceChildren();
   const q=qs.find(q=>q.id===qselect.value),f=e('fieldset');f.append(e('legend',q.stem));
   const feedback=e('div',undefined,{class:'lib-feedback',role:'status'});
   q.choices.forEach((c,i)=>{const b=button(String.fromCharCode(65+i)+'. '+c,()=>{const result=newDepthFeedback(q.id,i);feedback.replaceChildren(e('p',result.correct?'Correct.':'Incorrect. Review the reasoning.'),...result.choices.map((o,j)=>e('p',(j===result.correctIndex?'Correct: ':'Incorrect: ')+o.text+' — '+o.rationale)))});b.className='programme-option';f.append(b)});question.append(f,feedback)
  }qselect.addEventListener('change',render);render()
 }
 unit.addEventListener('change',showUnit);showUnit()
}
subject.addEventListener('change',showSubject);showSubject();
const auditBox=e('section',undefined,{class:'programme-panel','aria-labelledby':'mock-audit-title'});auditBox.append(e('h3','Full NEET mock readiness',{id:'mock-audit-title'}),e('p','Locked: draft capacity is not academic eligibility. The existing timed Biology bank is unchanged.'));
const report=e('div',undefined,{role:'status'});const load=button('Inspect structural capacity',async()=>{load.disabled=true;report.replaceChildren(e('p','Loading shared draft inventory…'));try{
 const shared=await import('../../packages/academy/content/draft-inventory.ts');const a=mockReadinessAudit(shared.allDrafts);
 const summary=e('div',undefined,{class:'programme-deck'});
 for(const [s,v] of Object.entries(a.subjects)){const cell=e('div',undefined,{class:'programme-subject'});cell.append(e('strong',s[0].toUpperCase()+s.slice(1)),e('span',v.uniqueDraftCandidates+' unique structural candidates / '+v.target+' target'),e('span',v.newOriginal+' new · '+v.sharedCandidates+' shared before deduplication'),e('span',v.fivePaperGap+' additional candidates for five-paper capacity'),e('span','0 approved'));summary.append(cell)}
 report.replaceChildren(summary,e('p','Structural maximum: '+a.structuralPaperCeiling+' non-overlapping 180-question ID allocations. Approved papers: 0.'),e('p','Exact overlap exclusions: '+a.excluded.length+'. Near-duplicate and academic suitability review outstanding. No full exam is enabled.'));
 }catch(err){report.replaceChildren(e('p','Could not load audit. Retry or inspect the offline report.',{role:'alert'}))}finally{load.disabled=false}});auditBox.append(load,report);root.append(auditBox);
