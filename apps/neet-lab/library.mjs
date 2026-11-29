import {biologyEngine,biologyCoverage} from '../../packages/academy/neet/biology-inventory.mjs';
import {lungVolumes,chromosomeCounts,nephronStages} from '../../packages/academy/neet/physiology-models.mjs';
import {monohybridCross,hardyWeinberg,populationBalance} from '../../packages/academy/neet/genetics-ecology-models.mjs';
const root=document.querySelector('#biology-library');
const create=(tag,text,attrs={})=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e};
const el=(id)=>document.getElementById(id);
const coverage=biologyCoverage(),available=coverage.filter(c=>c.lessons>0);
const inv=biologyEngine.inventory();
root.append(create('h2','Biology learning library',{id:'library-title'}),create('p',inv.lessons+' draft lessons · '+inv.questions+' original MCQs · '+available.length+' of '+inv.chapters+' chapters with resources'),create('p','Introductory coverage of registered concept groups; not full syllabus certification. Faculty review pending.',{class:'notice'}));
const label=create('label','Choose a chapter',{class:'field',for:'chapter-select'}),select=create('select',undefined,{id:'chapter-select'});
for(const c of coverage){const option=create('option',c.title+(c.lessons?' ('+c.questions+' questions)':' — planned'),{value:c.id});if(!c.lessons)option.disabled=true;select.append(option)}
label.append(select);root.append(label);const view=create('div');root.append(view);
function addSection(parent,title,content){const section=create('section',undefined,{class:'lib-block'});section.append(create('h4',title));if(Array.isArray(content)){const ul=create('ul');for(const item of content)ul.append(create('li',item));section.append(ul)}else for(const p of content.split('\n\n'))section.append(create('p',p));parent.append(section)}
function showLesson(parent,lesson){
 const article=create('article',undefined,{class:'lib-lesson'});article.append(create('h3',lesson.title));
 addSection(article,'Understand the concept',lesson.explanation);addSection(article,'Worked example',lesson.workedExample);addSection(article,'Try independently',lesson.practice);
 const details=create('details');details.append(create('summary','Reveal practice answer'),create('p',lesson.practiceAnswer));article.append(details);
 addSection(article,'Common misconception',lesson.misconception);addSection(article,'Retrieval prompts',lesson.retrieval);addSection(article,'Revision notes',lesson.revision);parent.append(article);
}
function practice(parent,chapter){
 const questions=biologyEngine.chapter(chapter).questions;
 if(!questions.length)return;
 const area=create('section',undefined,{class:'lib-practice'});area.append(create('h3','Chapter practice'));
 const nav=create('div',undefined,{class:'controls'}),previous=create('button','Previous',{type:'button'}),next=create('button','Next question',{type:'button'}),counter=create('p',undefined,{role:'status'}),body=create('div');nav.append(previous,next);area.append(counter,nav,body);parent.append(area);
 let index=0;const responses=new Map();
 function render(){
  const q=questions[index];counter.textContent='Question '+(index+1)+' of '+questions.length+' · '+q.difficulty+' · '+responses.size+' checked';previous.disabled=index===0;next.disabled=index===questions.length-1;body.replaceChildren();
  const form=create('form'),fieldset=create('fieldset'),legend=create('legend',q.stem);fieldset.append(legend);
  q.choices.forEach((choice,i)=>{const label=create('label',undefined,{class:'choice'}),radio=create('input',undefined,{type:'radio',name:'answer',value:String(i),required:''});radio.checked=responses.get(q.id)===i;label.append(radio,document.createTextNode(choice));fieldset.append(label)});
  const feedback=create('p',undefined,{role:'status',class:'lib-feedback'}),submit=create('button','Check answer',{type:'submit'});
  function show(choice){const result=biologyEngine.feedback(q.id,choice);feedback.textContent=(result.correct?'Correct. ':'Not quite. Correct answer: '+q.choices[result.correctIndex]+'. ')+result.solution}
  form.append(fieldset,submit,feedback);form.addEventListener('submit',e=>{e.preventDefault();const answer=new FormData(form).get('answer');if(answer===null)return;responses.set(q.id,Number(answer));show(Number(answer));counter.textContent='Question '+(index+1)+' of '+questions.length+' · '+q.difficulty+' · '+responses.size+' checked'});
  if(responses.has(q.id))show(responses.get(q.id));body.append(form);
 }
 previous.addEventListener('click',()=>{if(index>0){index--;render()}});next.addEventListener('click',()=>{if(index<questions.length-1){index++;render()}});render();
}
function model(parent,id){
 const area=create('section',undefined,{class:'lib-model'}),out=create('p',undefined,{role:'status',class:'lib-output'});
 if(id==='neet-bio-breathing'){
  area.append(create('h3','Lung volume calculator'),create('p','Illustrative independent inputs in mL; not clinical measurements.'));
  const fields=[['Tidal volume',500],['Inspiratory reserve',2500],['Expiratory reserve',1000],['Residual volume',1200]].map(([name,v],i)=>{const label=create('label',name,{class:'field',for:'lung-'+i}),input=create('input',undefined,{id:'lung-'+i,type:'number',min:i===0?'1':'0',max:'6000',step:'50',value:String(v)});label.append(input);area.append(label);return input});
  function update(){try{const n=lungVolumes(...fields.map(f=>f.valueAsNumber));out.textContent='IC '+n.inspiratoryCapacity+' mL · FRC '+n.functionalResidualCapacity+' mL · VC '+n.vitalCapacity+' mL · TLC '+n.totalLungCapacity+' mL'}catch{out.textContent='Enter valid bounded volumes.'}}
  fields.forEach(f=>f.addEventListener('input',update));area.append(out);update();
 }else if(id==='neet-bio-cell-division'){
  area.append(create('h3','Chromosome and DNA count explorer'),create('p','Counts are per cell after the specified stage. S means completed S phase; mitosis and meiosis entries are after cytokinesis.'));
  const l=create('label','Diploid chromosome count (2n)',{class:'field',for:'diploid'}),n=create('input',undefined,{id:'diploid',type:'range',min:'2',max:'40',step:'2',value:'8'});l.append(n);
  const s=create('select',undefined,{id:'division-stage'}),sl=create('label','Stage',{class:'field',for:'division-stage'});
  for(const [key,name] of [['g1','G1'],['s','After S phase'],['mitosis','After mitosis'],['meiosis1','After meiosis I'],['meiosis2','After meiosis II']])s.append(create('option',name,{value:key}));sl.append(s);area.append(l,sl,out);
  const diagram=document.createElementNS('http://www.w3.org/2000/svg','svg');diagram.setAttribute('viewBox','0 0 420 115');diagram.setAttribute('role','img');area.append(diagram);
  function update(){const c=chromosomeCounts(Number(n.value),s.value);out.textContent='2n = '+n.value+' · '+c.chromosomes+' chromosomes · '+c.dnaMolecules+' nuclear DNA molecules per cell · '+c.cells+' cells';diagram.replaceChildren();diagram.setAttribute('aria-label','Schematic of '+c.chromosomes+' chromosomes in one representative cell');const ns='http://www.w3.org/2000/svg';for(let i=0;i<c.chromosomes;i++){const x=15+(i%20)*20,y=30+Math.floor(i/20)*55;const line=document.createElementNS(ns,'path');line.setAttribute('d',c.dnaMolecules>c.chromosomes?'M'+(x-5)+' '+(y-9)+'l10 18m0 -18l-10 18':'M'+x+' '+(y-9)+'v18');line.setAttribute('stroke',i%2?'#6ce7ff':'#e4b6ff');line.setAttribute('stroke-width','3');line.setAttribute('fill','none');diagram.append(line)}}
  n.addEventListener('input',update);s.addEventListener('change',update);update();
 }else if(id==='neet-bio-excretion'){
  area.append(create('h3','Follow filtrate through the nephron'),create('p','Simplified sequence; not an anatomical drawing. Select a stage to explore its function.'));
  const controls=create('div',undefined,{class:'controls'});nephronStages.forEach((stage,i)=>{const b=create('button',(i+1)+'. '+stage.label,{type:'button','aria-pressed':i===0?'true':'false'});b.addEventListener('click',()=>{for(const button of controls.children)button.setAttribute('aria-pressed',String(button===b));out.textContent=stage.detail});controls.append(b)});area.append(controls,out);out.textContent=nephronStages[0].detail;
 }else if(id==='neet-bio-inheritance'){
  area.append(create('h3','Monohybrid cross explorer'),create('p','Single autosomal locus, complete dominance, equal gamete viability; theoretical probabilities.'));
  const fields=['Parent 1','Parent 2'].map((name,i)=>{const label=create('label',name,{class:'field',for:'parent-'+i}),sel=create('select',undefined,{id:'parent-'+i});for(const g of ['AA','Aa','aa'])sel.append(create('option',g,{value:g}));sel.value='Aa';label.append(sel);area.append(label);return sel});
  const table=create('table',undefined,{'aria-label':'Punnett square',class:'punnett'});area.append(table,out);
  function update(){const [a,b]=fields.map(x=>x.value),v=monohybridCross(a,b);table.replaceChildren();const head=create('tr');head.append(create('th','Gametes',{scope:'col'}),...[...b].map(x=>create('th',x,{scope:'col'})));const thead=create('thead');thead.append(head);table.append(thead);const tbody=create('tbody');v.cells.forEach((row,i)=>{const tr=create('tr');tr.append(create('th',a[i],{scope:'row'}),...row.map(x=>create('td',x)));tbody.append(tr)});table.append(tbody);out.textContent='AA '+v.counts.AA*25+'% · Aa '+v.counts.Aa*25+'% · aa '+v.counts.aa*25+'% · dominant phenotype '+v.dominantPhenotype*25+'%';}
  fields.forEach(f=>f.addEventListener('change',update));update();
 }else if(id==='neet-bio-evolution'){
  area.append(create('h3','Hardy-Weinberg equilibrium'),create('p','Ideal two-allele locus under random mating and equilibrium assumptions; not a medical prediction.'));
  const label=create('label','Frequency of allele a (q)',{class:'field',for:'allele-q'}),input=create('input',undefined,{id:'allele-q',type:'range',min:'0',max:'1',step:'0.01',value:'0.3'});label.append(input);area.append(label,out);
  function update(){const v=hardyWeinberg(Number(input.value));out.textContent='p = '+v.p.toFixed(2)+' · q = '+v.q.toFixed(2)+' · AA '+(v.AA*100).toFixed(1)+'% · Aa '+(v.Aa*100).toFixed(1)+'% · aa '+(v.aa*100).toFixed(1)+'%'}input.addEventListener('input',update);update();
 }else if(id==='neet-bio-populations'){
  area.append(create('h3','Population balance'),create('p','An illustrative interval with births, deaths, immigration and emigration.'));
  const fields=[['Initial population',200],['Births',30],['Deaths',20],['Immigration',8],['Emigration',3]].map(([name,v],i)=>{const label=create('label',name,{class:'field',for:'pop-'+i}),input=create('input',undefined,{id:'pop-'+i,type:'number',min:'0',max:'1000000',step:'1',value:String(v)});label.append(input);area.append(label);return input});area.append(out);
  function update(){try{const v=populationBalance(...fields.map(f=>f.valueAsNumber));out.textContent='Final population '+v.final+' · net change '+v.netChange}catch{out.textContent='Enter valid counts with a non-negative final population.'}}fields.forEach(f=>f.addEventListener('input',update));update();
 }else return;
 parent.append(area);
}
function render(){const c=biologyEngine.chapter(select.value);view.replaceChildren();view.append(create('h3',c.chapter.title),create('p','NCERT Class '+c.anchor.grade+' · chapter '+c.anchor.number+' · chapter anchor only',{class:'notice'}));
 const lessonNav=create('label','Choose a lesson',{class:'field',for:'lesson-select'}),ls=create('select',undefined,{id:'lesson-select'}),lessonView=create('div');c.lessons.forEach((l,i)=>ls.append(create('option',l.title,{value:String(i)})));lessonNav.append(ls);view.append(lessonNav,lessonView);function show(){lessonView.replaceChildren();showLesson(lessonView,c.lessons[Number(ls.value)])}ls.addEventListener('change',show);show();model(view,c.chapter.id);practice(view,c.chapter.id)}
select.value=available[0].id;select.addEventListener('change',render);render();
