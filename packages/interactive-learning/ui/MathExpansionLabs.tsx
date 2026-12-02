import * as React from 'react';
import {useState,useContext} from 'react';
import {ExamContext,Slider,Metrics,Predict,fmt} from './ExamControls.tsx';
import {DragHandle,snap} from './ExamInteraction.tsx';
import {expansionMathScenarios,type ExpansionMathLab} from '../activities/math-expansion-scenarios.ts';
import {matrixTransform,probabilityTree,arrangements,spaceLines,binomialCoefficients} from '../models/math-expansion.ts';
type Param={label:string;min:number;max:number};
const params:Record<ExpansionMathLab,Param[]>={
 'matrix-transform':[{label:'Matrix a',min:-2,max:2},{label:'Matrix b',min:-2,max:2},{label:'Matrix c',min:-2,max:2},{label:'Matrix d',min:-2,max:2}],
 'probability-tree':[{label:'Prior A percent',min:0,max:100},{label:'B given A percent',min:0,max:100},{label:'B given not A percent',min:0,max:100}],
 'counting-arrangements':[{label:'Distinct objects',min:1,max:6},{label:'Selections',min:0,max:6}],
 'space-lines':[{label:'Y offset',min:-2,max:2},{label:'Z offset',min:-2,max:2},{label:'Direction y',min:-2,max:2},{label:'View angle',min:0,max:360}],
 'binomial-coefficients':[{label:'Exponent',min:0,max:8},{label:'Term index',min:0,max:8}]
};
const titles:Record<ExpansionMathLab,string>={'matrix-transform':'Transform the unit square','probability-tree':'Follow joint and conditional probabilities','counting-arrangements':'Compare orders and selections','space-lines':'Inspect infinite lines in space','binomial-coefficients':'Explore Pascal coefficients'};
const notes:Record<ExpansionMathLab,string>={'matrix-transform':'Columns are the images of basis vectors. Signed determinant describes orientation; absolute determinant scales area. Zero determinant collapses area.','probability-tree':'Exact joint probabilities are stored as counts out of 10,000. Reverse conditioning is undefined if the event probability is zero.','counting-arrangements':'Distinct objects, at most six; selection count is bounded by n. Ordered repetition is also shown; samples are truncated.','space-lines':'Restricted family: L1=(t,0,0), L2=(u,y+s·u,z). View rotation changes projection only; displayed segments represent infinite lines.','binomial-coefficients':'Nonnegative integer exponents up to eight; coefficients of (1+x)ⁿ, not a general rational-index expansion.'};
export function MathExpansionLab({lab}:{lab:ExpansionMathLab}){
 const {programme}=useContext(ExamContext),entry=expansionMathScenarios[programme][lab],initial=entry.values;
 const [values,V]=useState([...initial]),[mode,M]=useState(0);
 const set=(i:number,v:number)=>V(prev=>{const next=prev.map((n,j)=>j===i?v:n);if(lab==='counting-arrangements'||lab==='binomial-coefficients')next[1]=Math.min(next[0],next[1]);return next;});
 const reset=()=>{V([...initial]);M(0);};
 const [a,b,c,d]=values;
 let metrics:[string,string][]=[],scene:React.ReactNode,actions:React.ReactNode=null;
 if(lab==='matrix-transform'){
  const m=matrixTransform(a,b,c,d),X=(x:number)=>320+x*27,Y=(y:number)=>140-y*27;
  metrics=[['Determinant',String(m.determinant)],['Area',String(m.area)],['Orientation',m.orientation],['Inverse',m.invertible?'Exists':'None']];
  scene=<>{Array.from({length:9},(_,i)=>i-4).map(i=><g key={i}><line x1={X(i)} y1="25" x2={X(i)} y2="250" stroke="#cbd9eb"/><line x1="205" y1={Y(i)} x2="435" y2={Y(i)} stroke="#cbd9eb"/></g>)}<path d="M180 140H460M320 20V260" stroke="#526a87" fill="none"/><rect x={X(0)} y={Y(1)} width="27" height="27" stroke="#829ab3" strokeDasharray="4 3" fill="none"/><polygon points={m.vertices.map(([x,y])=>X(x)+','+Y(y)).join(' ')} fill="#b6d6f2" fillOpacity=".65" stroke="#245da8" strokeWidth="2"/><DragHandle x={X(a)} y={Y(c)} label="Drag first matrix column" onBegin={s=>p=>V([snap(a+(p.x-s.x)/27,-2,2),b,snap(c-(p.y-s.y)/27,-2,2),d])}/><DragHandle x={X(b)} y={Y(d)} label="Drag second matrix column" onBegin={s=>p=>V([a,snap(b+(p.x-s.x)/27,-2,2),c,snap(d-(p.y-s.y)/27,-2,2)])}/><text x="45" y="45" fontSize="15">Columns</text><text x="45" y="68" fontSize="15">({a}, {c})</text><text x="45" y="91" fontSize="15">({b}, {d})</text><text x="470" y="45" fontSize="12">Dashed: unit square</text></>;
  actions=<><button onClick={()=>V([1,0,0,1])}>Identity matrix</button><button onClick={()=>V([1,1,1,1])}>Singular matrix</button><button onClick={()=>V([-1,0,0,1])}>Reflection</button></>;
 }else if(lab==='probability-tree'){
  const m=probabilityTree(a,b,c),pct=(v:number)=>fmt(v*100)+'%';
  metrics=[['P(A and B)',pct(m.counts[0]/10000)],['P(B)',pct(m.event)],['P(A given B)',m.posterior===null?'Undefined':pct(m.posterior)],['Total probability','100%']];
  const targets=[[450,48],[450,106],[450,174],[450,232]];
  scene=<><path d="M75 140L240 75M75 140L240 205M240 75L450 48M240 75L450 106M240 205L450 174M240 205L450 232" stroke="#829ab3" strokeWidth="2" fill="none"/><text x="47" y="140" fontSize="13">Start</text><text x="145" y="90" fontSize="13">A {a}%</text><text x="135" y="195" fontSize="13">not A {100-a}%</text><text x="300" y="44" fontSize="12">B {b}%</text><text x="290" y="114" fontSize="12">not B {100-b}%</text><text x="300" y="166" fontSize="12">B {c}%</text><text x="290" y="245" fontSize="12">not B {100-c}%</text>{targets.map(([x,y],i)=><g key={i}><rect x={x} y={y-15} width="125" height="30" rx="6" fill={i%2===0?'#b6d6f2':'#e1e7ee'}/><text x={x+62} y={y+5} textAnchor="middle" fontSize="13">{pct(m.counts[i]/10000)}</text></g>)}<DragHandle x={240} y={75} label="Drag prior probability" onBegin={s=>p=>set(0,snap(a-(p.y-s.y),0,100,5))}/></>;
  actions=<><button onClick={()=>V([50,40,40])}>Independent events</button><button onClick={()=>V([a,0,0])}>Impossible B</button></>;
 }else if(lab==='counting-arrangements'){
  const m=arrangements(a,b),sample:string[]=[];
  function visit(p:number[]){if(sample.length>=12)return;if(p.length===b){sample.push(p.map(i=>String.fromCharCode(65+i)).join('')||'∅');return;}for(let i=0;i<a;i++){if(mode!==2&&p.includes(i))continue;if(mode===1&&p.length&&i<=p[p.length-1])continue;visit([...p,i]);}}
  visit([]);
  metrics=[['Ordered',String(m.ordered)],['Unordered',String(m.unordered)],['Ordered repetition',String(m.withRepetition)],['Selected mode total',String([m.ordered,m.unordered,m.withRepetition][mode])]];
  scene=<><text x="45" y="28" fontSize="13">Available objects (choose selection size below)</text>{Array.from({length:a},(_,i)=><g key={i}><circle cx={90+i*75} cy="60" r="17" fill="#b6d6f2" stroke="#245da8"/><text x={90+i*75} y="65" textAnchor="middle" fontSize="14">{String.fromCharCode(65+i)}</text></g>)}<text x="45" y="102" fontSize="13">First {sample.length} outcomes</text>{sample.map((s,i)=><g key={i}><rect x={45+(i%4)*143} y={116+Math.floor(i/4)*40} width="130" height="32" rx="5" fill="#fff" stroke="#829ab3"/><text x={110+(i%4)*143} y={137+Math.floor(i/4)*40} textAnchor="middle" fontSize="14">{s}</text></g>)}</>;
  actions=<>{['Ordered','Unordered','Repetition'].map((x,i)=><button key={x} aria-pressed={mode===i} onClick={()=>M(i)}>{x}</button>)}</>;
 }else if(lab==='space-lines'){
  const m=spaceLines(a,b,c),angle=d*Math.PI/180;
  const project=([x,y,z]:number[])=>[320+29*(x*Math.cos(angle)-y*Math.sin(angle)),145-29*(z+.35*(x*Math.sin(angle)+y*Math.cos(angle)))];
  const line=(p:number[],q:number[],stroke:string,dash?:string)=>{const v=project(p),w=project(q);return <line x1={v[0]} y1={v[1]} x2={w[0]} y2={w[1]} stroke={stroke} strokeWidth="3" strokeDasharray={dash}/>;};
  metrics=[['Relationship',m.kind],['Shortest distance',fmt(m.distance)],['Acute angle',fmt(m.angle)+'°'],['View angle',d+'°']];
  scene=<>{line([-4,0,0],[4,0,0],'#245da8')}{line([-3,a-3*c,b],[3,a+3*c,b],'#23836b')}{line(m.closest[0],m.closest[1],'#d08022','5 4')}<text x="40" y="25" fontSize="13" fill="#245da8">L1: (t,0,0)</text><text x="40" y="45" fontSize="13" fill="#23836b">L2: (u,{a}+{c}u,{b})</text><text x="40" y="65" fontSize="12">Dashed: shortest separation</text><DragHandle x={550} y={220} label="Rotate space view" onBegin={s=>p=>set(3,snap(d+(p.x-s.x)*2,0,360,5))}/></>;
  actions=<><button onClick={()=>V([1,2,1,30])}>Skew lines</button><button onClick={()=>V([1,0,1,30])}>Intersecting lines</button><button onClick={()=>V([1,2,0,30])}>Parallel lines</button><button onClick={()=>V([0,0,0,30])}>Coincident lines</button></>;
 }else{
  const m=binomialCoefficients(a,b),max=Math.max(...m.coefficients),dx=510/(a+1);
  metrics=[['Coefficient',String(m.coefficient)],['Power of x',String(b)],['Coefficient sum',String(m.sum)],['Middle index',m.middle.join(', ')]];
  scene=mode===1?<><text x="45" y="24" fontSize="13">Pascal triangle · each inner entry adds two above</text>{Array.from({length:a+1},(_,n)=>binomialCoefficients(n,0).coefficients.map((v,k)=>{const x=320+(k-n/2)*55,y=49+n*23,selected=n===a&&k===b,parent=n===a-1&&(k===b||k===b-1);return <g key={n+':'+k}><rect x={x-24} y={y-10} width="48" height="20" rx="4" fill={selected?'#e7ae52':parent?'#a7d7c7':'#fff'} stroke="#829ab3"/><text x={x} y={y+4} textAnchor="middle" fontSize="12">{v}</text></g>;}))}</>:<><text x="65" y="27" fontSize="14">(1+x)^{a} · choose coefficient index</text><path d="M65 220H575" stroke="#526a87"/>{m.coefficients.map((v,i)=><g key={i}><rect x={65+i*dx+3} y={220-150*v/max} width={dx-6} height={150*v/max} rx="3" fill={i===b?'#d08022':'#83afd9'}/><text x={65+(i+.5)*dx} y={215-150*v/max} textAnchor="middle" fontSize="12">{v}</text><text x={65+(i+.5)*dx} y="239" textAnchor="middle" fontSize="12">{i}</text></g>)}<DragHandle x={65+(b+.5)*dx} y={220-150*m.coefficient/max} label="Drag coefficient index" onBegin={s=>p=>set(1,snap(b+(p.x-s.x)/dx,0,a))}/></>;
  actions=<><button onClick={()=>set(0,Math.max(0,a-1))}>Lower exponent</button><button onClick={()=>set(0,Math.min(8,a+1))}>Raise exponent</button><button onClick={()=>set(1,Math.floor(a/2))}>Middle coefficient</button><button onClick={()=>M(v=>v===0?1:0)}>{mode===0?'Pascal triangle':'Coefficient bars'}</button></>;
 }
 return <><div className="exam-grid"><section className="exam-stage"><h2>{titles[lab]}</h2><p className="exam-interaction-note">Compare cases and use precision controls for exact parameters. <button className="exam-inline-reset" onClick={reset}>Reset experiment</button><span className="exam-geometry-actions">{actions}</span></p><svg viewBox="0 0 640 280" role="group" aria-label={titles[lab]}><rect x="20" y="10" width="600" height="260" rx="10" fill="#eaf2fc"/>{scene}</svg><Metrics items={metrics}/></section><aside className="exam-controls"><h2>Exact parameters</h2>{params[lab].map((p,i)=><Slider key={p.label} {...p} max={i===1&&(lab==='counting-arrangements'||lab==='binomial-coefficients')?a:p.max} step={1} unit="" value={values[i]} onChange={v=>set(i,v)}/>)}<p>{notes[lab]}</p></aside></div><Predict {...entry.question}/></>;
}
