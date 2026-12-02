// ILP02-A: pure viewport geometry; CSS pixels, backing pixels and world units are separate.
export type Size=Readonly<{width:number;height:number}>;
export type Point=Readonly<{x:number;y:number}>;
export type Viewport=Readonly<{world:Size;css:Size;backing:Size;scale:number;offset:Point;pixelScale:Point}>;
export const canvasLimits=Object.freeze({maxDpr:2,maxSide:4096,maxPixels:4194304});
function positive(n:number,label:string){if(!Number.isFinite(n)||n<=0||n>1000000)throw new RangeError('Invalid '+label);return n;}
export function fitViewport(world:Size,css:Size,dpr:number):Viewport{
 const w=positive(world.width,'world width'),h=positive(world.height,'world height');
 const cw=positive(css.width,'CSS width'),ch=positive(css.height,'CSS height');
 positive(dpr,'device pixel ratio');
 const ratio=Math.min(dpr,canvasLimits.maxDpr,canvasLimits.maxSide/cw,canvasLimits.maxSide/ch,Math.sqrt(canvasLimits.maxPixels/(cw*ch)));
 const bw=Math.max(1,Math.floor(cw*ratio)),bh=Math.max(1,Math.floor(ch*ratio));
 // The minimum backing dimension is one pixel; also enforce the area limit for extreme aspect ratios.
 if(bw*bh>canvasLimits.maxPixels)throw new RangeError('Canvas pixel budget exceeded');
 const scale=Math.min(cw/w,ch/h);
 return Object.freeze({world:Object.freeze({width:w,height:h}),css:Object.freeze({width:cw,height:ch}),
  backing:Object.freeze({width:bw,height:bh}),scale,offset:Object.freeze({x:(cw-w*scale)/2,y:(ch-h*scale)/2}),
  pixelScale:Object.freeze({x:bw/cw,y:bh/ch})});
}
export function worldToCss(v:Viewport,p:Point):Point{
 if(!Number.isFinite(p.x)||!Number.isFinite(p.y))throw new RangeError('Invalid world point');
 return {x:v.offset.x+p.x*v.scale,y:v.offset.y+p.y*v.scale};
}
export function cssToWorld(v:Viewport,p:Point):Point|null{
 if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
 const x=(p.x-v.offset.x)/v.scale,y=(p.y-v.offset.y)/v.scale;
 const epsilon=1e-8;
 if(x< -epsilon||y< -epsilon||x>v.world.width+epsilon||y>v.world.height+epsilon)return null;
 return {x:Math.min(v.world.width,Math.max(0,x)),y:Math.min(v.world.height,Math.max(0,y))};
}
