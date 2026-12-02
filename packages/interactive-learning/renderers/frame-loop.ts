// Injected scheduler allows lifecycle tests without a browser or wall clock.
export type Frame=Readonly<{elapsedMs:number;deltaMs:number}>;
export type FrameScheduler=Readonly<{request:(callback:(timestamp:number)=>void)=>number;cancel:(handle:number)=>void}>;
export type FrameLoop=Readonly<{start:()=>void;pause:()=>void;reset:()=>void;invalidate:()=>void;setVisible:(visible:boolean)=>void;setReducedMotion:(reduced:boolean)=>void;dispose:()=>void}>;
export function createFrameLoop(scheduler:FrameScheduler,draw:(frame:Frame)=>void):FrameLoop{
 let running=false,visible=true,reduced=false,disposed=false,dirty=false;
 let elapsed=0,last:number|null=null,pending:number|null=null,generation=0;
 const animating=()=>running&&visible&&!reduced&&!disposed;
 function cancel(){generation++;if(pending!==null)scheduler.cancel(pending);pending=null;last=null;}
 function schedule(){
  if(disposed||!visible||pending!==null||(!dirty&&!animating()))return;
  const token=++generation;
  pending=scheduler.request(timestamp=>{
   if(disposed||token!==generation)return;
   pending=null;
   if(!visible)return;
   const active=animating();
   if(!dirty&&!active)return;
   const delta=active&&last!==null?Math.max(0,Math.min(50,timestamp-last)):0;
   last=active?timestamp:null;elapsed+=delta;dirty=false;
   try{draw(Object.freeze({elapsedMs:elapsed,deltaMs:delta}));}
   catch(error){running=false;dirty=false;cancel();throw error;}
   schedule();
  });
 }
 return Object.freeze({
  start(){if(disposed||running)return;running=true;last=null;dirty=true;schedule();},
  pause(){if(disposed)return;running=false;cancel();dirty=true;schedule();},
  reset(){if(disposed)return;running=false;cancel();elapsed=0;dirty=true;schedule();},
  invalidate(){if(disposed)return;dirty=true;schedule();},
  setVisible(value:boolean){if(disposed||visible===value)return;visible=value;cancel();dirty=true;schedule();},
  setReducedMotion(value:boolean){if(disposed||reduced===value)return;reduced=value;cancel();dirty=true;schedule();},
  dispose(){if(disposed)return;disposed=true;running=false;dirty=false;cancel();}
 });
}
