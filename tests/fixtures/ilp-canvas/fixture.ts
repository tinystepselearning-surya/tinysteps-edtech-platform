import {mountCanvasSurface} from '../../../packages/interactive-learning/renderers/canvas-surface.ts';
const canvas=document.querySelector<HTMLCanvasElement>('#scene')!;
const status=document.querySelector<HTMLElement>('#status')!;
let x=20,draws=0;
const surface=mountCanvasSurface(canvas,{world:{width:100,height:50},draw(ctx,frame,v){
 draws++;canvas.dataset.draws=String(draws);canvas.dataset.elapsed=String(frame.elapsedMs);
 ctx.fillStyle='#224466';ctx.fillRect(x-5,20,10,10);
 canvas.dataset.sampleX=String(Math.floor((v.offset.x+x*v.scale)*v.pixelScale.x));
 canvas.dataset.sampleY=String(Math.floor((v.offset.y+25*v.scale)*v.pixelScale.y));
},onAvailability(available){canvas.dataset.available=String(available);}});
document.querySelector('#step')!.addEventListener('click',()=>{x=Math.min(90,x+10);status.textContent='Position '+x;surface.invalidate();});
document.querySelector('#start')!.addEventListener('click',()=>surface.start());
document.querySelector('#pause')!.addEventListener('click',()=>surface.pause());
document.querySelector('#reset')!.addEventListener('click',()=>{x=20;status.textContent='Position '+x;surface.reset();});
document.querySelector('#dispose')!.addEventListener('click',()=>surface.dispose());
canvas.addEventListener('pointerdown',event=>{const p=surface.clientToWorld({x:event.clientX,y:event.clientY});if(p){x=Math.max(5,Math.min(95,Math.round(p.x)));status.textContent='Position '+x;surface.invalidate();}});
