import * as React from 'react';
import {createContext,useContext,useState} from 'react';
import {grade,hasResponse,recordAttempt,practiceSequence,modules,type Response,type Attempt} from '../activities/academic-practice.ts';
import {neetEntry} from '../activities/neet-scenarios.ts';
import {physicalHints} from '../activities/physical-scenarios.ts';
import {chemistryHints} from '../activities/chemistry-scenarios.ts';
import {completionPhysicsHints} from '../activities/physics-completion-scenarios.ts';
import {expansionPhysicsHints} from '../activities/physics-expansion-scenarios.ts';
import {fieldHints} from '../activities/field-scenarios.ts';
import {physicsHints} from '../activities/physics-scenarios.ts';
import {mathHints} from '../activities/math-scenarios.ts';
import {practiceFor,type Programme,type ExamLab,type Question} from '../activities/exam-practice.ts';
export const ExamContext=createContext<{programme:Programme;lab:ExamLab;openExperiment?:()=>void;openReview?:()=>void;isNeet?:boolean}>({programme:'JEE Main',lab:'math'});
export const fmt=(x:number)=>Number(x.toFixed(3)).toString();
export function Slider({label,value,min,max,step=1,unit='',onChange}:{label:string;value:number;min:number;max:number;step?:number;unit?:string;onChange:(v:number)=>void}){
 return <label className="exam-slider"><span>{label}<strong>{fmt(value)}{unit}</strong></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(Number(e.target.value))}/></label>;
}
export function Metrics({items}:{items:readonly (readonly [string,string])[]}){return <div className="exam-metrics">{items.map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>;}
export function Predict(base:Question){
 const {programme,lab,openExperiment,isNeet,openReview}=useContext(ExamContext);const entry=isNeet?neetEntry(lab):undefined;const original=entry?.question??practiceFor(programme,lab,base);
 const [index,setIndex]=useState(0),[response,setResponse]=useState<Response>(null),[checked,setChecked]=useState(false),[hint,setHint]=useState(false),[hintSeen,setHintSeen]=useState<Record<number,boolean>>({}),[attempts,setAttempts]=useState<Record<number,Attempt>>({});
 const hints:Partial<Record<ExamLab,string>>={...completionPhysicsHints,...expansionPhysicsHints,...physicalHints,...chemistryHints,...fieldHints,...physicsHints,...mathHints,math:'Identify the coefficients and decide whether the sum, product or discriminant is needed.',physics:'Resolve the launch velocity into horizontal and vertical components. Choose the formula for the requested quantity.',chemistry:'Convert volume to litres when finding moles. During dilution the solute amount stays constant.',friction:'First compare the applied force with the static limit. Then find the net force and the requested motion or work.',energy:'Compare gravitational potential energy at the two heights. In the ideal model total mechanical energy stays constant.',collision:'Use signed velocities and conservation of momentum. For restitution, compare the relative speeds before and after impact.',circuit:'Identify the topology first. Find the equivalent resistance, then apply Ohm’s law.'};
 const sequence=practiceSequence(isNeet?'NEET UG':programme,lab,original,entry?.hint??hints[lab]??'Review the concept and compare the experiment results.'),item=sequence[index],guide=modules[lab]?.guide;
 const change=(v:Response)=>{setResponse(v);setChecked(false);};
 const navigate=(n:number)=>{setIndex(n);setResponse(null);setChecked(false);setHint(false);};
 const check=()=>{if(!hasResponse(item,response))return;const correct=grade(item,response);setAttempts(a=>({...a,[index]:recordAttempt(a[index],correct,!!hintSeen[index])}));setChecked(true);};
 const attempted=Object.keys(attempts).length,first=Object.values(attempts).filter(a=>a.firstCorrect).length,latest=Object.values(attempts).filter(a=>a.latestCorrect).length;
 return <section className="exam-predict" aria-label="Concept practice"><p className="exam-kicker">{isNeet?'NEET UG':programme} · PREDICT · TEST · EXPLAIN</p><h2 className="exam-practice-title">Concept practice</h2><p className="exam-practice-intro">Question {index+1} of {sequence.length} · {item.level} · {item.kind==='numeric'?'Numerical response':item.kind==='multiple'?'Select all correct answers':'Single correct answer'}</p>
 {guide&&<details className="exam-guided"><summary>Guided investigation</summary><dl><dt>Predict</dt><dd>{guide.predict}</dd><dt>Investigate</dt><dd>{guide.investigate}</dd><dt>Observe</dt><dd>{guide.observe}</dd><dt>Explain</dt><dd>{guide.explain}</dd></dl>{openExperiment&&<button onClick={openExperiment}>Open investigation</button>}</details>}
 <h3>{item.prompt}</h3>{item.kind==='numeric'?<label className="exam-numeric">Enter a number (no units)<input aria-label="Numerical answer" inputMode="decimal" value={typeof response==='string'?response:''} onChange={e=>change(e.target.value)} placeholder="e.g. 2.5"/></label>:<div className="exam-options">{item.options.map((v,i)=><button key={i} aria-pressed={item.kind==='single'?response===i:Array.isArray(response)&&response.includes(i)} onClick={()=>{if(item.kind==='single')change(i);else{const selected=Array.isArray(response)?[...response]:[];change(selected.includes(i)?selected.filter(x=>x!==i):[...selected,i]);}}}>{v}</button>)}</div>}
 <button className="exam-primary" disabled={!hasResponse(item,response)} onClick={check}>Check prediction</button><div className="exam-practice-actions"><button onClick={()=>{if(!hint)setHintSeen(v=>({...v,[index]:true}));setHint(v=>!v);}} aria-expanded={hint}>{hint?'Hide hint':'Show hint'}</button>{openExperiment&&<button onClick={openExperiment}>Return to experiment</button>}{openReview&&<button onClick={openReview}>Revision cards</button>}</div>{hint&&<p className="exam-practice-hint" role="status">{item.hint}</p>}{checked&&<p role="status" className="exam-feedback">{grade(item,response)?'Correct. ':'Not quite. '}{item.explanation}</p>}
 {sequence.length>1&&<div className="exam-practice-progress"><div className="exam-practice-actions"><button disabled={index===0} onClick={()=>navigate(index-1)}>Previous question</button><button disabled={index===sequence.length-1} onClick={()=>navigate(index+1)}>Next question</button></div><p role="status">Attempted {attempted}/{sequence.length} · First-attempt correct {first} · Latest correct {latest}</p><button onClick={()=>{setAttempts({});setHintSeen({});navigate(0);}}>Restart practice</button></div>}
 <p className="exam-note">Original draft concept practice, not a timed mock test or previous-year examination question. Progress is temporary for this laboratory and programme.</p></section>;
}
