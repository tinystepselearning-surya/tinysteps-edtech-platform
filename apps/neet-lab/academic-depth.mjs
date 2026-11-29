import registry from '../../packages/academy/neet/registry.json';
import {finalDepthQuestions,finalDepthFeedback,finalTargetAudit,depthDiagram,unitRevision,finalDepthCount} from '../../packages/academy/neet/final-target-19-7c.mjs';
const root=document.querySelector('#neet-depth');
const e=(tag,text,attrs={})=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n};
const button=(label,fn)=>{const n=e('button',label,{type:'button'});n.addEventListener('click',fn);return n};
function select(parent,label,id,options){const l=e('label',label,{class:'field',for:id}),s=e('select',undefined,{id});for(const [v,t] of options)s.append(e('option',t,{value:v}));l.append(s);parent.append(l);return s}
function renderDiagram(diagram){
 const figure=e('figure',undefined,{class:'depth-figure'}),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 340 190');svg.setAttribute('role','img');svg.setAttribute('aria-label',diagram.alt);
 for(const item of diagram.elements){
  const node=document.createElementNS(ns,item.kind);
  for(const [key,value] of Object.entries(item))if(key!=='kind'&&key!=='text')node.setAttribute(key,String(value));
  if(item.kind==='text'){node.textContent=item.text;node.setAttribute('fill','currentColor');node.setAttribute('font-size','10');}
  else{node.setAttribute('stroke','#6ce7ff');node.setAttribute('stroke-width','1.8');node.setAttribute('fill','none');}
  svg.append(node);
 }
 const details=e('details');details.append(e('summary','Text equivalent'),e('p',diagram.alt));figure.append(e('figcaption',diagram.title+' · illustrative schematic'),svg,details);return figure
}
root.append(e('h2','Academic depth and mock readiness',{id:'neet-depth-title'}),e('p',finalDepthCount()+' original depth MCQs · 50 unit revision cards · 16 visual questions · independent review pending',{class:'notice'}));
const subject=select(root,'Subject','depth-subject',[['physics','Physics'],['chemistry','Chemistry'],['biology','Biology']]);
const filters=e('div'),question=e('div');root.append(filters,question);
function showSubject(){
 filters.replaceChildren();question.replaceChildren();
 const units=registry.units.filter(u=>u.subject===subject.value);
 const unit=select(filters,'Unit','depth-unit',units.map(u=>[u.id,u.title]));
 const revisionBox=e('div'),chapterBox=e('div'),questionBox=e('div');filters.append(revisionBox,chapterBox,questionBox);
 function showUnit(){
  chapterBox.replaceChildren();questionBox.replaceChildren();question.replaceChildren();
  const card=unitRevision(unit.value),details=e('details',undefined,{class:'test-review'});details.append(e('summary','Unit revision: '+card.title),e('p','Key principle: '+card.rule),e('p','Worked example: '+card.example),e('p','Common error: '+card.trap));revisionBox.replaceChildren(details);
  if(subject.value==='biology'){
   const chapter=select(chapterBox,'Chapter','depth-chapter-19-7',registry.chapters.filter(c=>c.unitId===unit.value).map(c=>[c.id,c.title]));
   chapter.addEventListener('change',()=>showQuestions(chapter.value));showQuestions(chapter.value)
  }else showQuestions()
 }
 function showQuestions(chapterId){
  questionBox.replaceChildren();question.replaceChildren();
  const qs=finalDepthQuestions(subject.value,unit.value,chapterId);
  if(!qs.length){question.append(e('p','No new question for this selection.'));return}
  const qselect=select(questionBox,'Question','depth-question-19-7',qs.map((q,i)=>[q.id,'Question '+(i+1)]));
  function render(){
   question.replaceChildren();
   const q=qs.find(q=>q.id===qselect.value),f=e('fieldset');f.append(e('legend',q.stem));
   const diagram=depthDiagram(q.id);if(diagram)f.append(renderDiagram(diagram));
   const feedback=e('div',undefined,{class:'lib-feedback',role:'status'});
   q.choices.forEach((c,i)=>{const b=button(String.fromCharCode(65+i)+'. '+c,()=>{const result=finalDepthFeedback(q.id,i);feedback.replaceChildren(e('p',result.correct?'Correct.':'Incorrect. Review the reasoning.'),...result.choices.map((o,j)=>e('p',(j===result.correctIndex?'Correct: ':'Incorrect: ')+o.text+' — '+o.rationale)))});b.className='programme-option';f.append(b)});question.append(f,feedback)
  }qselect.addEventListener('change',render);render()
 }
 unit.addEventListener('change',showUnit);showUnit()
}
subject.addEventListener('change',showSubject);showSubject();
const auditBox=e('section',undefined,{class:'programme-panel','aria-labelledby':'mock-audit-title'});auditBox.append(e('h3','Full NEET mock readiness',{id:'mock-audit-title'}),e('p','Locked: draft capacity is not academic eligibility. The existing timed Biology bank is unchanged.'));
const report=e('div',undefined,{role:'status'});const load=button('Inspect structural capacity',async()=>{load.disabled=true;report.replaceChildren(e('p','Loading shared draft inventory…'));try{
 const shared=await import('../../packages/academy/content/draft-inventory.ts');const a=finalTargetAudit(shared.allDrafts);
 const summary=e('div',undefined,{class:'programme-deck'});
 for(const [s,v] of Object.entries(a.subjects)){const cell=e('div',undefined,{class:'programme-subject'});cell.append(e('strong',s[0].toUpperCase()+s.slice(1)),e('span',v.uniqueDraftCandidates+' unique structural candidates / '+v.target+' target'),e('span',v.newOriginal+' original depth · '+v.sharedCandidates+' shared before deduplication'),e('span',v.fivePaperGap+' additional candidates for five-paper capacity'),e('span','0 approved'));summary.append(cell)}
 report.replaceChildren(summary,e('p',a.increment.newQuestions+' added this phase · '+a.increment.diagramQuestions+' cumulative visual questions · '+a.increment.revisionCards+' revision cards'),e('p','Structural maximum: '+a.structuralPaperCeiling+' non-overlapping 180-question ID allocations. Approved papers: 0.'),e('p',a.allTargetQuotasMet?'All three draft inventory targets met.':'Draft inventory target gaps remain.'),e('p',a.fivePaperStructuralCapacity?'Five-paper structural quota met; independent approval still required.':'Five-paper structural quota remains incomplete.'),e('p','Exact overlap exclusions: '+a.excluded.length+'. Near-duplicate and academic suitability review outstanding. No full exam is enabled.'));
 }catch(err){report.replaceChildren(e('p','Could not load audit. Retry or inspect the offline report.',{role:'alert'}))}finally{load.disabled=false}});auditBox.append(load,report);root.append(auditBox);
