import * as React from 'react';
import {useEffect,useState} from 'react';
import {quadraticExperiment,dilutionExperiment} from '../models/exam-concepts.ts';
import {idealProjectile} from '../models/projectile.ts';
import {createFrameLoop} from '../renderers/frame-loop.ts';
import {fmt,Slider,Metrics,Predict,ExamContext} from './ExamControls.tsx';
import {FrictionLab,EnergyLab,CollisionLab,CircuitLab} from './MechanicsLabs.tsx';
import {DragHandle,SceneAction,snap} from './ExamInteraction.tsx';
import {programmes,type Programme,type ExamLab} from '../activities/exam-practice.ts';
import './exam-studio.css';
type Lab=ExamLab;
const labs=[{id:'math',title:'Quadratic roots',subject:'Mathematics',topic:'Quadratic equations'},{id:'physics',title:'Projectile motion',subject:'Physics',topic:'Kinematics'},{id:'chemistry',title:'Solution dilution',subject:'Chemistry',topic:'Solutions and concentration'},{id:'friction',title:'Forces and friction',subject:'Physics',topic:'Laws of motion'},{id:'energy',title:'Work and energy',subject:'Physics',topic:'Work, energy and power'},{id:'collision',title:'Momentum and collisions',subject:'Physics',topic:'Linear momentum'},{id:'circuit',title:'Series and parallel circuits',subject:'Physics',topic:'Current electricity'}] as const;
function Quadratic(){
 const [a,setA]=useState(1),[b,setB]=useState(-4),[c,setC]=useState(3);
 const q=quadraticExperiment(a,b,c);
 const xmin=-8,xmax=8,ymin=-18,ymax=18;
 const values=Array.from({length:321},(_,i)=>{const x=xmin+(xmax-xmin)*i/320;return {x,y:q.value(x)};});
 const X=(x:number)=>40+(x-xmin)/(xmax-xmin)*560,Y=(y:number)=>300-(y-ymin)/(ymax-ymin)*270;
 const points=values.map(p=>X(p.x)+','+Y(p.y)).join(' ');
 return <><div className="exam-grid"><section className="exam-stage"><h2>Move the graph through the x-axis</h2><p className="exam-interaction-note">Drag the vertex or y-intercept. <strong>a = {a} · b = {b} · c = {c}</strong></p><svg viewBox="0 0 640 330" role="group" aria-label={'Quadratic graph with '+q.roots.length+' distinct real roots'}><rect x="40" y="30" width="560" height="270" rx="8" fill="#eaf2fc"/>{Array.from({length:11},(_,i)=><line key={i} x1={40+i*56} x2={40+i*56} y1="30" y2="300" stroke="#cbd9eb"/>)}<line x1="40" x2="600" y1={Y(0)} y2={Y(0)} stroke="#526a87" strokeWidth="2"/><line x1={X(0)} x2={X(0)} y1="30" y2="300" stroke="#526a87" strokeWidth="2"/><defs><clipPath id="quadratic-window"><rect x="40" y="30" width="560" height="270"/></clipPath></defs><polyline clipPath="url(#quadratic-window)" points={points} fill="none" stroke="#245da8" strokeWidth="3"/>{q.roots.map(r=><g key={r}><circle cx={X(r)} cy={Y(0)} r="6" fill="#d08022"/><text x={X(r)} y={Y(0)+19} textAnchor="middle" fontSize="11">{fmt(r)}</text></g>)}<text x={X(q.vertexX)+13} y={Y(q.vertexY)-14} fontSize="11">Vertex</text><DragHandle x={X(q.vertexX)} y={Y(q.vertexY)} label="Drag vertex" onBegin={start=>p=>{const vx=q.vertexX+(p.x-start.x)/35,vy=q.vertexY-(p.y-start.y)/7.5;const nb=snap(-2*a*vx,-6,6);setB(nb);setC(snap(vy+nb*nb/(4*a),-8,8));}}/><DragHandle x={X(0)} y={Y(c)} label="Drag y-intercept" onBegin={start=>p=>setC(snap(c-(p.y-start.y)/7.5,-8,8))}/><text x="32" y="34" textAnchor="end" fontSize="10">18</text><text x="32" y="304" textAnchor="end" fontSize="10">−18</text><text x="609" y={Y(0)+4}>x</text><text x={X(0)+6} y="22">y</text><text x="40" y="320" fontSize="11">{fmt(xmin)}</text><text x="600" y="320" textAnchor="end" fontSize="11">{fmt(xmax)}</text></svg><Metrics items={[[ 'Discriminant Δ',fmt(q.discriminant)],['Distinct real roots',String(q.roots.length)],['Roots',q.roots.map(fmt).join(', ')||'None'],['Vertex','('+fmt(q.vertexX)+', '+fmt(q.vertexY)+')']]}/></section><aside className="exam-controls"><h2>y = ax² + bx + c</h2><div className="exam-options">{[-3,-2,-1,1,2,3].map(n=><button key={n} aria-pressed={a===n} onClick={()=>setA(n)}>a = {n}</button>)}</div><Slider label="Coefficient b" min={-6} max={6} value={b} onChange={setB}/><Slider label="Coefficient c" min={-8} max={8} value={c} onChange={setC}/><button onClick={()=>{setA(1);setB(-4);setC(3);}}>Reset</button><p>Δ = b² − 4ac = {b*b} − ({4*a*c}) = {q.discriminant}</p><p>{q.discriminant>0?'Two distinct real roots.':q.discriminant===0?'One repeated real root.':'No real roots.'} The graph meets the x-axis at each real root.</p><p className="exam-note">Fixed viewing window. Curve portions outside the window are clipped. Coefficients snap to the permitted integer values.</p></aside></div><Predict question="For x² − 4x + c = 0, which c gives equal roots?" options={['3','4','5']} answer={1} explanation="Equal roots require Δ = 16 − 4c = 0, so c = 4. Set a = 1, b = −4 and c = 4 to verify."/></>;
}
function Projectile(){
 const [angle,setAngle]=useState(30),[speed,setSpeed]=useState(20),[gravity,setGravity]=useState<9.81|10>(10),[fraction,setFraction]=useState(0),[playing,setPlaying]=useState(false);
 const p=idealProjectile.evaluate({speed,angleDegrees:angle,gravity,fraction});
 useEffect(()=>{
  if(!playing)return;
  const mq=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(mq.matches){setFraction(1);setPlaying(false);return;}
  const loop=createFrameLoop({request:cb=>window.requestAnimationFrame(cb),cancel:id=>window.cancelAnimationFrame(id)},frame=>{
   const f=Math.min(1,frame.elapsedMs/(p.flightTime*1000));setFraction(f);
   if(f===1){loop.dispose();setPlaying(false);}
  });
  const visibility=()=>loop.setVisible(!document.hidden);
  const motion=()=>{if(mq.matches){setFraction(1);setPlaying(false);loop.dispose();}};
  document.addEventListener('visibilitychange',visibility);mq.addEventListener('change',motion);visibility();loop.start();
  return()=>{loop.dispose();document.removeEventListener('visibilitychange',visibility);mq.removeEventListener('change',motion);};
 },[playing,p.flightTime]);
 function change(fn:()=>void){setPlaying(false);setFraction(0);fn();}
 const X=(x:number)=>40+x*5.6,Y=(y:number)=>290-y*5.6;
 const points=Array.from({length:81},(_,i)=>{const r=idealProjectile.evaluate({speed,angleDegrees:angle,gravity,fraction:i/80});return X(r.point.x)+','+Y(r.point.y);}).join(' ');
 return <><div className="exam-grid"><section className="exam-stage"><h2>Launch, observe and measure</h2><p className="exam-interaction-note">Drag the launch arrow. <strong>u = {speed} m/s · θ = {angle}° · g = {gravity} m/s²</strong></p><svg viewBox="0 0 640 330" role="group" aria-label={'Projectile at '+fmt(p.point.x)+' metres horizontally and '+fmt(p.point.y)+' metres high'}><rect x="40" y="10" width="560" height="280" rx="8" fill="#eaf2fc"/>{Array.from({length:11},(_,i)=><g key={i}><line x1={40+i*56} x2={40+i*56} y1="10" y2="290" stroke="#cbd9eb"/><text x={40+i*56} y="310" fontSize="10" textAnchor="middle">{i*10}</text></g>)}{Array.from({length:6},(_,i)=><g key={i}><line x1="40" x2="600" y1={290-i*56} y2={290-i*56} stroke="#cbd9eb"/><text x="30" y={294-i*56} textAnchor="end" fontSize="10">{i*10}</text></g>)}<line x1="40" x2="600" y1="290" y2="290" stroke="#486379" strokeWidth="2"/><polyline points={points} fill="none" stroke="#638fc4" strokeDasharray="6 5" strokeWidth="2.5"/><circle cx={X(p.point.x)} cy={Y(p.point.y)} r="8" fill="#d08022"/><path d={`M40 290L${40+speed*4*Math.cos(angle*Math.PI/180)} ${290-speed*4*Math.sin(angle*Math.PI/180)}`} stroke="#7453ad" strokeWidth="3"/><DragHandle x={40+speed*4*Math.cos(angle*Math.PI/180)} y={290-speed*4*Math.sin(angle*Math.PI/180)} label="Drag launch vector" onBegin={()=>p=>change(()=>{const dx=p.x-40,dy=290-p.y;setAngle(snap(Math.atan2(dy,dx)*180/Math.PI,15,75,5));setSpeed(snap(Math.hypot(dx,dy)/4,10,30));})}/><SceneAction x={515} y={35} label="Launch here" disabled={playing} onClick={()=>{setFraction(0);setPlaying(true);}}/><text x="320" y="327" textAnchor="middle" fontSize="11">Horizontal distance (m)</text><text x="8" y="150" transform="rotate(-90 8 150)" textAnchor="middle" fontSize="11">Height (m)</text></svg><Metrics items={[[ 'Range',fmt(p.range)+' m'],['Maximum height',fmt(p.height)+' m'],['Flight time',fmt(p.flightTime)+' s'],['Elapsed time',fmt(p.point.time)+' s']]}/></section><aside className="exam-controls"><h2>Launch parameters</h2><Slider label="Launch angle" value={angle} min={15} max={75} step={5} unit="°" onChange={v=>change(()=>setAngle(v))}/><Slider label="Launch speed" value={speed} min={10} max={30} unit=" m/s" onChange={v=>change(()=>setSpeed(v))}/><div className="exam-options">{([10,9.81] as const).map(g=><button key={g} aria-pressed={g===gravity} onClick={()=>change(()=>setGravity(g))}>g = {g} m/s²</button>)}</div><div className="exam-options"><button className="exam-primary" disabled={playing} onClick={()=>{setFraction(0);setPlaying(true);}}>Launch</button><button onClick={()=>{setPlaying(false);setFraction(0);}}>Reset flight</button></div><Slider label="Flight progress" value={Math.round(fraction*100)} min={0} max={100} unit="%" onChange={v=>{setPlaying(false);setFraction(v/100);}}/><p>R = u² sin(2θ) / g</p><p>H = u² sin²θ / (2g)</p><p className="exam-note">Level launch and landing; constant gravity; no air resistance. Fixed equal axis scales.</p></aside></div><Predict question="At the same speed, which launch angle gives the greatest range?" options={['30°','45°','60°']} answer={1} explanation="sin(2θ) reaches 1 at θ = 45°. Complementary angles 30° and 60° have equal ranges but different heights and flight times."/></>;
}
function Dilution(){
 const [initial,setInitial]=useState(100),[concentration,setConcentration]=useState(1),[added,setAdded]=useState(0);
 const d=dilutionExperiment(initial,concentration,added);
 const vessel=(x:number,ml:number,molarity:number,label:string)=>{const height=ml/600*210;return <g><path d={`M${x} 45V275H${x+140}V45`} fill="#f3f7fb" stroke="#526a87" strokeWidth="3"/><rect x={x+2} y={274-height} width="136" height={height} fill="#347cc0" opacity={.18+molarity*.36}/>{[100,200,300,400,500,600].map(v=><g key={v}><line x1={x+110} x2={x+140} y1={274-v/600*210} y2={274-v/600*210} stroke="#526a87"/><text x={x+145} y={278-v/600*210} fontSize="10">{v}</text></g>)}<text x={x+70} y="27" textAnchor="middle" fontWeight="bold">{label}</text><text x={x+70} y="300" textAnchor="middle">{ml} mL</text></g>};
 return <><div className="exam-grid"><section className="exam-stage"><h2>Add water and compare concentrations</h2><p className="exam-interaction-note">Drag the liquid levels or pour water. <strong>Initial concentration: {concentration} mol/L</strong></p><svg viewBox="0 0 640 330" role="group" aria-label={'Before '+initial+' millilitres, after '+d.finalMl+' millilitres; solute amount unchanged'}>{vessel(85,initial,concentration,'Before')}{vessel(400,d.finalMl,d.molarity,'After')}<path d="M278 145H365M350 132L365 145 350 158" fill="none" stroke="#245da8" strokeWidth="3"/><text x="320" y="125" textAnchor="middle" fontSize="12">+ {added} mL</text><DragHandle x={155} y={274-initial/600*210} label="Drag initial liquid level" onBegin={start=>p=>setInitial(snap(initial-(p.y-start.y)*600/210,100,200,25))}/><DragHandle x={470} y={274-d.finalMl/600*210} label="Drag final liquid level" onBegin={start=>p=>setAdded(snap(added-(p.y-start.y)*600/210,0,400,25))}/><SceneAction x={320} y={190} label="Pour water +50" disabled={added>=400} onClick={()=>setAdded(v=>Math.min(400,v+50))}/></svg><Metrics items={[[ 'Final molarity',fmt(d.molarity)+' mol/L'],['Solute amount',fmt(d.moles)+' mol'],['Final volume',d.finalMl+' mL'],['C₂ / C₁',fmt(d.ratio)]]}/></section><aside className="exam-controls"><h2>Prepare the solution</h2><Slider label="Initial volume" value={initial} min={100} max={200} step={25} unit=" mL" onChange={setInitial}/><Slider label="Initial molarity" value={concentration} min={.5} max={2} step={.5} unit=" mol/L" onChange={setConcentration}/><Slider label="Water added" value={added} min={0} max={400} step={25} unit=" mL" onChange={setAdded}/><button onClick={()=>setAdded(v=>Math.min(400,v+50))}>Pour 50 mL</button><button onClick={()=>{setInitial(100);setConcentration(1);setAdded(0);}}>Reset</button><p>C₁V₁ = C₂V₂</p><p>C₂ = {fmt(concentration)} × {initial} / {d.finalMl} = {fmt(d.molarity)} mol/L</p><p className="exam-note">Assume additive volumes and no reaction or solute loss. Colour is illustrative, not a calibrated concentration measurement.</p></aside></div><Predict question="100 mL of 1 M solution is diluted to 250 mL. What is the final molarity?" options={['0.25 M','0.40 M','2.50 M']} answer={1} explanation="C₂ = 1 × 100 / 250 = 0.40 M. Add 150 mL of water to the initial 100 mL and verify."/></>;
}
type WorkspaceView='experiment'|'precision'|'practice'|'browse';
export function ExamStudio(){
 const [lab,setLab]=useState<Lab>('math');
 const [programme,setProgramme]=useState<Programme>('JEE Main');
 const [subject,setSubject]=useState('All subjects');
 const [view,setView]=useState<WorkspaceView>('experiment');
 const selected=labs.find(l=>l.id===lab)!;
 const visible=labs.filter(l=>subject==='All subjects'||l.subject===subject);
 const index=visible.findIndex(l=>l.id===lab);
 const experimentButton=React.useRef<HTMLButtonElement>(null);
 function chooseLab(id:Lab){setLab(id);setView('experiment');experimentButton.current?.focus();}
 function chooseSubject(s:string){setSubject(s);if(s!=='All subjects'&&selected.subject!==s)setLab(labs.find(l=>l.subject===s)!.id);}
 return <main className={'exam-studio exam-viewport exam-view-'+view}>
  <header className="exam-header"><div><p className="exam-kicker">TINY STEPS ACADEMY · CONCEPT STUDIO</p><h1>Exam Concept Laboratories</h1></div><a href="?" className="exam-back">Block Builder</a></header>
  <div className="exam-location"><div className="exam-current"><span>{programme} · {selected.subject}</span><strong>{selected.title}</strong></div><div className="exam-stepper"><button aria-label="Previous laboratory" disabled={index<=0} onClick={()=>chooseLab(visible[index-1].id)}>←</button><span>{index+1}/{visible.length}</span><button aria-label="Next laboratory" disabled={index===visible.length-1} onClick={()=>chooseLab(visible[index+1].id)}>→</button></div></div>
  <nav className="exam-view-nav" aria-label="Workspace view">
   <button ref={experimentButton} aria-pressed={view==='experiment'} onClick={()=>setView('experiment')}>Experiment</button>
   <button aria-pressed={view==='browse'} onClick={()=>setView(v=>v==='browse'?'experiment':'browse')}>Browse labs</button>
   <button aria-pressed={view==='practice'} onClick={()=>setView('practice')}>Practice</button>
   <button aria-pressed={view==='precision'} onClick={()=>setView(v=>v==='precision'?'experiment':'precision')}>{view==='precision'?'Hide precision controls':'Show precision controls'}</button>
  </nav>
  <section className="exam-browser" aria-label="Browse laboratories" hidden={view!=='browse'}>
   <h2>Choose your laboratory</h2>
   <nav aria-label="Programme focus" className="exam-tabs">{programmes.map(p=><button key={p} aria-pressed={programme===p} onClick={()=>setProgramme(p)}>{p}</button>)}</nav>
   <nav aria-label="Subject filter" className="exam-tabs exam-subjects">{['All subjects','Mathematics','Physics','Chemistry'].map(s=><button key={s} aria-pressed={subject===s} onClick={()=>chooseSubject(s)}>{s}</button>)}</nav>
   <nav aria-label="Concept laboratory" className="exam-library">{visible.map(l=><button key={l.id} aria-pressed={lab===l.id} onClick={()=>chooseLab(l.id)}><small>{l.subject}</small><strong>{l.title}</strong><span>{l.topic}</span></button>)}</nav>
   <p className="exam-context">Shared scientific models · programme-selected draft practice · syllabus and academic review pending.</p>
  </section>
  <div className="exam-lab-content" hidden={view==='browse'}>
   <ExamContext.Provider key={programme+':'+lab} value={{programme,lab}}>{lab==='math'?<Quadratic/>:lab==='physics'?<Projectile/>:lab==='chemistry'?<Dilution/>:lab==='friction'?<FrictionLab/>:lab==='energy'?<EnergyLab/>:lab==='collision'?<CollisionLab/>:<CircuitLab/>}</ExamContext.Provider>
  </div>
  <footer className="exam-preview-note">Learning preview · academic review pending · no student records or public publication.</footer>
 </main>;
}
