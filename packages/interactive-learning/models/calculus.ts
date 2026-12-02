import {boundedNumber as bound} from '../core/model-contract.ts';
export function absoluteTransform(a:number,h:number,k:number){
 bound(a,-2,2,'Stretch');if(a===0)throw new RangeError('Stretch must be nonzero');bound(h,-3,3,'Horizontal shift');bound(k,-2,2,'Vertical shift');
 return {a,h,k,vertex:[h,k] as const,value:(x:number)=>a*Math.abs(x-h)+k,orientation:a>0?'Up':'Down'};
}
export type LimitKind='hole'|'jump';
export function limitModel(kind:LimitKind,at:number,leftDistance:number,rightDistance:number){
 bound(at,-2,2,'Approach point');bound(leftDistance,.1,2,'Left distance');bound(rightDistance,.1,2,'Right distance');
 if(kind!=='hole'&&kind!=='jump')throw new RangeError('Unknown limit model');
 const leftX=at-leftDistance,rightX=at+rightDistance, leftLimit=at+1,rightLimit=at+(kind==='jump'?2:1);
 return {leftX,rightX,leftY:leftX+1,rightY:rightX+(kind==='jump'?2:1),leftLimit,rightLimit,limit:kind==='hole'?leftLimit:null,valueAt:null};
}
export function derivativeModel(x:number,delta:number){
 bound(x,-2,2,'Tangent point');bound(delta,.25,2,'Secant separation');
 const f=(t:number)=>t*t/2;
 return {x,y:f(x),otherX:x+delta,otherY:f(x+delta),tangent:x,secant:x+delta/2,f};
}
export type IntegralKind='square'|'linear';
export function integralModel(kind:IntegralKind,a:number,b:number,n:number){
 bound(a,-2,2,'Lower bound');bound(b,-2,2,'Upper bound');bound(n,2,12,'Rectangle count');
 if(a>=b||!Number.isInteger(n)||!['square','linear'].includes(kind))throw new RangeError('Invalid integration settings');
 const f=(x:number)=>kind==='square'?x*x:x,F=(x:number)=>kind==='square'?x*x*x/3:x*x/2;
 const w=(b-a)/n,rectangles=Array.from({length:n},(_,i)=>{const x=a+i*w;return {x,width:w,height:f(x+w/2)};});
 const signed=F(b)-F(a),area=kind==='square'?signed:b<=0?-signed:a>=0?signed:(a*a+b*b)/2;
 return {f,signed,area,rectangles,approx:rectangles.reduce((s,r)=>s+r.width*r.height,0)};
}
export function complexModel(re:number,im:number){
 bound(re,-3,3,'Real part');bound(im,-3,3,'Imaginary part');
 const modulus=Math.hypot(re,im),argument=modulus===0?null:(im===0&&re<0?180:Math.atan2(im,re)*180/Math.PI||0);
 return {re,im,modulus,argument,conjugate:[re,-im] as const,rotated:[-im,re] as const};
}
