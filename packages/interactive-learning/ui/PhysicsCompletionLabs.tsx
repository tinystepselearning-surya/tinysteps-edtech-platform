import * as React from 'react';
import {useState,useContext} from 'react';
import {ExamContext,Slider,Metrics,Predict,fmt} from './ExamControls.tsx';
import {DragHandle,snap} from './ExamInteraction.tsx';
import {completionPhysicsEntry,type CompletionPhysicsLab} from '../activities/physics-completion-scenarios.ts';
import {doubleSlit,diodeCurrent,rectifierSample} from '../models/physics-completion.ts';
type Param={label:string;min:number;max:number;step?:number;unit?:string};
export function PhysicsCompletionLab({lab}:{lab:CompletionPhysicsLab}){
 const {programme,isNeet}=useContext(ExamContext),entry=completionPhysicsEntry(isNeet?'NEET UG':programme,lab);
 const initial=lab==='wave-interference'?[600,.6,1,0]:[1.7,.7,200,90];
 const [values,V]=useState(initial),[mode,M]=useState(0);
 const set=(i:number,v:number)=>V(prev=>prev.map((n,j)=>j===i?v:n));
 const reset=()=>{V([...initial]);M(0);};
 const [a,b,c,d]=values;
 let scene:React.ReactNode,actions:React.ReactNode,metrics:[string,string][],params:Param[],title:string,note:string;
 if(lab==='wave-interference'){
  const m=doubleSlit(a,b,c,d),X=(x:number)=>65+(x+5)*51,Y=(v:number)=>212-v*150;
  title='Explore coherent light interference';note='Equal-amplitude coherent narrow slits, paraxial screen coordinate ±5 mm; normalized intensity, no diffraction envelope. Wavelength controls fringe width; rendered color is schematic.';
  params=[{label:'Wavelength',min:400,max:700,step:50,unit:' nm'},{label:'Slit separation',min:.2,max:1,step:.1,unit:' mm'},{label:'Screen distance',min:.5,max:2,step:.25,unit:' m'},{label:'Screen position',min:-5,max:5,step:.1,unit:' mm'}];
  metrics=[['Fringe width',fmt(m.fringeMm)+' mm'],['Position',fmt(d)+' mm'],['Path difference',fmt(m.pathDifferenceNm)+' nm'],['Relative intensity',fmt(m.intensity*100)+'%']];
  const points=Array.from({length:601},(_,i)=>{const x=-5+i/60;return X(x)+','+Y(doubleSlit(a,b,c,x).intensity);}).join(' ');
  scene=<><path d="M65 48V212H575" stroke="#526a87" fill="none"/><text x="65" y="24" fontSize="13">Normalized intensity (0–1)</text>{Array.from({length:255},(_,i)=>{const x=-5+(i+.5)*10/255;return <rect key={i} x={65+i*2} y="31" width="2" height="16" fill="#245da8" opacity={doubleSlit(a,b,c,x).intensity}/>;})}<polyline points={points} fill="none" stroke="#245da8" strokeWidth="2"/><line x1={X(d)} x2={X(d)} y1="48" y2="212" stroke="#d08022" strokeDasharray="4 3"/><DragHandle x={X(d)} y={Y(m.intensity)} label="Drag screen probe" onBegin={s=>p=>set(3,snap(d+(p.x-s.x)/51,-5,5,.1))}/><text x="65" y="235" fontSize="11">−5 mm</text><text x="320" y="235" textAnchor="middle" fontSize="11">0</text><text x="575" y="235" textAnchor="end" fontSize="11">+5 mm</text><text x="320" y="259" fontSize="12" textAnchor="middle">Screen coordinate</text></>;
  actions=<><button onClick={()=>set(3,0)}>Central fringe</button><button onClick={()=>V([600,.6,1,.5])}>Dark fringe example</button><button onClick={()=>V([600,.6,1,1])}>Bright fringe example</button></>;
 }else{
  const peak=Math.max(1,Math.abs(a)),current=diodeCurrent(a,b,c),sample=rectifierSample(peak,b,d,mode===2);
  title=mode===0?'Explore the simplified diode characteristic':'Compare rectifier waveforms';
  note='Piecewise constant-drop diode and external series resistance, not measured device data. No leakage, breakdown or smoothing. Half-wave uses one diode drop; full-wave bridge uses two. Low-voltage symbolic circuit model.';
  params=[{label:mode===0?'DC source voltage':'AC peak amplitude',min:mode===0?-3:1,max:3,step:.1,unit:' V'},{label:'Forward drop',min:.3,max:.7,step:.1,unit:' V'},{label:'Series resistance',min:100,max:1000,step:100,unit:' Ω'},{label:'Waveform phase',min:0,max:360,step:5,unit:'°'}];
  if(mode===0){
   const X=(x:number)=>65+(x+3)*85,Y=(v:number)=>224-v*6;
   const pts=Array.from({length:121},(_,i)=>{const v=-3+i/20;return X(v)+','+Y(diodeCurrent(v,b,c).currentMa);}).join(' ');
   metrics=[['Bias',current.bias],['Current',fmt(current.currentMa)+' mA'],['Load voltage',fmt(current.loadVoltage)+' V'],['Conduction',current.conducting?'Conducting':'Blocked']];
   scene=<><path d="M65 30V224H575M320 30V224" stroke="#526a87" fill="none"/><text x="65" y="22" fontSize="13">Series current (mA)</text><polyline points={pts} fill="none" stroke="#245da8" strokeWidth="3"/><DragHandle x={X(a)} y={Y(current.currentMa)} label="Drag diode voltage" onBegin={s=>p=>set(0,snap(a+(p.x-s.x)/85,-3,3,.1))}/><text x="65" y="248" fontSize="11">−3 V</text><text x="320" y="248" textAnchor="middle" fontSize="11">0</text><text x="575" y="248" textAnchor="end" fontSize="11">+3 V</text></>;
  }else{
   const X=(x:number)=>65+x*510/360,Y=(v:number)=>140-v*32;
   const pts=(output:boolean)=>Array.from({length:181},(_,i)=>{const phase=i*2,s=rectifierSample(peak,b,phase,mode===2);return X(phase)+','+Y(output?s.output:s.input);}).join(' ');
   metrics=[['Input',fmt(sample.input)+' V'],['Output',fmt(sample.output)+' V'],['Peak output',fmt(sample.peakOutput)+' V'],['Conduction',sample.conducting?'Conducting':'Blocked']];
   scene=<><path d="M65 35V245M65 140H575" fill="none" stroke="#526a87"/><text x="65" y="23" fontSize="12">Input (blue) · load output (green)</text><polyline points={pts(false)} stroke="#245da8" strokeWidth="2" fill="none"/><polyline points={pts(true)} stroke="#23836b" strokeWidth="3" fill="none"/><DragHandle x={X(d)} y={Y(sample.output)} label="Drag waveform phase" onBegin={s=>p=>set(3,snap(d+(p.x-s.x)*360/510,0,360,5))}/><text x="65" y="260" fontSize="11">0°</text><text x="575" y="260" textAnchor="end" fontSize="11">360°</text></>;
  }
  actions=<><button aria-pressed={mode===0} onClick={()=>{M(0);set(0,1.7);}}>DC characteristic</button><button aria-pressed={mode===1} onClick={()=>{M(1);set(0,3);}}>Half-wave</button><button aria-pressed={mode===2} onClick={()=>{M(2);set(0,3);}}>Full-wave</button><button onClick={()=>mode===0?set(0,-2):set(3,270)}>{mode===0?'Reverse bias':'Negative half-cycle'}</button></>;
 }
 if(!entry)return <p>This laboratory is outside the selected syllabus reference.</p>;
 return <><div className="exam-grid"><section className="exam-stage"><h2>{title}</h2><p className="exam-interaction-note">Move the probe or compare cases. <button className="exam-inline-reset" onClick={reset}>Reset experiment</button><span className="exam-geometry-actions">{actions}</span></p><svg viewBox="0 0 640 280" role="group" aria-label={title}><rect x="20" y="10" width="600" height="260" rx="10" fill="#eaf2fc"/>{scene}</svg><Metrics items={metrics}/></section><aside className="exam-controls"><h2>Exact parameters</h2>{params.filter((_,i)=>lab!=='diode-iv'||(mode===0?i!==3:i!==2)).map(p=>{const i=params.indexOf(p);return <Slider key={p.label} {...p} value={values[i]} onChange={v=>set(i,v)}/>;})}<p>{note}</p></aside></div><Predict {...entry.question}/></>;
}
