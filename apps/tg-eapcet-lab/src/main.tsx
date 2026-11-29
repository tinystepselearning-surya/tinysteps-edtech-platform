import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {visualLibrary,searchRevision} from '../../../packages/academy/tg-eapcet/visual-library.ts';
import {modelDefaults,runModel,type ModelOutput} from '../../../packages/academy/tg-eapcet/visual-models.ts';
import {subjects,type Subject} from '../../../packages/academy/tg-eapcet/programme.ts';
import './style.css';
const library=visualLibrary();
const colours=['#6ee7d5','#a5b4fc','#fbbf24','#f9a8d4'];
const label=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
const fmt=(v:number)=>Number(v.toPrecision(5)).toString();
function Plot({plot:p}:{plot:ModelOutput['plot']}){
 const pts=p.series.flatMap(s=>s.points);
 const xmin=Math.min(...pts.map(v=>v.x),...(p.kind==='scatter'?[0]:[])),xmax=Math.max(...pts.map(v=>v.x),...(p.kind==='scatter'?[0]:[]));
 const ymin=Math.min(...pts.map(v=>v.y),...(p.kind==='bar'||p.kind==='scatter'?[0]:[])),ymax=Math.max(...pts.map(v=>v.y),...(p.kind==='bar'||p.kind==='scatter'?[0]:[]));
 const span=Math.max(xmax-xmin,ymax-ymin,1)*1.15,midX=(xmin+xmax)/2,midY=(ymin+ymax)/2;
 const xlo=p.kind==='scatter'?midX-span/2:xmin-(p.kind==='bar'?.5:0),xhi=p.kind==='scatter'?midX+span/2:xmax+(p.kind==='bar'?.5:0);
 const ylo=p.kind==='scatter'?midY-span/2:ymin,yhi=p.kind==='scatter'?midY+span/2:ymax;
 const sx=(x:number)=>80+240*(x-xlo)/(xhi-xlo||1),sy=(y:number)=>270-240*(y-ylo)/(yhi-ylo||1);
 const baseline=sy(Math.max(ylo,Math.min(0,yhi))),barWidth=Math.max(3,Math.min(25,180/Math.max(...p.series.map(s=>s.points.length))));
 return <figure className="plot"><svg viewBox="0 0 400 332" role="img" aria-label={p.yLabel+' against '+p.xLabel}>
 <g className="grid-lines">{Array.from({length:5},(_,i)=>{const x=xlo+(xhi-xlo)*i/4,y=ylo+(yhi-ylo)*i/4;return <g key={i}><line x1={sx(x)} x2={sx(x)} y1={30} y2={270}/><line x1={80} x2={320} y1={sy(y)} y2={sy(y)}/><text x={sx(x)} y={286} textAnchor="middle">{fmt(x)}</text><text x={73} y={sy(y)+3} textAnchor="end">{fmt(y)}</text></g>;})}</g>
 {xlo<=0&&xhi>=0&&<line x1={sx(0)} x2={sx(0)} y1={30} y2={270} className="axis"/>}{ylo<=0&&yhi>=0&&<line x1={80} x2={320} y1={sy(0)} y2={sy(0)} className="axis"/>}
 {p.series.map((s,i)=><g key={s.label} fill={colours[i%colours.length]} stroke={colours[i%colours.length]}>{p.kind==='bar'?s.points.map(v=><rect key={v.x} x={sx(v.x)-barWidth/2} y={Math.min(baseline,sy(v.y))} width={barWidth} height={Math.max(.5,Math.abs(baseline-sy(v.y)))} opacity={.9}/>):p.kind==='scatter'||s.points.length===1?s.points.map((v,j)=><circle key={j} cx={sx(v.x)} cy={sy(v.y)} r={5}/>):<polyline points={s.points.map(v=>sx(v.x)+','+sy(v.y)).join(' ')} fill="none" strokeWidth={2}/>}</g>)}
 <text x={200} y={310} textAnchor="middle" className="axis-label">{p.xLabel}</text><text transform="translate(16 150) rotate(-90)" textAnchor="middle" className="axis-label">{p.yLabel}</text>
 </svg><figcaption>{p.series.map((s,i)=><span key={s.label}><i style={{background:colours[i%colours.length]}}/>{s.label}</span>)}</figcaption></figure>;
}
type Model=typeof library.models[number];type Diagram=typeof library.schematics[number];
function Guide({item}:{item:{prediction:string;experiment:string;answer:string}}){return <section className="guide"><h3>Predict · Explore · Explain</h3><p>{item.prediction}</p><p className="muted">{item.experiment}</p><details><summary>Check your reasoning</summary><p>{item.answer}</p></details></section>;}
function ModelPanel({model}:{model:Model}){
 const [values,setValues]=useState(()=>modelDefaults(model.id));const r=runModel(model.id,values);
 return <article className="panel"><div className="panel-head"><div><p className="eyebrow">{label(model.subject)} · Computational model</p><h2>{model.title}</h2></div><button onClick={()=>setValues(modelDefaults(model.id))}>Reset</button></div><p className="muted">{model.assumptions}</p>
 <div className="experiment-layout"><section className="controls" aria-label="Model controls">{model.parameters.map(p=><label key={p.key} className="control"><span>{p.label}<output>{fmt(values[p.key])} {p.unit||''}</output></span><input aria-label={p.label} type="range" min={p.min} max={p.max} step={p.step} value={values[p.key]} onChange={e=>setValues(v=>({...v,[p.key]:Number(e.target.value)}))}/><small>{p.min} – {p.max} {p.unit||''}</small></label>)}<div className="metrics" aria-live="polite">{r.metrics.map(m=><div key={m.label}><span>{m.label}</span><strong>{fmt(m.value)} <small>{m.unit}</small></strong></div>)}</div></section><Plot plot={r.plot}/></div>
 <p className="observation">{r.observation}</p><Guide item={model}/></article>;
}
function DiagramPanel({diagram:d}:{diagram:Diagram}){
 const [selected,setSelected]=useState(d.nodes[0].id);const node=d.nodes.find(n=>n.id===selected)!;const pos=(id:string)=>{const n=d.nodes.find(n=>n.id===id)!;return{x:24+n.x*3.52,y:24+n.y*2.12};};const arrows=!['diborane','silicates'].includes(d.id);
 return <article className="panel"><p className="eyebrow">{label(d.subject)} · Selectable schematic</p><h2>{d.title}</h2><p className="muted">{d.assumptions}</p><div className="experiment-layout"><figure className="plot"><svg viewBox="0 0 400 260" role="img" aria-label={d.title+'; numbered nodes correspond to controls below'}><defs><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="#94a3b8"/></marker></defs>{d.edges.map((e,i)=>{const a=pos(e.from),b=pos(e.to),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),offset=16;return <line key={i} x1={a.x+dx/len*offset} y1={a.y+dy/len*offset} x2={b.x-dx/len*offset} y2={b.y-dy/len*offset} stroke={e.from===selected||e.to===selected?'#6ee7d5':'#94a3b8'} strokeWidth={2} markerEnd={arrows?'url(#arrow)':undefined}/>;})}{d.nodes.map((n,i)=>{const a=pos(n.id);return <g key={n.id}><circle cx={a.x} cy={a.y} r={15} fill={n.id===selected?'#6ee7d5':'#1e293b'} stroke="#6ee7d5"/><text x={a.x} y={a.y+4} textAnchor="middle" fill={n.id===selected?'#0f172a':'#f8fafc'} fontSize={12}>{i+1}</text></g>;})}</svg><figcaption>Numbered schematic · use the labelled buttons to explore.</figcaption></figure><section className="node-controls"><div className="node-list">{d.nodes.map((n,i)=><button key={n.id} aria-pressed={selected===n.id} onClick={()=>setSelected(n.id)}>{i+1}. {n.label}</button>)}</div><div aria-live="polite" className="observation"><strong>{node.label}</strong><p>{node.explanation}</p></div></section></div><Guide item={d}/></article>;
}
function Recall({card}:{card:ReturnType<typeof searchRevision>['recall'][number]}){const [open,setOpen]=useState(false);return <article className="revision-card"><p className="eyebrow">{label(card.subject)}</p><h3>{card.title}</h3><p>{card.question}</p><button aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Hide answer':'Reveal answer'}</button>{open&&<div className="answer"><p>{card.answer}</p><p><strong>Speed tip:</strong> {card.speedTip}</p><p><strong>Watch out:</strong> {card.misconception}</p></div>}</article>;}
function App(){
 const [tab,setTab]=useState<'models'|'revision'>('models'),[subject,setSubject]=useState<Subject|'all'>('all'),[selected,setSelected]=useState('hyperbolic'),[query,setQuery]=useState('');
 const available=[...library.models.map(m=>({id:m.id,title:m.title,subject:m.subject,kind:'Model'})),...library.schematics.map(d=>({id:d.id,title:d.title,subject:d.subject,kind:'Schematic'}))].filter(m=>subject==='all'||m.subject===subject);
 const active=available.find(m=>m.id===selected)||available[0];const model=library.models.find(m=>m.id===active?.id),diagram=library.schematics.find(d=>d.id===active?.id);
 const revision=searchRevision(subject,query);
 return <main><header><p className="brand">TINY STEPS / ACADEMY</p><p className="eyebrow">TG EAPCET · Phase 22A.3C · Local review</p><h1>Explore. Understand. Revise.</h1><p className="intro">Interactive science and mathematics, rapid retrieval and guided concept checks across all five subjects.</p><p className="notice">Historical 2026 academic drafts · Faculty review and official 2027 reconciliation pending · Not for public release.</p></header>
 <nav className="tabs" aria-label="Study mode"><button aria-pressed={tab==='models'} onClick={()=>setTab('models')}>Visual lab ({library.models.length+library.schematics.length})</button><button aria-pressed={tab==='revision'} onClick={()=>setTab('revision')}>Revision ({searchRevision().recall.length+searchRevision().facts.length})</button></nav>
 <label className="filter">Subject <select value={subject} onChange={e=>setSubject(e.target.value as Subject|'all')}><option value="all">All subjects</option>{subjects.map(s=><option value={s} key={s}>{label(s)}</option>)}</select></label>
 {tab==='models'?<><label className="filter">Choose an experience <select value={active?.id||''} onChange={e=>setSelected(e.target.value)}>{available.map(m=><option key={m.id} value={m.id}>{m.title} · {m.kind}</option>)}</select></label>{model?<ModelPanel key={model.id} model={model}/>:diagram?<DiagramPanel key={diagram.id} diagram={diagram}/>:<p>No visual model in this subject.</p>}</>:<section><label className="filter">Search revision <input type="search" placeholder="e.g. Poisson, cooling, bile" value={query} onChange={e=>setQuery(e.target.value)}/></label><p className="muted">{revision.facts.length} quick-reference entries · {revision.recall.length} recall cards</p><h2>Quick reference</h2><div className="revision-grid">{revision.facts.map(f=><article className="revision-card" key={f.id}><p className="eyebrow">{label(f.subject)}</p><h3>{f.title}</h3><p className="expression">{f.expression}</p><p className="muted">{f.condition}</p></article>)}</div><h2>Active recall</h2><div className="revision-grid">{revision.recall.map(c=><Recall key={c.id} card={c}/>)}</div>{!revision.facts.length&&!revision.recall.length&&<p>No matching revision resources.</p>}</section>}
 <footer>Independent academic review preview · No account, analytics, payments or production services.</footer></main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
