import * as React from 'react';
import {useState} from 'react';
import {Slider,Metrics,Predict,fmt} from './ExamControls.tsx';
import {DragHandle,snap} from './ExamInteraction.tsx';
import {expansionBiologyScenarios,type ExpansionBiologyLab} from '../activities/biology-expansion-scenarios.ts';
import {enzymeRate,geneExpression,plantEvents,recombinantConcepts,sequenceStage,immuneMemory,ecosystemEnergy,endocrineFeedback,geneCases} from '../models/biology-expansion.ts';
type Param={label:string;min:number;max:number;step?:number;unit?:string};
const notes:Record<ExpansionBiologyLab,string>={'enzyme-rate':'Illustrative dimensionless saturation model, not measured enzyme data. Half-saturation value is fixed at 2.','gene-expression':'Short synthetic teaching triplets, not a functional gene. Template is displayed 3′→5′, RNA 5′→3′. Translation starts at AUG and stops at the displayed termination codon.','plant-reproduction':'Simplified usual angiosperm embryo sac. Events are schematic, not to scale.','immune-response':'Qualitative adaptive immune memory illustration. Not a clinical time course, antibody titre or vaccine efficacy estimate.','recombinant-dna':'Conceptual vocabulary only. These cards do not describe laboratory procedures or predict experimental outcomes.','ecosystem-energy':'Four-level teaching chain with constant chosen transfer efficiency. Energy not passed on includes other pathways and heat; no claim about biomass or universal efficiency.','endocrine-feedback':'Generic directional negative feedback, not a clinical model or concentration prediction.'};
const titles:Record<ExpansionBiologyLab,string>={'enzyme-rate':'Explore a saturating enzyme model','gene-expression':'Read the template and follow the message','plant-reproduction':'Trace double fertilisation','immune-response':'Compare primary and recall responses','recombinant-dna':'Inspect recombinant DNA roles','ecosystem-energy':'Follow energy through trophic levels','endocrine-feedback':'Explore a regulatory feedback loop'};
export function BiologyExpansionLab({lab}:{lab:ExpansionBiologyLab}){
 const entry=expansionBiologyScenarios[lab],initial=entry.values,[values,V]=useState([...initial]);
 const [a,b]=values;
 const set=(i:number,v:number)=>{V(prev=>prev.map((n,j)=>i===j?v:n));};
 const reset=()=>{V([...initial]);};
 let scene:React.ReactNode,actions:React.ReactNode=null,metrics:[string,string][]=[],params:Param[]=[];
 if(lab==='enzyme-rate'){
  const m=enzymeRate(a,b),X=(v:number)=>65+v*50,Y=(v:number)=>235-v*190/3;
  metrics=[['Relative rate',fmt(m.rate)],['Maximum',fmt(m.maximum)],['Fraction of maximum',fmt(m.fraction*100)+'%'],['Half-saturation',String(m.halfSaturation)]];
  params=[{label:'Relative substrate',min:0,max:10,step:.5},{label:'Relative enzyme',min:1,max:3}];
  const pts=Array.from({length:81},(_,i)=>{const x=i/8;return X(x)+','+Y(enzymeRate(x,b).rate);}).join(' ');
  scene=<><path d="M65 30V235H565" stroke="#526a87" strokeWidth="2" fill="none"/>{[0,1,2,3].map(n=><g key={n}><line x1="65" x2="565" y1={Y(n)} y2={Y(n)} stroke="#cbd9eb"/><text x="53" y={Y(n)+4} fontSize="11" textAnchor="end">{n}</text></g>)}<text x="65" y="22" fontSize="13">Relative rate</text><line x1="65" x2="565" y1={Y(b)} y2={Y(b)} stroke="#23836b" strokeDasharray="5 4"/><polyline points={pts} fill="none" stroke="#245da8" strokeWidth="3"/><DragHandle x={X(a)} y={Y(m.rate)} label="Drag substrate" onBegin={s=>p=>set(0,snap(a+(p.x-s.x)/50,0,10,.5))}/><text x="565" y="255" textAnchor="end" fontSize="12">Relative substrate (0–10)</text></>;
  actions=<><button onClick={()=>set(0,0)}>Zero substrate</button><button onClick={()=>set(0,2)}>Half-saturation</button><button onClick={()=>set(1,b===1?2:1)}>Compare enzyme amount</button></>;
 }else if(lab==='gene-expression'){
  const m=geneExpression(a);
  metrics=[['Example',String(a+1)],['Template direction','3′ → 5′'],['RNA direction','5′ → 3′'],['Translation',b===2?m.translated.join(' – ')+' · Stop':'Not revealed']];
  params=[{label:'Template example',min:0,max:geneCases.length-1},{label:'Reveal stage',min:0,max:2}];
  const render=(label:string,cells:readonly string[],y:number,fill:string)=><g><text x="35" y={y+26} fontSize="12">{label}</text>{cells.map((cell,i)=><g key={i}><rect x={180+i*130} y={y} width="110" height="40" rx="6" fill={fill} stroke="#829ab3"/><text x={235+i*130} y={y+25} textAnchor="middle" fontSize="15">{cell}</text></g>)}</g>;
  scene=<>{render('DNA 3′ → 5′',m.template.split(' '),35,'#b6d6f2')}{render('RNA 5′ → 3′',b>=1?m.rna:['?','?','?'],105,'#a7d7c7')}{render('Translation',b>=2?[...m.translated,'Stop']:['?','?','?'],175,'#f4d9a4')}<text x="320" y="252" textAnchor="middle" fontSize="12">Complementary transcription → codon interpretation</text></>;
  actions=<><button onClick={()=>V([(a+1)%geneCases.length,0])}>Next template</button><button onClick={()=>set(1,1)}>Reveal RNA</button><button onClick={()=>set(1,2)}>Reveal translation</button></>;
 }else if(lab==='plant-reproduction'||lab==='recombinant-dna'){
  const plant=lab==='plant-reproduction',events=plant?plantEvents:recombinantConcepts,m=sequenceStage(plant?'plant':'biotechnology',a);
  metrics=[['Concept',m.title],['Position',(a+1)+' / '+events.length],['Observation',plant?(a===3?'Two fusion events':a===4?'Zygote + endosperm':'Follow the event'):'Inspect the role'],['Mode','Concept sequence']];
  params=[{label:'Concept position',min:0,max:events.length-1}];
  scene=<>{events.map((e,i)=>{const x=60+i*(520/(events.length-1));return <g key={e.title}>{i>0&&<line x1={x-520/(events.length-1)} x2={x} y1="60" y2="60" stroke="#829ab3" strokeWidth="3"/>}<circle cx={x} cy="60" r="15" fill={i===a?'#245da8':'#b6d6f2'}/><text x={x} y="65" textAnchor="middle" fontSize="12" fill={i===a?'#fff':'#152d45'}>{i+1}</text></g>;})}<rect x="55" y="94" width="530" height="130" rx="12" fill="#fff" stroke="#829ab3"/><text x="320" y="123" fontSize="18" textAnchor="middle">{m.title}</text>{m.detail.match(/.{1,58}(?:\s|$)|\S+/g)?.map((line,i)=><text key={i} x="320" y={153+i*23} fontSize="13" textAnchor="middle">{line.trim()}</text>)}{plant&&a===3&&<text x="320" y="211" fontSize="12" textAnchor="middle">Egg + male gamete → zygote · Central cell + male gamete → endosperm nucleus</text>}</>;
  actions=<><button disabled={a===0} onClick={()=>set(0,a-1)}>Previous concept</button><button disabled={a===events.length-1} onClick={()=>set(0,a+1)}>Next concept</button></>;
 }else if(lab==='immune-response'){
  const m=immuneMemory(a===1,b);
  metrics=[['Exposure',a===1?'Recall':'Primary'],['Phase',m.phase],['Memory',m.memory],['Response',m.response]];
  params=[{label:'Exposure case',min:0,max:1},{label:'Immune stage',min:0,max:3}];
  scene=<>{['Recognise','Activate','Respond','Memory'].map((label,i)=><g key={label}><rect x={36+i*151} y="65" width="132" height="75" rx="8" fill={b===i?'#b6d6f2':'#fff'} stroke="#829ab3"/><text x={102+i*151} y="105" fontSize="14" textAnchor="middle">{label}</text>{i<3&&<path d={'M'+(168+i*151)+' 102h18l-5 -5m5 5l-5 5'} stroke="#526a87" fill="none"/>}</g>)}<text x="320" y="35" textAnchor="middle" fontSize="17">{a===1?'Familiar antigen · recall':'First encounter · primary'}</text>{m.description.match(/.{1,64}(?:\s|$)|\S+/g)?.map((line,i)=><text key={i} x="320" y={183+i*23} fontSize="14" textAnchor="middle">{line.trim()}</text>)}</>;
  actions=<><button onClick={()=>V([0,0])}>Primary exposure</button><button onClick={()=>V([1,0])}>Recall exposure</button><button onClick={()=>set(1,Math.min(3,b+1))} disabled={b===3}>Next phase</button></>;
 }else if(lab==='ecosystem-energy'){
  const m=ecosystemEnergy(a,b);
  metrics=[['Producer energy',fmt(a)+' units'],['Transfer',b+'%'],['Final level',fmt(m.retained)+' units'],['Accounted energy',fmt(m.totalAccounted)+' units']];
  params=[{label:'Producer energy',min:100,max:10000,step:100,unit:' units'},{label:'Transfer efficiency',min:5,max:20,unit:'%'}];
  scene=<>{['Producers','Primary consumers','Secondary consumers','Tertiary consumers'].map((label,i)=>{const y=213-i*54,w=430*m.levels[i]/a;return <g key={i}><rect x={320-w/2} y={y-28} width={w} height="28" rx="2" fill={['#23836b','#83afd9','#b6d6f2','#d08022'][i]} stroke="#526a87"/><text x="40" y={y-10} fontSize="12">{label}</text><text x="600" y={y-10} fontSize="12" textAnchor="end">{fmt(m.levels[i])}</text></g>;})}<text x="320" y="248" textAnchor="middle" fontSize="12">Widths proportional to available energy</text></>;
  actions=<><button onClick={()=>set(1,5)}>5% transfer</button><button onClick={()=>set(1,10)}>10% transfer</button><button onClick={()=>set(1,20)}>20% transfer</button></>;
 }else{
  const m=endocrineFeedback(a,b);
  metrics=[['Starting signal',m.initial],['Phase',m.phase],['Regulatory signal',m.signal],['Response',m.response]];
  params=[{label:'Starting deviation',min:-1,max:1},{label:'Feedback phase',min:0,max:2}];
  scene=<>{['Sense','Signal','Respond'].map((label,i)=><g key={label}><rect x={48+i*184} y="75" width="160" height="70" rx="8" fill={b===i?'#b6d6f2':'#fff'} stroke="#829ab3"/><text x={128+i*184} y="115" textAnchor="middle" fontSize="15">{label}</text>{i<2&&<path d={'M'+(208+i*184)+' 110h22l-5 -5m5 5l-5 5'} stroke="#526a87" fill="none"/>}</g>)}<path d="M496 145V195H128V145l-5 8m5 -8l5 8" stroke="#23836b" strokeWidth="3" fill="none"/><text x="320" y="218" textAnchor="middle" fontSize="13">Feedback opposes the original deviation</text><text x="320" y="40" textAnchor="middle" fontSize="16">{m.initial}</text></>;
  actions=<><button onClick={()=>V([1,0])}>Above reference</button><button onClick={()=>V([-1,0])}>Below reference</button><button onClick={()=>V([0,0])}>At reference</button><button disabled={b===2} onClick={()=>set(1,b+1)}>Next feedback phase</button></>;
 }
 return <><div className="exam-grid"><section className="exam-stage"><h2>{titles[lab]}</h2><p className="exam-interaction-note">Compare cases and read the model. <button className="exam-inline-reset" onClick={reset}>Reset experiment</button><span className="exam-geometry-actions">{actions}</span></p><svg viewBox="0 0 640 280" role="group" aria-label={titles[lab]}><rect x="20" y="10" width="600" height="260" rx="10" fill="#eaf2fc"/>{scene}</svg><Metrics items={metrics}/></section><aside className="exam-controls"><h2>Exact parameters</h2>{params.map((p,i)=><Slider key={p.label} {...p} value={values[i]} onChange={v=>set(i,v)}/>)}<p>{notes[lab]}</p></aside></div><Predict {...entry.question}/></>;
}
