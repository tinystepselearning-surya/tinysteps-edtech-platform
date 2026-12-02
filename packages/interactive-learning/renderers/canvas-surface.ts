import {cssToWorld,fitViewport,type Point,type Size,type Viewport} from './viewport.ts';
import {createFrameLoop,type Frame} from './frame-loop.ts';
export type CanvasSurfaceOptions=Readonly<{world:Size;draw:(context:CanvasRenderingContext2D,frame:Frame,viewport:Viewport)=>void;onAvailability?:(available:boolean)=>void}>;
export type CanvasSurface=Readonly<{start:()=>void;pause:()=>void;reset:()=>void;invalidate:()=>void;clientToWorld:(point:Point)=>Point|null;getViewport:()=>Viewport|null;dispose:()=>void}>;
// Mount after CSS layout. Host must give canvas an explicit CSS width/height and provide accessible DOM controls.
// No DOM access at import time; no global animation loop, inline styles, network or storage.
export function mountCanvasSurface(canvas:HTMLCanvasElement,options:CanvasSurfaceOptions):CanvasSurface{
 const doc=canvas.ownerDocument,win=doc.defaultView;
 if(!win)throw new Error('Canvas requires a browser window');
 // Validate and copy configuration before registering listeners.
 const world=fitViewport(options.world,{width:1,height:1},1).world;
 let context=canvas.getContext('2d'),viewport:Viewport|null=null,disposed=false,lost=false,inView=true;
 const media=win.matchMedia('(prefers-reduced-motion: reduce)');
 const loop=createFrameLoop({request:callback=>win.requestAnimationFrame(callback),cancel:handle=>win.cancelAnimationFrame(handle)},frame=>{
  if(!context||!viewport||lost)return;
  const v=viewport,ctx=context;
  ctx.save();
  try{
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,v.backing.width,v.backing.height);
   ctx.setTransform(v.pixelScale.x*v.scale,0,0,v.pixelScale.y*v.scale,v.pixelScale.x*v.offset.x,v.pixelScale.y*v.offset.y);
   ctx.beginPath();ctx.rect(0,0,v.world.width,v.world.height);ctx.clip();ctx.beginPath();
   options.draw(ctx,frame,v);
  }finally{ctx.restore();ctx.beginPath();}
 });
 function syncVisibility(){loop.setVisible(!disposed&&!doc.hidden&&inView&&!lost&&context!==null&&viewport!==null);}
 function measure(){
  if(disposed)return;
  const rect=canvas.getBoundingClientRect();
  if(rect.width<=0||rect.height<=0){viewport=null;syncVisibility();return;}
  const next=fitViewport(world,{width:rect.width,height:rect.height},win!.devicePixelRatio||1);
  if(canvas.width!==next.backing.width)canvas.width=next.backing.width;
  if(canvas.height!==next.backing.height)canvas.height=next.backing.height;
  viewport=next;syncVisibility();loop.invalidate();
 }
 const onMotion=()=>loop.setReducedMotion(media.matches);
 const onLoss=(event:Event)=>{event.preventDefault();lost=true;syncVisibility();options.onAvailability?.(false);};
 const onRestore=()=>{context=canvas.getContext('2d');lost=false;measure();syncVisibility();options.onAvailability?.(context!==null);};
 const resize=new ResizeObserver(measure);
 const intersection=new IntersectionObserver(entries=>{const entry=entries[entries.length-1];if(entry){inView=entry.isIntersecting;syncVisibility();}});
 loop.setVisible(false);onMotion();
 canvas.addEventListener('contextlost',onLoss);canvas.addEventListener('contextrestored',onRestore);
 doc.addEventListener('visibilitychange',syncVisibility);media.addEventListener('change',onMotion);win.addEventListener('resize',measure);
 resize.observe(canvas);intersection.observe(canvas);measure();options.onAvailability?.(context!==null);
 return Object.freeze({
  start:loop.start,pause:loop.pause,reset:loop.reset,invalidate:loop.invalidate,
  clientToWorld(point:Point){
   if(disposed||!viewport)return null;
   const rect=canvas.getBoundingClientRect();
   if(rect.width<=0||rect.height<=0)return null;
   return cssToWorld(viewport,{x:(point.x-rect.left)*viewport.css.width/rect.width,y:(point.y-rect.top)*viewport.css.height/rect.height});
  },
  getViewport:()=>disposed?null:viewport,
  dispose(){
   if(disposed)return;disposed=true;loop.dispose();resize.disconnect();intersection.disconnect();
   canvas.removeEventListener('contextlost',onLoss);canvas.removeEventListener('contextrestored',onRestore);
   doc.removeEventListener('visibilitychange',syncVisibility);media.removeEventListener('change',onMotion);win!.removeEventListener('resize',measure);
   viewport=null;context=null;canvas.width=1;canvas.height=1;
  }
 });
}
