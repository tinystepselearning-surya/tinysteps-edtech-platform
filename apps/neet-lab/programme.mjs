import registry from '../../packages/academy/neet/registry.json';
import {depthQuestions,depthFeedback} from '../../packages/academy/neet/depth-review.mjs';
const root=document.querySelector('#neet-programme');
const e=(tag,text,attrs={})=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el};
const button=(label,fn)=>{const b=e('button',label,{type:'button'});b.addEventListener('click',fn);return b};
function select(parent,label,id,options){const l=e('label',label,{class:'field',for:id}),s=e('select',undefined,{id});for(const [v,t] of options)s.append(e('option',t,{value:v}));l.append(s);parent.append(l);return s}
function quiz(parent,q,feedback,shared=false){
 const field=e('fieldset');field.append(e('legend',q.stem));const result=e('div',undefined,{class:'lib-feedback',role:'status'});
 q.choices.forEach((c,i)=>{const b=button(String.fromCharCode(65+i)+'. '+(shared?c.text:c),()=>{const v=feedback(q.id,shared?c.id:i);result.replaceChildren(e('p',v.correct?'Correct.':'Not quite. Review all options.'),...(v.solution?[e('p',v.solution)]:[]));for(const opt of v.choices)result.append(e('p',((shared?opt.id===v.correctId:opt.correct)?'Correct: ':'Incorrect: ')+opt.text+' — '+opt.rationale));});b.className='programme-option';field.append(b)});parent.append(field,result)
}
const head=e('div',undefined,{class:'programme-heading'});head.append(e('p','ACADEMIC PATHWAYS',{class:'eyebrow'}),e('h2','Choose your subject',{id:'programme-title'}),e('p','Learn from Biology drafts or inspect shared Physics and Chemistry candidates. No material here is certified for the current examination.'));root.append(head);
const deck=e('div',undefined,{class:'programme-deck'}),panel=e('div',undefined,{class:'programme-panel'});root.append(deck,panel);
let generation=0,sharedPromise;
function renderDepth(track){
 panel.replaceChildren(e('h3',track==='biology'?'Biology reasoning practice':track==='botany'?'Botany + shared reasoning practice':'Zoology + shared reasoning practice'),e('p','One new four-option reasoning question per chapter. Separate from the existing timed bank. Select an answer to inspect every rationale.',{class:'notice'}));
 const chapters=registry.chapters.filter(c=>track==='biology'||c.track===track||c.track==='shared');
 const c=select(panel,'Chapter','depth-chapter',chapters.map(c=>[c.id,c.title])),qbox=e('div');panel.append(qbox);function draw(){qbox.replaceChildren();for(const q of depthQuestions(c.value))quiz(qbox,q,depthFeedback)}c.addEventListener('change',draw);draw();
 const l=e('a','Open complete Biology learning library',{href:'#biology-library',class:'programme-link'});panel.append(l)
}
async function renderShared(subject,ticket){
 panel.replaceChildren(e('h3',subject==='physics'?'Physics resource review':'Chemistry resource review'),e('p','Loading shared candidate records…',{role:'status'}));
 try{
  sharedPromise??=Promise.all([import('../../packages/academy/content/draft-inventory.ts'),import('../../packages/academy/neet/shared-review.mjs')]).then(([m,n])=>n.createSharedReview(m.allDrafts)).catch(err=>{sharedPromise=undefined;throw err});
  const review=await sharedPromise;if(ticket!==generation)return;const units=review.units(subject);
  panel.replaceChildren(e('h3',subject==='physics'?'Physics resource review':'Chemistry resource review'),e('p',review.summary().counts[subject].mappedSingleChoice+' structural candidates · 0 approved · historical unit mapping only',{class:'notice'}));
  const unit=select(panel,'Syllabus unit','shared-unit',units.map(u=>[u.unitId,u.scope+' ('+u.candidates+' candidates)'])),unitInfo=e('div'),qbox=e('div');panel.append(unitInfo,qbox);
  function draw(){const u=units.find(u=>u.unitId===unit.value);unitInfo.replaceChildren(e('p','Scope: '+u.scope),e('p','Review queue: '+u.reviewQueue));qbox.replaceChildren();const qs=review.questions(unit.value);if(!qs.length){qbox.append(e('p','No structural candidate in this unit. Academic development required.'));return}const qsSel=select(qbox,'Candidate question','shared-question',qs.map((q,i)=>[q.id,(i+1)+'. '+q.title]));const inner=e('div');qbox.append(inner);function show(){inner.replaceChildren();quiz(inner,qs.find(q=>q.id===qsSel.value),review.feedback,true)}qsSel.addEventListener('change',show);show()}unit.addEventListener('change',draw);draw()
 }catch(err){if(ticket===generation)panel.replaceChildren(e('p','Shared review unavailable. Retry by selecting a subject again.',{role:'alert'}))}
}
const items=[['biology','Biology','32 chapters · original lessons'],['botany','Botany','Plant science + shared Biology'],['zoology','Zoology','Animal science + shared Biology'],['physics','Physics','20 historical units · shared candidates'],['chemistry','Chemistry','20 historical units · shared candidates']];
const cards=items.map(([id,name,desc])=>{const b=button('',()=>activate(id));b.className='programme-subject';b.dataset.subject=id;b.setAttribute('aria-pressed','false');b.append(e('strong',name),e('span',desc));deck.append(b);return b});
function activate(id){const ticket=++generation;for(const b of cards)b.setAttribute('aria-pressed',String(b.dataset.subject===id));if(id==='physics'||id==='chemistry')void renderShared(id,ticket);else renderDepth(id)}
activate('biology');
