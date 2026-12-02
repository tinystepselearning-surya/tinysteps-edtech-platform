import {boundedNumber as bound} from '../core/model-contract.ts';
export function vectors(ax:number,ay:number,bx:number,by:number){
 for(const n of [ax,ay,bx,by])bound(n,-3,3,'Component');
 const a=Math.hypot(ax,ay),b=Math.hypot(bx,by),dot=ax*bx+ay*by;
 return {x:ax+bx,y:ay+by,a,b,dot,cross:ax*by-ay*bx,magnitude:Math.hypot(ax+bx,ay+by),angle:a&&b?Math.acos(Math.max(-1,Math.min(1,dot/(a*b))))*180/Math.PI:null};
}
export function unitCircle(degrees:number){
 bound(degrees,0,360,'Angle');const t=degrees*Math.PI/180;
 const clean=(v:number)=>Math.abs(v)<1e-12?0:v;
 const cos=clean(Math.cos(t)),sin=clean(Math.sin(t));
 return {sin,cos,tan:cos===0?null:sin/cos,radians:t};
}
export function straightLine(left:number,right:number){
 bound(left,-3,3,'Left ordinate');bound(right,-3,3,'Right ordinate');
 const slope=(right-left)/8,intercept=(left+right)/2;
 return {slope,intercept,xIntercept:slope===0?null:-intercept/slope,length:Math.hypot(8,right-left),y:(x:number)=>slope*x+intercept};
}
export function circleGeometry(h:number,k:number,r:number){
 bound(h,-3,3,'Centre x');bound(k,-1,1,'Centre y');bound(r,1,3,'Radius');
 return {h,k,r,area:Math.PI*r*r,circumference:2*Math.PI*r,constant:h*h+k*k-r*r};
}
export type ConicKind='ellipse'|'hyperbola'|'parabola';
export function conicGeometry(kind:ConicKind,a:number,b:number){
 bound(a,1,4,'a');bound(b,1,3,'b');
 if(kind==='ellipse'){if(b>a)throw new RangeError('b must not exceed a');const c=Math.sqrt(a*a-b*b);return {c,e:c/a,latus:2*b*b/a};}
 if(kind==='hyperbola'){const c=Math.hypot(a,b);return {c,e:c/a,latus:2*b*b/a};}
 if(kind==='parabola')return {c:a,e:1,latus:4*a};
 throw new RangeError('Unknown conic');
}
