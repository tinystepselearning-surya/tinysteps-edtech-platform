import * as React from 'react';
import {useEffect,useRef,useState} from 'react';
import {mountCanvasSurface,type CanvasSurface} from '../renderers/canvas-surface.ts';
import {mountGridPointer} from '../interactions/grid-pointer.ts';
import type {DragPreview} from '../interactions/grid-drag.ts';
import {colours,dimensions,createBoard,placementIssue,type Shape,type Colour,type Command,type Block} from '../workspace/board.ts';
import {createHistory,dispatch,undo,redo,resetHistory,type History} from '../workspace/history.ts';
import {constructionActivities,checkConstruction,bridgeCells,type Check} from '../activities/construction.ts';
import {constructionGuidance} from '../activities/construction-guidance.ts';
import './block-builder.css';
const palette={blue:'#4387e9',green:'#32ad85',amber:'#f4b84d',purple:'#9d80e7',red:'#eb7184'};
const shapeNames={square:'Small square',beam:'Beam',plate:'Large square'};
const reasons={invalid:'Choose a valid block and position.',missing:'Select a block first.',occupied:'That space is occupied. Try another place.',outside:'The block would go outside the board.',limit:'The board has reached its block limit.','not-adjacent':'The blocks need to touch along an edge.'};
const descriptions:Record<string,string>={'bridge-path':'Make a path across the river','three-square-row':'Three squares, one row','build-a-big-square':'Fit pieces into a square','block-builder-free':'Invent your own design'};
function piece(ctx:CanvasRenderingContext2D,b:Block,selected=false,ghost=false){
 const d=dimensions(b),x=b.x+.045,y=b.y+.045,w=d.width-.09,h=d.height-.09;
 ctx.save();ctx.globalAlpha=ghost?.58:1;
 ctx.fillStyle='#183d682b';ctx.beginPath();ctx.roundRect(x+.035,y+.07,w,h,.11);ctx.fill();
 ctx.fillStyle=palette[b.colour];ctx.beginPath();ctx.roundRect(x,y,w,h,.11);ctx.fill();
 ctx.fillStyle='#ffffff65';ctx.beginPath();ctx.roundRect(x+.12,y+.1,w-.24,.09,.04);ctx.fill();
 ctx.fillStyle='#15233e24';ctx.beginPath();ctx.roundRect(x+.12,y+h-.18,w-.24,.08,.04);ctx.fill();
 if(selected){ctx.strokeStyle='#172b54';ctx.lineWidth=.07;ctx.beginPath();ctx.roundRect(x,y,w,h,.11);ctx.stroke();}
 ctx.restore();
}
export function BlockBuilder(){
 const [history,setHistory]=useState(()=>createHistory(createBoard(10,7))),current=useRef(history);
 const [activityId,setActivityId]=useState('bridge-path'),activityRef=useRef('bridge-path'),activity=constructionActivities.find(a=>a.id===activityId)!;
 const [selected,setSelected]=useState(''),selection=useRef('');
 const [shape,setShape]=useState<Shape>('beam'),[colour,setColour]=useState<Colour>('amber'),paletteRef=useRef<{shape:Shape;colour:Colour}>({shape:'beam',colour:'amber'});
 const [column,setColumn]=useState(0),[row,setRow]=useState(0),[hint,setHint]=useState(0);
 const [message,setMessage]=useState('Pick a beam, then tap a marked space or drag the beam onto it.'),[result,setResult]=useState<Check|null>(null),[available,setAvailable]=useState(true);
 const canvas=useRef<HTMLCanvasElement>(null),surface=useRef<CanvasSurface|null>(null),preview=useRef<DragPreview|null>(null);
 const paletteDrag=useRef<{id:number;shape:Shape;x:number;y:number;moved:boolean}|null>(null);
 const hintLevel=useRef(0);
 const crossing=useRef<'idle'|'moving'|'complete'>('idle');
 const board=history.present,active=board.blocks.find(b=>b.id===selected);
 function select(id:string){selection.current=id;setSelected(id);surface.current?.invalidate();}
 function chooseShape(s:Shape){paletteRef.current={...paletteRef.current,shape:s};setShape(s);}
 function chooseColour(c:Colour){paletteRef.current={...paletteRef.current,colour:c};setColour(c);}
 function replace(next:History){crossing.current='idle';surface.current?.reset();current.current=next;setHistory(next);setResult(null);if(!next.present.blocks.some(b=>b.id===selection.current))select(next.present.blocks[0]?.id??'');surface.current?.invalidate();}
 function command(c:Command){
  const update=dispatch(current.current,c);
  if(!update.outcome.ok){setMessage(reasons[update.outcome.reason]);return;}
  replace(update.history);if(c.type==='add')select(update.history.present.blocks.at(-1)!.id);
  setMessage(update.outcome.detached?'Block moved; separated connections removed.':c.type==='add'?'Piece placed!':c.type==='move'?'Piece moved.':c.type==='rotate'?'Piece turned.':'Board updated.');
 }
 function placeAt(p:{x:number;y:number},s=paletteRef.current.shape){command({type:'add',shape:s,colour:paletteRef.current.colour,at:{x:Math.floor(p.x),y:Math.floor(p.y)}});}
 function ghostAt(p:{x:number;y:number}|null,s:Shape){
  if(!p){preview.current=null;surface.current?.invalidate();return;}
  const b:Block={id:'preview',shape:s,colour:paletteRef.current.colour,x:Math.floor(p.x),y:Math.floor(p.y),rotation:0};
  const reason=placementIssue(current.current.present,b);preview.current={block:b,valid:reason===null,reason};surface.current?.invalidate();
 }
 useEffect(()=>{
  if(!canvas.current)return;const element=canvas.current;let s:CanvasSurface;
  try{s=mountCanvasSurface(element,{world:{width:10,height:7},onAvailability:setAvailable,draw(ctx,frame){
   const bridge=activityRef.current==='bridge-path';
   ctx.fillStyle=bridge?'#cce7f4':'#eff5fc';ctx.fillRect(0,0,10,7);
   if(bridge){
    ctx.fillStyle='#d5edbc';ctx.fillRect(0,0,2,7);ctx.fillRect(8,0,2,7);
    // Small environmental details, kept outside the target path.
    for(const x of [.45,1.5,8.5,9.55])for(const y of [.55,6.45]){
     ctx.fillStyle='#acc88c';ctx.beginPath();ctx.ellipse(x+.1,y+.13,.31,.18,0,0,Math.PI*2);ctx.fill();
     ctx.fillStyle='#719c66';ctx.beginPath();ctx.arc(x,y,.24,0,Math.PI*2);ctx.fill();
     ctx.fillStyle='#91ba78';ctx.beginPath();ctx.arc(x-.07,y-.08,.14,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle='#ffffff58';for(let y=.6;y<7;y+=1.05){for(let x=2.35;x<8;x+=1.6){ctx.beginPath();ctx.roundRect(x,y,.65,.05,.025);ctx.fill();}}
    ctx.fillStyle='#567744';ctx.font='bold .26px system-ui';ctx.textAlign='center';ctx.fillText('START',1,2.75);ctx.fillText('FINISH',9,2.75);
    for(const p of bridgeCells){ctx.fillStyle='#fff5cf';ctx.fillRect(p.x+.06,p.y+.06,.88,.88);ctx.strokeStyle='#b78c3f';ctx.lineWidth=.035;ctx.setLineDash([.12,.1]);ctx.strokeRect(p.x+.09,p.y+.09,.82,.82);ctx.setLineDash([]);}
   }
   ctx.strokeStyle='#587d9b30';ctx.lineWidth=.02;for(let x=0;x<=10;x++){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,7);ctx.stroke();}for(let y=0;y<=7;y++){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(10,y);ctx.stroke();}
   for(const b of current.current.present.blocks)piece(ctx,b,b.id===selection.current);
   if(hintLevel.current){
    const guide=constructionGuidance(activityRef.current,current.current.present,hintLevel.current);
    ctx.save();ctx.strokeStyle='#7250ad';ctx.lineWidth=.07;ctx.setLineDash([.12,.07]);
    for(const p of guide.highlight)ctx.strokeRect(p.x+.06,p.y+.06,.88,.88);
    ctx.restore();
   }
   if(bridge){
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(crossing.current==='moving'&&(reduced||frame.elapsedMs>=1500)){crossing.current='complete';surface.current?.pause();}
    const progress=crossing.current==='complete'?1:crossing.current==='moving'?Math.min(1,frame.elapsedMs/1500):0;
    const x=1+8*progress,y=3.5;
    ctx.fillStyle='#214568';ctx.beginPath();ctx.roundRect(x-.38,y-.27,.76,.43,.12);ctx.fill();
    ctx.fillStyle='#f4b84d';ctx.beginPath();ctx.roundRect(x-.18,y-.42,.37,.27,.07);ctx.fill();
    ctx.fillStyle='#27394d';for(const dx of [-.23,.23]){ctx.beginPath();ctx.arc(x+dx,y+.19,.13,0,Math.PI*2);ctx.fill();}
    element.dataset.crossing=crossing.current;
   }
   const p=preview.current;if(p){piece(ctx,p.block,false,true);const d=dimensions(p.block);ctx.strokeStyle=p.valid?'#176a4e':'#ad273e';ctx.lineWidth=.08;ctx.strokeRect(p.block.x+.04,p.block.y+.04,d.width-.08,d.height-.08);}
  }});}catch{setAvailable(false);return;}
  surface.current=s;
  const stop=mountGridPointer(element,{getBoard:()=>current.current.present,mapPoint:s.clientToWorld,onSelect:select,onPreview:p=>{preview.current=p;s.invalidate();},onCommit:command,onEmptyTap:p=>placeAt(p),onCancel:()=>setMessage('Move cancelled. Try a different space.')});
  const cancelPalette=()=>{paletteDrag.current=null;preview.current=null;s.invalidate();};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')cancelPalette();};
  window.addEventListener('blur',cancelPalette);document.addEventListener('keydown',key);
  return()=>{window.removeEventListener('blur',cancelPalette);document.removeEventListener('keydown',key);stop();s.dispose();surface.current=null;preview.current=null;paletteDrag.current=null;};
 },[]);
 function move(dx:number,dy:number){if(active)command({type:'move',id:active.id,at:{x:active.x+dx,y:active.y+dy}});}
 function changeHint(n:number){hintLevel.current=n;setHint(n);surface.current?.invalidate();}
 function choose(id:string){if(id===activityRef.current)return;activityRef.current=id;setActivityId(id);changeHint(0);replace(resetHistory(current.current));select('');chooseShape(id==='bridge-path'||id==='build-a-big-square'?'beam':'square');setMessage('Pick a piece and tap a space, or drag it onto the board.');surface.current?.invalidate();}
 function onPaletteDown(e:React.PointerEvent<HTMLButtonElement>,s:Shape){if(!e.isPrimary||e.button!==0)return;chooseShape(s);paletteDrag.current={id:e.pointerId,shape:s,x:e.clientX,y:e.clientY,moved:false};try{e.currentTarget.setPointerCapture(e.pointerId);}catch{paletteDrag.current=null;}}
 function onPaletteMove(e:React.PointerEvent<HTMLButtonElement>){const d=paletteDrag.current;if(!d||d.id!==e.pointerId)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>7)d.moved=true;if(d.moved)ghostAt(surface.current?.clientToWorld({x:e.clientX,y:e.clientY})??null,d.shape);}
 function onPaletteUp(e:React.PointerEvent<HTMLButtonElement>){const d=paletteDrag.current;if(!d||d.id!==e.pointerId)return;paletteDrag.current=null;ghostAt(null,d.shape);if(d.moved){const p=surface.current?.clientToWorld({x:e.clientX,y:e.clientY});if(p)placeAt(p,d.shape);else setMessage('Drop your piece inside the board.');}}
 function onPaletteCancel(){paletteDrag.current=null;preview.current=null;surface.current?.invalidate();}
 function checkBuild(){
  const checked=checkConstruction(activityId,current.current.present);setResult(checked);
  if(activityId==='bridge-path'&&checked.kind==='success'){
   surface.current?.reset();
   crossing.current=typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'complete':'moving';
   if(crossing.current==='moving')surface.current?.start();else surface.current?.invalidate();
  }
 }
 const total=board.blocks.reduce((n,b)=>{const d=dimensions(b);return n+d.width*d.height;},0);
 const guide=constructionGuidance(activityId,board,hint);
 const bridgeCovered=activityId==='bridge-path'?bridgeCells.filter(p=>board.blocks.some(b=>{const d=dimensions(b);return p.x>=b.x&&p.x<b.x+d.width&&p.y>=b.y&&p.y<b.y+d.height;})).length:0;
 return <main className="ilp-lab">
 <header className="ilp-header"><div><p className="ilp-eyebrow">TINY STEPS · STEM STUDIO</p><h1>Block Builder</h1></div><span className="ilp-preview">Learning preview</span></header>
 <nav aria-label="Building missions" className="ilp-missions">{constructionActivities.map((a,i)=><button key={a.id} aria-pressed={activityId===a.id} onClick={()=>choose(a.id)}><span className="ilp-mission-no">{i+1}</span><span>{a.title}</span></button>)}</nav>
 <div className="ilp-workspace"><aside className="ilp-tools" aria-label="Building pieces"><h2>Pick a piece</h2><p className="ilp-muted">1. Pick a piece<br/>2. Tap or drag onto the board</p><div className="ilp-pieces">{(Object.keys(shapeNames) as Shape[]).map(s=><button key={s} aria-label={shapeNames[s]} aria-pressed={shape===s} className={'ilp-piece ilp-colour-'+colour} onClick={()=>chooseShape(s)} onPointerDown={e=>onPaletteDown(e,s)} onPointerMove={onPaletteMove} onPointerUp={onPaletteUp} onPointerCancel={onPaletteCancel} onLostPointerCapture={onPaletteCancel}><span aria-hidden="true" className={'ilp-piece-shape ilp-shape-'+s}/><span>{shapeNames[s]}</span><small>{s==='beam'?'2 spaces':s==='plate'?'4 spaces':'1 space'}</small></button>)}</div><h2>New piece colour</h2><div className="ilp-colours">{colours.map(c=><button key={c} aria-label={c} aria-pressed={colour===c} className={'ilp-swatch ilp-colour-'+c} onClick={()=>chooseColour(c)}><span aria-hidden="true">{colour===c?'✓':''}</span></button>)}</div></aside>
 <section className="ilp-board-panel" aria-label="Building board"><div className="ilp-board-title"><div><h2>{activity.title}</h2><p>{descriptions[activityId]}</p></div><span className="ilp-count">{board.blocks.length} {board.blocks.length===1?'piece':'pieces'}</span></div><div className="ilp-scene"><canvas ref={canvas} aria-hidden="true" className="ilp-canvas"/>{!available&&<p>Drawing unavailable. Use accessible controls below.</p>}</div><div className="ilp-toolbar" aria-label="Board tools"><button aria-label="Undo" disabled={!history.past.length} onClick={()=>{replace(undo(current.current));setMessage('Undid the last change.');}}>↶ Undo</button><button aria-label="Redo" disabled={!history.future.length} onClick={()=>{replace(redo(current.current));setMessage('Redid the change.');}}>↷ Redo</button><button disabled={!active} onClick={()=>active&&command({type:'rotate',id:active.id})}>⟳ Turn</button><button disabled={!active} onClick={()=>active&&command({type:'remove',id:active.id})}>Remove</button><button onClick={()=>{replace(resetHistory(current.current));changeHint(0);setMessage('Fresh board. Try again!');}}>Reset</button></div><p role="status" className="ilp-status">{message}</p></section>
 <aside className="ilp-challenge" aria-label="Challenge feedback"><p className="ilp-eyebrow">YOUR MISSION</p><h2>{activity.title}</h2><p>{activity.instructions}</p>
 <div className="ilp-example" aria-label="Shape example">
 {activityId==='bridge-path'?<><div className="ilp-example-pieces" aria-hidden="true"><span className="ilp-mini-beam"/><span>+</span><span className="ilp-mini-beam"/><span>+</span><span className="ilp-mini-beam"/></div><p>2 + 2 + 2 = 6 spaces</p></>:activityId==='three-square-row'?<><div className="ilp-example-pieces" aria-hidden="true"><span className="ilp-mini-square"/><span className="ilp-mini-square"/><span className="ilp-mini-square"/></div><p>Three squares side by side</p></>:activityId==='build-a-big-square'?<><div className="ilp-mini-composition" aria-hidden="true"><span className="ilp-mini-beam"/><span className="ilp-mini-square"/><span className="ilp-mini-square"/></div><p>Two rows, two spaces in each</p></>:<p>Imagine a house, staircase or your own invention. Build it with the pieces!</p>}
 </div><div className="ilp-goal">{activityId==='bridge-path'?<><strong>{bridgeCovered} / 6 spaces</strong><div className="ilp-progress" aria-hidden="true">{bridgeCells.map((p,i)=><span key={p.x} className={i<bridgeCovered?'filled':''}/>)}</div></>:<><strong>{total} spaces covered</strong><span>Explore how the pieces fit.</span></>}</div>{guide.goals.length>0&&<ul className="ilp-checklist" aria-label="Mission requirements">{guide.goals.map(g=><li key={g.label} className={g.met?'ilp-met':''}><span aria-hidden="true">{g.met?'✓':'○'}</span><div>{g.label}<small>{g.value}</small></div></li>)}</ul>}<button className="ilp-primary" onClick={checkBuild}>{activityId==='block-builder-free'?'Reflect on my build':'Check my build'}</button><button className="ilp-hint" onClick={()=>changeHint(hint===3?0:hint+1)}>{hint===0?'Need a hint?':hint===3?'Hide hints':'Next hint'}</button>{hint>0&&<div className="ilp-hint-card" role="status"><strong>Hint {hint} of 3</strong><p>{guide.hint}</p>{guide.highlight.length>0&&<small>Look at the purple outlines on the board.</small>}</div>}<div role="status" className={result?'ilp-feedback ilp-'+result.kind:'ilp-feedback'}>{result&&<><strong>{result.kind==='success'?'Mission complete!':result.kind==='retry'?'Keep building':'Think about your build'}</strong><p>{result.feedback}</p>{result.kind!=='retry'&&<p>{activity.explain}</p>}</>}</div></aside></div>
 <details className="ilp-access"><summary>Keyboard and accessible board controls</summary><div className="ilp-access-grid"><section><h2>Place a piece</h2><label>Shape<select value={shape} onChange={e=>chooseShape(e.target.value as Shape)}>{Object.entries(shapeNames).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><label>Colour<select value={colour} onChange={e=>chooseColour(e.target.value as Colour)}>{colours.map(c=><option key={c}>{c}</option>)}</select></label><label>Column<select value={column} onChange={e=>setColumn(Number(e.target.value))}>{Array.from({length:10},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label><label>Row<select value={row} onChange={e=>setRow(Number(e.target.value))}>{Array.from({length:7},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label><button onClick={()=>command({type:'add',shape,colour,at:{x:column,y:row}})}>Place block</button></section><section><h2>Blocks on the board ({board.blocks.length})</h2><ul className="ilp-block-list">{board.blocks.map((b,i)=><li key={b.id}><button aria-pressed={selected===b.id} onClick={()=>select(b.id)}>Piece {i+1}: {b.colour} {shapeNames[b.shape]}, column {b.x+1}, row {b.y+1}, turn {b.rotation}°</button></li>)}</ul><div className="ilp-toolbar">{[['Move left',-1,0],['Move right',1,0],['Move up',0,-1],['Move down',0,1]].map(([label,x,y])=><button key={String(label)} disabled={!active} onClick={()=>move(Number(x),Number(y))}>{label}</button>)}</div></section></div></details>
 <footer>Try with real blocks too. This is a flat shape puzzle, not a physics or load-bearing bridge simulation. Suggested ages {activity.ageMin}–{activity.ageMax}; academic review pending.</footer></main>;
}
