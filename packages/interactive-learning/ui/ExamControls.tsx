import * as React from 'react';
import {createContext,useContext,useState} from 'react';
import {practiceFor,type Programme,type ExamLab,type Question} from '../activities/exam-practice.ts';
export const ExamContext=createContext<{programme:Programme;lab:ExamLab}>({programme:'JEE Main',lab:'math'});
export const fmt=(x:number)=>Number(x.toFixed(3)).toString();
export function Slider({label,value,min,max,step=1,unit='',onChange}:{label:string;value:number;min:number;max:number;step?:number;unit?:string;onChange:(v:number)=>void}){
 return <label className="exam-slider"><span>{label}<strong>{fmt(value)}{unit}</strong></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(Number(e.target.value))}/></label>;
}
export function Metrics({items}:{items:readonly (readonly [string,string])[]}){return <div className="exam-metrics">{items.map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>;}
export function Predict(base:Question){
 const {programme,lab}=useContext(ExamContext);const {question,options,answer,explanation}=practiceFor(programme,lab,base);
 const [pick,setPick]=useState<number|null>(null),[checked,setChecked]=useState(false);
 return <section className="exam-predict"><p className="exam-kicker">{programme} · PREDICT · TEST · EXPLAIN</p><h2>{question}</h2><div className="exam-options">{options.map((v,i)=><button key={v} aria-pressed={pick===i} onClick={()=>{setPick(i);setChecked(false);}}>{v}</button>)}</div><button className="exam-primary" disabled={pick===null} onClick={()=>setChecked(true)}>Check prediction</button>{checked&&<p role="status" className="exam-feedback">{pick===answer?'Correct. ':'Not quite. '}{explanation}</p>}</section>;
}
