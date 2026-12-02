import {mountCanvasSurface} from '../../../packages/interactive-learning/renderers/canvas-surface.ts';
import {mountGridPointer} from '../../../packages/interactive-learning/interactions/grid-pointer.ts';
import type {DragPreview} from '../../../packages/interactive-learning/interactions/grid-drag.ts';
import {createBoard,dimensions,serializeBoard,type Command} from '../../../packages/interactive-learning/workspace/board.ts';
import {createHistory,dispatch,undo,redo,importHistory,replay} from '../../../packages/interactive-learning/workspace/history.ts';
const canvas=document.querySelector<HTMLCanvasElement>('#scene')!,status=document.querySelector<HTMLElement>('#status')!,select=document.querySelector<HTMLSelectElement>('#selected')!;
const initial=serializeBoard(replay(createBoard(10,7),[{type:'add',shape:'beam',colour:'blue',at:{x:1,y:1}},{type:'add',shape:'square',colour:'green',at:{x:5,y:1}}]).present);
let h=importHistory(initial),selected='b1',preview:DragPreview|null=null,draws=0;
const palette={blue:'#347ba6',green:'#308566',amber:'#e2ac47',purple:'#9563b5',red:'#c75b5b'};
const surface=mountCanvasSurface(canvas,{world:{width:10,height:7},draw(ctx){
 canvas.dataset.draws=String(++draws);
 ctx.fillStyle='#edf2f7';ctx.fillRect(0,0,10,7);ctx.strokeStyle='#b0bcc9';ctx.lineWidth=.025;
 for(let x=0;x<=10;x++){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,7);ctx.stroke();}
 for(let y=0;y<=7;y++){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(10,y);ctx.stroke();}
 for(const b of h.present.blocks){const d=dimensions(b);ctx.fillStyle=palette[b.colour];ctx.fillRect(b.x+.05,b.y+.05,d.width-.1,d.height-.1);if(b.id===selected){ctx.strokeStyle='#182d40';ctx.lineWidth=.07;ctx.strokeRect(b.x+.05,b.y+.05,d.width-.1,d.height-.1);}}
 if(preview){const d=dimensions(preview.block);ctx.strokeStyle=preview.valid?'#145f45':'#b00020';ctx.lineWidth=.1;ctx.strokeRect(preview.block.x+.05,preview.block.y+.05,d.width-.1,d.height-.1);}
}});
function update(message=''){
 if(!h.present.blocks.some(b=>b.id===selected))selected=h.present.blocks[0]?.id??'';
 select.replaceChildren(...h.present.blocks.map(b=>{const option=document.createElement('option');option.value=b.id;option.textContent=b.id+' '+b.shape;return option;}));select.value=selected;
 const b=h.present.blocks.find(b=>b.id===selected);
 status.textContent=(b?b.id+' at '+b.x+','+b.y+' rotation '+b.rotation:'Empty board')+(message?' — '+message:'');
 canvas.dataset.board=serializeBoard(h.present);canvas.dataset.past=String(h.past.length);canvas.dataset.future=String(h.future.length);
 surface.invalidate();
}
function commit(command:Command){const r=dispatch(h,command);h=r.history;update(r.outcome.ok?'':r.outcome.reason);}
const disposePointer=mountGridPointer(canvas,{getBoard:()=>h.present,mapPoint:surface.clientToWorld,onSelect:id=>{selected=id;update();},onPreview:p=>{preview=p;canvas.dataset.preview=p?String(p.valid):'';surface.invalidate();},onCommit:commit,onCancel:reason=>update(reason)});
select.addEventListener('change',()=>{selected=select.value;update();});
const click=(id:string,fn:()=>void)=>document.querySelector('#'+id)!.addEventListener('click',fn);
for(const [id,dx,dy] of [['left',-1,0],['right',1,0],['up',0,-1],['down',0,1]] as const)click(id,()=>{const b=h.present.blocks.find(x=>x.id===selected);if(b)commit({type:'move',id:b.id,at:{x:b.x+dx,y:b.y+dy}});});
click('add',()=>{for(let y=0;y<7;y++)for(let x=0;x<10;x++){const r=dispatch(h,{type:'add',shape:'square',colour:'amber',at:{x,y}});if(r.outcome.ok){h=r.history;selected=h.present.blocks.at(-1)!.id;update();return;}}update('No free cell');});
click('rotate',()=>commit({type:'rotate',id:selected}));click('remove',()=>commit({type:'remove',id:selected}));
click('undo',()=>{h=undo(h);update();});click('redo',()=>{h=redo(h);update();});click('clear',()=>commit({type:'clear'}));
click('restore',()=>{h=importHistory(initial);selected='b1';update();});
click('dispose',()=>{disposePointer();surface.dispose();});
update();
