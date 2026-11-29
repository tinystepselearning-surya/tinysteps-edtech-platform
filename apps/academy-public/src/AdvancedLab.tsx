import {useState} from 'react';
import {models,type Model,type Plot,type Subject} from '../../../packages/academy/advanced/lab-models';
import './advanced-lab.css';
const colors=['#7ce5f5','#ffcb78','#e6a9ff','#8be0a7','#f9a5a5'];
const subjects:Subject[]=['physics','chemistry','mathematics'];
const labels:Record<Subject,string>={physics:'Physics',chemistry:'Chemistry',mathematics:'Mathematics'};
const fmt=(n:number)=>Number(n.toFixed(3)).toString();
function PlotView({plot,title}:{plot:Plot;title:string}){
 const [xmin,xmax]=plot.x,[ymin,ymax]=plot.y;
 const X=(n:number)=>48+(n-xmin)/(xmax-xmin)*300,Y=(n:number)=>218-(n-ymin)/(ymax-ymin)*200;
 const ticks=Array.from({length:5},(_,i)=>i/4);
 return <><svg viewBox="0 0 390 260" role="img" aria-label={title+'; '+plot.xLabel+' versus '+plot.yLabel}>
 <defs><clipPath id="advanced-lab-plot-clip"><rect x="48" y="18" width="300" height="200"/></clipPath></defs>
 <g stroke="currentColor" opacity=".16">{ticks.map(t=><g key={t}><path d={'M48 '+Y(ymin+t*(ymax-ymin))+'H348'}/><path d={'M'+X(xmin+t*(xmax-xmin))+' 18V218'}/></g>)}</g>
 <path d="M48 18V218H348" stroke="currentColor" fill="none" opacity=".65"/>
 <g fontSize="10" fill="currentColor">{ticks.map(t=><g key={t}><text x="43" y={Y(ymin+t*(ymax-ymin))+3} textAnchor="end">{fmt(ymin+t*(ymax-ymin))}</text><text x={X(xmin+t*(xmax-xmin))} y="232" textAnchor="middle">{fmt(xmin+t*(xmax-xmin))}</text></g>)}<text x="198" y="249" textAnchor="middle">{plot.xLabel}</text><text x="12" y="118" textAnchor="middle" transform="rotate(-90 12 118)">{plot.yLabel}</text></g>
 <g clipPath="url(#advanced-lab-plot-clip)">{plot.series.map((s,i)=>s.kind==='points'?<g key={s.label} fill={colors[i%colors.length]} stroke="#09182b" strokeWidth="1.5">{s.points.map((p,j)=><circle key={j} cx={X(p.x)} cy={Y(p.y)} r="4.5"/>)}</g>:<path key={s.label} d={s.points.map((p,j)=>(j?'L':'M')+X(p.x)+' '+Y(p.y)).join(' ')} fill="none" stroke={colors[i%colors.length]} strokeWidth="2.5" strokeDasharray={s.dashed?'6 4':undefined}/>)}</g>
 </svg><ul className="advanced-lab-legend" aria-label="Chart legend">{plot.series.map((s,i)=><li key={s.label}><svg viewBox="0 0 24 12" aria-hidden="true">{s.kind==='points'?<circle cx="12" cy="6" r="4" fill={colors[i%colors.length]}/>:<path d="M1 6H23" stroke={colors[i%colors.length]} strokeWidth="3" strokeDasharray={s.dashed?'5 3':undefined}/>}</svg>{s.label}</li>)}</ul></>;
}
function Workbench({model}:{model:Model}){
 const initial=()=>model.controls.map(c=>c.initial),[values,setValues]=useState(initial);
 const result=model.evaluate(values[0],values[1]??0);
 return <div className="lab-workbench"><div className="lab-stage"><h3>{model.title}</h3><p>{model.prompt}</p><PlotView plot={result.plot} title={model.title}/><p className="advanced-lab-formula">{model.formula}</p></div><div className="lab-settings"><div className="lab-settings-heading"><h3>Experiment controls</h3><button className="lab-reset" type="button" onClick={()=>setValues(initial())}>Reset model</button></div>
 {model.controls.map((c,i)=><label key={c.label} className="lab-control"><span>{c.label}</span><output>{fmt(values[i])}{c.unit?' '+c.unit:''}</output><input aria-label={c.label} type="range" min={c.min} max={c.max} step={c.step} value={values[i]} onChange={e=>{const n=Number(e.target.value);setValues(old=>old.map((v,j)=>i===j?n:v));}}/></label>)}
 <div className="lab-metrics" aria-label="Calculated results">{result.metrics.map(m=><div key={m.label}><span>{m.label}</span><strong>{m.value}</strong></div>)}</div><p className="lab-insight"><strong>Model assumptions.</strong> {model.assumptions}</p><details className="advanced-lab-mapping"><summary>Academic resource references (draft)</summary><p>Chapter: {model.chapterId}</p><p>Lesson: {model.lessonId}</p><p>Practice: {model.practiceIds.join(', ')}</p></details></div></div>;
}
export function AdvancedLab({initialModelId}:{initialModelId?:string}={}){
 const initial=models.find(m=>m.id===initialModelId)??models[0];
 const [subject,setSubject]=useState<Subject>(initial.subject),[selected,setSelected]=useState(initial.id);
 const visible=models.filter(m=>m.subject===subject),model=visible.find(m=>m.id===selected)??visible[0];
 return <section className="inst-section premium-section interactive-lab advanced-lab" aria-labelledby="advanced-lab-title"><div className="premium-section-heading"><p className="eyebrow">DEVELOPMENT PREVIEW / 15 MODELS</p><h2 id="advanced-lab-title">Advanced scientific and mathematical lab</h2><p>Predict, vary parameters, examine the result and explain the underlying relationship. Historical 2026 candidate; faculty review pending.</p></div><div className="lab-shell"><div className="lab-switcher" role="group" aria-label="Advanced lab subject">{subjects.map(s=><button key={s} type="button" aria-pressed={s===subject} onClick={()=>{setSubject(s);setSelected(models.find(m=>m.subject===s)!.id);}}><strong>{labels[s]}</strong><small>5 models</small></button>)}</div><label className="advanced-lab-select">Choose an experiment<select value={model.id} onChange={e=>setSelected(e.target.value)}>{visible.map(m=><option key={m.id} value={m.id}>{m.title}</option>)}</select></label><Workbench key={model.id} model={model}/><p className="lab-caption">Local development only. Idealised simulations; not experimental data or approved examination material.</p></div></section>;
}
