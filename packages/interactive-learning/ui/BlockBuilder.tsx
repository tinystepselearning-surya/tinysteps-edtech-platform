import * as React from 'react';
import {useEffect,useRef,useState} from 'react';
import {mountCanvasSurface,type CanvasSurface} from '../renderers/canvas-surface.ts';
import {mountGridPointer} from '../interactions/grid-pointer.ts';
import type {DragPreview} from '../interactions/grid-drag.ts';
import {colours,dimensions,createBoard,type Shape,type Colour,type Command} from '../workspace/board.ts';
import {createHistory,dispatch,undo,redo,resetHistory,type History} from '../workspace/history.ts';
import {constructionActivities,checkConstruction,type Check} from '../activities/construction.ts';
import './block-builder.css';
const palette={blue:'#367da8',green:'#318568',amber:'#e3ad4b',purple:'#9273bb',red:'#c75b5b'};
const shapeNames={square:'Small square',beam:'Beam',plate:'Large square'};
const reasons={invalid:'Choose a valid block and position.',missing:'Select a block first.',occupied:'That space is occupied. Try another place.',outside:'The block would go outside the board.',limit:'The board has reached its block limit.','not-adjacent':'The blocks need to touch along an edge.'};
export function BlockBuilder(){
 const [history,setHistory]=useState(()=>createHistory(createBoard(10,7))),current=useRef(history);
 const [activityId,setActivityId]=useState(constructionActivities[0].id),activity=constructionActivities.find(a=>a.id===activityId)!;
 const [selected,setSelected]=useState(''),selection=useRef('');
 const [shape,setShape]=useState<Shape>('square'),[colour,setColour]=useState<Colour>('blue');
 const [column,setColumn]=useState(0),[row,setRow]=useState(0),[hint,setHint]=useState(0);
 const [message,setMessage]=useState('Choose a shape and place it on the board.'),[result,setResult]=useState<Check|null>(null),[available,setAvailable]=useState(true);
 const canvas=useRef<HTMLCanvasElement>(null),surface=useRef<CanvasSurface|null>(null),preview=useRef<DragPreview|null>(null);
 const board=history.present,active=board.blocks.find(b=>b.id===selected);
 function select(id:string){selection.current=id;setSelected(id);surface.current?.invalidate();}
 function replace(next:History){
  current.current=next;setHistory(next);setResult(null);
  if(!next.present.blocks.some(b=>b.id===selection.current))select(next.present.blocks[0]?.id??'');
  surface.current?.invalidate();
 }
 function command(c:Command){
  const before=current.current,update=dispatch(before,c);
  if(!update.outcome.ok){setMessage(reasons[update.outcome.reason]);return;}
  replace(update.history);
  if(c.type==='add')select(update.history.present.blocks.at(-1)!.id);
  setMessage(update.outcome.detached?'Block changed; separated connections removed.':c.type==='add'?'Block placed.':c.type==='move'?'Block moved.':c.type==='rotate'?'Block turned.':'Board updated.');
 }
 useEffect(()=>{
  if(!canvas.current)return;
  const element=canvas.current;
  let s:CanvasSurface;
  try{s=mountCanvasSurface(element,{world:{width:10,height:7},onAvailability:setAvailable,draw(ctx){
   ctx.fillStyle='#edf3f7';ctx.fillRect(0,0,10,7);ctx.strokeStyle='#a7b7c7';ctx.lineWidth=.025;
   for(let x=0;x<=10;x++){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,7);ctx.stroke();}
   for(let y=0;y<=7;y++){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(10,y);ctx.stroke();}
   for(const b of current.current.present.blocks){const d=dimensions(b);ctx.fillStyle=palette[b.colour];ctx.fillRect(b.x+.05,b.y+.05,d.width-.1,d.height-.1);
    if(b.id===selection.current){ctx.strokeStyle='#142f45';ctx.lineWidth=.08;ctx.strokeRect(b.x+.05,b.y+.05,d.width-.1,d.height-.1);}
    ctx.fillStyle='#172b3c';ctx.font='.26px sans-serif';ctx.textAlign='center';ctx.fillText(b.id,b.x+d.width/2,b.y+d.height/2+.1);
   }
   const p=preview.current;if(p){const d=dimensions(p.block);ctx.strokeStyle=p.valid?'#145f45':'#b00020';ctx.lineWidth=.12;ctx.strokeRect(p.block.x+.04,p.block.y+.04,d.width-.08,d.height-.08);}
  }});}catch{setAvailable(false);return;}
  surface.current=s;
  const stop=mountGridPointer(element,{getBoard:()=>current.current.present,mapPoint:s.clientToWorld,onSelect:select,onPreview:p=>{preview.current=p;s.invalidate();},onCommit:command,onCancel:()=>setMessage('Move cancelled. Your blocks stayed where they were.')});
  return()=>{stop();s.dispose();surface.current=null;preview.current=null;};
 },[]);
 function move(dx:number,dy:number){if(active)command({type:'move',id:active.id,at:{x:active.x+dx,y:active.y+dy}});}
 function choose(id:string){setActivityId(id);setHint(0);setResult(null);setMessage('Try the new challenge using your board. Reset if you want a fresh start.');}
 return <main className="ilp-lab"><header><p className="ilp-eyebrow">Tiny Steps Academy · Learning preview</p><h1>Block Builder</h1><p>Build, turn and arrange shapes. Explore how small pieces form bigger shapes.</p></header>
 <section className="ilp-challenge" aria-labelledby="ilp-goal"><label>Choose activity <select value={activityId} onChange={e=>choose(e.target.value)}>{constructionActivities.map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select></label><h2 id="ilp-goal">{activity.title}</h2><p>{activity.instructions}</p><p className="ilp-note">Suggested ages {activity.ageMin}–{activity.ageMax}. Younger learners can build with a grown-up.</p></section>
 <div className="ilp-workspace"><section aria-label="Building board"><canvas ref={canvas} aria-hidden="true" className="ilp-canvas"/>{!available&&<p>Drawing unavailable. Use the board controls and block list below.</p>}<p role="status" className="ilp-status">{message}</p><h2>Blocks on the board ({board.blocks.length})</h2><ul className="ilp-block-list">{board.blocks.map(b=><li key={b.id}><button type="button" aria-pressed={selected===b.id} onClick={()=>select(b.id)}>{b.id}: {b.colour} {shapeNames[b.shape]}, column {b.x+1}, row {b.y+1}, turn {b.rotation}°</button></li>)}</ul>{!board.blocks.length&&<p>No blocks yet.</p>}</section>
 <section className="ilp-tools" aria-label="Building tools"><h2>Add a block</h2><label>Shape<select value={shape} onChange={e=>setShape(e.target.value as Shape)}>{Object.entries(shapeNames).map(([id,name])=><option value={id} key={id}>{name}</option>)}</select></label><label>Colour<select value={colour} onChange={e=>setColour(e.target.value as Colour)}>{colours.map(c=><option key={c}>{c}</option>)}</select></label><div className="ilp-coords"><label>Column<select value={column} onChange={e=>setColumn(Number(e.target.value))}>{Array.from({length:10},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label><label>Row<select value={row} onChange={e=>setRow(Number(e.target.value))}>{Array.from({length:7},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label></div><button className="ilp-primary" onClick={()=>command({type:'add',shape,colour,at:{x:column,y:row}})}>Place block</button><h2>Move selected block</h2><p>{active?active.id+' selected':'Select a block from the list or board.'}</p><div className="ilp-actions">{[['Move left',-1,0],['Move right',1,0],['Move up',0,-1],['Move down',0,1]].map(([label,x,y])=><button key={String(label)} disabled={!active} onClick={()=>move(Number(x),Number(y))}>{label}</button>)}<button disabled={!active} onClick={()=>active&&command({type:'rotate',id:active.id})}>Turn 90°</button><button disabled={!active} onClick={()=>active&&command({type:'remove',id:active.id})}>Remove block</button></div><div className="ilp-actions"><button disabled={!history.past.length} onClick={()=>{replace(undo(current.current));setMessage('Undid the last change.');}}>Undo</button><button disabled={!history.future.length} onClick={()=>{replace(redo(current.current));setMessage('Redid the change.');}}>Redo</button><button onClick={()=>{replace(resetHistory(current.current));setHint(0);setMessage('Start a fresh board.');}}>Reset board</button></div></section></div>
 <section className="ilp-challenge" aria-label="Challenge feedback"><h2>Think about your build</h2><button onClick={()=>setHint(h=>Math.min(activity.hints.length,h+1))} disabled={hint>=activity.hints.length}>Show a hint</button>{hint>0&&<ol>{activity.hints.slice(0,hint).map(t=><li key={t}>{t}</li>)}</ol>}<button className="ilp-primary" onClick={()=>setResult(checkConstruction(activityId,current.current.present))}>{activityId==='block-builder-free'?'Reflect on my build':'Check my build'}</button><div role="status">{result&&<p>{result.feedback}</p>}{result&&(result.kind==='success'||result.kind==='explore')&&<p><strong>Explain:</strong> {activity.explain}</p>}</div></section><footer><p>{activity.assumptions} Try recreating your design with real blocks.</p><p>Preview: academic review pending. No sign-in, storage or scoring records.</p></footer></main>;
}
