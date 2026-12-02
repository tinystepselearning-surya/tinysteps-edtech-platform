import {beginDrag,previewDrag,dropCommand,type Drag,type DragPreview} from './grid-drag.ts';
import type {Board,Cell,Command} from '../workspace/board.ts';
type Options=Readonly<{getBoard:()=>Board;mapPoint:(point:Cell)=>Cell|null;onSelect:(id:string)=>void;onPreview:(preview:DragPreview|null)=>void;onCommit:(command:Command)=>void;onCancel?:(reason:string)=>void;onEmptyTap?:(point:Cell)=>void}>;
export function mountGridPointer(element:HTMLElement,options:Options):()=>void{
 const doc=element.ownerDocument,win=doc.defaultView;
 let active:{id:number;drag:Drag|null;start:Cell;client:Cell}|null=null,disposed=false;
 const point=(e:PointerEvent)=>options.mapPoint({x:e.clientX,y:e.clientY});
 function finish(reason?:string,command?:Command){
  if(!active)return;
  const id=active.id;active=null;
  if(element.hasPointerCapture(id))element.releasePointerCapture(id);
  options.onPreview(null);
  if(command)options.onCommit(command);else if(reason)options.onCancel?.(reason);
 }
 function down(e:PointerEvent){
  if(disposed||active||!e.isPrimary||e.button!==0)return;
  const p=point(e);if(!p)return;
  const drag=beginDrag(options.getBoard(),p);if(!drag&&!options.onEmptyTap)return;
  try{element.setPointerCapture(e.pointerId);}catch{return;}
  active={id:e.pointerId,drag,start:p,client:{x:e.clientX,y:e.clientY}};e.preventDefault();if(drag){options.onSelect(drag.block.id);options.onPreview(previewDrag(options.getBoard(),drag,p));}
 }
 function move(e:PointerEvent){if(active?.id!==e.pointerId)return;e.preventDefault();if(active.drag)options.onPreview(previewDrag(options.getBoard(),active.drag,point(e)));}
 function up(e:PointerEvent){
  if(active?.id!==e.pointerId)return;
  if(!active.drag){const p=point(e),tap=Math.hypot(e.clientX-active.client.x,e.clientY-active.client.y)<=8;finish();if(tap&&p)options.onEmptyTap?.(p);return;}
  const command=dropCommand(options.getBoard(),active.drag,point(e));finish(command?undefined:'Invalid drop',command??undefined);
 }
 function cancel(e:PointerEvent){if(active?.id===e.pointerId)finish('Drag cancelled');}
 function key(e:KeyboardEvent){if(e.key==='Escape'&&active){e.preventDefault();finish('Drag cancelled');}}
 const blur=()=>finish('Drag cancelled');
 const hidden=()=>{if(doc.hidden)blur();};
 element.addEventListener('pointerdown',down);element.addEventListener('pointermove',move);element.addEventListener('pointerup',up);
 element.addEventListener('pointercancel',cancel);element.addEventListener('lostpointercapture',cancel);
 doc.addEventListener('keydown',key);doc.addEventListener('visibilitychange',hidden);win?.addEventListener('blur',blur);
 return ()=>{if(disposed)return;disposed=true;finish('Drag cancelled');element.removeEventListener('pointerdown',down);element.removeEventListener('pointermove',move);element.removeEventListener('pointerup',up);element.removeEventListener('pointercancel',cancel);element.removeEventListener('lostpointercapture',cancel);doc.removeEventListener('keydown',key);doc.removeEventListener('visibilitychange',hidden);win?.removeEventListener('blur',blur);};
}
