import * as React from 'react';
import {createContext,useContext,useState} from 'react';
import {neetEntry} from '../activities/neet-scenarios.ts';
import {physicalHints} from '../activities/physical-scenarios.ts';
import {chemistryHints} from '../activities/chemistry-scenarios.ts';
import {fieldHints} from '../activities/field-scenarios.ts';
import {physicsHints} from '../activities/physics-scenarios.ts';
import {mathHints} from '../activities/math-scenarios.ts';
import {practiceFor,type Programme,type ExamLab,type Question} from '../activities/exam-practice.ts';
export const ExamContext=createContext<{programme:Programme;lab:ExamLab;openExperiment?:()=>void;isNeet?:boolean}>({programme:'JEE Main',lab:'math'});
export const fmt=(x:number)=>Number(x.toFixed(3)).toString();
export function Slider({label,value,min,max,step=1,unit='',onChange}:{label:string;value:number;min:number;max:number;step?:number;unit?:string;onChange:(v:number)=>void}){
 return <label className="exam-slider"><span>{label}<strong>{fmt(value)}{unit}</strong></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(Number(e.target.value))}/></label>;
}
export function Metrics({items}:{items:readonly (readonly [string,string])[]}){return <div className="exam-metrics">{items.map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>;}
export function Predict(base:Question){
 const {programme,lab,openExperiment,isNeet}=useContext(ExamContext);const entry=isNeet?neetEntry(lab):undefined;const {question,options,answer,explanation}=entry?.question??practiceFor(programme,lab,base);
 const [pick,setPick]=useState<number|null>(null),[checked,setChecked]=useState(false),[hint,setHint]=useState(false);
 const hints:Partial<Record<ExamLab,string>>={...physicalHints,...chemistryHints,...fieldHints,...physicsHints,...mathHints,math:'Identify the coefficients and decide whether the sum, product or discriminant is needed.',physics:'Resolve the launch velocity into horizontal and vertical components. Choose the formula for the requested quantity.',chemistry:'Convert volume to litres when finding moles. During dilution the solute amount stays constant.',friction:'First compare the applied force with the static limit. Then find the net force and the requested motion or work.',energy:'Compare gravitational potential energy at the two heights. In the ideal model total mechanical energy stays constant.',collision:'Use signed velocities and conservation of momentum. For restitution, compare the relative speeds before and after impact.',circuit:'Identify the topology first. Find the equivalent resistance, then apply Ohm’s law.'};
 return <section className="exam-predict" aria-label="Concept practice"><p className="exam-kicker">{isNeet?'NEET UG':programme} · PREDICT · TEST · EXPLAIN</p><h2 className="exam-practice-title">Concept practice</h2><p className="exam-practice-intro">Question 1 of 1 · Predict the result, check your reasoning, then verify it in the experiment.</p><h3>{question}</h3><div className="exam-options">{options.map((v,i)=><button key={v} aria-pressed={pick===i} onClick={()=>{setPick(i);setChecked(false);}}>{v}</button>)}</div><button className="exam-primary" disabled={pick===null} onClick={()=>setChecked(true)}>Check prediction</button><div className="exam-practice-actions"><button onClick={()=>setHint(v=>!v)} aria-expanded={hint}>{hint?'Hide hint':'Show hint'}</button>{openExperiment&&<button onClick={openExperiment}>Return to experiment</button>}</div>{hint&&<p className="exam-practice-hint" role="status">{entry?.hint??hints[lab]}</p>}{checked&&<p role="status" className="exam-feedback">{pick===answer?'Correct. ':'Not quite. '}{explanation}</p>}<p className="exam-note">Original draft concept question, not a timed mock test or previous-year examination question.</p></section>;
}
