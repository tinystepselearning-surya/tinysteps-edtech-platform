import * as React from 'react';
import {useState,useContext} from 'react';
import {ExamContext,fmt,Slider,Metrics,Predict} from './ExamControls.tsx';
import {DragHandle,snap} from './ExamInteraction.tsx';
import {expansionPhysicsScenarios,type ExpansionPhysicsLab} from '../activities/physics-expansion-scenarios.ts';
import {induction,seriesRlc,fluidFlow,gasProcess,photoelectric} from '../models/physics-expansion.ts';
type Param={label:string;min:number;max:number;step:number;unit:string};
const configs:Record<ExpansionPhysicsLab,{title:string;params:Param[];initial:number[];note:string}>={
 induction:{title:'Change flux through a coil',params:[{label:'Coil turns',min:10,max:100,step:10,unit:''},{label:'Initial flux',min:-.04,max:.04,step:.01,unit:' Wb'},{label:'Final flux',min:-.04,max:.04,step:.01,unit:' Wb'},{label:'Change duration',min:.1,max:2,step:.1,unit:' s'}],initial:[20,0,.02,.2],note:'Linear change in magnetic flux per turn; signed mean emf relative to chosen loop orientation. No circuit current is calculated.'},
 'ac-resonance':{title:'Explore series resonance',params:[{label:'Resistance',min:10,max:100,step:10,unit:' Ω'},{label:'Inductance',min:.05,max:.2,step:.05,unit:' H'},{label:'Capacitance',min:20,max:100,step:10,unit:' µF'},{label:'AC frequency',min:10,max:300,step:1,unit:' Hz'}],initial:[20,.1,50,50],note:'Ideal steady-state series RLC, 10 V RMS source. Phase is source voltage relative to current; resonance tuning uses the exact calculated frequency (slider shows nearest Hz); changing a parameter exits exact tuning.'},
 'fluid-flow':{title:'Compare static and flowing water',params:[{label:'Static depth',min:0,max:5,step:.5,unit:' m'},{label:'Inlet area',min:2,max:8,step:1,unit:' cm²'},{label:'Outlet area',min:2,max:8,step:1,unit:' cm²'},{label:'Inlet speed',min:.5,max:2,step:.5,unit:' m/s'}],initial:[2,6,3,1],note:'Separate static gauge-pressure probe and horizontal, steady, incompressible inviscid flow. ΔP=Pout−Pin. Not a real pipe-loss model.'},
 'gas-processes':{title:'Compare reversible gas processes',params:[{label:'Volume ratio',min:.5,max:2,step:.1,unit:''}],initial:[1],note:'Ideal gas initially 100 kPa, 2 L; γ=1.4. Work by gas positive, heat into gas positive. Curves represent reversible processes.'},
 photoelectric:{title:'Test the photoelectric threshold',params:[{label:'Light frequency',min:2,max:15,step:1,unit:' ×10¹⁴ Hz'},{label:'Work function',min:1,max:4,step:.5,unit:' eV'},{label:'Light intensity',min:0,max:100,step:10,unit:'%'}],initial:[10,2,50],note:'Ideal single-photon model. Relative saturation signal is an illustrative index at fixed frequency, not a calibrated current. Stopping potential refers to the energetic threshold even at zero illumination.'}
};
function Chart({points,marker,xLabel,yLabel}:{points:string;marker:[number,number];xLabel:string;yLabel:string}){
 return <><path d="M65 32V235H590" fill="none" stroke="#526a87" strokeWidth="2"/><text x="65" y="23" fontSize="13">{yLabel}</text><text x="590" y="260" fontSize="13" textAnchor="end">{xLabel}</text><polyline points={points} fill="none" stroke="#245da8" strokeWidth="3"/><circle cx={marker[0]} cy={marker[1]} r="6" fill="#d08022"/></>;
}
export function PhysicsExpansionLab({lab}:{lab:ExpansionPhysicsLab}){
 const {programme,isNeet}=useContext(ExamContext),cfg=configs[lab],entry=expansionPhysicsScenarios[isNeet?'NEET UG':programme][lab];
 const [values,V]=useState(cfg.initial),[adiabatic,A]=useState(false),[tuned,T]=useState(false);
 const set=(i:number,v:number)=>{T(false);V(prev=>prev.map((n,j)=>i===j?v:n));};
 const reset=()=>{V([...cfg.initial]);A(false);T(false);};
 const [a,b,c,d]=values;
 let metrics:[string,string][]=[],scene:React.ReactNode,actions:React.ReactNode=null;
 if(lab==='induction'){
  const m=induction(a,b,c,d),Y=(x:number)=>135-x*2200;
  metrics=[['Flux change',fmt(m.change)+' Wb'],['Mean emf',fmt(m.emf)+' V'],['Direction',m.direction]];
  scene=<><path d="M65 135H590M65 32V235" fill="none" stroke="#526a87"/><text x="66" y="23" fontSize="13">Flux per turn (Wb)</text><line x1="65" y1={Y(b)} x2="590" y2={Y(c)} stroke="#245da8" strokeWidth="3"/><circle cx="65" cy={Y(b)} r="5" fill="#d08022"/><DragHandle x={590} y={Y(c)} label="Drag final flux" onBegin={s=>p=>set(2,snap(c-(p.y-s.y)/2200,-.04,.04,.01))}/><text x="75" y={Y(b)-10} fontSize="13">{fmt(b)}</text><text x="580" y={Y(c)-10} textAnchor="end" fontSize="13">{fmt(c)}</text><text x="590" y="260" textAnchor="end" fontSize="13">Time: {fmt(d)} s</text></>;
  actions=<><button onClick={()=>{V([a,c,b,d]);}}>Reverse flux change</button><button onClick={()=>set(2,b)}>Make flux constant</button></>;
 }else if(lab==='ac-resonance'){
  const base=seriesRlc(a,b,c,d),f=tuned?base.resonance:d,m=seriesRlc(a,b,c,f),X=(n:number)=>65+(n-10)*525/290,Y=(n:number)=>235-n*200/(10/a);
  const points=Array.from({length:117},(_,i)=>{const hz=10+i*2.5;return X(hz)+','+Y(seriesRlc(a,b,c,hz).current);}).join(' ');
  metrics=[['Impedance',fmt(m.z)+' Ω'],['RMS current',fmt(m.current)+' A'],['Phase',fmt(m.phase)+'°'],['Frequency / resonance',fmt(f)+' / '+fmt(m.resonance)+' Hz']];
  scene=<><Chart points={points} marker={[X(f),Y(m.current)]} xLabel="Frequency (10–300 Hz)" yLabel="RMS current (A)"/><DragHandle x={X(f)} y={Y(m.current)} label="Drag AC frequency" onBegin={s=>p=>set(3,snap(f+(p.x-s.x)*290/525,10,300))}/><text x="325" y="23" fontSize="12">XL {fmt(m.xl)} Ω · XC {fmt(m.xc)} Ω</text></>;
  actions=<button onClick={()=>{V(prev=>[prev[0],prev[1],prev[2],Math.round(base.resonance)]);T(true);}}>Tune to resonance</button>;
 }else if(lab==='fluid-flow'){
  const m=fluidFlow(a,b,c,d),h1=22+b*8,h2=22+c*8;
  metrics=[['Static gauge pressure',fmt(m.hydrostatic/1000)+' kPa'],['Outlet speed',fmt(m.v2)+' m/s'],['Flow',fmt(m.flow*1000)+' L/s'],['Outlet − inlet pressure',fmt(m.pressureChange/1000)+' kPa']];
  scene=<><rect x="45" y="45" width="110" height="170" rx="7" fill="#fff" stroke="#526a87"/><rect x="50" y="50" width="100" height="160" fill="#b6d6f2"/><DragHandle x={100} y={50+a*30} label="Drag static depth" onBegin={s=>p=>set(0,snap(a+(p.y-s.y)/30,0,5,.5))}/><text x="100" y="240" textAnchor="middle" fontSize="12">Static depth</text><path d={'M200 '+(140-h1/2)+'H320L420 '+(140-h2/2)+'H590V'+(140+h2/2)+'H420L320 '+(140+h1/2)+'H200Z'} fill="#b6d6f2" stroke="#245da8" strokeWidth="2"/><path d="M220 140H300l-10 -6m10 6l-10 6M440 140H560l-10 -6m10 6l-10 6" fill="none" stroke="#526a87" strokeWidth="3"/><text x="245" y="65" fontSize="12">Inlet {fmt(d)} m/s</text><text x="425" y="65" fontSize="12">Outlet {fmt(m.v2)} m/s</text><DragHandle x={500} y={140-h2/2} label="Drag outlet area" onBegin={s=>p=>set(2,snap(c-(p.y-s.y)/4,2,8))}/><text x="395" y="240" textAnchor="middle" fontSize="12">Horizontal flow (schematic)</text></>;
  actions=<button onClick={()=>set(2,b)}>Equal areas</button>;
 }else if(lab==='gas-processes'){
  const m=gasProcess(a,adiabatic),X=(r:number)=>65+(r-.5)*350,Y=(p:number)=>235-p*.7;
  const points=Array.from({length:61},(_,i)=>{const r=.5+i*.025;return X(r)+','+Y(gasProcess(r,adiabatic).pressure);}).join(' ');
  metrics=[['Pressure',fmt(m.pressure)+' kPa'],['Volume',fmt(m.volume)+' L'],['Temperature ratio',fmt(m.temperatureRatio)],['Work / heat',fmt(m.work)+' / '+fmt(m.heat)+' J']];
  scene=<><Chart points={points} marker={[X(a),Y(m.pressure)]} xLabel="Volume ratio (0.5–2)" yLabel="Pressure (kPa)"/><DragHandle x={X(a)} y={Y(m.pressure)} label="Drag gas volume" onBegin={s=>p=>set(0,snap(a+(p.x-s.x)/350,.5,2,.1))}/></>;
  actions=<><button aria-pressed={!adiabatic} onClick={()=>A(false)}>Isothermal</button><button aria-pressed={adiabatic} onClick={()=>A(true)}>Adiabatic</button></>;
 }else{
  const m=photoelectric(a,b,c),X=(f:number)=>65+(f-2)*525/13,Y=(e:number)=>235-e*30;
  const start=Math.max(2,m.threshold),points=Array.from({length:53},(_,i)=>{const f=start+(15-start)*i/52;return X(f)+','+Y(Math.max(0,.4135667696*f-b));}).join(' ');
  metrics=[['Photon energy',fmt(m.photon)+' eV'],['Threshold',fmt(m.threshold)+' ×10¹⁴ Hz'],['Max energy / stopping',m.kinetic===null?'Below threshold':fmt(m.kinetic)+' eV / '+fmt(m.stopping!)+' V'],['Relative saturation signal',fmt(m.signal)+'%']];
  scene=<><Chart points={points} marker={[X(a),Y(m.kinetic??0)]} xLabel="Frequency (×10¹⁴ Hz)" yLabel="Maximum energy (eV)"/><line x1={X(m.threshold)} y1="32" x2={X(m.threshold)} y2="235" stroke="#b85b3b" strokeDasharray="5 4"/><text x={X(m.threshold)} y="45" textAnchor="middle" fontSize="11">Threshold</text><DragHandle x={X(a)} y={Y(m.kinetic??0)} label="Drag light frequency" onBegin={s=>p=>set(0,snap(a+(p.x-s.x)*13/525,2,15))}/></>;
  actions=<button onClick={()=>set(2,0)}>Switch light off</button>;
 }
 return <><div className="exam-grid"><section className="exam-stage"><h2>{cfg.title}</h2><p className="exam-interaction-note">Drag the graph or diagram; use precision controls for exact settings. <button className="exam-inline-reset" onClick={reset}>Reset experiment</button><span className="exam-geometry-actions">{actions}</span></p><svg viewBox="0 0 640 280" role="group" aria-label={cfg.title+' diagram'}><rect x="20" y="10" width="600" height="260" rx="10" fill="#eaf2fc"/>{scene}</svg><Metrics items={metrics}/></section><aside className="exam-controls"><h2>Exact parameters</h2>{cfg.params.map((p,i)=><Slider key={p.label} {...p} value={values[i]} onChange={v=>set(i,v)}/>)}<p>{cfg.note}</p></aside></div><Predict {...entry.question}/></>;
}
