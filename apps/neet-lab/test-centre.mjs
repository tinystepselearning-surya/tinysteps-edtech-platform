import registry from '../../packages/academy/neet/registry.json';
import {capacity,generatePractice,createAttempt,fullMockReadiness} from '../../packages/academy/neet/test-engine.mjs';
const root=document.querySelector('#neet-test-centre');
const e=(tag,text,attrs={})=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n};
const button=(label,fn)=>{const b=e('button',label,{type:'button'});b.addEventListener('click',fn);return b};
const bioUnits=registry.units.filter(u=>u.subject==='biology');
let used=new Set(),attempt=null,plan=null,timer=null,latest=null;
root.append(e('h2','NEET Test Centre',{id:'test-centre-title'}),e('p','Free local practice · 2026 reference · unreviewed draft questions · English only',{class:'notice'}));
const status=e('p',undefined,{role:'status'}),body=e('div');root.append(status,body);
function stop(){if(timer!==null){clearInterval(timer);timer=null}}
function field(parent,label,id,options){const l=e('label',label,{class:'field',for:id}),s=e('select',undefined,{id});for(const [value,name] of options)s.append(e('option',name,{value}));l.append(s);parent.append(l);return s}
function setup(prefill=[]){
 stop();attempt=null;plan=null;body.replaceChildren();
 const readiness=fullMockReadiness();body.append(e('p','Full NEET mock: locked. '+readiness.reason,{class:'notice'}));
 const mode=field(body,'Test type','test-mode',[['chapter','Chapter test'],['part','Part-syllabus test'],['track','Botany / Zoology practice'],['biology','Biology practice']]);
 const diff=field(body,'Difficulty (author-assigned)','test-difficulty',[['all','Mixed'],['foundation','Foundation'],['application','Application'],['challenge','Challenge']]);
 const scopeBox=e('div'),info=e('p',undefined,{role:'status'});body.append(scopeBox);
 const countLabel=e('label','Question count',{class:'field',for:'test-count'}),count=e('input',undefined,{id:'test-count',type:'number',min:'1',max:'90',step:'1',value:'10'});countLabel.append(count);body.append(countLabel);
 const timing=field(body,'Time mode','test-timing',[['standard','One minute per question'],['extended','Extra time: 80 seconds per question'],['untimed','Untimed']]);
 const controls=e('div',undefined,{class:'controls'});body.append(info,controls);
 const start=button('Start free test',()=>{try{const s=scope();plan=generatePractice(s,Number(count.value),[...used]);const seconds=timing.value==='untimed'?null:Number(count.value)*(timing.value==='extended'?80:60);attempt=createAttempt(plan,{durationSeconds:seconds,now:()=>performance.now()});for(const q of plan.questions)used.add(q.id);renderAttempt()}catch(err){info.textContent=err.message}});
 const reset=button('Reset question exclusions',()=>{if(used.size&&!window.confirm('Allow previously seen questions in future tests?'))return;used.clear();refresh()});
 controls.append(start,reset);
 let chapterSelect,trackSelect,unitChecks=[],chapterChecks=[];
 function rebuild(){
  scopeBox.replaceChildren();unitChecks=[];chapterChecks=[];
  if(mode.value==='chapter')chapterSelect=field(scopeBox,'Chapter','test-chapter',registry.chapters.map(c=>[c.id,c.title]));
  if(mode.value==='track')trackSelect=field(scopeBox,'Registry track (includes shared chapters)','test-track',[['botany','Botany + shared'],['zoology','Zoology + shared']]);
  if(mode.value==='part'){
   for(const [title,rows,list] of [['Syllabus units',bioUnits,unitChecks],['Individual chapters',registry.chapters,chapterChecks]]){
    const group=e('fieldset');group.append(e('legend',title));for(const c of rows){const l=e('label',undefined,{class:'choice'}),i=e('input',undefined,{type:'checkbox',value:c.id});if(list===chapterChecks&&prefill.includes(c.id))i.checked=true;l.append(i,document.createTextNode(c.title));group.append(l);list.push(i)}scopeBox.append(group)
   }
  }
  if(mode.value==='biology')scopeBox.append(e('p','All ten Biology units. Choose 90 questions for a Biology-length practice paper; selection is chapter-diverse, not official topic weightage.'));
  refresh()
 }
 function scope(){return {mode:mode.value,difficulty:diff.value,chapterIds:mode.value==='chapter'?[chapterSelect.value]:mode.value==='part'?chapterChecks.filter(c=>c.checked).map(c=>c.value):[],unitIds:mode.value==='part'?unitChecks.filter(c=>c.checked).map(c=>c.value):[],track:mode.value==='track'?trackSelect.value:'all'}}
 function refresh(){try{const s=scope(),total=capacity(s),free=capacity(s,[...used]),max=Math.min(90,free.questions);count.max=String(max);if(max>0&&Number(count.value)>max)count.value=String(max);const valid=Number.isInteger(Number(count.value))&&Number(count.value)>=1&&Number(count.value)<=max;start.disabled=!valid;info.textContent=free.questions+' unused of '+total.questions+' matching questions · '+free.chapters+' chapters · '+free.concepts+' concepts · '+used.size+' seen this session.'}catch(err){info.textContent=err.message;start.disabled=true}}
 mode.addEventListener('change',rebuild);diff.addEventListener('change',refresh);scopeBox.addEventListener('change',refresh);count.addEventListener('input',refresh);
 if(prefill.length){mode.value='part'}rebuild();
 if(latest)body.append(button('Reopen last result',()=>showResult(latest)));
}
function renderAttempt(){
 stop();body.replaceChildren();
 const timerText=e('p',undefined,{class:'test-time'}),progress=e('p',undefined,{role:'status'}),palette=e('div',undefined,{class:'test-palette','aria-label':'Question navigation'}),question=e('div'),controls=e('div',undefined,{class:'controls'});body.append(timerText,progress,palette,question,controls);
 function finish(){showResult(attempt.submit())}
 const submit=button('Submit test',()=>{if(window.confirm('Submit this attempt? Unanswered questions score zero.'))finish()});controls.append(submit);
 function updateClock(){const state=attempt.snapshot();if(state.finished){showResult(attempt.result());return}const seconds=state.remainingSeconds;timerText.textContent=seconds===null?'Untimed practice':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' remaining'}
 function render(){const state=attempt.snapshot();if(state.finished){showResult(attempt.result());return}const index=plan.questions.findIndex(q=>q.id===state.active),q=plan.questions[index];
  progress.textContent='Question '+(index+1)+' of '+plan.questions.length+' · '+Object.keys(state.answers).length+' answered · '+state.flagged.length+' flagged';
  palette.replaceChildren();plan.questions.forEach((item,i)=>{const answered=Object.hasOwn(state.answers,item.id),flagged=state.flagged.includes(item.id);const b=button(String(i+1)+(flagged?' *':''),()=>act(()=>attempt.navigate(item.id)));b.setAttribute('aria-label','Question '+(i+1)+(answered?', answered':', unanswered')+(flagged?', flagged':''));b.setAttribute('aria-pressed',String(item.id===q.id));if(answered)b.classList.add('answered');palette.append(b)});
  question.replaceChildren();const f=e('fieldset');f.append(e('legend',q.stem));q.choices.forEach((choice,i)=>{const l=e('label',undefined,{class:'choice'}),input=e('input',undefined,{type:'radio',name:'test-answer',value:String(i)});input.checked=state.answers[q.id]===i;input.addEventListener('change',()=>{try{attempt.answer(q.id,i);syncPalette()}catch{updateClock()}});l.append(input,document.createTextNode(choice));f.append(l)});question.append(f);
  const nav=e('div',undefined,{class:'controls'}),prev=button('Previous',()=>act(()=>attempt.navigate(plan.questions[index-1].id))),next=button('Next',()=>act(()=>attempt.navigate(plan.questions[index+1].id))),clear=button('Clear answer',()=>act(()=>attempt.answer(q.id,null))),flag=button(state.flagged.includes(q.id)?'Remove flag':'Flag for review',()=>act(()=>attempt.flag(q.id)));prev.disabled=index===0;next.disabled=index===plan.questions.length-1;nav.append(prev,next,clear,flag);question.append(nav)
 }
 function syncPalette(){const state=attempt.snapshot();if(state.finished){showResult(attempt.result());return}progress.textContent='Question '+(plan.questions.findIndex(q=>q.id===state.active)+1)+' of '+plan.questions.length+' · '+Object.keys(state.answers).length+' answered · '+state.flagged.length+' flagged';[...palette.children].forEach((b,i)=>{const q=plan.questions[i],answered=Object.hasOwn(state.answers,q.id),flagged=state.flagged.includes(q.id);b.classList.toggle('answered',answered);b.setAttribute('aria-label','Question '+(i+1)+(answered?', answered':', unanswered')+(flagged?', flagged':''))})}
 function act(fn){try{fn();render()}catch{updateClock()}}
 render();updateClock();if(attempt&&!attempt.result())timer=setInterval(updateClock,250)
}
function showResult(result){
 stop();latest=result;attempt=null;plan=null;body.replaceChildren();status.textContent=result.reason==='expired'?'Time expired. Attempt scored.':'Attempt scored.';
 body.append(e('h3','Your result'),e('p',result.score+' / '+result.maximumMarks+' marks',{class:'test-score'}),e('p',result.correct+' correct · '+result.incorrect+' incorrect · '+result.unanswered+' unanswered'),e('p','Attempted accuracy: '+(result.accuracy===null?'Not applicable':(result.accuracy*100).toFixed(1)+'%')+' · elapsed '+result.elapsedSeconds+' seconds'));
 const revision=e('section');revision.append(e('h4','Concepts to revisit'));
 const names=new Map(registry.chapters.flatMap(c=>c.concepts.map(v=>[v.id,v.title])));
 if(!result.revision.length)revision.append(e('p','No missed concepts in this attempt.'));else {const ul=e('ul');for(const v of result.revision)ul.append(e('li',(names.get(v.concept)??v.concept)+' — '+v.incorrect+' incorrect, '+v.unanswered+' unanswered'));revision.append(ul)}body.append(revision);
 const review=e('section');review.append(e('h4','Question-by-question review'));for(const [i,q] of result.rows.entries()){const details=e('details',undefined,{class:'test-review'});details.append(e('summary',(i+1)+'. '+q.status+' · '+q.marks+' marks · '+q.seconds+' s'),e('p',q.stem),e('p','Your answer: '+(q.answer===null?'Unanswered':q.choices[q.answer])),e('p','Correct answer: '+q.choices[q.correctIndex]),e('p',q.solution));review.append(details)}body.append(review);
 const controls=e('div',undefined,{class:'controls'});controls.append(button('New test',()=>{status.textContent='';setup()}));if(result.revision.length)controls.append(button('Practice missed chapters',()=>{status.textContent='';setup([...new Set(result.revision.map(v=>v.chapter))])}));body.append(controls)
}
setup();
